'use strict';

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getFirestore, collection, getDocs, addDoc, deleteDoc, doc, query, orderBy } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

// ─── Firebase Config ──────────────────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyAlmZCQxfLuDvNu4tPJaRG4enzTUu8iGYc",
  authDomain: "fir-cef10.firebaseapp.com",
  projectId: "fir-cef10",
  storageBucket: "fir-cef10.firebasestorage.app",
  messagingSenderId: "1096073299299",
  appId: "1:1096073299299:web:533060520a1420d0173f56"
};

const firebaseApp = initializeApp(firebaseConfig);
const db         = getFirestore(firebaseApp);
const citiesCol  = collection(db, 'cities');

// ─── Admin State ──────────────────────────────────────────────────
// Change this password to something only you know
const ADMIN_PASSWORD = 'admin123';
let isAdmin = false;

// ─── URL Builder ──────────────────────────────────────────────────
function buildUrl(code) {
  return `https://www.jobsatamazon.co.uk/application/uk/?CS=true&jobId=JOB-UK-0000000${code}&locale=en-GB&ssoEnabled=1#/pre-consent?CS=true&jobId=JOB-UK-0000000${code}&locale=en-GB&ssoEnabled=1`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ─── Data Layer ───────────────────────────────────────────────────
async function loadCities() {
  const snapshot = await getDocs(query(citiesCol, orderBy('createdAt', 'asc')));
  return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function addCity(name, code) {
  await addDoc(citiesCol, {
    name: name.trim(),
    code: String(code).trim(),
    createdAt: new Date(),
  });
}

async function deleteCity(id) {
  await deleteDoc(doc(db, 'cities', id));
}

// ─── Clipboard ────────────────────────────────────────────────────
function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise((resolve, reject) => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none;top:0;left:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); resolve(); }
    catch (err) { reject(err); }
    finally { document.body.removeChild(ta); }
  });
}

// ─── Toast ────────────────────────────────────────────────────────
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(16px)';
    toast.style.transition = 'opacity 0.2s, transform 0.2s';
    setTimeout(() => toast.remove(), 220);
  }, 2300);
}

// ─── Rendering ────────────────────────────────────────────────────
async function renderCities(filter = '') {
  const cityGrid      = document.getElementById('cityGrid');
  const emptyState    = document.getElementById('emptyState');
  const emptyTitle    = document.getElementById('emptyTitle');
  const emptySubtitle = document.getElementById('emptySubtitle');

  let cities;
  try {
    cities = await loadCities();
  } catch {
    cities = [];
    showToast('Failed to load cities.', 'error');
  }

  const term = filter.trim().toLowerCase();
  const filtered = term ? cities.filter(c => c.name.toLowerCase().includes(term)) : cities;

  cityGrid.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.classList.remove('hidden');
    if (term) {
      emptyTitle.textContent = `No results for "${filter}"`;
      emptySubtitle.innerHTML = 'Try a different city name.';
    } else {
      emptyTitle.textContent = 'No cities yet';
      emptySubtitle.innerHTML = isAdmin
        ? 'Click <strong>+ Add City</strong> to get started.'
        : 'No cities available yet.';
    }
    return;
  }

  emptyState.classList.add('hidden');

  filtered.forEach(city => {
    const url      = buildUrl(city.code);
    const safeUrl  = escapeHtml(url);
    const safeName = escapeHtml(city.name);
    const safeCode = escapeHtml(city.code);

    const card = document.createElement('article');
    card.className = 'city-card';
    card.innerHTML = `
      <div class="city-card__header">
        <span class="city-card__name" title="${safeName}">${safeName}</span>
        <span class="city-card__code">#${safeCode}</span>
      </div>
      <a
        class="city-card__link"
        href="${safeUrl}"
        target="_blank"
        rel="noopener noreferrer"
        title="Open job listing for ${safeName}"
      >${safeUrl}</a>
      <div class="city-card__actions">
        <button
          class="btn btn--copy"
          data-copy="${safeUrl}"
          aria-label="Copy link for ${safeName}"
        >
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.3"/>
            <path d="M3 9H2a1 1 0 01-1-1V2a1 1 0 011-1h6a1 1 0 011 1v1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
          </svg>
          Copy Link
        </button>
        ${isAdmin ? `
        <button
          class="btn btn--delete"
          data-delete="${city.id}"
          aria-label="Delete ${safeName}"
        >
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
            <path d="M2 3.5h9M5 3.5V2.5a.5.5 0 01.5-.5h2a.5.5 0 01.5.5v1M4 3.5l.5 7h4l.5-7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          Delete
        </button>` : ''}
      </div>
    `;
    cityGrid.appendChild(card);
  });
}

// ─── Add City Modal ───────────────────────────────────────────────
function openModal() {
  document.getElementById('modal').classList.remove('hidden');
  setTimeout(() => document.getElementById('cityName').focus(), 60);
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modal').classList.add('hidden');
  document.getElementById('addCityForm').reset();
  clearFieldErrors();
  document.body.style.overflow = '';
}

// ─── Admin Modal ──────────────────────────────────────────────────
function openAdminModal() {
  document.getElementById('adminModal').classList.remove('hidden');
  setTimeout(() => document.getElementById('adminPassword').focus(), 60);
  document.body.style.overflow = 'hidden';
}

function closeAdminModal() {
  document.getElementById('adminModal').classList.add('hidden');
  document.getElementById('adminLoginForm').reset();
  document.getElementById('adminLoginError').textContent = '';
  document.body.style.overflow = '';
}

function setAdminMode(value) {
  isAdmin = value;
  const openModalBtn = document.getElementById('openModalBtn');
  const adminBtn     = document.getElementById('adminBtn');
  openModalBtn.classList.toggle('hidden', !isAdmin);
  adminBtn.textContent = isAdmin ? 'Logout' : 'Admin';
}

function clearFieldErrors() {
  ['cityName', 'cityCode'].forEach(id => {
    const input = document.getElementById(id);
    const error = document.getElementById(id + 'Error');
    if (input) input.classList.remove('error');
    if (error) error.textContent = '';
  });
}

function showFieldError(fieldId, message) {
  const input = document.getElementById(fieldId);
  const error = document.getElementById(fieldId + 'Error');
  if (input) input.classList.add('error');
  if (error) error.textContent = message;
}

// ─── Bootstrap ────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const searchInput    = document.getElementById('searchInput');
  const modal          = document.getElementById('modal');
  const adminModal     = document.getElementById('adminModal');
  const addCityForm    = document.getElementById('addCityForm');
  const adminLoginForm = document.getElementById('adminLoginForm');
  const cityGrid       = document.getElementById('cityGrid');
  const adminBtn       = document.getElementById('adminBtn');
  const openModalBtn   = document.getElementById('openModalBtn');

  renderCities();

  // Admin button: login or logout
  adminBtn.addEventListener('click', () => {
    if (isAdmin) {
      setAdminMode(false);
      renderCities(searchInput.value);
      showToast('Logged out.', 'success');
    } else {
      openAdminModal();
    }
  });

  // Admin login form — password check
  adminLoginForm.addEventListener('submit', e => {
    e.preventDefault();
    const entered = document.getElementById('adminPassword').value;
    const errEl   = document.getElementById('adminLoginError');
    if (entered === ADMIN_PASSWORD) {
      setAdminMode(true);
      closeAdminModal();
      renderCities(searchInput.value);
      showToast('Admin mode on.', 'success');
    } else {
      errEl.textContent = 'Incorrect password.';
    }
  });

  document.getElementById('closeAdminModalBtn').addEventListener('click', closeAdminModal);
  document.getElementById('cancelAdminModalBtn').addEventListener('click', closeAdminModal);
  document.getElementById('adminModalBackdrop').addEventListener('click', closeAdminModal);

  // Add city modal
  openModalBtn.addEventListener('click', openModal);
  document.getElementById('closeModalBtn').addEventListener('click', closeModal);
  document.getElementById('cancelModalBtn').addEventListener('click', closeModal);
  document.getElementById('modalBackdrop').addEventListener('click', closeModal);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!modal.classList.contains('hidden')) closeModal();
      if (!adminModal.classList.contains('hidden')) closeAdminModal();
    }
  });

  // Add city form submit
  addCityForm.addEventListener('submit', async e => {
    e.preventDefault();
    clearFieldErrors();

    const name    = document.getElementById('cityName').value.trim();
    const rawCode = document.getElementById('cityCode').value.trim();
    let valid = true;

    if (!name) {
      showFieldError('cityName', 'City name is required.');
      valid = false;
    }

    if (!/^\d+$/.test(rawCode) || parseInt(rawCode, 10) < 1) {
      showFieldError('cityCode', 'Enter a positive whole number (digits only).');
      valid = false;
    }

    if (!valid) return;

    let cities;
    try {
      cities = await loadCities();
    } catch {
      showFieldError('cityCode', 'Could not verify — try again.');
      return;
    }

    if (cities.some(c => c.code === rawCode)) {
      showFieldError('cityCode', 'A city with this code already exists.');
      return;
    }

    try {
      await addCity(name, rawCode);
    } catch {
      showToast('Failed to add city.', 'error');
      return;
    }

    await renderCities(searchInput.value);
    closeModal();
    showToast(`"${name}" added!`, 'success');
  });

  // Search (debounced)
  let searchTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => renderCities(searchInput.value), 180);
  });

  // Card actions via event delegation
  cityGrid.addEventListener('click', async e => {
    const copyBtn   = e.target.closest('[data-copy]');
    const deleteBtn = e.target.closest('[data-delete]');

    if (copyBtn) {
      copyToClipboard(copyBtn.dataset.copy)
        .then(() => showToast('Link copied to clipboard!', 'success'))
        .catch(() => showToast('Copy failed — try manually.', 'error'));
    }

    if (deleteBtn) {
      const id = deleteBtn.dataset.delete;
      const cities = await loadCities().catch(() => []);
      const city = cities.find(c => c.id === id);
      try {
        await deleteCity(id);
        await renderCities(searchInput.value);
        showToast(city ? `"${city.name}" removed.` : 'City removed.', 'success');
      } catch {
        showToast('Failed to delete city.', 'error');
      }
    }
  });

  // Press '/' to focus search
  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement !== searchInput && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      searchInput.focus();
    }
  });
});

// ─── Service Worker ───────────────────────────────────────────────
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .catch(err => console.warn('Service worker registration failed:', err));
  });
}
