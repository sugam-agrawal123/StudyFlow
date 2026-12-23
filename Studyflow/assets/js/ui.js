import {
  saveSupabaseConfigToLocalStorage,
  clearLocalSupabaseConfig,
  getActiveSupabaseConfig
} from './supabaseClient.js';

export const ICONS = {
  logo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`,
  dashboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>`,
  tasks: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
  subjects: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  notes: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  progress: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
  profile: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
  logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  alert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`
};

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const parts = String(dateStr).split('T')[0].split('-');
  if (parts.length !== 3) return dateStr;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatTime(timeStr) {
  if (!timeStr) return '';
  const [h, m] = String(timeStr).split(':');
  const hour = Number(h);
  if (Number.isNaN(hour)) return '';
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${m} ${ampm}`;
}

export function formatDateTime(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit'
  });
}

export function formatBytes(bytes) {
  const b = Number(bytes || 0);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

export function isTaskOverdue(task) {
  if (!task || task.status === 'Completed' || !task.due_date) return false;
  const today = getTodayISO();
  if (task.due_date < today) return true;
  if (task.due_date === today && task.due_time) {
    const now = new Date();
    const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;
    return task.due_time < currentHHMM;
  }
  return false;
}

export function isTaskDueToday(task) {
  return Boolean(task && task.due_date === getTodayISO());
}

export function getPriorityBadge(priority) {
  const map = {
    High: 'badge-danger',
    Medium: 'badge-warning',
    Low: 'badge-info'
  };
  return `<span class="badge ${map[priority] || 'badge-neutral'}">${escapeHtml(priority)}</span>`;
}

export function getStatusBadge(task) {
  if (task.status === 'Completed') {
    return `<span class="badge badge-success">Completed</span>`;
  }
  if (isTaskOverdue(task)) {
    return `<span class="badge badge-danger">Overdue</span>`;
  }
  if (task.status === 'In Progress') {
    return `<span class="badge badge-primary">In Progress</span>`;
  }
  return `<span class="badge badge-warning">Pending</span>`;
}

/* ============================================================================
   Theme Management
   ============================================================================ */

export function applyTheme(theme) {
  const chosen = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', chosen);
  localStorage.setItem('studyflow_theme', chosen);
  return chosen;
}

export function initTheme(preferredTheme) {
  const saved = preferredTheme || localStorage.getItem('studyflow_theme') || 'light';
  return applyTheme(saved);
}

export async function toggleTheme(supabase, userId) {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  if (supabase && userId) {
    await supabase.from('profiles').update({ theme_preference: next }).eq('user_id', userId);
  }
  return next;
}

/* ============================================================================
   Toast Notifications
   ============================================================================ */

function ensureToastContainer() {
  let container = document.getElementById('sf-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'sf-toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  return container;
}

export function showToast(message, type = 'info') {
  const container = ensureToastContainer();
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'all 200ms ease';
    setTimeout(() => toast.remove(), 220);
  }, 3600);
}

/* ============================================================================
   Confirmation Modal
   ============================================================================ */

export function confirmDialog({
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  danger = true
}) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-card modal-sm" role="dialog" aria-modal="true" aria-labelledby="sf-confirm-title">
        <div class="modal-header">
          <h3 id="sf-confirm-title">${escapeHtml(title)}</h3>
          <button type="button" class="icon-btn" data-action="cancel" aria-label="Close">${ICONS.close}</button>
        </div>
        <div class="modal-body">
          <p style="color: var(--text-secondary); font-size: 0.94rem;">${escapeHtml(message)}</p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-action="cancel">${escapeHtml(cancelText)}</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-action="confirm">${escapeHtml(confirmText)}</button>
        </div>
      </div>
    `;

    const cleanup = (result) => {
      overlay.remove();
      resolve(result);
    };

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-action="cancel"]')) {
        cleanup(false);
      } else if (e.target.closest('[data-action="confirm"]')) {
        cleanup(true);
      }
    });

    document.body.appendChild(overlay);
  });
}

/* ============================================================================
   Supabase Setup Notice (Shown when credentials are not yet configured)
   ============================================================================ */

export function renderSetupScreen(targetEl) {
  const sidebar = document.querySelector('.sidebar');
  const mainWrapper = document.querySelector('.main-wrapper');
  const topbar = document.querySelector('.topbar');
  if (sidebar) sidebar.classList.add('hidden');
  if (topbar) topbar.classList.add('hidden');
  if (mainWrapper) mainWrapper.style.marginLeft = '0';

  const { url } = getActiveSupabaseConfig();
  targetEl.innerHTML = `
    <div style="max-width: 640px; margin: 40px auto; padding: 0 16px;">
      <div class="card" style="padding: 28px;">
        <div style="display:flex; align-items:center; gap:12px; margin-bottom:14px;">
          <div class="brand-logo">${ICONS.logo}</div>
          <div>
            <h2 style="font-size:1.3rem;">Connect StudyFlow to Supabase</h2>
            <p style="color:var(--text-secondary); font-size:0.88rem;">Backend configuration required before using authentication or database features.</p>
          </div>
        </div>

        <div class="alert alert-warning" style="margin-bottom:18px;">
          <div>
            <strong>Not Connected:</strong> StudyFlow does not use fake or hardcoded data. Run <code>supabase/schema.sql</code> and <code>supabase/storage-policies.sql</code> in your Supabase project, then enter your Project URL and Publishable (anon) Key below (or edit <code>assets/js/config.js</code>).
          </div>
        </div>

        <form id="sf-setup-form" class="auth-form">
          <div class="form-group">
            <label class="form-label" for="setup-url">Supabase Project URL <span class="required">*</span></label>
            <input id="setup-url" type="url" class="form-control" placeholder="https://your-project-ref.supabase.co" value="${escapeHtml(url)}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="setup-anon">Supabase Publishable / Anon Key <span class="required">*</span></label>
            <textarea id="setup-anon" rows="3" class="form-control" placeholder="eyJhbGciOi..." required></textarea>
            <span class="form-hint">Never enter your <code>service_role</code> key in browser code.</span>
          </div>
          <div id="sf-setup-error" class="alert alert-danger hidden"></div>
          <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:4px;">
            <button type="submit" class="btn btn-primary">Save & Connect</button>
            <button type="button" id="sf-setup-clear" class="btn btn-secondary">Clear Saved Config</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const form = document.getElementById('sf-setup-form');
  const errBox = document.getElementById('sf-setup-error');
  const clearBtn = document.getElementById('sf-setup-clear');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errBox.classList.add('hidden');
    try {
      const nextUrl = document.getElementById('setup-url').value;
      const nextKey = document.getElementById('setup-anon').value;
      saveSupabaseConfigToLocalStorage(nextUrl, nextKey);
      showToast('Supabase configuration saved. Reloading...', 'success');
      setTimeout(() => window.location.reload(), 500);
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('hidden');
    }
  });

  clearBtn.addEventListener('click', () => {
    clearLocalSupabaseConfig();
    showToast('Saved browser configuration cleared.', 'info');
    setTimeout(() => window.location.reload(), 400);
  });
}

/* ============================================================================
   Shared Authenticated App Shell & In-App Notification Center
   ============================================================================ */

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', href: 'dashboard.html', icon: ICONS.dashboard },
  { id: 'tasks', label: 'My Tasks', href: 'tasks.html', icon: ICONS.tasks },
  { id: 'subjects', label: 'Subjects', href: 'subjects.html', icon: ICONS.subjects },
  { id: 'notes', label: 'Notes & Materials', href: 'notes.html', icon: ICONS.notes },
  { id: 'calendar', label: 'Calendar', href: 'calendar.html', icon: ICONS.calendar },
  { id: 'progress', label: 'My Progress', href: 'progress.html', icon: ICONS.progress },
  { id: 'profile', label: 'Profile & Settings', href: 'profile.html', icon: ICONS.profile }
];

export async function initAppShell({ activePage, pageTitle, supabase, user, profile }) {
  initTheme(profile?.theme_preference);

  const initials = (profile?.full_name || user.email || 'S')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const navHtml = NAV_ITEMS.map(
    (item) => `
      <a class="nav-link ${item.id === activePage ? 'active' : ''}" href="${item.href}">
        ${item.icon}
        <span>${item.label}</span>
      </a>
    `
  ).join('');

  const sidebar = document.getElementById('app-sidebar');
  if (sidebar) {
    sidebar.innerHTML = `
      <div class="sidebar-brand">
        <div class="brand-logo">${ICONS.logo}</div>
        <div>
          <div class="brand-title">StudyFlow</div>
          <div class="brand-tagline">Plan smart. Stay ahead.</div>
        </div>
      </div>
      <nav class="sidebar-nav" aria-label="Primary Navigation">
        <div class="nav-section-label">Workspace</div>
        ${navHtml}
      </nav>
      <div class="sidebar-footer">
        <div class="sidebar-user">
          <div class="user-avatar">${escapeHtml(initials)}</div>
          <div class="sidebar-user-meta">
            <div class="sidebar-user-name">${escapeHtml(profile?.full_name || 'Student')}</div>
            <div class="sidebar-user-sub">${escapeHtml(profile?.course ? `${profile.course} ${profile.semester ? '• Sem ' + profile.semester : ''}` : user.email)}</div>
          </div>
        </div>
        <button type="button" id="sf-logout-btn" class="btn sidebar-logout-btn">
          ${ICONS.logout}
          <span>Back to Home</span>
        </button>
      </div>
    `;
  }

  const topbar = document.getElementById('app-topbar');
  if (topbar) {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    topbar.innerHTML = `
      <div class="topbar-left">
        <button type="button" id="sf-mobile-menu-btn" class="icon-btn mobile-menu-btn" aria-label="Open navigation menu">
          ${ICONS.menu}
        </button>
        <h1 class="page-heading">${escapeHtml(pageTitle)}</h1>
      </div>
      <div class="topbar-actions">
        <button type="button" id="sf-theme-toggle" class="icon-btn" title="Toggle Light/Dark Theme" aria-label="Toggle Light/Dark Theme">
          ${isDark ? ICONS.sun : ICONS.moon}
        </button>
        <div style="position:relative;">
          <button type="button" id="sf-notif-btn" class="icon-btn" title="Notifications" aria-label="Notifications">
            ${ICONS.bell}
            <span id="sf-notif-badge" class="notif-badge hidden">0</span>
          </button>
          <div id="sf-notif-panel" class="notif-panel hidden" role="region" aria-label="Notifications">
            <div class="notif-panel-header">
              <div>
                <strong style="font-size:0.94rem;">Notifications</strong>
                <div style="font-size:0.74rem; color:var(--text-muted);">In-app reminders & alerts</div>
              </div>
              <button type="button" id="sf-mark-all-read" class="btn btn-ghost btn-sm">Mark all read</button>
            </div>
            <div id="sf-notif-list" class="notif-panel-body">
              <div class="loading-box" style="padding:24px;"><div class="spinner"></div></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // Mobile sidebar drawer toggle
  const backdrop = document.getElementById('sidebar-backdrop');
  const mobileBtn = document.getElementById('sf-mobile-menu-btn');
  const closeDrawer = () => {
    sidebar?.classList.remove('open');
    backdrop?.classList.remove('open');
  };
  mobileBtn?.addEventListener('click', () => {
    sidebar?.classList.add('open');
    backdrop?.classList.add('open');
  });
  backdrop?.addEventListener('click', closeDrawer);

  // Back to Home
  document.getElementById('sf-logout-btn')?.addEventListener('click', () => {
    window.location.href = 'index.html';
  });

  // Theme Toggle
  const themeBtn = document.getElementById('sf-theme-toggle');
  themeBtn?.addEventListener('click', async () => {
    const next = await toggleTheme(supabase, user.id);
    themeBtn.innerHTML = next === 'dark' ? ICONS.sun : ICONS.moon;
    window.dispatchEvent(new CustomEvent('studyflow:theme-changed', { detail: { theme: next } }));
  });

  // Notification Center + Active Reminder Checker
  await setupNotificationCenter(supabase, user, profile);
}

async function setupNotificationCenter(supabase, user, profile) {
  const notifBtn = document.getElementById('sf-notif-btn');
  const notifPanel = document.getElementById('sf-notif-panel');
  const notifList = document.getElementById('sf-notif-list');
  const notifBadge = document.getElementById('sf-notif-badge');
  const markAllBtn = document.getElementById('sf-mark-all-read');

  if (!notifBtn || !notifPanel) return;

  const refreshNotifications = async () => {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(25);

    if (error) return;

    const unreadCount = (data || []).filter((n) => !n.is_read).length;
    if (unreadCount > 0) {
      notifBadge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
      notifBadge.classList.remove('hidden');
    } else {
      notifBadge.classList.add('hidden');
    }

    if (!data || data.length === 0) {
      notifList.innerHTML = `
        <div class="empty-state" style="padding:28px 16px;">
          <p style="font-size:0.86rem;">No notifications yet. Task reminders and updates appear here.</p>
        </div>
      `;
      return;
    }

    notifList.innerHTML = data
      .map(
        (n) => `
        <div class="notif-item ${n.is_read ? '' : 'unread'}" data-notif-id="${escapeHtml(n.id)}">
          <div class="notif-dot"></div>
          <div style="flex:1; min-width:0;">
            <div style="font-size:0.85rem; font-weight:600; color:var(--text-primary);">${escapeHtml(n.title)}</div>
            <div style="font-size:0.8rem; color:var(--text-secondary); margin-top:2px;">${escapeHtml(n.message)}</div>
            <div style="display:flex; align-items:center; justify-content:space-between; margin-top:6px;">
              <span style="font-size:0.72rem; color:var(--text-muted);">${formatDateTime(n.created_at)}</span>
              ${
                n.is_read
                  ? ''
                  : `<button type="button" class="btn btn-ghost btn-sm sf-mark-one-read" data-id="${escapeHtml(n.id)}" style="padding:2px 7px; font-size:0.74rem;">Mark read</button>`
              }
            </div>
          </div>
        </div>
      `
      )
      .join('');
  };

  /**
   * Checks due in-app reminders while the web app is open.
   * Note: Browser JS only runs while the tab is open; closed-browser
   * reminders require server-side scheduling (e.g., Supabase Edge Functions).
   */
  const checkDueReminders = async () => {
    if (profile && profile.reminders_enabled === false) return;

    const nowIso = new Date().toISOString();
    const { data: dueReminders, error } = await supabase
      .from('reminders')
      .select('id, task_id, reminder_time, tasks(title, status, due_date)')
      .eq('user_id', user.id)
      .eq('is_sent', false)
      .lte('reminder_time', nowIso);

    if (error || !dueReminders?.length) return;

    for (const rem of dueReminders) {
      const taskTitle = rem.tasks?.title || 'Scheduled Task';
      const isDone = rem.tasks?.status === 'Completed';

      // Mark reminder sent first to prevent duplicates
      await supabase.from('reminders').update({ is_sent: true }).eq('id', rem.id);

      if (!isDone) {
        const title = `Task Reminder: ${taskTitle}`;
        const msg = `Due on ${formatDate(rem.tasks?.due_date)}. Stay on track!`;

        await supabase.from('notifications').insert({
          user_id: user.id,
          task_id: rem.task_id,
          title,
          message: msg,
          is_read: false
        });

        showToast(title, 'warning');

        if (
          profile?.browser_notifications_enabled &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification(title, { body: msg });
          } catch {
            // Ignore browser notification restrictions
          }
        }
      }
    }

    await refreshNotifications();
  };

  notifBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    notifPanel.classList.toggle('hidden');
  });

  document.addEventListener('click', (e) => {
    if (!notifPanel.contains(e.target) && !notifBtn.contains(e.target)) {
      notifPanel.classList.add('hidden');
    }
  });

  notifList.addEventListener('click', async (e) => {
    const btn = e.target.closest('.sf-mark-one-read');
    if (!btn) return;
    const id = btn.dataset.id;
    await supabase.from('notifications').update({ is_read: true }).eq('id', id).eq('user_id', user.id);
    await refreshNotifications();
  });

  markAllBtn?.addEventListener('click', async () => {
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
    await refreshNotifications();
  });

  window.addEventListener('studyflow:refresh-notifications', refreshNotifications);

  await checkDueReminders();
  await refreshNotifications();
  setInterval(checkDueReminders, 30000);
}
