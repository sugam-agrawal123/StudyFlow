import { requireAuth, logActivity } from './supabaseClient.js';
import {
  STORAGE_BUCKET,
  MAX_FILE_SIZE_BYTES,
  ALLOWED_FILE_TYPES
} from './config.js';
import {
  ICONS,
  initAppShell,
  renderSetupScreen,
  escapeHtml,
  formatDate,
  formatBytes,
  showToast,
  confirmDialog
} from './ui.js';

const EXT_TO_MIME = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png'
};

let ctx = null;
let notesList = [];
let subjectsList = [];
let filterSubjectId = '';
let searchQuery = '';

async function initNotesPage() {
  const root = document.getElementById('page-root');
  const auth = await requireAuth();
  if (!auth) return;

  if (!auth.configured) {
    renderSetupScreen(root);
    return;
  }

  ctx = { ...auth, root };
  await initAppShell({
    activePage: 'notes',
    pageTitle: 'Notes & Study Materials',
    supabase: ctx.supabase,
    user: ctx.user,
    profile: ctx.profile
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get('subject_id')) {
    filterSubjectId = params.get('subject_id');
  }

  await fetchData();
  renderNotesPage();
}

async function fetchData() {
  const { supabase, user } = ctx;
  const [notesRes, subjRes] = await Promise.all([
    supabase
      .from('notes')
      .select('*, subjects(id, subject_name, subject_code, color)')
      .eq('user_id', user.id)
      .order('uploaded_at', { ascending: false }),
    supabase
      .from('subjects')
      .select('*')
      .eq('user_id', user.id)
      .order('subject_name', { ascending: true })
  ]);

  if (notesRes.error) throw notesRes.error;
  if (subjRes.error) throw subjRes.error;

  notesList = notesRes.data || [];
  subjectsList = subjRes.data || [];
}

function getFilteredNotes() {
  return notesList.filter((n) => {
    if (filterSubjectId && n.subject_id !== filterSubjectId) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        n.title.toLowerCase().includes(q) ||
        n.file_name.toLowerCase().includes(q) ||
        (n.subjects?.subject_name || '').toLowerCase().includes(q) ||
        (n.subjects?.subject_code || '').toLowerCase().includes(q)
      );
    }
    return true;
  });
}

function renderNotesPage() {
  const { root } = ctx;
  const subjectOpts = subjectsList
    .map(
      (s) =>
        `<option value="${escapeHtml(s.id)}" ${filterSubjectId === s.id ? 'selected' : ''}>${escapeHtml(s.subject_code)} — ${escapeHtml(s.subject_name)}</option>`
    )
    .join('');

  root.innerHTML = `
    <section class="page-hero">
      <div>
        <h2 class="page-hero-title">Notes &amp; Study Materials</h2>
        <p class="page-hero-sub">Upload PDFs, slides, docs, and reference images to your private Supabase Storage vault.</p>
      </div>
      <div class="page-hero-actions">
        <button type="button" id="upload-note-btn" class="btn btn-primary">
          ${ICONS.plus}
          <span>Upload Material</span>
        </button>
      </div>
    </section>

    <div class="card" style="margin-bottom: 18px; padding: 16px;">
      <div class="toolbar" style="margin-bottom: 0;">
        <div class="search-box">
          ${ICONS.search}
          <input id="notes-search" type="search" class="form-control" placeholder="Search notes by title, filename, or subject..." value="${escapeHtml(searchQuery)}" />
        </div>
        <div class="toolbar-filters">
          <select id="notes-subject-filter" class="form-select" aria-label="Filter notes by subject">
            <option value="">All Subjects</option>
            ${subjectOpts}
          </select>
        </div>
      </div>
    </div>

    <div id="notes-grid"></div>
  `;

  document.getElementById('upload-note-btn').addEventListener('click', openUploadModal);
  document.getElementById('notes-search').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderNotesGrid();
  });
  document.getElementById('notes-subject-filter').addEventListener('change', (e) => {
    filterSubjectId = e.target.value;
    renderNotesGrid();
  });

  renderNotesGrid();
}

function renderNotesGrid() {
  const grid = document.getElementById('notes-grid');
  const items = getFilteredNotes();

  if (!items.length) {
    grid.className = '';
    grid.innerHTML = `
      <div class="card">
        <div class="empty-state">
          <div class="empty-state-icon">${ICONS.notes}</div>
          <h4>No study materials found</h4>
          <p>Upload PDF, DOC/DOCX, PPT/PPTX, JPG, or PNG files (up to 10 MB) to access them anytime.</p>
          <button type="button" id="empty-upload-note" class="btn btn-primary btn-sm">Upload First Material</button>
        </div>
      </div>
    `;
    document.getElementById('empty-upload-note')?.addEventListener('click', openUploadModal);
    return;
  }

  grid.className = 'grid-3';
  grid.innerHTML = items
    .map((n) => {
      const label = ALLOWED_FILE_TYPES[n.file_type] || 'FILE';
      const subj = n.subjects;
      return `
        <article class="card note-card">
          <div style="display:flex; align-items:flex-start; gap:12px;">
            <div class="file-type-chip">${escapeHtml(label)}</div>
            <div style="min-width:0; flex:1;">
              <h3 style="font-size:1rem; font-weight:700; word-break:break-word;">${escapeHtml(n.title)}</h3>
              <div style="font-size:0.8rem; color:var(--text-muted); margin-top:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(n.file_name)}">
                ${escapeHtml(n.file_name)}
              </div>
            </div>
          </div>

          <div style="display:flex; align-items:center; flex-wrap:wrap; gap:8px; font-size:0.78rem; color:var(--text-secondary);">
            ${subj ? `<span class="subject-pill"><span class="subject-dot" style="background:${escapeHtml(subj.color || '#6257D9')};"></span>${escapeHtml(subj.subject_code)}</span>` : `<span class="badge badge-neutral">General</span>`}
            <span>${formatBytes(n.file_size)}</span>
            <span>&bull; ${formatDate(n.uploaded_at)}</span>
          </div>

          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding-top:10px; border-top:1px solid var(--border);">
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-secondary btn-sm" data-view-note="${escapeHtml(n.id)}">
                ${ICONS.eye}
                <span>View</span>
              </button>
              <button type="button" class="btn btn-primary btn-sm" data-dl-note="${escapeHtml(n.id)}">
                ${ICONS.download}
                <span>Download</span>
              </button>
            </div>
            <button type="button" class="icon-btn" data-del-note="${escapeHtml(n.id)}" title="Delete file" style="color:var(--danger);">
              ${ICONS.trash}
            </button>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-view-note]').forEach((btn) => {
    btn.addEventListener('click', () => viewNote(btn.dataset.viewNote));
  });
  grid.querySelectorAll('[data-dl-note]').forEach((btn) => {
    btn.addEventListener('click', () => downloadNote(btn.dataset.dlNote));
  });
  grid.querySelectorAll('[data-del-note]').forEach((btn) => {
    btn.addEventListener('click', () => deleteNote(btn.dataset.delNote));
  });
}

function resolveMimeType(file) {
  if (file.type && ALLOWED_FILE_TYPES[file.type]) {
    return file.type;
  }
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  return EXT_TO_MIME[ext] || '';
}

function openUploadModal() {
  const subjectOpts = subjectsList
    .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.subject_code)} — ${escapeHtml(s.subject_name)}</option>`)
    .join('');

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true">
      <div class="modal-header">
        <h3>Upload Study Material</h3>
        <button type="button" class="icon-btn" data-close>${ICONS.close}</button>
      </div>
      <form id="upload-note-form" novalidate>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Material Title <span class="required">*</span></label>
            <input name="title" type="text" class="form-control" placeholder="e.g., Unit 3 Normalization Notes" required />
          </div>
          <div class="form-group">
            <label class="form-label">Subject</label>
            <select name="subject_id" class="form-select">
              <option value="">General / Uncategorized</option>
              ${subjectOpts}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Select File <span class="required">*</span></label>
            <input id="note-file-input" name="file" type="file" class="form-control" accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png" required />
            <span class="form-hint">Supported: PDF, DOC, DOCX, PPT, PPTX, JPG, PNG (Max 10 MB). Stored privately in Supabase Storage.</span>
          </div>
          <div id="upload-note-err" class="alert alert-danger hidden"></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary" id="upload-submit-btn">Upload File</button>
        </div>
      </form>
    </div>
  `;

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.closest('[data-close]')) overlay.remove();
  });

  overlay.querySelector('#upload-note-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = overlay.querySelector('#upload-note-err');
    errBox.classList.add('hidden');

    const fd = new FormData(e.target);
    const title = String(fd.get('title') || '').trim();
    const subjectId = fd.get('subject_id') || null;
    const file = overlay.querySelector('#note-file-input').files[0];

    if (!title) {
      errBox.textContent = 'Please enter a title for the study material.';
      errBox.classList.remove('hidden');
      return;
    }
    if (!file) {
      errBox.textContent = 'Please select a file to upload.';
      errBox.classList.remove('hidden');
      return;
    }

    const mimeType = resolveMimeType(file);
    if (!mimeType || !ALLOWED_FILE_TYPES[mimeType]) {
      errBox.textContent = 'Unsupported file type. Allowed formats: PDF, DOC, DOCX, PPT, PPTX, JPG, PNG.';
      errBox.classList.remove('hidden');
      return;
    }
    if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
      errBox.textContent = 'File size must be greater than 0 bytes and at most 10 MB.';
      errBox.classList.remove('hidden');
      return;
    }

    const btn = overlay.querySelector('#upload-submit-btn');
    btn.disabled = true;
    btn.textContent = 'Uploading...';

    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const uniqueId = crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
      const storagePath = `${ctx.user.id}/${uniqueId}-${safeName}`;

      // 1. Upload file bytes to private Supabase Storage bucket
      const { error: uploadErr } = await ctx.supabase.storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, file, {
          contentType: mimeType,
          upsert: false
        });

      if (uploadErr) throw uploadErr;

      // 2. Store metadata in PostgreSQL `notes` table
      const { error: dbErr } = await ctx.supabase.from('notes').insert({
        user_id: ctx.user.id,
        subject_id: subjectId,
        title,
        file_name: file.name,
        storage_path: storagePath,
        file_type: mimeType,
        file_size: file.size
      });

      if (dbErr) {
        // Roll back storage file if metadata insert fails
        await ctx.supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
        throw dbErr;
      }

      await logActivity(ctx.supabase, ctx.user.id, null, `Uploaded study material "${title}"`);
      showToast('File uploaded securely!', 'success');
      overlay.remove();
      await fetchData();
      renderNotesPage();
    } catch (err) {
      errBox.textContent = err.message || 'Upload failed. Verify Supabase Storage bucket & policies are configured.';
      errBox.classList.remove('hidden');
      btn.disabled = false;
      btn.textContent = 'Upload File';
    }
  });

  document.body.appendChild(overlay);
}

async function viewNote(noteId) {
  const note = notesList.find((n) => n.id === noteId);
  if (!note) return;

  const { data, error } = await ctx.supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(note.storage_path, 300);

  if (error || !data?.signedUrl) {
    showToast(error?.message || 'Unable to generate secure file link.', 'error');
    return;
  }

  if (note.file_type.startsWith('image/')) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-card" style="max-width:760px;">
        <div class="modal-header">
          <h3>${escapeHtml(note.title)}</h3>
          <button type="button" class="icon-btn" data-close>${ICONS.close}</button>
        </div>
        <div class="modal-body" style="align-items:center;">
          <img src="${escapeHtml(data.signedUrl)}" alt="${escapeHtml(note.title)}" style="max-width:100%; max-height:65vh; border-radius:10px;" />
        </div>
      </div>
    `;
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-close]')) overlay.remove();
    });
    document.body.appendChild(overlay);
    return;
  }

  window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
}

async function downloadNote(noteId) {
  const note = notesList.find((n) => n.id === noteId);
  if (!note) return;

  const { data, error } = await ctx.supabase.storage
    .from(STORAGE_BUCKET)
    .download(note.storage_path);

  if (error || !data) {
    showToast(error?.message || 'Failed to download file.', 'error');
    return;
  }

  const blobUrl = URL.createObjectURL(data);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = note.file_name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
}

async function deleteNote(noteId) {
  const note = notesList.find((n) => n.id === noteId);
  if (!note) return;

  const ok = await confirmDialog({
    title: 'Delete Study Material?',
    message: `Permanently delete "${note.title}" (${note.file_name}) from your vault?`,
    confirmText: 'Delete File',
    danger: true
  });
  if (!ok) return;

  const { error: storageErr } = await ctx.supabase.storage
    .from(STORAGE_BUCKET)
    .remove([note.storage_path]);

  if (storageErr) {
    showToast(`Storage error: ${storageErr.message}`, 'error');
    return;
  }

  const { error: dbErr } = await ctx.supabase
    .from('notes')
    .delete()
    .eq('id', note.id)
    .eq('user_id', ctx.user.id);

  if (dbErr) {
    showToast(dbErr.message, 'error');
    return;
  }

  await logActivity(ctx.supabase, ctx.user.id, null, `Deleted study material "${note.title}"`);
  showToast('Material deleted.', 'info');
  await fetchData();
  renderNotesPage();
}

initNotesPage();
