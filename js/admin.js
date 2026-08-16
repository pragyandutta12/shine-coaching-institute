/* ==========================================================================
   SHINE COACHING INSTITUTE - Admin Panel & Management (admin.js)
   Handles Login, Password Setup/Change, Tables, Approvals, Toppers & Content
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initAdminLogin();
  initAdminNav();
  initChangePasswordForm();
  initTopperForm();
  initSiteContentForm();
});

// Admin Session State
function isAdminLoggedIn() {
  return sessionStorage.getItem('shine_admin_session') === 'active';
}

function setAdminSession(active = true) {
  if (active) sessionStorage.setItem('shine_admin_session', 'active');
  else sessionStorage.removeItem('shine_admin_session');
}

// --- ADMIN LOGIN & FIRST-TIME SETUP ---
async function initAdminLogin() {
  const loginForm = document.getElementById('adminLoginForm');
  const setupBox = document.getElementById('adminSetupBox');
  const loginBox = document.getElementById('adminLoginBox');

  if (!loginForm) return;

  // Check if first-time password setup is required
  const authState = await window.ShineDB.getAdminAuth();
  if (!authState.isConfigured) {
    if (setupBox) setupBox.style.display = 'block';
    if (loginBox) loginBox.style.display = 'none';
  } else {
    if (setupBox) setupBox.style.display = 'none';
    if (loginBox) loginBox.style.display = 'block';
  }

  // Handle Login Submission
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pwdInput = document.getElementById('adminPasswordInput');
    const feedback = document.getElementById('loginFeedback');
    const pwd = pwdInput.value;

    feedback.textContent = '';
    const res = await window.ShineDB.verifyAdminPassword(pwd);

    if (res.success) {
      setAdminSession(true);
      pwdInput.value = '';
      window.closeModal('adminLoginModal');
      window.openModal('adminDashboardModal');
      renderAdminDashboard();
    } else {
      feedback.textContent = 'Incorrect admin password. Please try again.';
    }
  });

  // Handle First-Time Setup Submission
  const setupForm = document.getElementById('adminSetupForm');
  if (setupForm) {
    setupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const newPwd = document.getElementById('setupPasswordInput').value;
      const confirmPwd = document.getElementById('setupConfirmPasswordInput').value;
      const feedback = document.getElementById('setupFeedback');

      if (!newPwd || newPwd.length < 4) {
        feedback.textContent = 'Password must be at least 4 characters long.';
        return;
      }
      if (newPwd !== confirmPwd) {
        feedback.textContent = 'Passwords do not match.';
        return;
      }

      await window.ShineDB.setAdminPassword(newPwd);
      setAdminSession(true);
      window.closeModal('adminLoginModal');
      window.openModal('adminDashboardModal');
      renderAdminDashboard();
      window.showNotification('Admin password configured successfully!', 'success');
    });
  }
}

// Open Admin Modal / Login Check
window.openAdminPortal = async function() {
  if (isAdminLoggedIn()) {
    window.openModal('adminDashboardModal');
    renderAdminDashboard();
  } else {
    // Re-check auth state
    const authState = await window.ShineDB.getAdminAuth();
    const setupBox = document.getElementById('adminSetupBox');
    const loginBox = document.getElementById('adminLoginBox');
    if (!authState.isConfigured) {
      if (setupBox) setupBox.style.display = 'block';
      if (loginBox) loginBox.style.display = 'none';
    } else {
      if (setupBox) setupBox.style.display = 'none';
      if (loginBox) loginBox.style.display = 'block';
    }
    window.openModal('adminLoginModal');
  }
};

window.logoutAdmin = function() {
  setAdminSession(false);
  window.closeModal('adminDashboardModal');
  window.showNotification('Admin logged out safely.', 'info');
};

// --- ADMIN DASHBOARD TABS & RENDERING ---
function initAdminNav() {
  const navItems = document.querySelectorAll('.admin-nav-item');
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const tabTarget = item.getAttribute('data-tab');
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');

      document.querySelectorAll('.admin-tab-content').forEach(c => c.style.display = 'none');
      const targetEl = document.getElementById('tab-' + tabTarget);
      if (targetEl) targetEl.style.display = 'block';
    });
  });
}

// Main Render Function for Dashboard
window.renderAdminDashboard = async function() {
  await renderOverviewStats();
  await renderDemoTable();
  await renderAdmissionsTable();
  await renderReviewsTable();
  await renderToppersTable();
  await populateContentForm();
};

// 1. OVERVIEW STATS
async function renderOverviewStats() {
  const demos = await window.ShineDB.getDemoClasses();
  const adms = await window.ShineDB.getAdmissions();
  const reviews = await window.ShineDB.getReviews();
  const toppers = await window.ShineDB.getToppers();

  document.getElementById('statDemoCount').textContent = demos.length;
  document.getElementById('statAdmCount').textContent = adms.length;
  document.getElementById('statReviewCount').textContent = reviews.length;
  document.getElementById('statTopperCount').textContent = toppers.length;
}

// 2. DEMO CLASSES TABLE
async function renderDemoTable() {
  const tbody = document.getElementById('demoTableBody');
  if (!tbody) return;
  const list = await window.ShineDB.getDemoClasses();

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 2rem; color: var(--text-muted);">No demo class requests submitted yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(item => `
    <tr>
      <td><strong>${escapeHtml(item.studentName)}</strong></td>
      <td>${escapeHtml(item.className)}</td>
      <td>${escapeHtml(item.subject)}</td>
      <td>${escapeHtml(item.parentName)}</td>
      <td>${escapeHtml(item.studentPhone)} / ${escapeHtml(item.studentWhatsapp)}</td>
      <td><span class="badge ${item.status === 'contacted' ? 'badge-contacted' : 'badge-pending'}">${item.status}</span></td>
      <td>
        <button class="action-btn action-btn-view" onclick="toggleDemoStatus('${item.id}', '${item.status === 'contacted' ? 'pending' : 'contacted'}')">
          ${item.status === 'contacted' ? 'Mark Pending' : 'Mark Contacted'}
        </button>
        <button class="action-btn action-btn-danger" onclick="deleteDemo('${item.id}')">Delete</button>
      </td>
    </tr>
  `).join('');
}

window.toggleDemoStatus = async function(id, newStatus) {
  await window.ShineDB.updateDemoStatus(id, newStatus);
  renderAdminDashboard();
};

window.deleteDemo = async function(id) {
  if (confirm('Are you sure you want to delete this demo class request?')) {
    await window.ShineDB.deleteDemoClass(id);
    renderAdminDashboard();
  }
};

// 3. ADMISSIONS TABLE
async function renderAdmissionsTable() {
  const tbody = document.getElementById('admissionsTableBody');
  if (!tbody) return;
  const list = await window.ShineDB.getAdmissions();

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 2rem; color: var(--text-muted);">No admission applications submitted yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(item => `
    <tr>
      <td><strong>${escapeHtml(item.studentName)}</strong></td>
      <td>${escapeHtml(item.className)}</td>
      <td>${(item.subjects || []).map(s => `<span class="badge badge-approved" style="margin-right:2px;">${escapeHtml(s)}</span>`).join('')}</td>
      <td>${escapeHtml(item.parentName)}</td>
      <td>${escapeHtml(item.parentPhone)}</td>
      <td><span class="badge ${item.status === 'contacted' ? 'badge-contacted' : 'badge-pending'}">${item.status}</span></td>
      <td>
        <button class="action-btn action-btn-view" onclick="toggleAdmissionStatus('${item.id}', '${item.status === 'contacted' ? 'pending' : 'contacted'}')">
          ${item.status === 'contacted' ? 'Mark Pending' : 'Mark Contacted'}
        </button>
        <button class="action-btn action-btn-danger" onclick="deleteAdmissionRecord('${item.id}')">Delete</button>
      </td>
    </tr>
  `).join('');
}

window.toggleAdmissionStatus = async function(id, newStatus) {
  await window.ShineDB.updateAdmissionStatus(id, newStatus);
  renderAdminDashboard();
};

window.deleteAdmissionRecord = async function(id) {
  if (confirm('Are you sure you want to delete this admission application?')) {
    await window.ShineDB.deleteAdmission(id);
    renderAdminDashboard();
  }
};

// 4. REVIEWS MODERATION TABLE
async function renderReviewsTable() {
  const tbody = document.getElementById('reviewsTableBody');
  if (!tbody) return;
  const list = await window.ShineDB.getReviews();

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 2rem; color: var(--text-muted);">No student reviews submitted yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(item => `
    <tr>
      <td><strong>${escapeHtml(item.authorName)}</strong></td>
      <td><span style="color:var(--star-color);">★</span> ${item.rating}/5</td>
      <td style="max-width:300px;">"${escapeHtml(item.reviewText)}"</td>
      <td><span class="badge ${item.status === 'approved' ? 'badge-approved' : (item.status === 'hidden' ? 'badge-hidden' : 'badge-pending')}">${item.status}</span></td>
      <td>
        ${item.status !== 'approved' ? `<button class="action-btn action-btn-view" onclick="updateReview('${item.id}', 'approved')">Approve</button>` : ''}
        ${item.status !== 'hidden' ? `<button class="action-btn action-btn-view" onclick="updateReview('${item.id}', 'hidden')">Hide</button>` : ''}
        <button class="action-btn action-btn-danger" onclick="removeReview('${item.id}')">Delete</button>
      </td>
    </tr>
  `).join('');
}

window.updateReview = async function(id, status) {
  await window.ShineDB.updateReviewStatus(id, status);
  renderAdminDashboard();
  if (window.renderPublicReviews) window.renderPublicReviews();
};

window.removeReview = async function(id) {
  if (confirm('Delete this review permanently?')) {
    await window.ShineDB.deleteReview(id);
    renderAdminDashboard();
    if (window.renderPublicReviews) window.renderPublicReviews();
  }
};

// 5. TOPPERS / ACHIEVERS MANAGEMENT
function initTopperForm() {
  const form = document.getElementById('addTopperForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const studentName = document.getElementById('topStudentName').value;
    const className = document.getElementById('topClass').value;
    const percentage = document.getElementById('topPercentage').value;
    const achievement = document.getElementById('topAchievement').value;
    const reviewText = document.getElementById('topReview').value;
    const photoUrl = document.getElementById('topPhotoUrl').value;

    if (!studentName || !className || !percentage) {
      alert('Please fill out student name, class, and percentage.');
      return;
    }

    await window.ShineDB.addTopper({
      studentName, className, percentage, achievement, reviewText, photoUrl
    });

    form.reset();
    renderAdminDashboard();
    if (window.renderPublicToppers) window.renderPublicToppers();
    window.showNotification('Achiever student added successfully!', 'success');
  });
}

async function renderToppersTable() {
  const tbody = document.getElementById('toppersTableBody');
  if (!tbody) return;
  const list = await window.ShineDB.getToppers();

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 2rem; color: var(--text-muted);">No achievers added yet. Use the form above to add student toppers.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(item => `
    <tr>
      <td><strong>${escapeHtml(item.studentName)}</strong></td>
      <td>${escapeHtml(item.className)}</td>
      <td><span class="badge badge-approved">${escapeHtml(item.percentage)}</span></td>
      <td>${escapeHtml(item.achievement || 'Academic Excellence')}</td>
      <td><span class="badge ${item.status === 'hidden' ? 'badge-hidden' : 'badge-approved'}">${item.status || 'visible'}</span></td>
      <td>
        <button class="action-btn action-btn-view" onclick="toggleTopperVisibility('${item.id}', '${item.status === 'hidden' ? 'visible' : 'hidden'}')">
          ${item.status === 'hidden' ? 'Show' : 'Hide'}
        </button>
        <button class="action-btn action-btn-danger" onclick="removeTopperRecord('${item.id}')">Delete</button>
      </td>
    </tr>
  `).join('');
}

window.toggleTopperVisibility = async function(id, newStatus) {
  await window.ShineDB.updateTopper(id, { status: newStatus });
  renderAdminDashboard();
  if (window.renderPublicToppers) window.renderPublicToppers();
};

window.removeTopperRecord = async function(id) {
  if (confirm('Delete this achiever record?')) {
    await window.ShineDB.deleteTopper(id);
    renderAdminDashboard();
    if (window.renderPublicToppers) window.renderPublicToppers();
  }
};

// 6. WEBSITE CONTENT MANAGEMENT
async function populateContentForm() {
  const content = await window.ShineDB.getSiteContent();
  if (!content) return;

  const headlineInput = document.getElementById('editHeroHeadline');
  const subtextInput = document.getElementById('editHeroSubtext');
  const quoteInput = document.getElementById('editMotivationQuote');
  const phoneInput = document.getElementById('editPhone');
  const whatsappInput = document.getElementById('editWhatsapp');
  const emailInput = document.getElementById('editEmail');
  const addressInput = document.getElementById('editAddress');

  if (headlineInput) headlineInput.value = content.heroHeadline || '';
  if (subtextInput) subtextInput.value = content.heroSubtext || '';
  if (quoteInput) quoteInput.value = content.motivationQuote || '';
  if (phoneInput) phoneInput.value = content.phone || '';
  if (whatsappInput) whatsappInput.value = content.whatsapp || '';
  if (emailInput) emailInput.value = content.email || '';
  if (addressInput) addressInput.value = content.address || '';
}

function initSiteContentForm() {
  const form = document.getElementById('siteContentForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const updated = {
      heroHeadline: document.getElementById('editHeroHeadline').value,
      heroSubtext: document.getElementById('editHeroSubtext').value,
      motivationQuote: document.getElementById('editMotivationQuote').value,
      phone: document.getElementById('editPhone').value,
      whatsapp: document.getElementById('editWhatsapp').value,
      email: document.getElementById('editEmail').value,
      address: document.getElementById('editAddress').value
    };

    await window.ShineDB.updateSiteContent(updated);
    if (window.renderSiteContent) window.renderSiteContent();
    window.showNotification('Website content updated live!', 'success');
  });
}

// 7. CHANGE PASSWORD
function initChangePasswordForm() {
  const form = document.getElementById('changePasswordForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const newPwd = document.getElementById('changeNewPwd').value;
    const confirmPwd = document.getElementById('changeConfirmPwd').value;
    const feedback = document.getElementById('changePwdFeedback');

    if (!newPwd || newPwd.length < 4) {
      feedback.textContent = 'Password must be at least 4 characters long.';
      return;
    }
    if (newPwd !== confirmPwd) {
      feedback.textContent = 'New passwords do not match.';
      return;
    }

    await window.ShineDB.setAdminPassword(newPwd);
    form.reset();
    feedback.textContent = '';
    window.showNotification('Admin password changed successfully!', 'success');
  });
}

// Helper to escape HTML strings safely
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
