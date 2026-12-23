import { requireAuth } from './supabaseClient.js';
import {
  ICONS,
  initAppShell,
  renderSetupScreen,
  escapeHtml,
  isTaskOverdue
} from './ui.js';

let weeklyChart = null;
let monthlyChart = null;

async function initProgressPage() {
  const root = document.getElementById('page-root');
  const auth = await requireAuth();
  if (!auth) return;

  if (!auth.configured) {
    renderSetupScreen(root);
    return;
  }

  const { supabase, user, profile } = auth;
  await initAppShell({
    activePage: 'progress',
    pageTitle: 'My Progress',
    supabase,
    user,
    profile
  });

  await loadAndRenderProgress(root, supabase, user);

  window.addEventListener('studyflow:theme-changed', () => {
    loadAndRenderProgress(root, supabase, user);
  });
}

async function loadAndRenderProgress(root, supabase, user) {
  try {
    const [tasksRes, subjRes] = await Promise.all([
      supabase.from('tasks').select('*').eq('user_id', user.id),
      supabase.from('subjects').select('*').eq('user_id', user.id).order('subject_name', { ascending: true })
    ]);

    if (tasksRes.error) throw tasksRes.error;
    if (subjRes.error) throw subjRes.error;

    const tasks = tasksRes.data || [];
    const subjects = subjRes.data || [];

    const total = tasks.length;
    const completedList = tasks.filter((t) => t.status === 'Completed');
    const completed = completedList.length;
    const pending = tasks.filter((t) => t.status !== 'Completed').length;
    const overdue = tasks.filter((t) => isTaskOverdue(t)).length;
    const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0;

    // On-time completion rate: completed tasks finished on or before their due_date
    const completedWithDate = completedList.filter((t) => t.completed_at && t.due_date);
    const onTimeCount = completedWithDate.filter((t) => t.completed_at.slice(0, 10) <= t.due_date).length;
    const onTimeRate = completedWithDate.length > 0 ? Math.round((onTimeCount / completedWithDate.length) * 100) : 0;

    root.innerHTML = `
      <section class="page-hero">
        <div>
          <h2 class="page-hero-title">Productivity &amp; Progress</h2>
          <p class="page-hero-sub">Dynamic completion metrics calculated directly from your Supabase task records.</p>
        </div>
      </section>

      <div class="alert alert-info" style="margin-bottom: 20px;">
        <div>
          <strong>Transparency Note:</strong> These charts and percentages reflect <strong>task productivity and deadline completion</strong> only &mdash; they are not academic grades, marks, or proof of subject mastery.
        </div>
      </div>

      <section class="stats-grid">
        <article class="stat-card">
          <div>
            <div class="stat-label">Total Tasks</div>
            <div class="stat-value">${total}</div>
            <div class="stat-meta">${completed} completed &bull; ${pending} open</div>
          </div>
          <div class="stat-icon purple">${ICONS.tasks}</div>
        </article>

        <article class="stat-card">
          <div>
            <div class="stat-label">Completion Rate</div>
            <div class="stat-value">${completionPct}%</div>
            <div class="stat-meta">${completed} of ${total} tasks finished</div>
          </div>
          <div class="stat-icon green">${ICONS.check}</div>
        </article>

        <article class="stat-card">
          <div>
            <div class="stat-label">On-Time Rate</div>
            <div class="stat-value">${completedWithDate.length ? `${onTimeRate}%` : '—'}</div>
            <div class="stat-meta">${completedWithDate.length ? `${onTimeCount} of ${completedWithDate.length} on time` : 'No completed tasks yet'}</div>
          </div>
          <div class="stat-icon orange">${ICONS.clock}</div>
        </article>

        <article class="stat-card">
          <div>
            <div class="stat-label">Overdue Tasks</div>
            <div class="stat-value">${overdue}</div>
            <div class="stat-meta">${overdue > 0 ? 'Past due date' : 'Zero overdue'}</div>
          </div>
          <div class="stat-icon red">${ICONS.alert}</div>
        </article>
      </section>

      <section class="grid-2">
        <article class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Weekly Productivity</h3>
              <p class="card-subtitle">Tasks completed per day (last 7 days)</p>
            </div>
          </div>
          <div class="chart-box">
            <canvas id="prog-weekly-chart"></canvas>
          </div>
        </article>

        <article class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Monthly Task Completion</h3>
              <p class="card-subtitle">Tasks completed per month (last 6 months)</p>
            </div>
          </div>
          <div class="chart-box">
            <canvas id="prog-monthly-chart"></canvas>
          </div>
        </article>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Subject-Wise Task Progress</h3>
            <p class="card-subtitle">Completion breakdown across each enrolled subject</p>
          </div>
        </div>
        ${renderSubjectProgressList(subjects, tasks)}
      </section>
    `;

    renderWeeklyChart(tasks);
    renderMonthlyChart(tasks);
  } catch (err) {
    root.innerHTML = `<div class="alert alert-danger">Failed to load analytics: ${escapeHtml(err.message)}</div>`;
  }
}

function renderSubjectProgressList(subjects, tasks) {
  const uncategorized = tasks.filter((t) => !t.subject_id);
  if (!subjects.length && !uncategorized.length) {
    return `
      <div class="empty-state" style="padding:28px 16px;">
        <p>No subjects or tasks found yet. Add subjects and tasks to view subject-wise progress.</p>
      </div>
    `;
  }

  const rows = subjects.map((s) => {
    const sTasks = tasks.filter((t) => t.subject_id === s.id);
    const done = sTasks.filter((t) => t.status === 'Completed').length;
    const total = sTasks.length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return {
      code: s.subject_code,
      name: s.subject_name,
      color: s.color || '#6257D9',
      done,
      total,
      pct
    };
  });

  if (uncategorized.length) {
    const done = uncategorized.filter((t) => t.status === 'Completed').length;
    rows.push({
      code: 'GEN',
      name: 'General / Unassigned',
      color: '#76839A',
      done,
      total: uncategorized.length,
      pct: Math.round((done / uncategorized.length) * 100)
    });
  }

  return `
    <div style="display:flex; flex-direction:column; gap:16px;">
      ${rows
        .map(
          (r) => `
          <div>
            <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:6px;">
              <div style="display:flex; align-items:center; gap:8px;">
                <span class="subject-pill"><span class="subject-dot" style="background:${escapeHtml(r.color)};"></span>${escapeHtml(r.code)}</span>
                <strong style="font-size:0.92rem;">${escapeHtml(r.name)}</strong>
              </div>
              <span style="font-size:0.84rem; color:var(--text-secondary);"><strong>${r.pct}%</strong> (${r.done}/${r.total})</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${r.pct}%; background-color:${escapeHtml(r.color)};"></div>
            </div>
          </div>
        `
        )
        .join('')}
    </div>
  `;
}

function getChartTheme() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    gridColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(24,35,58,0.08)',
    tickColor: isDark ? '#9AA8C7' : '#4E5B73'
  };
}

function renderWeeklyChart(tasks) {
  const canvas = document.getElementById('prog-weekly-chart');
  if (!canvas || typeof Chart === 'undefined') return;
  if (weeklyChart) weeklyChart.destroy();

  const labels = [];
  const counts = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    labels.push(d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }));
    counts.push(
      tasks.filter((t) => t.status === 'Completed' && t.completed_at && t.completed_at.slice(0, 10) === iso).length
    );
  }

  const { gridColor, tickColor } = getChartTheme();
  weeklyChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Completed Tasks',
          data: counts,
          backgroundColor: '#6257D9',
          borderRadius: 8,
          maxBarThickness: 34
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { stepSize: 1, precision: 0, color: tickColor }, grid: { color: gridColor } },
        x: { ticks: { color: tickColor }, grid: { display: false } }
      }
    }
  });
}

function renderMonthlyChart(tasks) {
  const canvas = document.getElementById('prog-monthly-chart');
  if (!canvas || typeof Chart === 'undefined') return;
  if (monthlyChart) monthlyChart.destroy();

  const labels = [];
  const counts = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    labels.push(d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }));
    counts.push(
      tasks.filter((t) => t.status === 'Completed' && t.completed_at && t.completed_at.slice(0, 7) === ym).length
    );
  }

  const { gridColor, tickColor } = getChartTheme();
  monthlyChart = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Completed Tasks',
          data: counts,
          borderColor: '#16845B',
          backgroundColor: 'rgba(22, 132, 91, 0.14)',
          fill: true,
          tension: 0.35,
          pointRadius: 4,
          pointBackgroundColor: '#16845B'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { stepSize: 1, precision: 0, color: tickColor }, grid: { color: gridColor } },
        x: { ticks: { color: tickColor }, grid: { display: false } }
      }
    }
  });
}

initProgressPage();
