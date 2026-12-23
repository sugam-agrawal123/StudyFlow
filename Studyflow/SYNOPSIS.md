# PROJECT SYNOPSIS

**TITLE OF THE PROJECT:**  
**STUDYFLOW – STUDENT TASK & ASSIGNMENT MANAGER**

*A Minor Project Synopsis*  
*Submitted in partial fulfillment of the requirements for the award of the Degree of*  
**Bachelor of Technology** in **Computer Science and Engineering**  
Submitted to **Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV), Bhopal (M.P.)**  
**Department of Computer Science and Engineering**  
**Bansal Institute of Science & Technology, Bhopal**

---

## Abstract

Students in higher education frequently manage assignments, exam schedules, project milestones, and lecture notes across disconnected tools such as notebooks, messaging apps, and local folders. This fragmentation increases the risk of missed deadlines and misplaced study materials. **StudyFlow** (*"Plan smart. Study better. Stay ahead."*) is a responsive, full-stack student productivity web application designed to centralize academic task management, subject organization, deadline tracking, private study material storage, and productivity analytics in a single workspace. Built using **HTML5, CSS3, Vanilla JavaScript (ES Modules), Chart.js, and Supabase** (PostgreSQL, Authentication, Row Level Security, and private Storage), StudyFlow provides authenticated student accounts, real-time CRUD operations, a monthly/agenda academic calendar, in-app reminders, and dynamic progress visualizations while strictly isolating each student's data at the database and storage layers.

---

## Chapter 1: Introduction

### 1.1 Introduction
Academic life in engineering and degree programs involves simultaneous coursework across multiple subjects—including assignments, laboratory submissions, projects, and exam preparation. Managing these responsibilities manually or across generic note-taking and chat applications often leads to poor visibility of upcoming deadlines and disorganized study resources.

**StudyFlow** is a modern, SaaS-style web application tailored specifically for college students. It unifies task management, subject-wise categorization, cloud-based note storage, deadline calendars, and productivity tracking into an intuitive, responsive interface supporting both Light and Dark themes.

### 1.2 Purpose
The primary purpose of StudyFlow is to:
- Replace scattered academic tracking with a single, structured digital workspace.
- Enable students to prioritize coursework by due date, task type (*Assignment, Study, Project, Exam*), and priority (*Low, Medium, High*).
- Provide secure, private cloud storage for lecture notes and study materials (`PDF`, `DOC/DOCX`, `PPT/PPTX`, `JPG`, `PNG`).
- Offer transparent task-productivity analytics (completion rate, on-time rate, and weekly/monthly trends) without misrepresenting them as academic grades.

---

## Chapter 2: Literature Survey

### 2.1 Gap Identification / Problem Statement
Existing general-purpose productivity tools (such as generic to-do lists, spreadsheets, or messaging-app self-chats) present several gaps for college students:
1. **Lack of Academic Context:** Generic task apps do not natively group tasks and study files together under college subjects and course codes.
2. **Scattered Study Materials:** Lecture slides and PDFs are often stored separately from the assignments and exams they belong to.
3. **No Unified Deadline & Progress View:** Students lack a combined view of today's tasks, overdue work, calendar deadlines, and subject-wise completion progress.
4. **Privacy & Access Control:** Simple student projects often store credentials insecurely or lack database-level isolation between users.

**Problem Statement:** To design and implement a secure, responsive, and easy-to-use student task and assignment management web application backed by a managed PostgreSQL database, authentication, and private file storage, ensuring strict per-user data isolation.

---

## Chapter 3: Objectives

1. **Authentication & Student Profiles:** Implement secure sign-up, login, logout, session persistence, and password recovery using Supabase Auth, linked to a `profiles` table storing academic details (College, Course, Branch, Semester).
2. **Task & Assignment Management:** Provide full CRUD operations, search, multi-criteria filtering (*All, Today's, Upcoming, Pending, Completed, Overdue*), sorting, and completion/reopen workflows.
3. **Subject-Wise Organization:** Allow students to create, edit, and delete subjects with color tags and view subject-wise task completion progress.
4. **Private Notes & Study Materials:** Enable secure file uploads (`PDF`, `DOC`, `DOCX`, `PPT`, `PPTX`, `JPG`, `PNG` up to 10 MB) to a private Supabase Storage bucket with signed-URL previews and downloads.
5. **Academic Calendar & Notifications:** Display tasks on Monthly and Agenda calendar views with status indicators, alongside an in-app notification center and reminder preferences.
6. **Productivity Analytics:** Visualize total, pending, completed, overdue, and on-time task metrics using Chart.js.
7. **Database & Storage Security:** Enforce PostgreSQL Row Level Security (RLS) on every table using `auth.uid()` and restrict Storage access to the authenticated file owner.

---

## Chapter 4: Methodology

### 4.1 Description
StudyFlow follows a **client-serverless (BaaS) architecture**. The browser-based frontend communicates directly with **Supabase** over HTTPS using the official `@supabase/supabase-js` v2 client and the public `anon` key. All authorization and data isolation are enforced server-side by PostgreSQL **Row Level Security (RLS)** policies and Storage bucket policies.

### 4.2 Material / Machine / Method Used
- **Frontend:** HTML5, CSS3 (custom responsive design system with Light/Dark themes), Vanilla JavaScript (ES Modules)
- **Data Visualization:** Chart.js 4.x
- **Backend-as-a-Service (BaaS):** Supabase
  - **Database:** Supabase PostgreSQL (`profiles`, `subjects`, `tasks`, `notes`, `reminders`, `notifications`, `activity_logs`)
  - **Authentication:** Supabase Auth (with automatic profile creation trigger `handle_new_user`)
  - **File Storage:** Supabase Storage (private `study-materials` bucket)
  - **Security:** PostgreSQL Row Level Security (RLS) & owner-scoped Storage policies
- **Development & Testing Tools:** VS Code, Python HTTP Server (`http.server`), Modern Web Browser (Chrome/Edge/Safari)

### 4.3 Requirements
**Hardware Requirements:**
- Processor: Dual-Core 1.8 GHz or higher
- RAM: 4 GB minimum (8 GB recommended)
- Storage: 500 MB free disk space
- Internet connection for Supabase cloud APIs

**Software Requirements:**
- Operating System: Windows 10/11, macOS, or Linux
- Browser: Google Chrome, Mozilla Firefox, Microsoft Edge, or Safari (latest version)
- Local Server: Python 3 (`python3 -m http.server`) or VS Code Live Server
- Backend: Supabase Cloud Account (Free Tier)

---

## Chapter 5: Result & Discussion, Conclusions, and Future Scope

### 5.1 Result & Discussion
The StudyFlow web application was successfully implemented and verified across all 11 HTML pages and 11 modular JavaScript files. Key results include:
- **Authenticated Workspace:** Unauthenticated users are automatically redirected to `login.html`; authenticated sessions persist across page refreshes.
- **Dynamic Dashboard & Analytics:** Task counts, Today's Tasks, Upcoming Deadlines, Weekly Productivity, and 6-Month Completion charts update dynamically from PostgreSQL records.
- **Secure File Handling:** Study materials are stored in a private `study-materials` bucket under `<user_id>/<uuid>-<filename>` and accessed only via short-lived signed URLs.

### 5.2 Conclusions
StudyFlow demonstrates how a clean, beginner-friendly frontend (HTML5, CSS3, Vanilla JS) combined with a modern Backend-as-a-Service (Supabase PostgreSQL, Auth, RLS, and Storage) can deliver a production-style, secure student productivity platform without requiring a custom PHP or Node.js server.

### 5.3 Future Scope
- **Server-Side Background Reminders:** Deploying a scheduled Supabase Edge Function (via `pg_cron`) to send email or push notifications even when the browser is closed.
- **Pomodoro & Study Timer:** Integrating a built-in focus timer linked to tasks.
- **PDF Progress Reports:** Exporting semester productivity summaries as downloadable PDFs.
- **AI Study Planner:** Suggesting daily study schedules based on upcoming exam dates and task priorities.

---

## References

1. Supabase Documentation, *PostgreSQL Row Level Security, Auth & Storage*, Supabase Inc., 2025.
2. Mozilla Developer Network (MDN), *HTML5, CSS3, and JavaScript ES Modules Reference*, Mozilla Foundation, 2025.
3. Chart.js Documentation, *Simple yet flexible JavaScript charting*, Chart.js Contributors, 2025.
