import {
  requireAuth,
  logActivity
} from './supabaseClient.js';
import {
  ICONS,
  initAppShell,
  renderSetupScreen,
  escapeHtml,
  getTodayISO,
  formatDate,
  formatTime,
  formatDateTime,
  isTaskOverdue,
  isTaskDueToday,
  getPriorityBadge,
  getStatusBadge,
  showToast
} from './ui.js';
import { SUBJECT_COLORS } from './config.js';

let weeklyChartInstance = null;

async function initDashboard() {
  const root = document.getElementById('page-root');
  try {
    const auth = await requireAuth();
    if (!auth) return;

    if (!auth.configured) {
      renderSetupScreen(root);
      return;
    }

    const { supabase, user, profile } = auth;
    await initAppShell({
      activePage: 'dashboard',
      pageTitle: 'Dashboard',
      supabase,
      user,
      profile
    });

    await loadAndRenderDashboard(root, supabase, user, profile);

    window.addEventListener('studyflow:theme-changed', () => {
      loadAndRenderDashboard(root, supabase, user, profile);
    });
  } catch (err) {
    root.innerHTML = `<div class="alert alert-danger"><strong>Error loading dashboard:</strong> ${escapeHtml(err?.message || JSON.stringify(err))}</div>`;
  }
}

async function loadAndRenderDashboard(root, supabase, user, profile) {
  try {
    const [tasksRes, subjectsRes, activityRes] = await Promise.all([
      supabase
        .from('tasks')
        .select('*, subjects(id, subject_name, subject_code, color)')
        .eq('user_id', user.id)
        .order('due_date', { ascending: true }),
      supabase
        .from('subjects')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('activity_logs')
        .select('*')
        .eq('user_id', user.id)
        .order('activity_time', { ascending: false })
        .limit(8)
    ]);

    if (tasksRes.error) throw tasksRes.error;
    if (subjectsRes.error) throw subjectsRes.error;

    const tasks = tasksRes.data || [];
    const subjects = subjectsRes.data || [];
    const activities = activityRes.data || [];

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
    const pendingTasks = tasks.filter((t) => t.status !== 'Completed').length;
    const overdueTasks = tasks.filter((t) => isTaskOverdue(t)).length;
    const completionPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const todaysTasks = tasks.filter((t) => isTaskDueToday(t));
    const todayISO = getTodayISO();
    const upcomingEnd = new Date();
    upcomingEnd.setDate(upcomingEnd.getDate() + 7);
    const upcomingEndISO = upcomingEnd.toISOString().slice(0, 10);

    const upcomingTasks = tasks
      .filter((t) => t.status !== 'Completed' && t.due_date > todayISO && t.due_date <= upcomingEndISO)
      .slice(0, 6);

    const firstName = (profile?.full_name || 'Student').split(' ')[0];

    root.innerHTML = `
      <section class="page-hero">
        <div>
          <h2 class="page-hero-title">Welcome back, ${escapeHtml(firstName)}</h2>
          <p class="page-hero-sub">Plan smart. Study better. Stay ahead. Here is your live academic overview.</p>
        </div>
        <div class="page-hero-actions">
          <button type="button" id="dash-quick-subject-btn" class="btn btn-secondary">
            ${ICONS.plus}
            <span>Quick Add Subject</span>
          </button>
          <button type="button" id="dash-quick-task-btn" class="btn btn-primary">
            ${ICONS.plus}
            <span>Quick Add Task</span>
          </button>
        </div>
      </section>

      <section class="stats-grid">
        <article class="stat-card">
          <div>
            <div class="stat-label">Total Tasks</div>
            <div class="stat-value">${totalTasks}</div>
            <div class="stat-meta">Across ${subjects.length} subject${subjects.length === 1 ? '' : 's'}</div>
          </div>
          <div class="stat-icon purple">${ICONS.tasks}</div>
        </article>

        <article class="stat-card">
          <div>
            <div class="stat-label">Pending Tasks</div>
            <div class="stat-value">${pendingTasks}</div>
            <div class="stat-meta">Pending &amp; In Progress</div>
          </div>
          <div class="stat-icon orange">${ICONS.clock}</div>
        </article>

        <article class="stat-card">
          <div>
            <div class="stat-label">Completed Tasks</div>
            <div class="stat-value">${completedTasks}</div>
            <div class="stat-meta">${completionPct}% overall completion</div>
          </div>
          <div class="stat-icon green">${ICONS.check}</div>
        </article>

        <article class="stat-card">
          <div>
            <div class="stat-label">Overdue Tasks</div>
            <div class="stat-value">${overdueTasks}</div>
            <div class="stat-meta">${overdueTasks > 0 ? 'Needs immediate focus' : 'All caught up'}</div>
          </div>
          <div class="stat-icon red">${ICONS.alert}</div>
        </article>
      </section>

      <section class="card" style="margin-bottom: 20px;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:10px; flex-wrap:wrap;">
          <div>
            <h3 class="card-title">Overall Task Completion Progress</h3>
            <p class="card-subtitle">${completedTasks} of ${totalTasks} tasks completed (productivity tracking only)</p>
          </div>
          <strong style="font-size:1.25rem; color:var(--primary);">${completionPct}%</strong>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${completionPct >= 75 ? 'success' : ''}" style="width: ${completionPct}%;"></div>
        </div>
      </section>

      <section class="grid-2-1">
        <article class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Today's Tasks</h3>
              <p class="card-subtitle">Tasks due on ${formatDate(todayISO)}</p>
            </div>
            <a href="tasks.html?filter=today" class="btn btn-ghost btn-sm">View all</a>
          </div>
          <div id="dash-today-list">
            ${renderCompactTaskList(todaysTasks, 'No tasks scheduled for today. Enjoy your breathing room or add one now!')}
          </div>
        </article>

        <article class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Weekly Productivity</h3>
              <p class="card-subtitle">Tasks completed over the last 7 days</p>
            </div>
          </div>
          <div class="chart-box">
            <canvas id="dash-weekly-chart"></canvas>
          </div>
        </article>
      </section>

      <section class="grid-2">
        <article class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Upcoming Deadlines</h3>
              <p class="card-subtitle">Due within the next 7 days</p>
            </div>
            <a href="tasks.html?filter=upcoming" class="btn btn-ghost btn-sm">Manage</a>
          </div>
          ${renderCompactTaskList(upcomingTasks, 'No upcoming deadlines in the next 7 days.')}
        </article>

        <article class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Recent Activity</h3>
              <p class="card-subtitle">Latest updates from your study log</p>
            </div>
          </div>
          ${renderActivityFeed(activities)}
        </article>
      </section>
    `;

    renderWeeklyChart(tasks);

    // Quick Add buttons
    document.getElementById('dash-quick-task-btn')?.addEventListener('click', () => {
      openQuickTaskModal({
        supabase,
        user,
        subjects,
        onSaved: () => loadAndRenderDashboard(root, supabase, user, profile)
      });
    });

    document.getElementById('dash-quick-subject-btn')?.addEventListener('click', () => {
      openQuickSubjectModal({
        supabase,
        user,
        onSaved: () => loadAndRenderDashboard(root, supabase, user, profile)
      });
    });

    // Inline toggle complete for Today's / Upcoming tasks
    root.querySelectorAll('.dash-toggle-task').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const taskId = btn.dataset.taskId;
        const task = tasks.find((t) => t.id === taskId);
        if (!task) return;

        const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
        const completedAt = nextStatus === 'Completed' ? new Date().toISOString() : null;

        const { error } = await supabase
          .from('tasks')
          .update({ status: nextStatus, completed_at: completedAt })
          .eq('id', taskId)
          .eq('user_id', user.id);

        if (error) {
          showToast(error.message, 'error');
          return;
        }

        await logActivity(
          supabase,
          user.id,
          taskId,
          nextStatus === 'Completed' ? `Completed task "${task.title}"` : `Reopened task "${task.title}"`
        );
        showToast(nextStatus === 'Completed' ? 'Task marked as completed!' : 'Task reopened.', 'success');
        await loadAndRenderDashboard(root, supabase, user, profile);
      });
    });
  } catch (err) {
    root.innerHTML = `<div class="alert alert-danger">Failed to load dashboard data: ${escapeHtml(err.message)}</div>`;
  }
}

function renderCompactTaskList(list, emptyMsg) {
  if (!list.length) {
    return `
      <div class="empty-state" style="padding:26px 12px;">
        <p>${escapeHtml(emptyMsg)}</p>
      </div>
    `;
  }

  return `
    <div class="task-list">
      ${list
        .map((t) => {
          const isDone = t.status === 'Completed';
          const overdue = isTaskOverdue(t);
          const subj = t.subjects;
          return `
            <div class="task-item ${isDone ? 'is-completed' : ''} ${overdue ? 'is-overdue' : ''}" style="padding:12px 14px;">
              <div class="task-left">
                <button type="button" class="task-check-btn dash-toggle-task ${isDone ? 'checked' : ''}" data-task-id="${escapeHtml(t.id)}" title="${isDone ? 'Reopen task' : 'Mark completed'}">
                  ${isDone ? ICONS.check : ''}
                </button>
                <div class="task-body">
                  <div class="task-title">${escapeHtml(t.title)}</div>
                  <div class="task-meta">
                    ${subj ? `<span class="subject-pill"><span class="subject-dot" style="background:${escapeHtml(subj.color || '#6257D9')};"></span>${escapeHtml(subj.subject_code)}</span>` : ''}
                    ${getPriorityBadge(t.priority)}
                    ${getStatusBadge(t)}
                    <span>Due ${formatDate(t.due_date)}${t.due_time ? ' at ' + formatTime(t.due_time) : ''}</span>
                  </div>
                </div>
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderActivityFeed(activities) {
  if (!activities.length) {
    return `
      <div class="empty-state" style="padding:26px 12px;">
        <p>No recorded activity yet. Create a subject or task to start tracking progress.</p>
      </div>
    `;
  }

  return `
    <div class="activity-list">
      ${activities
        .map(
          (a) => `
          <div class="activity-item">
            <span class="activity-dot"></span>
            <div>
              <div style="font-size:0.88rem; font-weight:500; color:var(--text-primary);">${escapeHtml(a.action)}</div>
              <div style="font-size:0.76rem; color:var(--text-muted); margin-top:2px;">${formatDateTime(a.activity_time)}</div>
            </div>
          </div>
        `
        )
        .join('')}
    </div>
  `;
}

function renderWeeklyChart(tasks) {
  const canvas = document.getElementById('dash-weekly-chart');
  if (!canvas || typeof Chart === 'undefined') return;

  if (weeklyChartInstance) {
    weeklyChartInstance.destroy();
  }

  const labels = [];
  const counts = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    labels.push(d.toLocaleDateString('en-IN', { weekday: 'short' }));
    const dayCount = tasks.filter(
      (t) => t.status === 'Completed' && t.completed_at && t.completed_at.slice(0, 10) === iso
    ).length;
    counts.push(dayCount);
  }

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(24,35,58,0.08)';
  const tickColor = isDark ? '#9AA8C7' : '#4E5B73';

  weeklyChartInstance = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Completed Tasks',
          data: counts,
          backgroundColor: '#6257D9',
          borderRadius: 8,
          maxBarThickness: 32
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { stepSize: 1, precision: 0, color: tickColor },
          grid: { color: gridColor }
        },
        x: {
          ticks: { color: tickColor },
          grid: { display: false }
        }
      }
    }
  });
}

function openQuickTaskModal({ supabase, user, subjects, onSaved }) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  const subjectOptions = subjects
    .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.subject_code)} — ${escapeHtml(s.subject_name)}</option>`)
    .join('');

  overlay.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true">
      <div class="modal-header">
        <h3>Quick Add Task</h3>
        <button type="button" class="icon-btn" data-close>${ICONS.close}</button>
      </div>
      <form id="quick-task-form">
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Task Title <span class="required">*</span></label>
            <input name="title" type="text" class="form-control" placeholder="e.g., Submit DBMS Assignment 3" required />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Subject</label>
              <select name="subject_id" class="form-select">
                <option value="">General / No Subject</option>
                ${subjectOptions}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Task Type <span class="required">*</span></label>
              <select name="task_type" class="form-select" required>
                <option value="Assignment">Assignment</option>
                <option value="Study">Study</option>
                <option value="Project">Project</option>
                <option value="Exam">Exam</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Priority <span class="required">*</span></label>
              <select name="priority" class="form-select" required>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Due Date <span class="required">*</span></label>
              <input name="due_date" type="date" class="form-control" value="${getTodayISO()}" required />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Description</label>
            <textarea name="description" rows="2" class="form-textarea" placeholder="Optional notes or checklist..."></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary" id="qt-submit">Save Task</button>
        </div>
      </form>
    </div>
  `;

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.closest('[data-close]')) overlay.remove();
  });

  overlay.querySelector('#quick-task-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const title = String(fd.get('title') || '').trim();
    const dueDate = String(fd.get('due_date') || '');

    if (!title || !dueDate) {
      showToast('Please enter a task title and due date.', 'error');
      return;
    }

    const btn = overlay.querySelector('#qt-submit');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    const { data, error } = await supabase
      .from('tasks')
      .insert({
        user_id: user.id,
        title,
        subject_id: fd.get('subject_id') || null,
        task_type: fd.get('task_type'),
        priority: fd.get('priority'),
        status: 'Pending',
        due_date: dueDate,
        description: String(fd.get('description') || '').trim()
      })
      .select()
      .single();

    if (error) {
      showToast(error.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Save Task';
      return;
    }

    await logActivity(supabase, user.id, data.id, `Created task "${title}"`);
    showToast('Task added!', 'success');
    overlay.remove();
    onSaved();
  });

  document.body.appendChild(overlay);
}

function openQuickSubjectModal({ supabase, user, onSaved }) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  const colorChoices = SUBJECT_COLORS.map(
    (c, idx) => `
      <label style="cursor:pointer; display:inline-flex; align-items:center;">
        <input type="radio" name="color" value="${c}" ${idx === 0 ? 'checked' : ''} class="sr-only" />
        <span class="color-swatch" style="width:26px; height:26px; border-radius:50%; background:${c}; display:inline-block; border:2px solid var(--bg-surface); outline:2px solid ${idx === 0 ? c : 'transparent'};"></span>
      </label>
    `
  ).join('');

  overlay.innerHTML = `
    <div class="modal-card modal-sm" role="dialog" aria-modal="true">
      <div class="modal-header">
        <h3>Quick Add Subject</h3>
        <button type="button" class="icon-btn" data-close>${ICONS.close}</button>
      </div>
      <form id="quick-subject-form">
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Subject Name <span class="required">*</span></label>
            <input name="subject_name" type="text" class="form-control" placeholder="e.g., Operating Systems" required />
          </div>
          <div class="form-group">
            <label class="form-label">Subject Code <span class="required">*</span></label>
            <input name="subject_code" type="text" class="form-control" placeholder="e.g., CS401" required />
          </div>
          <div class="form-group">
            <label class="form-label">Color Tag</label>
            <div style="display:flex; gap:10px; flex-wrap:wrap;" id="qs-colors">${colorChoices}</div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary" id="qs-submit">Save Subject</button>
        </div>
      </form>
    </div>
  `;

  overlay.querySelectorAll('input[name="color"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      overlay.querySelectorAll('.color-swatch').forEach((s) => (s.style.outlineColor = 'transparent'));
      radio.nextElementSibling.style.outlineColor = radio.value;
    });
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.closest('[data-close]')) overlay.remove();
  });

  overlay.querySelector('#quick-subject-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const subjectName = String(fd.get('subject_name') || '').trim();
    const subjectCode = String(fd.get('subject_code') || '').trim().toUpperCase();
    const color = String(fd.get('color') || '#6257D9');

    if (!subjectName || !subjectCode) {
      showToast('Please enter both Subject Name and Subject Code.', 'error');
      return;
    }

    const btn = overlay.querySelector('#qs-submit');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    const { error } = await supabase.from('subjects').insert({
      user_id: user.id,
      subject_name: subjectName,
      subject_code: subjectCode,
      color
    });

    if (error) {
      showToast(error.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Save Subject';
      return;
    }

    await logActivity(supabase, user.id, null, `Added subject ${subjectCode} (${subjectName})`);
    showToast('Subject created!', 'success');
    overlay.remove();
    onSaved();
  });

  document.body.appendChild(overlay);
}

initDashboard();
