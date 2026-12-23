/**
 * StudyFlow LocalStorage Backend
 * ---------------------------------------------------------------------------
 * Runs StudyFlow 100% locally in the browser using localStorage (no external
 * database, no authentication wall, no network requests).
 */

const DB_PREFIX = 'studyflow_local_db_';
const FILE_PREFIX = 'studyflow_local_file_';
const LOCAL_USER_ID = 'local-student';

function getTable(tableName) {
  try {
    const raw = localStorage.getItem(DB_PREFIX + tableName);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTable(tableName, rows) {
  localStorage.setItem(DB_PREFIX + tableName, JSON.stringify(rows));
}

function genId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2, 9);
}

function ensureDefaultProfile() {
  const profiles = getTable('profiles');
  let profile = profiles.find((p) => p.user_id === LOCAL_USER_ID);
  if (!profile) {
    const now = new Date().toISOString();
    profile = {
      user_id: LOCAL_USER_ID,
      full_name: 'Student',
      email: 'student@studyflow.local',
      college: '',
      course: 'B.Tech',
      branch: 'CSE',
      semester: '1',
      theme_preference: localStorage.getItem('studyflow_theme') || 'light',
      reminders_enabled: true,
      browser_notifications_enabled: false,
      default_reminder_minutes: 60,
      created_at: now,
      updated_at: now
    };
    saveTable('profiles', [profile]);
  }
  return profile;
}

function attachJoins(tableName, rows, selectStr) {
  if (!selectStr) return rows;
  const wantsSubjects = selectStr.includes('subjects(');
  const wantsTasks = selectStr.includes('tasks(');

  const subjects = wantsSubjects ? getTable('subjects') : [];
  const tasks = wantsTasks ? getTable('tasks') : [];

  return rows.map((row) => {
    const copy = { ...row };
    if (wantsSubjects) {
      copy.subjects = subjects.find((s) => s.id === row.subject_id) || null;
    }
    if (wantsTasks) {
      copy.tasks = tasks.find((t) => t.id === row.task_id) || null;
    }
    return copy;
  });
}

class LocalQueryBuilder {
  constructor(tableName) {
    this.tableName = tableName;
    this.op = 'select';
    this.selectStr = '*';
    this.payload = null;
    this.filters = [];
    this.orderBy = null;
    this.limitCount = null;
    this.expectSingle = false;
    this.expectMaybeSingle = false;
    this.returnRows = false;
  }

  select(cols = '*') {
    if (this.op === 'insert' || this.op === 'update') {
      this.returnRows = true;
    } else {
      this.op = 'select';
    }
    this.selectStr = cols;
    return this;
  }

  insert(data) {
    this.op = 'insert';
    this.payload = data;
    return this;
  }

  update(data) {
    this.op = 'update';
    this.payload = data;
    return this;
  }

  delete() {
    this.op = 'delete';
    return this;
  }

  eq(col, val) {
    this.filters.push({ type: 'eq', col, val });
    return this;
  }

  lte(col, val) {
    this.filters.push({ type: 'lte', col, val });
    return this;
  }

  order(col, { ascending = true } = {}) {
    this.orderBy = { col, ascending };
    return this;
  }

  limit(n) {
    this.limitCount = n;
    return this;
  }

  single() {
    this.expectSingle = true;
    return this;
  }

  maybeSingle() {
    this.expectMaybeSingle = true;
    return this;
  }

  _matches(row) {
    return this.filters.every((f) => {
      if (f.type === 'eq') return row[f.col] === f.val;
      if (f.type === 'lte') return String(row[f.col] ?? '') <= String(f.val ?? '');
      return true;
    });
  }

  _execute() {
    try {
      const now = new Date().toISOString();
      let rows = getTable(this.tableName);

      if (this.op === 'select') {
        let result = rows.filter((r) => this._matches(r));
        if (this.orderBy) {
          const { col, ascending } = this.orderBy;
          result.sort((a, b) => {
            const av = String(a[col] ?? '');
            const bv = String(b[col] ?? '');
            return ascending ? av.localeCompare(bv) : bv.localeCompare(av);
          });
        }
        if (this.limitCount !== null) {
          result = result.slice(0, this.limitCount);
        }
        result = attachJoins(this.tableName, result, this.selectStr);

        if (this.expectSingle) {
          return { data: result[0] || null, error: result[0] ? null : { message: 'Record not found' } };
        }
        if (this.expectMaybeSingle) {
          return { data: result[0] || null, error: null };
        }
        return { data: result, error: null };
      }

      if (this.op === 'insert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const inserted = items.map((item) => ({
          id: item.id || genId(),
          created_at: item.created_at || now,
          updated_at: item.updated_at || now,
          uploaded_at: item.uploaded_at || now,
          activity_time: item.activity_time || now,
          ...item
        }));
        rows.push(...inserted);
        saveTable(this.tableName, rows);

        if (this.expectSingle) {
          return { data: inserted[0], error: null };
        }
        return { data: inserted, error: null };
      }

      if (this.op === 'update') {
        const updated = [];
        rows = rows.map((r) => {
          if (this._matches(r)) {
            const next = { ...r, ...this.payload, updated_at: now };
            updated.push(next);
            return next;
          }
          return r;
        });
        saveTable(this.tableName, rows);

        if (this.expectSingle) {
          return { data: updated[0] || null, error: null };
        }
        return { data: updated, error: null };
      }

      if (this.op === 'delete') {
        // Cascade cleanup for tasks -> reminders & notifications
        if (this.tableName === 'tasks') {
          const deletedIds = new Set(rows.filter((r) => this._matches(r)).map((r) => r.id));
          if (deletedIds.size > 0) {
            saveTable(
              'reminders',
              getTable('reminders').filter((rem) => !deletedIds.has(rem.task_id))
            );
            saveTable(
              'notifications',
              getTable('notifications').filter((n) => !deletedIds.has(n.task_id))
            );
          }
        }
        // Set null on tasks & notes when subject is deleted
        if (this.tableName === 'subjects') {
          const deletedIds = new Set(rows.filter((r) => this._matches(r)).map((r) => r.id));
          if (deletedIds.size > 0) {
            saveTable(
              'tasks',
              getTable('tasks').map((t) => (deletedIds.has(t.subject_id) ? { ...t, subject_id: null } : t))
            );
            saveTable(
              'notes',
              getTable('notes').map((n) => (deletedIds.has(n.subject_id) ? { ...n, subject_id: null } : n))
            );
          }
        }

        const remaining = rows.filter((r) => !this._matches(r));
        saveTable(this.tableName, remaining);
        return { data: null, error: null };
      }

      return { data: null, error: null };
    } catch (err) {
      return { data: null, error: { message: err?.message || 'LocalStorage error' } };
    }
  }

  then(resolve, reject) {
    return Promise.resolve(this._execute()).then(resolve, reject);
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

const localClient = {
  from(tableName) {
    return new LocalQueryBuilder(tableName);
  },
  storage: {
    from() {
      return {
        async upload(path, file) {
          try {
            const dataUrl = await readFileAsDataUrl(file);
            localStorage.setItem(FILE_PREFIX + path, dataUrl);
            return { data: { path }, error: null };
          } catch (err) {
            return {
              data: null,
              error: { message: 'File is too large for browser localStorage (try under 3 MB).' }
            };
          }
        },
        async createSignedUrl(path) {
          const dataUrl = localStorage.getItem(FILE_PREFIX + path);
          if (!dataUrl) {
            return { data: null, error: { message: 'File not found in localStorage.' } };
          }
          return { data: { signedUrl: dataUrl }, error: null };
        },
        async download(path) {
          const dataUrl = localStorage.getItem(FILE_PREFIX + path);
          if (!dataUrl) {
            return { data: null, error: { message: 'File not found in localStorage.' } };
          }
          return { data: dataUrlToBlob(dataUrl), error: null };
        },
        async remove(paths) {
          (paths || []).forEach((p) => localStorage.removeItem(FILE_PREFIX + p));
          return { data: null, error: null };
        }
      };
    }
  },
  auth: {
    async getSession() {
      const profile = ensureDefaultProfile();
      return {
        data: {
          session: {
            user: { id: LOCAL_USER_ID, email: profile.email }
          }
        },
        error: null
      };
    },
    async signOut() {
      return { error: null };
    },
    async updateUser() {
      return { data: { user: { id: LOCAL_USER_ID } }, error: null };
    }
  }
};

export function isSupabaseConfigured() {
  return true;
}

export function getActiveSupabaseConfig() {
  return { url: 'localStorage', anonKey: 'local', source: 'localStorage' };
}

export function saveSupabaseConfigToLocalStorage() {}
export function clearLocalSupabaseConfig() {}

export function getSupabaseClient() {
  return localClient;
}

export async function ensureStudentProfile() {
  return ensureDefaultProfile();
}

export async function requireAuth() {
  const profile = ensureDefaultProfile();
  const user = { id: LOCAL_USER_ID, email: profile.email };
  return {
    configured: true,
    supabase: localClient,
    session: { user },
    user,
    profile
  };
}

export async function redirectIfAuthenticated() {
  window.location.replace('dashboard.html');
  return true;
}

export async function logActivity(supabase, userId, taskId, action) {
  try {
    await supabase.from('activity_logs').insert({
      user_id: userId,
      task_id: taskId || null,
      action
    });
  } catch (err) {
    console.warn('Activity log skipped:', err);
  }
}

export async function createNotification(supabase, userId, taskId, title, message) {
  try {
    await supabase.from('notifications').insert({
      user_id: userId,
      task_id: taskId || null,
      title,
      message,
      is_read: false
    });
  } catch (err) {
    console.warn('Notification insert skipped:', err);
  }
}
