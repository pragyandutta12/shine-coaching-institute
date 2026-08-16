/* ==========================================================================
   SHINE COACHING INSTITUTE - Unified Database & Auth Adapter (db.js)
   Supports Offline LocalStorage Persistence + Seamless Supabase Integration
   ========================================================================== */

const STORAGE_KEYS = {
  DEMO_CLASSES: 'shine_demo_classes_v1',
  ADMISSIONS: 'shine_admissions_v1',
  REVIEWS: 'shine_reviews_v1',
  TOPPERS: 'shine_toppers_v1',
  SITE_CONTENT: 'shine_site_content_v1',
  ADMIN_AUTH: 'shine_admin_auth_v1',
  SUPABASE_CONFIG: 'shine_supabase_config_v1'
};

// Web Crypto Helper for SHA-256 Hashing
async function hashPassword(plainText) {
  if (!plainText) return '';
  const msgBuffer = new TextEncoder().encode(plainText);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

class ShineDatabaseAdapter {
  constructor() {
    this.supabase = null;
    this.initSupabaseIfConfigured();
    this.ensureDefaults();
  }

  // Initialize Supabase client if configured in settings
  initSupabaseIfConfigured() {
    try {
      const configStr = localStorage.getItem(STORAGE_KEYS.SUPABASE_CONFIG);
      if (configStr && window.supabase) {
        const config = JSON.parse(configStr);
        if (config.url && config.key) {
          this.supabase = window.supabase.createClient(config.url, config.key);
          console.log('[ShineDB] Supabase client initialized.');
        }
      }
    } catch (err) {
      console.warn('[ShineDB] Supabase init warning:', err);
    }
  }

  // Ensure localStorage contains empty collections if uninitialized
  ensureDefaults() {
    if (!localStorage.getItem(STORAGE_KEYS.DEMO_CLASSES)) {
      localStorage.setItem(STORAGE_KEYS.DEMO_CLASSES, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.ADMISSIONS)) {
      localStorage.setItem(STORAGE_KEYS.ADMISSIONS, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.REVIEWS)) {
      localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.TOPPERS)) {
      localStorage.setItem(STORAGE_KEYS.TOPPERS, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.SITE_CONTENT)) {
      const defaultContent = {
        heroHeadline: "Building Strong Students. Creating Brighter Futures.",
        heroSubtext: "Quality education, personal attention and strong academic foundations at a value that every student can afford.",
        motivationQuote: "Every student has the potential to shine.",
        phone: "+91 98765 43210",
        whatsapp: "+91 98765 43210",
        email: "info@shinecoaching.edu",
        address: "123 Academic Enclave, Main Knowledge Road, City"
      };
      localStorage.setItem(STORAGE_KEYS.SITE_CONTENT, JSON.stringify(defaultContent));
    }
    if (!localStorage.getItem(STORAGE_KEYS.ADMIN_AUTH)) {
      // Default: IsConfigured = false, passwordHash = ''
      localStorage.setItem(STORAGE_KEYS.ADMIN_AUTH, JSON.stringify({
        isConfigured: false,
        passwordHash: ''
      }));
    }
  }

  // --- DEMO CLASSES ---
  async getDemoClasses() {
    if (this.supabase) {
      const { data, error } = await this.supabase.from('demo_classes').select('*').order('createdAt', { ascending: false });
      if (!error && data) return data;
    }
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.DEMO_CLASSES) || '[]');
  }

  async addDemoClass(payload) {
    const record = {
      id: 'demo_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      studentName: payload.studentName.trim(),
      className: payload.className.trim(),
      subject: payload.subject.trim(),
      parentName: payload.parentName.trim(),
      studentPhone: payload.studentPhone.trim(),
      studentWhatsapp: payload.studentWhatsapp.trim(),
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    if (this.supabase) {
      try {
        await this.supabase.from('demo_classes').insert([record]);
      } catch (err) {
        console.warn('Supabase sync error:', err);
      }
    }

    const current = JSON.parse(localStorage.getItem(STORAGE_KEYS.DEMO_CLASSES) || '[]');
    current.unshift(record);
    localStorage.setItem(STORAGE_KEYS.DEMO_CLASSES, JSON.stringify(current));
    return record;
  }

  async updateDemoStatus(id, newStatus) {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.DEMO_CLASSES) || '[]');
    const index = list.findIndex(item => item.id === id);
    if (index !== -1) {
      list[index].status = newStatus;
      localStorage.setItem(STORAGE_KEYS.DEMO_CLASSES, JSON.stringify(list));
    }
    if (this.supabase) {
      await this.supabase.from('demo_classes').update({ status: newStatus }).eq('id', id);
    }
  }

  async deleteDemoClass(id) {
    let list = JSON.parse(localStorage.getItem(STORAGE_KEYS.DEMO_CLASSES) || '[]');
    list = list.filter(item => item.id !== id);
    localStorage.setItem(STORAGE_KEYS.DEMO_CLASSES, JSON.stringify(list));
    if (this.supabase) {
      await this.supabase.from('demo_classes').delete().eq('id', id);
    }
  }

  // --- ADMISSIONS ---
  async getAdmissions() {
    if (this.supabase) {
      const { data, error } = await this.supabase.from('admissions').select('*').order('createdAt', { ascending: false });
      if (!error && data) return data;
    }
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMISSIONS) || '[]');
  }

  async addAdmission(payload) {
    const record = {
      id: 'adm_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      studentName: payload.studentName.trim(),
      className: payload.className.trim(),
      subjects: payload.subjects, // Array of strings e.g. ["Mathematics", "Science"]
      parentName: payload.parentName.trim(),
      parentWhatsapp: payload.parentWhatsapp.trim(),
      parentPhone: payload.parentPhone.trim(),
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    if (this.supabase) {
      try {
        await this.supabase.from('admissions').insert([record]);
      } catch (err) {
        console.warn('Supabase sync error:', err);
      }
    }

    const current = JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMISSIONS) || '[]');
    current.unshift(record);
    localStorage.setItem(STORAGE_KEYS.ADMISSIONS, JSON.stringify(current));
    return record;
  }

  async updateAdmissionStatus(id, newStatus) {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMISSIONS) || '[]');
    const index = list.findIndex(item => item.id === id);
    if (index !== -1) {
      list[index].status = newStatus;
      localStorage.setItem(STORAGE_KEYS.ADMISSIONS, JSON.stringify(list));
    }
    if (this.supabase) {
      await this.supabase.from('admissions').update({ status: newStatus }).eq('id', id);
    }
  }

  async deleteAdmission(id) {
    let list = JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMISSIONS) || '[]');
    list = list.filter(item => item.id !== id);
    localStorage.setItem(STORAGE_KEYS.ADMISSIONS, JSON.stringify(list));
    if (this.supabase) {
      await this.supabase.from('admissions').delete().eq('id', id);
    }
  }

  // --- REVIEWS ---
  async getReviews(onlyApproved = false) {
    if (this.supabase) {
      let query = this.supabase.from('reviews').select('*').order('createdAt', { ascending: false });
      if (onlyApproved) query = query.eq('status', 'approved');
      const { data, error } = await query;
      if (!error && data) return data;
    }
    const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.REVIEWS) || '[]');
    if (onlyApproved) {
      return list.filter(r => r.status === 'approved');
    }
    return list;
  }

  async addReview(payload) {
    const record = {
      id: 'rev_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      authorName: payload.authorName.trim(),
      rating: parseInt(payload.rating, 10) || 5,
      reviewText: payload.reviewText.trim(),
      status: 'pending', // Requires admin approval
      createdAt: new Date().toISOString()
    };

    if (this.supabase) {
      try {
        await this.supabase.from('reviews').insert([record]);
      } catch (err) {
        console.warn('Supabase sync error:', err);
      }
    }

    const current = JSON.parse(localStorage.getItem(STORAGE_KEYS.REVIEWS) || '[]');
    current.unshift(record);
    localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(current));
    return record;
  }

  async updateReviewStatus(id, newStatus) {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.REVIEWS) || '[]');
    const index = list.findIndex(item => item.id === id);
    if (index !== -1) {
      list[index].status = newStatus;
      localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(list));
    }
    if (this.supabase) {
      await this.supabase.from('reviews').update({ status: newStatus }).eq('id', id);
    }
  }

  async deleteReview(id) {
    let list = JSON.parse(localStorage.getItem(STORAGE_KEYS.REVIEWS) || '[]');
    list = list.filter(item => item.id !== id);
    localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(list));
    if (this.supabase) {
      await this.supabase.from('reviews').delete().eq('id', id);
    }
  }

  // --- TOPPERS / ACHIEVERS ---
  async getToppers(onlyVisible = false) {
    if (this.supabase) {
      let query = this.supabase.from('toppers').select('*').order('createdAt', { ascending: false });
      if (onlyVisible) query = query.eq('status', 'visible');
      const { data, error } = await query;
      if (!error && data) return data;
    }
    const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.TOPPERS) || '[]');
    if (onlyVisible) {
      return list.filter(t => t.status === 'visible' || !t.status);
    }
    return list;
  }

  async addTopper(payload) {
    const record = {
      id: 'top_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      studentName: payload.studentName.trim(),
      className: payload.className.trim(),
      percentage: payload.percentage.trim(),
      achievement: payload.achievement.trim(),
      reviewText: payload.reviewText ? payload.reviewText.trim() : '',
      photoUrl: payload.photoUrl ? payload.photoUrl.trim() : '',
      status: 'visible',
      createdAt: new Date().toISOString()
    };

    if (this.supabase) {
      try {
        await this.supabase.from('toppers').insert([record]);
      } catch (err) {
        console.warn('Supabase sync error:', err);
      }
    }

    const current = JSON.parse(localStorage.getItem(STORAGE_KEYS.TOPPERS) || '[]');
    current.unshift(record);
    localStorage.setItem(STORAGE_KEYS.TOPPERS, JSON.stringify(current));
    return record;
  }

  async updateTopper(id, payload) {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.TOPPERS) || '[]');
    const index = list.findIndex(item => item.id === id);
    if (index !== -1) {
      list[index] = { ...list[index], ...payload };
      localStorage.setItem(STORAGE_KEYS.TOPPERS, JSON.stringify(list));
    }
    if (this.supabase) {
      await this.supabase.from('toppers').update(payload).eq('id', id);
    }
  }

  async deleteTopper(id) {
    let list = JSON.parse(localStorage.getItem(STORAGE_KEYS.TOPPERS) || '[]');
    list = list.filter(item => item.id !== id);
    localStorage.setItem(STORAGE_KEYS.TOPPERS, JSON.stringify(list));
    if (this.supabase) {
      await this.supabase.from('toppers').delete().eq('id', id);
    }
  }

  // --- SITE CONTENT ---
  async getSiteContent() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.SITE_CONTENT));
  }

  async updateSiteContent(newContent) {
    const current = await this.getSiteContent();
    const updated = { ...current, ...newContent };
    localStorage.setItem(STORAGE_KEYS.SITE_CONTENT, JSON.stringify(updated));
    return updated;
  }

  // --- ADMIN AUTH & PASSWORD SECURITY ---
  async getAdminAuth() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMIN_AUTH));
  }

  async setAdminPassword(newPassword) {
    const hash = await hashPassword(newPassword);
    const authObj = {
      isConfigured: true,
      passwordHash: hash,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEYS.ADMIN_AUTH, JSON.stringify(authObj));
    return true;
  }

  async verifyAdminPassword(inputPassword) {
    const authObj = await this.getAdminAuth();
    if (!authObj.isConfigured) {
      // First-time setup allows initial entry
      return { success: true, needsSetup: true };
    }
    const inputHash = await hashPassword(inputPassword);
    const isMatch = (inputHash === authObj.passwordHash);
    return { success: isMatch, needsSetup: false };
  }

  saveSupabaseConfig(url, key) {
    localStorage.setItem(STORAGE_KEYS.SUPABASE_CONFIG, JSON.stringify({ url, key }));
    this.initSupabaseIfConfigured();
  }
}

// Export singleton instance globally
window.ShineDB = new ShineDatabaseAdapter();
