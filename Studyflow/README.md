# StudyFlow — Student Task & Assignment Manager

**Tagline:** *"Plan smart. Study better. Stay ahead."*

StudyFlow is a responsive, SaaS-style student productivity web application built with **HTML5, CSS3, Vanilla JavaScript, Chart.js, and Supabase** (PostgreSQL, Auth, Row Level Security, and private Storage). Designed for a B.Tech CSE project, the codebase is modular, well-documented, and easy to explain during presentations or vivas.

---

## 1. Technology Stack

- **Frontend:** HTML5, CSS3 (custom design system with Light & Dark themes), Vanilla JavaScript (ES Modules)
- **Charts:** Chart.js 4.x (CDN)
- **Backend Platform:** Supabase
  - **Database:** Supabase PostgreSQL (`profiles`, `subjects`, `tasks`, `notes`, `reminders`, `notifications`, `activity_logs`)
  - **Authentication:** Supabase Auth (Email/Password registration, login, session persistence, password reset)
  - **File Storage:** Supabase Storage (private `study-materials` bucket with owner-only RLS policies)
  - **Security:** PostgreSQL Row Level Security (RLS) using `auth.uid()` and cross-table ownership validation

> **Strict Constraints Observed:** No PHP, no MySQL, no separate Node.js/Express server, no React/Vue/Angular, no hardcoded fake data, and no `service_role` key in browser code.

---

## 2. Project Structure

```text
Studyflow/
├── index.html                  # Public landing page
├── login.html                  # Student login page
├── signup.html                 # Student registration + academic profile fields
├── forgot-password.html        # Password reset request & recovery update page
├── dashboard.html              # Dynamic overview, stats, today's tasks & weekly chart
├── tasks.html                  # Full Task CRUD, search, filters, sorting & reminders
├── subjects.html               # Subject CRUD, completion progress & linked tasks/notes
├── notes.html                  # Private study material uploads, previews & downloads
├── calendar.html               # Monthly & Agenda deadline calendar
├── progress.html               # Productivity analytics (Chart.js + on-time metrics)
├── profile.html                # Profile editor, theme & reminder settings, security
├── assets/
│   ├── css/
│   │   ├── styles.css          # Design tokens, dark mode, components & layout
│   │   └── responsive.css      # Tablet & mobile breakpoints
│   └── js/
│       ├── config.js           # Supabase URL/Anon key config & file upload constants
│       ├── supabaseClient.js   # Supabase client, auth guards & profile/activity helpers
│       ├── ui.js               # App shell, theme toggle, modals, toasts & notification center
│       ├── auth.js             # Login, signup & password recovery logic
│       ├── dashboard.js        # Dashboard queries, quick modals & weekly chart
│       ├── tasks.js            # Task CRUD, filters, search, sorting & reminders
│       ├── subjects.js         # Subject CRUD & subject-wise task/note summaries
│       ├── notes.js            # Private Storage uploads, signed previews & downloads
│       ├── calendar.js         # Month/Agenda calendar rendering & task detail modal
│       ├── progress.js         # Dynamic completion & on-time productivity charts
│       └── profile.js          # Profile updates, preferences & password update
└── supabase/
    ├── schema.sql              # All 7 tables, indexes, triggers & RLS policies
    └── storage-policies.sql    # Private `study-materials` bucket & storage RLS policies
```

---

## 3. Supabase Setup Instructions

### Step 1: Create a Supabase Project
1. Sign in at [supabase.com](https://supabase.com/) and create a new project.
2. Wait for the PostgreSQL database to finish provisioning.

### Step 2: Run the Database Schema & RLS Script
1. In your Supabase Dashboard, open **SQL Editor → New Query**.
2. Copy the entire contents of `supabase/schema.sql` and click **Run**.
3. Verify that all 7 tables (`profiles`, `subjects`, `tasks`, `notes`, `reminders`, `notifications`, `activity_logs`) are created with RLS enabled.

### Step 3: Run the Storage Bucket & Policies Script
1. Open a new query in **SQL Editor**.
2. Copy the entire contents of `supabase/storage-policies.sql` and click **Run**.
3. Confirm in **Storage → Buckets** that a **private** bucket named `study-materials` exists with a 10 MB file size limit.

### Step 4: Configure Authentication URLs
1. In Supabase Dashboard, go to **Authentication → URL Configuration**.
2. Set **Site URL** to your local or deployed URL (e.g., `http://localhost:5500` or `http://localhost:8000`).
3. Add `http://localhost:5500/**` and `http://localhost:8000/**` (or your production domain) to **Redirect URLs** so email verification and password reset links work properly.

### Step 5: Connect Frontend Credentials
You have two options:
- **Option A (Code Config):** Edit `assets/js/config.js` and fill in `url` and `anonKey` from **Project Settings → API** (use only the **anon / publishable** key, never `service_role`).
- **Option B (In-Browser Setup Screen):** Launch the app without editing `config.js`. StudyFlow will display the **Connect StudyFlow to Supabase** setup form where you can paste your Project URL and Anon Key (saved to browser `localStorage`).

---

## 4. Running Locally

Because StudyFlow uses native ES Modules (`<script type="module">`), serve the folder over a local HTTP server rather than opening `.html` via `file://`.

```bash
# Option 1: Python built-in server
cd Studyflow
python3 -m http.server 8000
# Open http://localhost:8000/index.html

# Option 2: VS Code Live Server extension
# Right-click index.html -> "Open with Live Server"
```

---

## 5. Module Walkthrough

1. **Authentication (`auth.js`, `supabaseClient.js`):**
   - Uses `supabase.auth.signUp`, `signInWithPassword`, `signOut`, and `resetPasswordForEmail`.
   - A PostgreSQL trigger (`handle_new_user`) automatically inserts the student's profile into `public.profiles` upon registration, even if email confirmation is enabled.
   - Protected pages call `requireAuth()` on load and redirect unauthenticated visitors to `login.html`.
2. **Dashboard (`dashboard.js`):**
   - Queries `tasks`, `subjects`, and `activity_logs` dynamically to compute Total, Pending, Completed, and Overdue counts, Today's Tasks, Upcoming Deadlines (7 days), and a Chart.js Weekly Productivity bar chart.
   - Includes **Quick Add Task** and **Quick Add Subject** modals.
3. **Task Management (`tasks.js`):**
   - Supports full CRUD, completion/reopen toggles, search, multi-filter tabs (`All`, `Today's`, `Upcoming`, `Pending`, `Completed`, `Overdue`), dropdown filters (Subject, Type, Priority), sorting, and optional in-app reminders stored in `reminders`.
4. **Subject Management (`subjects.js`):**
   - Manages subjects (`subject_name`, `subject_code`, `color`) with per-subject task completion progress bars and a detail modal showing linked tasks and notes.
   - Deleting a subject sets `subject_id` to `NULL` (`ON DELETE SET NULL`) so student tasks and notes are never lost.
5. **Notes & Study Materials (`notes.js`):**
   - Validates allowed types (`PDF`, `DOC`, `DOCX`, `PPT`, `PPTX`, `JPG`, `PNG`) and size (≤ 10 MB) on the client and database/storage layers.
   - Uploads bytes to `<user_id>/<uuid>-<filename>` inside the private `study-materials` bucket and opens files via short-lived signed URLs (`createSignedUrl`).
6. **Academic Calendar (`calendar.js`):**
   - Provides Monthly and Agenda views with color-coded task status badges and clickable task detail modals.
7. **Notifications & Reminders (`ui.js`):**
   - Polls due `reminders` every 30 seconds while the browser tab is open, generates `notifications` rows, updates the unread bell counter, and optionally triggers browser `Notification` popups if permitted by the user.
8. **Progress & Analytics (`progress.js`):**
   - Calculates completion percentage, on-time completion rate, subject-wise progress, weekly completed tasks, and 6-month completion trends. Explicitly labels metrics as task productivity, not academic grades.

---

## 6. Features Requiring Additional Server-Side Configuration

- **Background / Closed-Browser Reminders:** Client-side JavaScript timers only run while StudyFlow is open in a browser tab. Reliable email or push reminders when the browser is closed require a scheduled **Supabase Edge Function** (e.g., triggered via `pg_cron`) reading `public.reminders` where `is_sent = false`.
- **Custom SMTP for Auth Emails:** Supabase's built-in email sender has rate limits for development; configure a custom SMTP provider under **Authentication → SMTP Settings** for production use.
