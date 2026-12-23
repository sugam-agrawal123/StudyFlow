import { requireAuth, logActivity } from './supabaseClient.js';
import {
  ICONS,
  initAppShell,
  renderSetupScreen,
  escapeHtml,
  applyTheme,
  formatDate,
  showToast,
  confirmDialog
} from './ui.js';

let ctx = null;

async function initProfilePage() {
  const root = document.getElementById('page-root');
  const auth = await requireAuth();
  if (!auth) return;

  if (!auth.configured) {
    renderSetupScreen(root);
    return;
  }

  ctx = { ...auth, root };
  await initAppShell({
    activePage: 'profile',
    pageTitle: 'Profile & Settings',
    supabase: ctx.supabase,
    user: ctx.user,
    profile: ctx.profile
  });

  renderProfilePage();
}

function renderProfilePage() {
  const { root, user, profile } = ctx;
  const currentTheme = profile?.theme_preference || document.documentElement.getAttribute('data-theme') || 'light';
  const browserPerm = 'Notification' in window ? Notification.permission : 'unsupported';

  root.innerHTML = `
    <section class="page-hero">
      <div>
        <h2 class="page-hero-title">Profile &amp; Settings</h2>
        <p class="page-hero-sub">Manage your academic details, appearance, notification preferences, and account security.</p>
      </div>
      <div class="page-hero-actions">
        <button type="button" id="profile-logout-btn" class="btn btn-danger-outline">
          ${ICONS.logout}
          <span>Logout</span>
        </button>
      </div>
    </section>

    <div class="grid-2">
      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Student Profile</h3>
            <p class="card-subtitle">Member since ${formatDate(profile?.created_at)}</p>
          </div>
        </div>
        <form id="profile-form" class="auth-form" novalidate>
          <div class="form-group">
            <label class="form-label" for="prof-name">Full Name <span class="required">*</span></label>
            <input id="prof-name" type="text" class="form-control" value="${escapeHtml(profile?.full_name || '')}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="prof-email">Email Address</label>
            <input id="prof-email" type="email" class="form-control" value="${escapeHtml(profile?.email || user.email || '')}" />
            <span class="form-hint">Saved locally in your browser.</span>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="prof-college">College Name</label>
              <input id="prof-college" type="text" class="form-control" value="${escapeHtml(profile?.college || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="prof-course">Course</label>
              <input id="prof-course" type="text" class="form-control" value="${escapeHtml(profile?.course || '')}" placeholder="e.g., B.Tech" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="prof-branch">Branch</label>
              <input id="prof-branch" type="text" class="form-control" value="${escapeHtml(profile?.branch || '')}" placeholder="e.g., CSE" />
            </div>
            <div class="form-group">
              <label class="form-label" for="prof-semester">Semester</label>
              <select id="prof-semester" class="form-select">
                <option value="">Select Semester</option>
                ${['1', '2', '3', '4', '5', '6', '7', '8']
                  .map(
                    (s) =>
                      `<option value="${s}" ${String(profile?.semester || '') === s ? 'selected' : ''}>Semester ${s}</option>`
                  )
                  .join('')}
              </select>
            </div>
          </div>

          <button type="submit" id="prof-save-btn" class="btn btn-primary" style="align-self:flex-start;">Save Profile Changes</button>
        </form>
      </section>

      <div style="display:flex; flex-direction:column; gap:20px;">
        <section class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Appearance &amp; Reminder Preferences</h3>
              <p class="card-subtitle">Customize theme and notification behavior</p>
            </div>
          </div>
          <form id="prefs-form" class="auth-form">
            <div class="form-group">
              <label class="form-label" for="pref-theme">Theme Mode</label>
              <select id="pref-theme" class="form-select">
                <option value="light" ${currentTheme === 'light' ? 'selected' : ''}>Light Theme</option>
                <option value="dark" ${currentTheme === 'dark' ? 'selected' : ''}>Dark Theme</option>
              </select>
            </div>

            <label class="checkbox-row">
              <input id="pref-reminders" type="checkbox" ${profile?.reminders_enabled !== false ? 'checked' : ''} />
              <span>Enable in-app task reminder alerts</span>
            </label>

            <label class="checkbox-row">
              <input id="pref-browser-notif" type="checkbox" ${profile?.browser_notifications_enabled ? 'checked' : ''} />
              <span>Enable browser popup notifications (Permission: <strong>${escapeHtml(browserPerm)}</strong>)</span>
            </label>

            <div class="form-group">
              <label class="form-label" for="pref-lead-mins">Default Reminder Lead Time</label>
              <select id="pref-lead-mins" class="form-select">
                ${[
                  { v: 15, l: '15 minutes before' },
                  { v: 30, l: '30 minutes before' },
                  { v: 60, l: '1 hour before' },
                  { v: 1440, l: '1 day before' }
                ]
                  .map(
                    (o) =>
                      `<option value="${o.v}" ${Number(profile?.default_reminder_minutes ?? 60) === o.v ? 'selected' : ''}>${o.l}</option>`
                  )
                  .join('')}
              </select>
            </div>

            <div class="alert alert-info" style="font-size:0.82rem;">
              In-app and browser notifications check due reminders while StudyFlow is open. Closed-browser reminders require server-side scheduling (such as a Supabase Edge Function).
            </div>

            <button type="submit" id="prefs-save-btn" class="btn btn-primary" style="align-self:flex-start;">Save Preferences</button>
          </form>
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Local Storage &amp; Reset</h3>
              <p class="card-subtitle">All tasks, subjects, notes, and settings are stored locally in your browser</p>
            </div>
          </div>
          <div style="display:flex; flex-direction:column; gap:12px;">
            <p style="font-size:0.88rem; color:var(--text-secondary);">
              StudyFlow is running in offline LocalStorage mode with no external database or login required.
            </p>
            <div>
              <button type="button" id="sec-reset-local-btn" class="btn btn-danger-outline">Reset All Local Data</button>
            </div>
          </div>
        </section>
      </div>
    </div>
  `;

  // Save Profile
  document.getElementById('profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fullName = document.getElementById('prof-name').value.trim();
    if (!fullName) {
      showToast('Full name is required.', 'error');
      return;
    }

    const btn = document.getElementById('prof-save-btn');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    const updates = {
      full_name: fullName,
      email: document.getElementById('prof-email').value.trim(),
      college: document.getElementById('prof-college').value.trim(),
      course: document.getElementById('prof-course').value.trim(),
      branch: document.getElementById('prof-branch').value.trim(),
      semester: document.getElementById('prof-semester').value
    };

    const { data, error } = await ctx.supabase
      .from('profiles')
      .update(updates)
      .eq('user_id', user.id)
      .select()
      .single();

    btn.disabled = false;
    btn.textContent = 'Save Profile Changes';

    if (error) {
      showToast(error.message, 'error');
      return;
    }

    ctx.profile = data;
    await logActivity(ctx.supabase, user.id, null, 'Updated student profile details');
    showToast('Profile updated!', 'success');
    await initAppShell({
      activePage: 'profile',
      pageTitle: 'Profile & Settings',
      supabase: ctx.supabase,
      user: ctx.user,
      profile: ctx.profile
    });
  });

  // Save Preferences
  document.getElementById('prefs-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const theme = document.getElementById('pref-theme').value;
    const remindersEnabled = document.getElementById('pref-reminders').checked;
    let browserNotif = document.getElementById('pref-browser-notif').checked;
    const leadMinutes = Number(document.getElementById('pref-lead-mins').value || 60);

    if (browserNotif && 'Notification' in window && Notification.permission === 'default') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        browserNotif = false;
        document.getElementById('pref-browser-notif').checked = false;
        showToast('Browser notification permission was not granted.', 'warning');
      }
    }

    const btn = document.getElementById('prefs-save-btn');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    const { data, error } = await ctx.supabase
      .from('profiles')
      .update({
        theme_preference: theme,
        reminders_enabled: remindersEnabled,
        browser_notifications_enabled: browserNotif,
        default_reminder_minutes: leadMinutes
      })
      .eq('user_id', user.id)
      .select()
      .single();

    btn.disabled = false;
    btn.textContent = 'Save Preferences';

    if (error) {
      showToast(error.message, 'error');
      return;
    }

    ctx.profile = data;
    applyTheme(theme);
    showToast('Preferences saved!', 'success');
    renderProfilePage();
  });

  // Reset All Local Data
  document.getElementById('sec-reset-local-btn').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Reset All Local Data?',
      message: 'This will permanently delete all locally stored tasks, subjects, notes, notifications, and profile settings.',
      confirmText: 'Reset Everything',
      danger: true
    });
    if (!ok) return;

    Object.keys(localStorage)
      .filter((k) => k.startsWith('studyflow_'))
      .forEach((k) => localStorage.removeItem(k));

    showToast('All local data cleared. Reloading...', 'info');
    setTimeout(() => window.location.replace('dashboard.html'), 500);
  });

  // Back to Home
  document.getElementById('profile-logout-btn').addEventListener('click', () => {
    window.location.href = 'index.html';
  });
}

initProfilePage();
