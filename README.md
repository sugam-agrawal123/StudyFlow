# StudyFlow – Student Task & Assignment Manager

> **Plan smart. Study better. Stay ahead.**

A responsive web app that helps college students manage assignments, exams, projects and study material in one place. Tasks are grouped by subject, files are stored privately, and each student's data is isolated at the database level with PostgreSQL Row Level Security.

*B.Tech CSE Minor Project*

## Features

- **Auth & Profile:** sign up, login, logout, session persistence, password reset; profile with college, course, branch and semester
- **Dashboard:** Total / Pending / Completed / Overdue cards, today's tasks, 7-day deadlines, recent activity, progress bar, weekly productivity chart, quick-add modals
- **Tasks:** CRUD, search, filter tabs (All, Today's, Upcoming, Pending, Completed, Overdue), subject/type/priority filters, sorting, optional reminders
  - Types: Assignment, Study, Project, Exam · Priorities: Low, Medium, High · Statuses: Pending, In Progress, Completed
- **Subjects:** colour tags, subject-wise progress, linked tasks and notes
- **Notes & Materials:** upload PDF, DOC, DOCX, PPT, PPTX, JPG, PNG (up to 10 MB) to a private bucket; signed-URL preview and download
- **Calendar:** Monthly and Agenda views with status colours
- **Notifications:** in-app centre with unread badge; reminders checked while the app is open
- **Analytics:** completion rate, on-time rate, subject-wise progress, weekly and 6-month charts (task productivity metrics, not grades)

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | HTML5, CSS3 (light/dark themes, responsive sidebar + mobile drawer), Vanilla JavaScript (ES Modules) |
| Charts | Chart.js 4.x |
| Backend (BaaS) | Supabase: PostgreSQL, Auth, Row Level Security, Private Storage |

## Database & Security

Seven tables: `profiles`, `subjects`, `tasks`, `notes`, `reminders`, `notifications`, `activity_logs`.

- Row Level Security on every table, using `auth.uid()`
- Private `study-materials` bucket with owner-only policies
- Files are opened only through signed URLs

## Getting Started

1. Clone the repo:
   ```bash
   git clone https://github.com/<your-username>/<your-repo>.git
   cd <your-repo>
   ```
2. Create a [Supabase](https://supabase.com) project, then:
   - create the 7 tables and enable RLS with owner-only policies
   - create a **private** bucket named `study-materials`
   - enable Email auth and set your Site URL
3. Add your project keys in the config file (use the **anon** key only, never `service_role`):
   ```js
   const SUPABASE_URL = "https://<project-ref>.supabase.co";
   const SUPABASE_ANON_KEY = "<anon-public-key>";
   ```
4. Serve the folder with a static server (e.g. VS Code Live Server) and open it in the browser. ES Modules don't work from `file://`.

## Limitations & Future Scope

- Reminders work only while the app is open. Closed-browser reminders need a Supabase Edge Function (planned).
- Planned: PWA, mobile apps, classmate sharing, timetable import, study-plan suggestions.

## License

_Add a license (e.g. MIT) or "All rights reserved"._
