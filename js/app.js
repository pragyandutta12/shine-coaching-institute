/* ==========================================================================
   SHINE COACHING INSTITUTE - Main Application Logic (app.js)
   Handles SPA Page Switching, Modals, Dynamic UI & Notifications
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  initPageNavigation();
  initMobileMenu();
  initModalListeners();
  
  // Render Dynamic Content & Public Sections
  await renderSiteContent();
  await renderPublicReviews();
  await renderPublicToppers();
});

// --- SPA VIEW NAVIGATION ---
function initPageNavigation() {
  const navLinks = document.querySelectorAll('.nav-link[data-view]');

  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetView = link.getAttribute('data-view');
      switchView(targetView);
    });
  });

  // Handle browser back/forward or hash changes if any
  window.addEventListener('popstate', () => {
    const hash = window.location.hash.replace('#', '');
    if (hash === 'about') switchView('about');
    else switchView('home');
  });
}

window.switchView = function(viewName) {
  const homeView = document.getElementById('view-home');
  const aboutView = document.getElementById('view-about');
  const navLinks = document.querySelectorAll('.nav-link[data-view]');

  if (viewName === 'about') {
    if (homeView) homeView.style.display = 'none';
    if (aboutView) aboutView.style.display = 'block';
    window.location.hash = 'about';
  } else {
    if (aboutView) aboutView.style.display = 'none';
    if (homeView) homeView.style.display = 'block';
    window.location.hash = 'home';
  }

  navLinks.forEach(l => {
    if (l.getAttribute('data-view') === viewName) l.classList.add('active');
    else l.classList.remove('active');
  });

  // Close mobile drawer if open
  const menu = document.getElementById('navMenu');
  if (menu) menu.classList.remove('active');

  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// --- MOBILE MENU TOGGLE ---
function initMobileMenu() {
  const btn = document.getElementById('hamburgerBtn');
  const menu = document.getElementById('navMenu');

  if (btn && menu) {
    btn.addEventListener('click', () => {
      menu.classList.toggle('active');
    });
  }
}

// --- MODAL DIALOG CONTROLLER ---
function initModalListeners() {
  // Backdrop click to close
  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        window.closeModal(backdrop.id);
      }
    });
  });

  // ESC key to close active modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.active').forEach(m => {
        window.closeModal(m.id);
      });
    }
  });
}

window.openModal = function(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
};

window.closeModal = function(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
};

// --- NOTIFICATION TOAST BANNER ---
window.showNotification = function(message, type = 'success') {
  let container = document.getElementById('notificationToast');
  if (!container) {
    container = document.createElement('div');
    container.id = 'notificationToast';
    container.style.cssText = `
      position: fixed;
      bottom: 2rem;
      right: 2rem;
      z-index: 3000;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      max-width: 400px;
    `;
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  const bgColor = type === 'success' ? 'var(--success-color)' : (type === 'error' ? 'var(--danger-color)' : 'var(--primary-color)');
  
  toast.style.cssText = `
    background-color: ${bgColor};
    color: #ffffff;
    padding: 1rem 1.25rem;
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-lg);
    font-weight: 500;
    font-size: 0.95rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    animation: fadeIn 0.3s ease;
  `;
  
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
};

// --- DYNAMIC PUBLIC RENDERERS ---

// 1. Dynamic Public Reviews (0 fake data -> Empty state initially)
window.renderPublicReviews = async function() {
  const grid = document.getElementById('publicReviewsGrid');
  if (!grid) return;

  const approvedReviews = await window.ShineDB.getReviews(true);

  if (approvedReviews.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">💬</div>
        <h3>No Student Reviews Yet</h3>
        <p>Be the first to share your learning experience with Shine Coaching Institute!</p>
        <button class="btn btn-primary btn-sm" style="margin-top: 1rem;" onclick="openModal('reviewModal')">Write a Review</button>
      </div>
    `;
    return;
  }

  grid.innerHTML = approvedReviews.map(r => `
    <div class="review-card fade-in">
      <div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
      <p class="review-text">"${escapeHtml(r.reviewText)}"</p>
      <div class="review-author">
        <span class="review-author-name">${escapeHtml(r.authorName)}</span>
        <span class="review-date">${new Date(r.createdAt).toLocaleDateString()}</span>
      </div>
    </div>
  `).join('');
};

// 2. Dynamic Public Toppers / Achievers (0 fake data -> Empty state initially)
window.renderPublicToppers = async function() {
  const grid = document.getElementById('publicToppersGrid');
  if (!grid) return;

  const toppers = await window.ShineDB.getToppers(true);

  if (toppers.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🏆</div>
        <h3>Our Achievers</h3>
        <p>Our achievers will be featured here.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = toppers.map(t => `
    <div class="topper-card fade-in">
      ${t.photoUrl ? `<img src="${escapeHtml(t.photoUrl)}" alt="${escapeHtml(t.studentName)}" class="topper-img">` : `<div class="topper-img" style="display:flex;align-items:center;justify-content:center;font-size:3rem;color:var(--text-muted);">🎓</div>`}
      <div class="topper-body">
        <span class="topper-badge">${escapeHtml(t.percentage)}</span>
        <h3 class="topper-name">${escapeHtml(t.studentName)}</h3>
        <p class="topper-class">${escapeHtml(t.className)}</p>
        <p class="topper-achievement">${escapeHtml(t.achievement || 'Academic Excellence')}</p>
        ${t.reviewText ? `<p class="topper-review">"${escapeHtml(t.reviewText)}"</p>` : ''}
      </div>
    </div>
  `).join('');
};

// 3. Dynamic Site Content Update
window.renderSiteContent = async function() {
  const content = await window.ShineDB.getSiteContent();
  if (!content) return;

  const heroHeadlineEl = document.getElementById('publicHeroHeadline');
  const heroSubtextEl = document.getElementById('publicHeroSubtext');
  const motivationQuoteEl = document.getElementById('publicMotivationQuote');
  const phoneEl = document.getElementById('publicPhone');
  const whatsappEl = document.getElementById('publicWhatsapp');
  const emailEl = document.getElementById('publicEmail');
  const addressEl = document.getElementById('publicAddress');

  if (heroHeadlineEl && content.heroHeadline) heroHeadlineEl.textContent = content.heroHeadline;
  if (heroSubtextEl && content.heroSubtext) heroSubtextEl.textContent = content.heroSubtext;
  if (motivationQuoteEl && content.motivationQuote) motivationQuoteEl.textContent = content.motivationQuote;
  if (phoneEl && content.phone) phoneEl.textContent = content.phone;
  if (whatsappEl && content.whatsapp) whatsappEl.textContent = content.whatsapp;
  if (emailEl && content.email) emailEl.textContent = content.email;
  if (addressEl && content.address) addressEl.textContent = content.address;
};

// Helper for escaping HTML text safely
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
