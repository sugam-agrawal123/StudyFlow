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
  getPriorityBadge,
  getStatusBadge,
  showToast
} from './ui.js';

let ctx = null;
let tasksList = [];
let viewMode = 'month'; // 'month' | 'agenda'
let currentYear = new Date().getFullYear();
let currentMonth = new Date().getMonth(); // 0..11

async function initCalendarPage() {
  const root = document.getElementById('page-root');
  const auth = await requireAuth();
  if (!auth) return;

  if (!auth.configured) {
    renderSetupScreen(root);
    return;
  }

  ctx = { ...auth, root };
  await initAppShell({
    activePage: 'calendar',
    pageTitle: 'Calendar',
    supabase: ctx.supabase,
    user: ctx.user,
    profile: ctx.profile
  });

  await loadTasks();
  renderCalendarPage();
}

async function loadTasks() {
  const { data, error } = await ctx.supabase
    .from('tasks')
    .select('*, subjects(id, subject_name, subject_code, color)')
    .eq('user_id', ctx.user.id)
    .order('due_date', { ascending: true });

  if (error) {
    ctx.root.innerHTML = `<div class="alert alert-danger">Failed to load calendar tasks: ${escapeHtml(error.message)}</div>`;
    return;
  }
  tasksList = data || [];
}

function getEventClass(task) {
  if (task.status === 'Completed') return 'status-completed';
  if (isTaskOverdue(task)) return 'status-overdue';
  return 'status-pending';
}

function toISODate(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function renderCalendarPage() {
  const { root } = ctx;
  const monthLabel = new Date(currentYear, currentMonth, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric'
  });

  root.innerHTML = `
    <section class="page-hero">
      <div>
        <h2 class="page-hero-title">Academic Calendar</h2>
        <p class="page-hero-sub">Visualize assignment, project, study, and exam deadlines by date.</p>
      </div>
      <div class="page-hero-actions">
        <div class="filter-tabs" style="margin:0;">
          <button type="button" class="filter-tab ${viewMode === 'month' ? 'active' : ''}" id="cal-view-month">Month View</button>
          <button type="button" class="filter-tab ${viewMode === 'agenda' ? 'active' : ''}" id="cal-view-agenda">Agenda View</button>
        </div>
      </div>
    </section>

    <div class="card">
      <div class="calendar-controls">
        <div style="display:flex; align-items:center; gap:10px;">
          <button type="button" id="cal-prev" class="btn btn-secondary btn-sm">&larr; Prev</button>
          <button type="button" id="cal-today" class="btn btn-ghost btn-sm">Today</button>
          <button type="button" id="cal-next" class="btn btn-secondary btn-sm">Next &rarr;</button>
          <h3 style="margin-left:6px; font-size:1.1rem;">${escapeHtml(monthLabel)}</h3>
        </div>
        <div style="display:flex; align-items:center; flex-wrap:wrap; gap:12px; font-size:0.8rem;">
          <span class="badge badge-warning">Pending / In Progress</span>
          <span class="badge badge-success">Completed</span>
          <span class="badge badge-danger">Overdue</span>
        </div>
      </div>

      <div id="calendar-body"></div>
    </div>
  `;

  document.getElementById('cal-view-month').addEventListener('click', () => {
    viewMode = 'month';
    renderCalendarPage();
  });
  document.getElementById('cal-view-agenda').addEventListener('click', () => {
    viewMode = 'agenda';
    renderCalendarPage();
  });

  document.getElementById('cal-prev').addEventListener('click', () => {
    currentMonth -= 1;
    if (currentMonth < 0) {
      currentMonth = 11;
      currentYear -= 1;
    }
    renderCalendarPage();
  });

  document.getElementById('cal-next').addEventListener('click', () => {
    currentMonth += 1;
    if (currentMonth > 11) {
      currentMonth = 0;
      currentYear += 1;
    }
    renderCalendarPage();
  });

  document.getElementById('cal-today').addEventListener('click', () => {
    const now = new Date();
    currentYear = now.getFullYear();
    currentMonth = now.getMonth();
    renderCalendarPage();
  });

  const body = document.getElementById('calendar-body');
  if (viewMode === 'month') {
    renderMonthGrid(body);
  } else {
    renderAgendaView(body);
  }
}

function renderMonthGrid(container) {
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const firstDay = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();
  const todayISO = getTodayISO();

  const tasksByDate = new Map();
  tasksList.forEach((t) => {
    if (!t.due_date) return;
    if (!tasksByDate.has(t.due_date)) tasksByDate.set(t.due_date, []);
    tasksByDate.get(t.due_date).push(t);
  });

  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;
  let cellsHtml = weekdays.map((w) => `<div class="calendar-weekday">${w}</div>`).join('');

  for (let i = 0; i < totalCells; i++) {
    let dayNum;
    let cellYear = currentYear;
    let cellMonth = currentMonth;
    let outside = false;

    if (i < firstDay) {
      dayNum = prevMonthDays - firstDay + i + 1;
      cellMonth -= 1;
      if (cellMonth < 0) {
        cellMonth = 11;
        cellYear -= 1;
      }
      outside = true;
    } else if (i >= firstDay + daysInMonth) {
      dayNum = i - (firstDay + daysInMonth) + 1;
      cellMonth += 1;
      if (cellMonth > 11) {
        cellMonth = 0;
        cellYear += 1;
      }
      outside = true;
    } else {
      dayNum = i - firstDay + 1;
    }

    const iso = toISODate(cellYear, cellMonth, dayNum);
    const dayTasks = tasksByDate.get(iso) || [];
    const isToday = iso === todayISO;

    const eventsHtml = dayTasks
      .slice(0, 3)
      .map(
        (t) => `
        <button type="button" class="calendar-event ${getEventClass(t)}" data-cal-task="${escapeHtml(t.id)}" title="${escapeHtml(t.title)}">
          ${escapeHtml(t.title)}
        </button>
      `
      )
      .join('');

    const extra =
      dayTasks.length > 3
        ? `<div style="font-size:0.72rem; color:var(--text-muted); padding-left:4px;">+${dayTasks.length - 3} more</div>`
        : '';

    cellsHtml += `
      <div class="calendar-day ${outside ? 'outside-month' : ''} ${isToday ? 'is-today' : ''}">
        <div class="calendar-day-num">${dayNum}</div>
        ${eventsHtml}
        ${extra}
      </div>
    `;
  }

  container.innerHTML = `<div class="calendar-grid">${cellsHtml}</div>`;
  container.querySelectorAll('[data-cal-task]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const task = tasksList.find((t) => t.id === btn.dataset.calTask);
      if (task) openTaskDetailModal(task);
    });
  });
}

function renderAgendaView(container) {
  const monthPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
  const monthTasks = tasksList.filter((t) => t.due_date && t.due_date.startsWith(monthPrefix));

  if (!monthTasks.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">${ICONS.calendar}</div>
        <h4>No deadlines this month</h4>
        <p>No tasks have due dates in this month. Switch months or add tasks in My Tasks.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="task-list">
      ${monthTasks
        .map((t) => {
          const isDone = t.status === 'Completed';
          const overdue = isTaskOverdue(t);
          const subj = t.subjects;
          return `
            <div class="task-item ${isDone ? 'is-completed' : ''} ${overdue ? 'is-overdue' : ''}" style="cursor:pointer;" data-cal-task="${escapeHtml(t.id)}">
              <div class="task-left">
                <div style="min-width:94px; font-weight:700; font-size:0.85rem; color:var(--primary);">
                  ${formatDate(t.due_date)}
                </div>
                <div class="task-body">
                  <div class="task-title">${escapeHtml(t.title)}</div>
                  <div class="task-meta">
                    ${subj ? `<span class="subject-pill"><span class="subject-dot" style="background:${escapeHtml(subj.color || '#6257D9')};"></span>${escapeHtml(subj.subject_code)}</span>` : ''}
                    ${getPriorityBadge(t.priority)}
                    ${getStatusBadge(t)}
                    ${t.due_time ? `<span>${formatTime(t.due_time)}</span>` : ''}
                  </div>
                </div>
              </div>
              <button type="button" class="btn btn-secondary btn-sm">Details</button>
            </div>
          `;
        })
        .join('')}
    </div>
  `;

  container.querySelectorAll('[data-cal-task]').forEach((el) => {
    el.addEventListener('click', () => {
      const task = tasksList.find((t) => t.id === el.dataset.calTask);
      if (task) openTaskDetailModal(task);
    });
  });
}

function openTaskDetailModal(task) {
  const isDone = task.status === 'Completed';
  const subj = task.subjects;

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-card modal-sm" role="dialog" aria-modal="true">
      <div class="modal-header">
        <h3>Task Details</h3>
        <button type="button" class="icon-btn" data-close>${ICONS.close}</button>
      </div>
      <div class="modal-body">
        <div>
          <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px;">
            ${subj ? `<span class="subject-pill"><span class="subject-dot" style="background:${escapeHtml(subj.color || '#6257D9')};"></span>${escapeHtml(subj.subject_code)} — ${escapeHtml(subj.subject_name)}</span>` : ''}
            <span class="badge badge-neutral">${escapeHtml(task.task_type)}</span>
            ${getPriorityBadge(task.priority)}
            ${getStatusBadge(task)}
          </div>
          <h4 style="font-size:1.1rem; margin-bottom:8px;">${escapeHtml(task.title)}</h4>
          <p style="font-size:0.9rem; color:var(--text-secondary);">
            ${task.description ? escapeHtml(task.description) : 'No description provided.'}
          </p>
        </div>
        <div style="padding:12px; border-radius:10px; background:var(--bg-subtle); border:1px solid var(--border); font-size:0.85rem; display:flex; flex-direction:column; gap:6px;">
          <div><strong>Start Date:</strong> ${formatDate(task.start_date)}</div>
          <div><strong>Due Date:</strong> ${formatDate(task.due_date)}${task.due_time ? ' at ' + formatTime(task.due_time) : ''}</div>
          ${task.completed_at ? `<div><strong>Completed At:</strong> ${formatDate(task.completed_at)}</div>` : ''}
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" id="cal-toggle-done" class="btn ${isDone ? 'btn-secondary' : 'btn-success'}">
          ${isDone ? 'Reopen Task' : 'Mark Completed'}
        </button>
        <a href="tasks.html?task_id=${encodeURIComponent(task.id)}" class="btn btn-primary">Edit in Tasks</a>
      </div>
    </div>
  `;

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.closest('[data-close]')) overlay.remove();
  });

  overlay.querySelector('#cal-toggle-done').addEventListener('click', async () => {
    const nextStatus = isDone ? 'Pending' : 'Completed';
    const completedAt = nextStatus === 'Completed' ? new Date().toISOString() : null;

    const { error } = await ctx.supabase
      .from('tasks')
      .update({ status: nextStatus, completed_at: completedAt })
      .eq('id', task.id)
      .eq('user_id', ctx.user.id);

    if (error) {
      showToast(error.message, 'error');
      return;
    }

    await logActivity(
      ctx.supabase,
      ctx.user.id,
      task.id,
      nextStatus === 'Completed' ? `Completed task "${task.title}"` : `Reopened task "${task.title}"`
    );
    showToast(nextStatus === 'Completed' ? 'Task completed!' : 'Task reopened.', 'success');
    overlay.remove();
    await loadTasks();
    renderCalendarPage();
  });

  document.body.appendChild(overlay);
}

initCalendarPage();
