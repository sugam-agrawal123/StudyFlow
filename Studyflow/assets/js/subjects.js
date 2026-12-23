import { requireAuth, logActivity } from './supabaseClient.js';
import {
  ICONS,
  initAppShell,
  renderSetupScreen,
  escapeHtml,
  formatDate,
  getPriorityBadge,
  getStatusBadge,
  showToast,
  confirmDialog
} from './ui.js';
import { SUBJECT_COLORS } from './config.js';

let ctx = null;
let subjectsList = [];
let tasksList = [];
let notesList = [];

async function initSubjectsPage() {
  const root = document.getElementById('page-root');
  const auth = await requireAuth();
  if (!auth) return;

  if (!auth.configured) {
    renderSetupScreen(root);
    return;
  }

  ctx = { ...auth, root };
  await initAppShell({
    activePage: 'subjects',
    pageTitle: 'Subjects',
    supabase: ctx.supabase,
    user: ctx.user,
    profile: ctx.profile
  });

  await loadAndRender();
}

async function loadAndRender() {
  const { supabase, user, root } = ctx;
  try {
    const [subjRes, tasksRes, notesRes] = await Promise.all([
      supabase.from('subjects').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('tasks').select('*').eq('user_id', user.id).order('due_date', { ascending: true }),
      supabase.from('notes').select('id, subject_id, title').eq('user_id', user.id)
    ]);

    if (subjRes.error) throw subjRes.error;
    if (tasksRes.error) throw tasksRes.error;

    subjectsList = subjRes.data || [];
    tasksList = tasksRes.data || [];
    notesList = notesRes.data || [];

    renderSubjectsPage();
  } catch (err) {
    root.innerHTML = `<div class="alert alert-danger">Failed to load subjects: ${escapeHtml(err.message)}</div>`;
  }
}

function renderSubjectsPage() {
  const { root } = ctx;

  root.innerHTML = `
    <section class="page-hero">
      <div>
        <h2 class="page-hero-title">My Subjects</h2>
        <p class="page-hero-sub">Organize your semester courses, view subject-wise completion, and track linked materials.</p>
      </div>
      <div class="page-hero-actions">
        <button type="button" id="add-subject-btn" class="btn btn-primary">
          ${ICONS.plus}
          <span>Add Subject</span>
        </button>
      </div>
    </section>

    <div id="subjects-grid"></div>
  `;

  document.getElementById('add-subject-btn').addEventListener('click', () => openSubjectModal(null));

  const grid = document.getElementById('subjects-grid');
  if (!subjectsList.length) {
    grid.innerHTML = `
      <div class="card">
        <div class="empty-state">
          <div class="empty-state-icon">${ICONS.subjects}</div>
          <h4>No subjects added yet</h4>
          <p>Create your first subject (like Data Structures or DBMS) to group your assignments and notes.</p>
          <button type="button" id="empty-add-subj" class="btn btn-primary btn-sm">Add First Subject</button>
        </div>
      </div>
    `;
    document.getElementById('empty-add-subj')?.addEventListener('click', () => openSubjectModal(null));
    return;
  }

  grid.className = 'grid-3';
  grid.innerHTML = subjectsList
    .map((s) => {
      const subjTasks = tasksList.filter((t) => t.subject_id === s.id);
      const completed = subjTasks.filter((t) => t.status === 'Completed').length;
      const total = subjTasks.length;
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      const subjNotesCount = notesList.filter((n) => n.subject_id === s.id).length;

      return `
        <article class="card subject-card">
          <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:10px;">
            <div style="min-width:0;">
              <span class="subject-pill" style="margin-bottom:8px;">
                <span class="subject-dot" style="background:${escapeHtml(s.color || '#6257D9')};"></span>
                ${escapeHtml(s.subject_code)}
              </span>
              <h3 style="font-size:1.08rem; font-weight:700;">${escapeHtml(s.subject_name)}</h3>
              <div style="font-size:0.78rem; color:var(--text-muted); margin-top:4px;">Added ${formatDate(s.created_at)}</div>
            </div>
            <div style="display:flex; gap:6px;">
              <button type="button" class="icon-btn" data-edit-subj="${escapeHtml(s.id)}" title="Edit subject">${ICONS.edit}</button>
              <button type="button" class="icon-btn" data-del-subj="${escapeHtml(s.id)}" title="Delete subject" style="color:var(--danger);">${ICONS.trash}</button>
            </div>
          </div>

          <div>
            <div style="display:flex; justify-content:space-between; font-size:0.82rem; margin-bottom:6px;">
              <span style="color:var(--text-secondary);">${completed} of ${total} task${total === 1 ? '' : 's'} completed</span>
              <strong style="color:var(--primary);">${pct}%</strong>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${pct === 100 && total > 0 ? 'success' : ''}" style="width:${pct}%; background-color:${escapeHtml(s.color || '#6257D9')};"></div>
            </div>
          </div>

          <div style="display:flex; align-items:center; justify-content:space-between; padding-top:10px; border-top:1px solid var(--border); font-size:0.82rem; color:var(--text-secondary);">
            <span>${subjNotesCount} material${subjNotesCount === 1 ? '' : 's'}</span>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-secondary btn-sm" data-view-subj="${escapeHtml(s.id)}">View Details</button>
              <a href="tasks.html?subject_id=${encodeURIComponent(s.id)}" class="btn btn-ghost btn-sm">Tasks</a>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-edit-subj]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const s = subjectsList.find((item) => item.id === btn.dataset.editSubj);
      if (s) openSubjectModal(s);
    });
  });

  grid.querySelectorAll('[data-del-subj]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const s = subjectsList.find((item) => item.id === btn.dataset.delSubj);
      if (s) deleteSubject(s);
    });
  });

  grid.querySelectorAll('[data-view-subj]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const s = subjectsList.find((item) => item.id === btn.dataset.viewSubj);
      if (s) openSubjectDetailsModal(s);
    });
  });
}

function openSubjectModal(existing) {
  const isEdit = Boolean(existing);
  const selectedColor = existing?.color || SUBJECT_COLORS[0];

  const colorChoices = SUBJECT_COLORS.map(
    (c) => `
      <label style="cursor:pointer; display:inline-flex; align-items:center;">
        <input type="radio" name="color" value="${c}" ${c === selectedColor ? 'checked' : ''} class="sr-only" />
        <span class="color-swatch" style="width:28px; height:28px; border-radius:50%; background:${c}; display:inline-block; border:2px solid var(--bg-surface); outline:2px solid ${c === selectedColor ? c : 'transparent'};"></span>
      </label>
    `
  ).join('');

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-card modal-sm" role="dialog" aria-modal="true">
      <div class="modal-header">
        <h3>${isEdit ? 'Edit Subject' : 'Add Subject'}</h3>
        <button type="button" class="icon-btn" data-close>${ICONS.close}</button>
      </div>
      <form id="subject-modal-form" novalidate>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Subject Name <span class="required">*</span></label>
            <input name="subject_name" type="text" class="form-control" value="${escapeHtml(existing?.subject_name || '')}" placeholder="e.g., Database Management Systems" required />
          </div>
          <div class="form-group">
            <label class="form-label">Subject Code <span class="required">*</span></label>
            <input name="subject_code" type="text" class="form-control" value="${escapeHtml(existing?.subject_code || '')}" placeholder="e.g., CS402" required />
          </div>
          <div class="form-group">
            <label class="form-label">Color Tag</label>
            <div style="display:flex; gap:10px; flex-wrap:wrap;">${colorChoices}</div>
          </div>
          <div id="subj-modal-err" class="alert alert-danger hidden"></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary" id="subj-save-btn">${isEdit ? 'Save Changes' : 'Add Subject'}</button>
        </div>
      </form>
    </div>
  `;

  overlay.querySelectorAll('input[name="color"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      overlay.querySelectorAll('.color-swatch').forEach((sw) => (sw.style.outlineColor = 'transparent'));
      radio.nextElementSibling.style.outlineColor = radio.value;
    });
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.closest('[data-close]')) overlay.remove();
  });

  overlay.querySelector('#subject-modal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = overlay.querySelector('#subj-modal-err');
    errBox.classList.add('hidden');

    const fd = new FormData(e.target);
    const subjectName = String(fd.get('subject_name') || '').trim();
    const subjectCode = String(fd.get('subject_code') || '').trim().toUpperCase();
    const color = String(fd.get('color') || '#6257D9');

    if (!subjectName || !subjectCode) {
      errBox.textContent = 'Please provide both Subject Name and Subject Code.';
      errBox.classList.remove('hidden');
      return;
    }

    const btn = overlay.querySelector('#subj-save-btn');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
      if (isEdit) {
        const { error } = await ctx.supabase
          .from('subjects')
          .update({ subject_name: subjectName, subject_code: subjectCode, color })
          .eq('id', existing.id)
          .eq('user_id', ctx.user.id);
        if (error) throw error;
        await logActivity(ctx.supabase, ctx.user.id, null, `Updated subject ${subjectCode} (${subjectName})`);
      } else {
        const { error } = await ctx.supabase
          .from('subjects')
          .insert({ user_id: ctx.user.id, subject_name: subjectName, subject_code: subjectCode, color });
        if (error) throw error;
        await logActivity(ctx.supabase, ctx.user.id, null, `Added subject ${subjectCode} (${subjectName})`);
      }

      showToast(isEdit ? 'Subject updated!' : 'Subject added!', 'success');
      overlay.remove();
      await loadAndRender();
    } catch (err) {
      errBox.textContent = err.message || 'Could not save subject.';
      errBox.classList.remove('hidden');
      btn.disabled = false;
      btn.textContent = isEdit ? 'Save Changes' : 'Add Subject';
    }
  });

  document.body.appendChild(overlay);
}

function openSubjectDetailsModal(subject) {
  const subjTasks = tasksList.filter((t) => t.subject_id === subject.id);
  const subjNotes = notesList.filter((n) => n.subject_id === subject.id);

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true">
      <div class="modal-header">
        <div>
          <span class="subject-pill" style="margin-bottom:6px;">
            <span class="subject-dot" style="background:${escapeHtml(subject.color || '#6257D9')};"></span>
            ${escapeHtml(subject.subject_code)}
          </span>
          <h3>${escapeHtml(subject.subject_name)}</h3>
        </div>
        <button type="button" class="icon-btn" data-close>${ICONS.close}</button>
      </div>
      <div class="modal-body">
        <div>
          <h4 style="font-size:0.95rem; margin-bottom:10px;">Associated Tasks (${subjTasks.length})</h4>
          ${
            subjTasks.length
              ? `<div class="task-list">${subjTasks
                  .map(
                    (t) => `
                <div class="task-item" style="padding:10px 12px;">
                  <div>
                    <div class="task-title" style="font-size:0.9rem;">${escapeHtml(t.title)}</div>
                    <div class="task-meta">${getPriorityBadge(t.priority)} ${getStatusBadge(t)} <span>Due ${formatDate(t.due_date)}</span></div>
                  </div>
                  <a href="tasks.html?task_id=${encodeURIComponent(t.id)}" class="btn btn-ghost btn-sm">Open</a>
                </div>
              `
                  )
                  .join('')}</div>`
              : `<p style="font-size:0.86rem; color:var(--text-muted);">No tasks linked to this subject yet.</p>`
          }
        </div>
        <div style="padding-top:12px; border-top:1px solid var(--border);">
          <h4 style="font-size:0.95rem; margin-bottom:8px;">Linked Study Materials (${subjNotes.length})</h4>
          ${
            subjNotes.length
              ? `<ul style="margin:0; padding-left:18px; color:var(--text-secondary); font-size:0.88rem;">${subjNotes
                  .map((n) => `<li>${escapeHtml(n.title)}</li>`)
                  .join('')}</ul>`
              : `<p style="font-size:0.86rem; color:var(--text-muted);">No materials uploaded for this subject yet.</p>`
          }
        </div>
      </div>
      <div class="modal-footer">
        <a href="notes.html?subject_id=${encodeURIComponent(subject.id)}" class="btn btn-secondary">Open Notes</a>
        <a href="tasks.html?subject_id=${encodeURIComponent(subject.id)}" class="btn btn-primary">Manage Tasks</a>
      </div>
    </div>
  `;

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.closest('[data-close]')) overlay.remove();
  });

  document.body.appendChild(overlay);
}

async function deleteSubject(subject) {
  const ok = await confirmDialog({
    title: 'Delete Subject?',
    message: `Delete "${subject.subject_code} — ${subject.subject_name}"? Your existing tasks and notes will be preserved (unlinked from this subject).`,
    confirmText: 'Delete Subject',
    danger: true
  });
  if (!ok) return;

  const { error } = await ctx.supabase
    .from('subjects')
    .delete()
    .eq('id', subject.id)
    .eq('user_id', ctx.user.id);

  if (error) {
    showToast(error.message, 'error');
    return;
  }

  await logActivity(ctx.supabase, ctx.user.id, null, `Deleted subject ${subject.subject_code}`);
  showToast('Subject deleted.', 'info');
  await loadAndRender();
}

initSubjectsPage();
