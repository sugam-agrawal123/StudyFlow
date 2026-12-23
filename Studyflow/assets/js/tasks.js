import { requireAuth, logActivity } from './supabaseClient.js';
import {
  ICONS,
  initAppShell,
  renderSetupScreen,
  escapeHtml,
  getTodayISO,
  formatDate,
  formatTime,
  isTaskOverdue,
  isTaskDueToday,
  getPriorityBadge,
  getStatusBadge,
  showToast,
  confirmDialog
} from './ui.js';

const PRIORITY_WEIGHT = { High: 3, Medium: 2, Low: 1 };

const state = {
  tasks: [],
  subjects: [],
  remindersByTask: new Map(),
  tab: 'all',
  search: '',
  subjectId: '',
  taskType: '',
  priority: '',
  sort: 'due_asc'
};

let ctx = null;

async function initTasksPage() {
  const root = document.getElementById('page-root');
  const auth = await requireAuth();
  if (!auth) return;

  if (!auth.configured) {
    renderSetupScreen(root);
    return;
  }

  ctx = { ...auth, root };
  await initAppShell({
    activePage: 'tasks',
    pageTitle: 'My Tasks',
    supabase: ctx.supabase,
    user: ctx.user,
    profile: ctx.profile
  });

  const params = new URLSearchParams(window.location.search);
  const initialFilter = params.get('filter');
  if (['all', 'today', 'upcoming', 'pending', 'completed', 'overdue'].includes(initialFilter)) {
    state.tab = initialFilter;
  }
  if (params.get('subject_id')) {
    state.subjectId = params.get('subject_id');
  }

  await fetchData();
  renderPage();

  const targetTaskId = params.get('task_id');
  if (targetTaskId) {
    const found = state.tasks.find((t) => t.id === targetTaskId);
    if (found) openTaskModal(found);
  }
}

async function fetchData() {
  const { supabase, user } = ctx;
  const [tasksRes, subjectsRes, remindersRes] = await Promise.all([
    supabase
      .from('tasks')
      .select('*, subjects(id, subject_name, subject_code, color)')
      .eq('user_id', user.id)
      .order('due_date', { ascending: true }),
    supabase
      .from('subjects')
      .select('*')
      .eq('user_id', user.id)
      .order('subject_name', { ascending: true }),
    supabase
      .from('reminders')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_sent', false)
  ]);

  if (tasksRes.error) throw tasksRes.error;
  if (subjectsRes.error) throw subjectsRes.error;

  state.tasks = tasksRes.data || [];
  state.subjects = subjectsRes.data || [];
  state.remindersByTask = new Map();
  (remindersRes.data || []).forEach((r) => {
    state.remindersByTask.set(r.task_id, r);
  });
}

function getFilteredTasks() {
  const todayISO = getTodayISO();
  let list = [...state.tasks];

  if (state.tab === 'today') {
    list = list.filter((t) => isTaskDueToday(t));
  } else if (state.tab === 'upcoming') {
    list = list.filter((t) => t.status !== 'Completed' && t.due_date > todayISO);
  } else if (state.tab === 'pending') {
    list = list.filter((t) => t.status !== 'Completed');
  } else if (state.tab === 'completed') {
    list = list.filter((t) => t.status === 'Completed');
  } else if (state.tab === 'overdue') {
    list = list.filter((t) => isTaskOverdue(t));
  }

  if (state.subjectId) {
    list = list.filter((t) => t.subject_id === state.subjectId);
  }
  if (state.taskType) {
    list = list.filter((t) => t.task_type === state.taskType);
  }
  if (state.priority) {
    list = list.filter((t) => t.priority === state.priority);
  }
  if (state.search.trim()) {
    const q = state.search.trim().toLowerCase();
    list = list.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.subjects?.subject_name || '').toLowerCase().includes(q) ||
        (t.subjects?.subject_code || '').toLowerCase().includes(q)
    );
  }

  list.sort((a, b) => {
    if (state.sort === 'due_asc') return (a.due_date || '').localeCompare(b.due_date || '');
    if (state.sort === 'due_desc') return (b.due_date || '').localeCompare(a.due_date || '');
    if (state.sort === 'priority_desc') {
      return (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0);
    }
    if (state.sort === 'created_desc') {
      return (b.created_at || '').localeCompare(a.created_at || '');
    }
    return 0;
  });

  return list;
}

function renderPage() {
  const { root } = ctx;
  const counts = {
    all: state.tasks.length,
    today: state.tasks.filter((t) => isTaskDueToday(t)).length,
    upcoming: state.tasks.filter((t) => t.status !== 'Completed' && t.due_date > getTodayISO()).length,
    pending: state.tasks.filter((t) => t.status !== 'Completed').length,
    completed: state.tasks.filter((t) => t.status === 'Completed').length,
    overdue: state.tasks.filter((t) => isTaskOverdue(t)).length
  };

  const tabs = [
    { id: 'all', label: `All Tasks (${counts.all})` },
    { id: 'today', label: `Today's (${counts.today})` },
    { id: 'upcoming', label: `Upcoming (${counts.upcoming})` },
    { id: 'pending', label: `Pending (${counts.pending})` },
    { id: 'completed', label: `Completed (${counts.completed})` },
    { id: 'overdue', label: `Overdue (${counts.overdue})` }
  ];

  const subjectOpts = state.subjects
    .map(
      (s) =>
        `<option value="${escapeHtml(s.id)}" ${state.subjectId === s.id ? 'selected' : ''}>${escapeHtml(s.subject_code)} — ${escapeHtml(s.subject_name)}</option>`
    )
    .join('');

  root.innerHTML = `
    <section class="page-hero">
      <div>
        <h2 class="page-hero-title">Tasks &amp; Assignments</h2>
        <p class="page-hero-sub">Create, prioritize, filter, and track every coursework deadline.</p>
      </div>
      <div class="page-hero-actions">
        <button type="button" id="add-task-btn" class="btn btn-primary">
          ${ICONS.plus}
          <span>New Task</span>
        </button>
      </div>
    </section>

    <div class="filter-tabs" role="tablist">
      ${tabs
        .map(
          (t) =>
            `<button type="button" class="filter-tab ${state.tab === t.id ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`
        )
        .join('')}
    </div>

    <div class="card" style="margin-bottom: 18px; padding: 16px;">
      <div class="toolbar" style="margin-bottom: 0;">
        <div class="search-box">
          ${ICONS.search}
          <input id="task-search-input" type="search" class="form-control" placeholder="Search by title, description, or subject..." value="${escapeHtml(state.search)}" />
        </div>
        <div class="toolbar-filters">
          <select id="filter-subject" class="form-select" aria-label="Filter by subject">
            <option value="">All Subjects</option>
            ${subjectOpts}
          </select>
          <select id="filter-type" class="form-select" aria-label="Filter by task type">
            <option value="">All Types</option>
            <option value="Assignment" ${state.taskType === 'Assignment' ? 'selected' : ''}>Assignment</option>
            <option value="Study" ${state.taskType === 'Study' ? 'selected' : ''}>Study</option>
            <option value="Project" ${state.taskType === 'Project' ? 'selected' : ''}>Project</option>
            <option value="Exam" ${state.taskType === 'Exam' ? 'selected' : ''}>Exam</option>
          </select>
          <select id="filter-priority" class="form-select" aria-label="Filter by priority">
            <option value="">All Priorities</option>
            <option value="High" ${state.priority === 'High' ? 'selected' : ''}>High</option>
            <option value="Medium" ${state.priority === 'Medium' ? 'selected' : ''}>Medium</option>
            <option value="Low" ${state.priority === 'Low' ? 'selected' : ''}>Low</option>
          </select>
          <select id="sort-tasks" class="form-select" aria-label="Sort tasks">
            <option value="due_asc" ${state.sort === 'due_asc' ? 'selected' : ''}>Due Date (Earliest)</option>
            <option value="due_desc" ${state.sort === 'due_desc' ? 'selected' : ''}>Due Date (Latest)</option>
            <option value="priority_desc" ${state.sort === 'priority_desc' ? 'selected' : ''}>Priority (High first)</option>
            <option value="created_desc" ${state.sort === 'created_desc' ? 'selected' : ''}>Recently Added</option>
          </select>
        </div>
      </div>
    </div>

    <div id="tasks-container"></div>
  `;

  renderTaskList();

  document.getElementById('add-task-btn').addEventListener('click', () => openTaskModal(null));

  root.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tab = btn.dataset.tab;
      renderPage();
    });
  });

  document.getElementById('task-search-input').addEventListener('input', (e) => {
    state.search = e.target.value;
    renderTaskList();
  });

  document.getElementById('filter-subject').addEventListener('change', (e) => {
    state.subjectId = e.target.value;
    renderTaskList();
  });

  document.getElementById('filter-type').addEventListener('change', (e) => {
    state.taskType = e.target.value;
    renderTaskList();
  });

  document.getElementById('filter-priority').addEventListener('change', (e) => {
    state.priority = e.target.value;
    renderTaskList();
  });

  document.getElementById('sort-tasks').addEventListener('change', (e) => {
    state.sort = e.target.value;
    renderTaskList();
  });
}

function renderTaskList() {
  const container = document.getElementById('tasks-container');
  const filtered = getFilteredTasks();

  if (!filtered.length) {
    container.innerHTML = `
      <div class="card">
        <div class="empty-state">
          <div class="empty-state-icon">${ICONS.tasks}</div>
          <h4>No matching tasks found</h4>
          <p>${state.tasks.length === 0 ? 'Add your first assignment, study goal, project, or exam task to get started.' : 'Try clearing your search or changing the active filters.'}</p>
          <button type="button" id="empty-add-task" class="btn btn-primary btn-sm">Add New Task</button>
        </div>
      </div>
    `;
    document.getElementById('empty-add-task')?.addEventListener('click', () => openTaskModal(null));
    return;
  }

  container.innerHTML = `
    <div class="task-list">
      ${filtered
        .map((t) => {
          const isDone = t.status === 'Completed';
          const overdue = isTaskOverdue(t);
          const subj = t.subjects;
          const hasReminder = state.remindersByTask.has(t.id);

          return `
            <article class="task-item ${isDone ? 'is-completed' : ''} ${overdue ? 'is-overdue' : ''}">
              <div class="task-left">
                <button type="button" class="task-check-btn ${isDone ? 'checked' : ''}" data-toggle="${escapeHtml(t.id)}" title="${isDone ? 'Reopen task' : 'Mark as completed'}">
                  ${isDone ? ICONS.check : ''}
                </button>
                <div class="task-body">
                  <div class="task-title">${escapeHtml(t.title)}</div>
                  ${t.description ? `<p class="task-desc">${escapeHtml(t.description)}</p>` : ''}
                  <div class="task-meta">
                    ${subj ? `<span class="subject-pill"><span class="subject-dot" style="background:${escapeHtml(subj.color || '#6257D9')};"></span>${escapeHtml(subj.subject_code)}</span>` : ''}
                    <span class="badge badge-neutral">${escapeHtml(t.task_type)}</span>
                    ${getPriorityBadge(t.priority)}
                    ${getStatusBadge(t)}
                    <span>Due ${formatDate(t.due_date)}${t.due_time ? ' at ' + formatTime(t.due_time) : ''}</span>
                    ${hasReminder ? `<span class="badge badge-info">Reminder set</span>` : ''}
                  </div>
                </div>
              </div>
              <div class="task-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-toggle-text="${escapeHtml(t.id)}">
                  ${isDone ? 'Reopen' : 'Complete'}
                </button>
                <button type="button" class="icon-btn" data-edit="${escapeHtml(t.id)}" title="Edit task" aria-label="Edit task">
                  ${ICONS.edit}
                </button>
                <button type="button" class="icon-btn" data-delete="${escapeHtml(t.id)}" title="Delete task" aria-label="Delete task" style="color:var(--danger);">
                  ${ICONS.trash}
                </button>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;

  container.querySelectorAll('[data-toggle], [data-toggle-text]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toggle || btn.dataset.toggleText;
      toggleTaskCompletion(id);
    });
  });

  container.querySelectorAll('[data-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const task = state.tasks.find((t) => t.id === btn.dataset.edit);
      if (task) openTaskModal(task);
    });
  });

  container.querySelectorAll('[data-delete]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const task = state.tasks.find((t) => t.id === btn.dataset.delete);
      if (task) deleteTask(task);
    });
  });
}

async function toggleTaskCompletion(taskId) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;

  const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
  const completedAt = nextStatus === 'Completed' ? new Date().toISOString() : null;

  const { error } = await ctx.supabase
    .from('tasks')
    .update({ status: nextStatus, completed_at: completedAt })
    .eq('id', taskId)
    .eq('user_id', ctx.user.id);

  if (error) {
    showToast(error.message, 'error');
    return;
  }

  await logActivity(
    ctx.supabase,
    ctx.user.id,
    taskId,
    nextStatus === 'Completed' ? `Completed task "${task.title}"` : `Reopened task "${task.title}"`
  );

  showToast(nextStatus === 'Completed' ? 'Task completed!' : 'Task reopened.', 'success');
  await fetchData();
  renderPage();
}

async function deleteTask(task) {
  const ok = await confirmDialog({
    title: 'Delete Task?',
    message: `Are you sure you want to permanently delete "${task.title}"? Any attached reminders will also be removed.`,
    confirmText: 'Delete Task',
    danger: true
  });
  if (!ok) return;

  const { error } = await ctx.supabase
    .from('tasks')
    .delete()
    .eq('id', task.id)
    .eq('user_id', ctx.user.id);

  if (error) {
    showToast(error.message, 'error');
    return;
  }

  await logActivity(ctx.supabase, ctx.user.id, null, `Deleted task "${task.title}"`);
  showToast('Task deleted.', 'info');
  await fetchData();
  renderPage();
}

function toLocalDatetimeInput(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function openTaskModal(existingTask) {
  const isEdit = Boolean(existingTask);
  const existingRem = existingTask ? state.remindersByTask.get(existingTask.id) : null;
  const remValue = existingRem ? toLocalDatetimeInput(existingRem.reminder_time) : '';

  const subjectOpts = state.subjects
    .map(
      (s) =>
        `<option value="${escapeHtml(s.id)}" ${existingTask?.subject_id === s.id ? 'selected' : ''}>${escapeHtml(s.subject_code)} — ${escapeHtml(s.subject_name)}</option>`
    )
    .join('');

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true">
      <div class="modal-header">
        <h3>${isEdit ? 'Edit Task' : 'Create New Task'}</h3>
        <button type="button" class="icon-btn" data-close>${ICONS.close}</button>
      </div>
      <form id="task-modal-form" novalidate>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Task Title <span class="required">*</span></label>
            <input name="title" type="text" class="form-control" value="${escapeHtml(existingTask?.title || '')}" placeholder="e.g., Complete OS Process Scheduling Lab" required />
          </div>

          <div class="form-group">
            <label class="form-label">Description</label>
            <textarea name="description" rows="3" class="form-textarea" placeholder="Key requirements, chapters, or submission notes...">${escapeHtml(existingTask?.description || '')}</textarea>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Subject</label>
              <select name="subject_id" class="form-select">
                <option value="">General / No Subject</option>
                ${subjectOpts}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Task Type <span class="required">*</span></label>
              <select name="task_type" class="form-select" required>
                ${['Assignment', 'Study', 'Project', 'Exam']
                  .map((v) => `<option value="${v}" ${existingTask?.task_type === v ? 'selected' : ''}>${v}</option>`)
                  .join('')}
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Priority <span class="required">*</span></label>
              <select name="priority" class="form-select" required>
                ${['Low', 'Medium', 'High']
                  .map((v) => `<option value="${v}" ${(existingTask?.priority || 'Medium') === v ? 'selected' : ''}>${v}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Status <span class="required">*</span></label>
              <select name="status" class="form-select" required>
                ${['Pending', 'In Progress', 'Completed']
                  .map((v) => `<option value="${v}" ${(existingTask?.status || 'Pending') === v ? 'selected' : ''}>${v}</option>`)
                  .join('')}
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Start Date</label>
              <input name="start_date" type="date" class="form-control" value="${escapeHtml(existingTask?.start_date || getTodayISO())}" />
            </div>
            <div class="form-group">
              <label class="form-label">Due Date <span class="required">*</span></label>
              <input name="due_date" type="date" class="form-control" value="${escapeHtml(existingTask?.due_date || getTodayISO())}" required />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Due Time (Optional)</label>
              <input name="due_time" type="time" class="form-control" value="${escapeHtml((existingTask?.due_time || '').slice(0, 5))}" />
            </div>
            <div class="form-group">
              <label class="form-label">In-App Reminder (Optional)</label>
              <input name="reminder_time" type="datetime-local" class="form-control" value="${escapeHtml(remValue)}" />
              <span class="form-hint">Triggers while StudyFlow is open in your browser.</span>
            </div>
          </div>

          <div id="task-modal-err" class="alert alert-danger hidden"></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary" id="task-save-btn">${isEdit ? 'Save Changes' : 'Create Task'}</button>
        </div>
      </form>
    </div>
  `;

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.closest('[data-close]')) overlay.remove();
  });

  overlay.querySelector('#task-modal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = overlay.querySelector('#task-modal-err');
    errBox.classList.add('hidden');

    const fd = new FormData(e.target);
    const title = String(fd.get('title') || '').trim();
    const startDate = String(fd.get('start_date') || '') || null;
    const dueDate = String(fd.get('due_date') || '');
    const dueTime = String(fd.get('due_time') || '') || null;
    const status = String(fd.get('status') || 'Pending');
    const reminderInput = String(fd.get('reminder_time') || '').trim();

    if (!title) {
      errBox.textContent = 'Task title is required.';
      errBox.classList.remove('hidden');
      return;
    }
    if (!dueDate) {
      errBox.textContent = 'Due date is required.';
      errBox.classList.remove('hidden');
      return;
    }
    if (startDate && dueDate < startDate) {
      errBox.textContent = 'Due date cannot be earlier than the start date.';
      errBox.classList.remove('hidden');
      return;
    }

    const saveBtn = overlay.querySelector('#task-save-btn');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';

    const completedAt =
      status === 'Completed'
        ? existingTask?.completed_at || new Date().toISOString()
        : null;

    const payload = {
      user_id: ctx.user.id,
      title,
      description: String(fd.get('description') || '').trim(),
      subject_id: fd.get('subject_id') || null,
      task_type: fd.get('task_type'),
      priority: fd.get('priority'),
      status,
      start_date: startDate,
      due_date: dueDate,
      due_time: dueTime,
      completed_at: completedAt
    };

    try {
      let savedTask;
      if (isEdit) {
        const { data, error } = await ctx.supabase
          .from('tasks')
          .update(payload)
          .eq('id', existingTask.id)
          .eq('user_id', ctx.user.id)
          .select()
          .single();
        if (error) throw error;
        savedTask = data;
        await logActivity(ctx.supabase, ctx.user.id, savedTask.id, `Updated task "${title}"`);
      } else {
        const { data, error } = await ctx.supabase
          .from('tasks')
          .insert(payload)
          .select()
          .single();
        if (error) throw error;
        savedTask = data;
        await logActivity(ctx.supabase, ctx.user.id, savedTask.id, `Created task "${title}"`);
      }

      // Sync optional reminder
      if (reminderInput) {
        const remIso = new Date(reminderInput).toISOString();
        if (existingRem) {
          await ctx.supabase
            .from('reminders')
            .update({ reminder_time: remIso, is_sent: false })
            .eq('id', existingRem.id)
            .eq('user_id', ctx.user.id);
        } else {
          await ctx.supabase.from('reminders').insert({
            user_id: ctx.user.id,
            task_id: savedTask.id,
            reminder_time: remIso,
            is_sent: false
          });
        }
      } else if (existingRem) {
        await ctx.supabase
          .from('reminders')
          .delete()
          .eq('id', existingRem.id)
          .eq('user_id', ctx.user.id);
      }

      showToast(isEdit ? 'Task updated!' : 'Task created!', 'success');
      overlay.remove();
      await fetchData();
      renderPage();
    } catch (err) {
      errBox.textContent = err.message || 'Could not save task.';
      errBox.classList.remove('hidden');
      saveBtn.disabled = false;
      saveBtn.textContent = isEdit ? 'Save Changes' : 'Create Task';
    }
  });

  document.body.appendChild(overlay);
}

initTasksPage();
