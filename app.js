'use strict';

const STORAGE_KEY = 'amazon_uk_jobs_cities';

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

// ─── Data Layer ─────────────────────────────────────────────────

function loadCities() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveCities(cities) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cities));
}

function addCity(name, code) {
  const cities = loadCities();
  cities.push({ id: Date.now(), name: name.trim(), code: String(code).trim() });
  saveCities(cities);
}

function deleteCity(id) {
  saveCities(loadCities().filter(c => c.id !== id));
}

// ─── Clipboard ──────────────────────────────────────────────────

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
    try {
      document.execCommand('copy');
      resolve();
    } catch (err) {
      reject(err);
    } finally {
      document.body.removeChild(ta);
    }
  });
}

// ─── Toast ──────────────────────────────────────────────────────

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

// ─── Rendering ──────────────────────────────────────────────────

function renderCities(filter = '') {
  const cityGrid = document.getElementById('cityGrid');
  const emptyState = document.getElementById('emptyState');
  const emptyTitle = document.getElementById('emptyTitle');
  const emptySubtitle = document.getElementById('emptySubtitle');
  const cities = loadCities();
  const term = filter.trim().toLowerCase();
  const filtered = term
    ? cities.filter(c => c.name.toLowerCase().includes(term))
    : cities;

  cityGrid.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.classList.remove('hidden');
    if (term) {
      emptyTitle.textContent = `No results for "${filter}"`;
      emptySubtitle.innerHTML = 'Try a different city name.';
    } else {
      emptyTitle.textContent = 'No cities yet';
      emptySubtitle.innerHTML = 'Click <strong>+ Add City</strong> to get started.';
    }
    return;
  }

  emptyState.classList.add('hidden');

  filtered.forEach(city => {
    const url = buildUrl(city.code);
    const safeUrl = escapeHtml(url);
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
        <button
          class="btn btn--delete"
          data-delete="${city.id}"
          aria-label="Delete ${safeName}"
        >
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
            <path d="M2 3.5h9M5 3.5V2.5a.5.5 0 01.5-.5h2a.5.5 0 01.5.5v1M4 3.5l.5 7h4l.5-7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          Delete
        </button>
      </div>
    `;
    cityGrid.appendChild(card);
  });
}

// ─── Modal ──────────────────────────────────────────────────────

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

// ─── Bootstrap ──────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('searchInput');
  const modal = document.getElementById('modal');
  const addCityForm = document.getElementById('addCityForm');
  const cityGrid = document.getElementById('cityGrid');

  renderCities();

  // Open modal
  document.getElementById('openModalBtn').addEventListener('click', openModal);

  // Close modal
  document.getElementById('closeModalBtn').addEventListener('click', closeModal);
  document.getElementById('cancelModalBtn').addEventListener('click', closeModal);
  document.getElementById('modalBackdrop').addEventListener('click', closeModal);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal();
  });

  // Form submit
  addCityForm.addEventListener('submit', e => {
    e.preventDefault();
    clearFieldErrors();

    const name = document.getElementById('cityName').value.trim();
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

    if (valid && loadCities().some(c => c.code === rawCode)) {
      showFieldError('cityCode', 'A city with this code already exists.');
      valid = false;
    }

    if (!valid) return;

    addCity(name, rawCode);
    renderCities(searchInput.value);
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
  cityGrid.addEventListener('click', e => {
    const copyBtn = e.target.closest('[data-copy]');
    const deleteBtn = e.target.closest('[data-delete]');

    if (copyBtn) {
      copyToClipboard(copyBtn.dataset.copy)
        .then(() => showToast('Link copied to clipboard!', 'success'))
        .catch(() => showToast('Copy failed — try manually.', 'error'));
    }

    if (deleteBtn) {
      const id = Number(deleteBtn.dataset.delete);
      const city = loadCities().find(c => c.id === id);
      deleteCity(id);
      renderCities(searchInput.value);
      showToast(city ? `"${city.name}" removed.` : 'City removed.', 'success');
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

// ─── Service Worker ──────────────────────────────────────────────

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .catch(err => console.warn('Service worker registration failed:', err));
  });
}
