/* ==========================================================================
   SHINE COACHING INSTITUTE - Form Handling & Validation (forms.js)
   Handles Demo Booking, Admissions, and Review Submissions
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initDemoForm();
  initAdmissionForm();
  initReviewForm();
  initStarRatingSelector();
});

// Helper for phone validation (digits and optional spaces/dashes)
function isValidPhone(phone) {
  const cleaned = phone.replace(/[\s\-\+\(\)]/g, '');
  return /^\d{10,12}$/.test(cleaned);
}

// Helper to set field error
function setFieldError(inputEl, errorMsg) {
  inputEl.classList.add('is-invalid');
  let feedback = inputEl.parentElement.querySelector('.invalid-feedback');
  if (!feedback) {
    feedback = document.createElement('div');
    feedback.className = 'invalid-feedback';
    inputEl.parentElement.appendChild(feedback);
  }
  feedback.textContent = errorMsg;
}

// Helper to clear field error
function clearFieldError(inputEl) {
  inputEl.classList.remove('is-invalid');
  const feedback = inputEl.parentElement.querySelector('.invalid-feedback');
  if (feedback) feedback.textContent = '';
}

// --- BOOK DEMO CLASS FORM ---
function initDemoForm() {
  const form = document.getElementById('demoClassForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let isValid = true;

    const studentName = form.querySelector('#demoStudentName');
    const className = form.querySelector('#demoClass');
    const subject = form.querySelector('#demoSubject');
    const parentName = form.querySelector('#demoParentName');
    const studentPhone = form.querySelector('#demoStudentPhone');
    const studentWhatsapp = form.querySelector('#demoStudentWhatsapp');
    const submitBtn = form.querySelector('button[type="submit"]');

    // Reset errors
    [studentName, className, subject, parentName, studentPhone, studentWhatsapp].forEach(clearFieldError);

    if (!studentName.value.trim()) {
      setFieldError(studentName, 'Please enter student name.');
      isValid = false;
    }
    if (!className.value) {
      setFieldError(className, 'Please select a class.');
      isValid = false;
    }
    if (!subject.value) {
      setFieldError(subject, 'Please select a subject.');
      isValid = false;
    }
    if (!parentName.value.trim()) {
      setFieldError(parentName, 'Please enter parent name.');
      isValid = false;
    }
    if (!isValidPhone(studentPhone.value)) {
      setFieldError(studentPhone, 'Enter a valid 10-digit phone number.');
      isValid = false;
    }
    if (!isValidPhone(studentWhatsapp.value)) {
      setFieldError(studentWhatsapp, 'Enter a valid 10-digit WhatsApp number.');
      isValid = false;
    }

    if (!isValid) return;

    // Submit payload
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Submitting Request...';

    try {
      await window.ShineDB.addDemoClass({
        studentName: studentName.value,
        className: className.value,
        subject: subject.value,
        parentName: parentName.value,
        studentPhone: studentPhone.value,
        studentWhatsapp: studentWhatsapp.value
      });

      // Show success state
      form.reset();
      window.closeModal('demoModal');
      window.showNotification('Demo class requested successfully! Our team will contact you shortly.', 'success');
      
      // Refresh admin table if open
      if (window.renderAdminDashboard) window.renderAdminDashboard();
    } catch (err) {
      window.showNotification('Failed to submit demo request. Please try again.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  });
}

// --- GET ADMISSION FORM ---
function initAdmissionForm() {
  const form = document.getElementById('admissionForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let isValid = true;

    const studentName = form.querySelector('#admStudentName');
    const className = form.querySelector('#admClass');
    const parentName = form.querySelector('#admParentName');
    const parentWhatsapp = form.querySelector('#admParentWhatsapp');
    const parentPhone = form.querySelector('#admParentPhone');
    const checkboxes = form.querySelectorAll('input[name="admSubjects"]:checked');
    const submitBtn = form.querySelector('button[type="submit"]');

    [studentName, className, parentName, parentWhatsapp, parentPhone].forEach(clearFieldError);

    const subjectsContainer = form.querySelector('.checkbox-group');
    if (subjectsContainer) clearFieldError(subjectsContainer);

    if (!studentName.value.trim()) {
      setFieldError(studentName, 'Please enter student name.');
      isValid = false;
    }
    if (!className.value) {
      setFieldError(className, 'Please select a class.');
      isValid = false;
    }
    if (checkboxes.length === 0) {
      setFieldError(subjectsContainer, 'Please select at least one subject.');
      isValid = false;
    }
    if (!parentName.value.trim()) {
      setFieldError(parentName, 'Please enter parent name.');
      isValid = false;
    }
    if (!isValidPhone(parentWhatsapp.value)) {
      setFieldError(parentWhatsapp, 'Enter a valid 10-digit WhatsApp number.');
      isValid = false;
    }
    if (!isValidPhone(parentPhone.value)) {
      setFieldError(parentPhone, 'Enter a valid 10-digit phone number.');
      isValid = false;
    }

    if (!isValid) return;

    const selectedSubjects = Array.from(checkboxes).map(cb => cb.value);

    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Processing Application...';

    try {
      await window.ShineDB.addAdmission({
        studentName: studentName.value,
        className: className.value,
        subjects: selectedSubjects,
        parentName: parentName.value,
        parentWhatsapp: parentWhatsapp.value,
        parentPhone: parentPhone.value
      });

      form.reset();
      window.closeModal('admissionModal');
      window.showNotification('Admission application submitted successfully! Welcome to Shine Coaching Institute.', 'success');

      if (window.renderAdminDashboard) window.renderAdminDashboard();
    } catch (err) {
      window.showNotification('Failed to submit application. Please try again.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  });
}

// --- WRITE REVIEW FORM & STAR RATING ---
function initStarRatingSelector() {
  const container = document.getElementById('starRatingSelector');
  if (!container) return;

  const stars = container.querySelectorAll('.star-icon');
  const hiddenInput = document.getElementById('reviewRatingInput');

  stars.forEach((star, idx) => {
    star.addEventListener('click', () => {
      const rating = idx + 1;
      hiddenInput.value = rating;
      stars.forEach((s, i) => {
        if (i < rating) {
          s.classList.add('active');
          s.innerHTML = '★';
        } else {
          s.classList.remove('active');
          s.innerHTML = '☆';
        }
      });
    });
  });
}

function initReviewForm() {
  const form = document.getElementById('reviewForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let isValid = true;

    const authorName = form.querySelector('#reviewAuthorName');
    const ratingInput = form.querySelector('#reviewRatingInput');
    const reviewText = form.querySelector('#reviewText');
    const submitBtn = form.querySelector('button[type="submit"]');

    [authorName, reviewText].forEach(clearFieldError);

    if (!authorName.value.trim()) {
      setFieldError(authorName, 'Please enter your name.');
      isValid = false;
    }
    if (!reviewText.value.trim() || reviewText.value.trim().length < 10) {
      setFieldError(reviewText, 'Please write at least 10 characters for your review.');
      isValid = false;
    }

    if (!isValid) return;

    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Submitting Review...';

    try {
      await window.ShineDB.addReview({
        authorName: authorName.value,
        rating: ratingInput.value || 5,
        reviewText: reviewText.value
      });

      form.reset();
      // Reset stars to 5
      const stars = document.querySelectorAll('#starRatingSelector .star-icon');
      stars.forEach(s => { s.classList.add('active'); s.innerHTML = '★'; });
      ratingInput.value = 5;

      window.closeModal('reviewModal');
      window.showNotification('Thank you! Your review has been submitted for admin moderation.', 'success');
      
      if (window.renderAdminDashboard) window.renderAdminDashboard();
    } catch (err) {
      window.showNotification('Failed to submit review. Please try again.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  });
}
