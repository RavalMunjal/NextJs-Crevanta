# CREVANTA — Freelance Project & Client Management Platform

**Create. Manage. Grow.**

[![Next.js 14](https://img.shields.io/badge/Next.js-14.2-302735?logo=next.js)](https://nextjs.org/)
[![React 18](https://img.shields.io/badge/React-18-302735?logo=react)](https://react.js.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-CE755D?logo=tailwind-css)](https://tailwindcss.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9-557D65?logo=mongodb)](https://www.mongodb.com/)

A complete, responsive, full-stack freelance business management workspace built with **Next.js 14 App Router**, **React**, **Tailwind CSS**, and **MongoDB Atlas / Mongoose**.

Official College Problem Statement:
[Project No. 2 — Freelance Project & Client Management Platform](https://github.com/RavalMunjal/CGxSU_Semester_1/blob/main/Semester_3/NextJS/nextjs-portfolio-project.md)

---

## Brand Identity & Visual System

- **Platform Name**: CREVANTA
- **Tagline**: Create. Manage. Grow.
- **Color System**:
  - Midnight Plum (`#302735`) — Sidebar, primary actions, headings
  - Warm Ivory (`#FAF6F0`) — Application background
  - Dusty Mauve (`#826C7B`) — Secondary UI accents
  - Burnt Clay (`#CE755D`) — Highlight buttons and visual indicators
  - Botanical Sage (`#557D65`) — Paid/completed statuses
- **Typography**: `Sora` (headings and KPI numbers), `Plus Jakarta Sans` (body, tables, forms), `IBM Plex Mono` (transaction and ID references).

---

## Core Features

1. **CREVANTA Command Center (`/`)**:
   - Real-time MongoDB metrics: Total Clients, Total Projects, Active Projects, Completed Projects, Total Earnings, Outstanding Payments, Pending Tasks, Overdue Tasks.
   - Monthly Revenue Bar Chart, Project Status Distribution Donut Chart, Task Progress Overview, Top Clients by Revenue, Recent Projects, Upcoming Deadlines, Recent Payments, and Recent Activity Feed.
   - Quick Actions: Add Client, Create Project, Add Task, Record Payment.

2. **Client Management (`/clients`, `/clients/[id]`)**:
   - Full CRUD operations, search by name/company/email, filter by company/individual/project/outstanding status.
   - Client Profile page showing associated projects, payment history, total agreed value, collected revenue, and outstanding balance.
   - Safe deletion check prevents deleting clients that still have projects.

3. **Project Management & Unified Workspace (`/projects`, `/projects/[id]`)**:
   - Full CRUD operations, search, client/status/priority filters, sorting (newest, deadline, budget), Card View vs. List View, and overdue highlighting.
   - Unified Project Workspace (`/projects/[id]`) to manage tasks, milestones, deliverables, payments, status updates, and PDF summaries from one screen.
   - Safe deletion check blocks deleting projects with dependent tasks, deliverables, or payments.

4. **Tasks & Milestones (`/tasks`)**:
   - Three-column Kanban board (`To Do`, `In Progress`, `Completed`) with search, project/status/priority/type/deadline filters, and overdue & milestone counters.
   - Automatic project progress recalculation: $\text{Progress} = \text{round}((\text{Completed} / \text{Total}) \times 100)$.

5. **Deliverable Pipeline (`/deliverables`)**:
   - Manage deliverables through `Pending`, `Submitted`, `Approved`, and `Revision Required` statuses.
   - External URL validation (`http://` / `https://`), submission timestamp recording, revision feedback notes, resubmission flow, and an **Update History** modal.

6. **Payments & Financial Ledger (`/payments`)**:
   - Manual payment tracking (`Advance`, `Partial`, `Final`) across `UPI`, `Bank Transfer`, `Cash`, `Card`, `Other`.
   - Integer paise storage (`1 INR = 100 Paise`) to prevent floating-point rounding errors.
   - Concurrency-safe overpayment prevention (`createPaymentSafely`), negative/zero checks, and safe project fee reduction checks.
   - Instant vector PDF Payment Receipt downloads.

7. **Reports, Analytics & Downloads (`/reports`)**:
   - Synchronized filters (`Start Date`, `End Date`, `Client`, `Project Status`).
   - Recharts visualizations: Monthly Revenue, Client Revenue, Project Status Distribution, Task Completion Statistics.
   - Real downloads using `jsPDF` and CSV blobs: Financial Summary PDF, Project Summary PDF, Payment Receipt PDF, and Payments CSV.

8. **Activity History (`/activities`)**:
   - Chronological MongoDB log for client creation/updates, project creation/updates/status changes, task & milestone completions, deliverable transitions, and payments.

---

## Technology Stack

- **Frontend**: Next.js 14 (App Router), React 18, JavaScript (JSX), Tailwind CSS
- **Backend**: Next.js API Route Handlers (Node.js runtime)
- **Database**: MongoDB Atlas & Mongoose 9
- **Charts & Icons**: Recharts, Lucide React
- **PDF & Notifications**: jsPDF, React Hot Toast

---

## Folder Structure

```
freelance-flow/
|-- app/
|   |-- api/                  # RESTful Route Handlers (clients, projects, tasks, deliverables, payments, dashboard, reports, activities)
|   |-- activities/page.js    # Chronological activity timeline
|   |-- clients/              # Client directory, new, detail profile, edit
|   |-- deliverables/page.js  # Deliverable pipeline & update history
|   |-- payments/page.js      # Payment ledger & PDF receipt downloads
|   |-- projects/             # Project portfolio, new, unified workspace, edit
|   |-- reports/page.js       # Analytics, charts, PDF & CSV downloads
|   |-- tasks/page.js         # 3-column Kanban board
|   |-- error.js              # Error boundary
|   |-- globals.css           # CREVANTA CSS variables & base styles
|   |-- icon.svg              # CREVANTA geometric SVG favicon
|   |-- layout.js             # Fonts & shared responsive layout
|   |-- loading.js            # Loading fallback
|   |-- not-found.js          # 404 page
|   `-- page.js               # CREVANTA Command Center Dashboard
|-- components/               # Simple functional React components & modals
|-- docs/                     # Audit, code explanation, and verification reports
|   |-- CODE_EXPLANATION.md
|   |-- DATA_PERSISTENCE_VERIFICATION.md
|   |-- FINAL_VERIFICATION.md
|   `-- PROJECT_AUDIT.md
|-- lib/                      # MongoDB connection, calculations, concurrency helper, PDF/CSV exports
|-- models/                   # Mongoose schemas (Client, Project, Task, Deliverable, Payment, Activity)
|-- tests/                    # Calculation, validation, and workflow tests
|-- README.md                 # Project documentation
`-- VIVA.md                   # 40+ college viva questions & simple answers
```

---

## Database Models

- **Client**: `fullName`, `email`, `phone`, `company`, `address`, `notes`, timestamps
- **Project**: `title`, `client` (ObjectId ref `Client`), `description`, `budget`, `agreedAmount`, `startDate`, `deadline`, `priority`, `status`, `progress`, timestamps
- **Task**: `project` (ObjectId ref `Project`), `title`, `description`, `type`, `priority`, `dueDate`, `status`, `completedAt`, timestamps
- **Deliverable**: `project` (ObjectId ref `Project`), `title`, `description`, `dueDate`, `submissionDate`, `fileUrl`, `status`, `revisionNotes`, `history[]`, timestamps
- **Payment**: `project` (ObjectId ref `Project`), `amount` (paise), `paymentDate`, `paymentMethod`, `paymentType`, `referenceNumber`, `notes`, timestamps
- **Activity**: `project` (ObjectId ref `Project`), `title`, `description`, `type`, `createdAt`

---

## API Routes Summary

| Route | Methods | Purpose |
| :--- | :--- | :--- |
| `/api/clients` | `GET`, `POST` | List/search/filter clients with billing summary; create client |
| `/api/clients/[id]` | `GET`, `PATCH`, `DELETE` | Client profile + projects + payments; update; safe delete |
| `/api/projects` | `GET`, `POST` | List/search/filter/sort projects; create project |
| `/api/projects/[id]` | `GET`, `PATCH`, `DELETE` | Project workspace data; update with payment guard; safe delete |
| `/api/tasks` | `GET`, `POST` | List/filter tasks; create task & recalculate progress |
| `/api/tasks/[id]` | `GET`, `PATCH`, `DELETE` | Get, update status, or delete task & recalculate progress |
| `/api/deliverables` | `GET`, `POST` | List/filter deliverables; create deliverable |
| `/api/deliverables/[id]` | `GET`, `PATCH`, `DELETE` | Submit, resubmit, approve, request revision, or delete |
| `/api/payments` | `GET`, `POST` | List/search/filter payments; concurrency-safe payment creation |
| `/api/payments/[id]` | `GET`, `PATCH`, `DELETE` | Get, update (with balance guard), or delete payment |
| `/api/dashboard` | `GET` | Executive metrics, task overview, top clients, chart series |
| `/api/reports` | `GET` | Synchronized filtered analytics and ledger datasets |
| `/api/activities` | `GET` | Activity history feed with project/type filtering |

---

## Installation & Running Locally

1. **Clone & Enter Project**:
   ```bash
   git clone https://github.com/RavalMunjal/NextJs-Crevanta.git
   cd NextJs-Crevanta/freelance-flow
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Copy `.env.example` to `.env.local` and set your MongoDB Atlas or local MongoDB URI:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/freelanceflow?retryWrites=true&w=majority
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

4. **Run Development Server**:
   ```bash
   npm run dev
   ```

5. **Run Tests, Lint & Production Build**:
   ```bash
   npm run lint
   node tests/calculations.test.js
   npm test
   npm run build
   npm run start
   ```

---

## Vercel Deployment Instructions

1. Push the repository to GitHub (`https://github.com/RavalMunjal/NextJs-Crevanta`).
2. Import the repository in **Vercel** and set the **Root Directory** if nested (or deploy directly if `package.json` is at project root).
3. Add the environment variable `MONGODB_URI` in Vercel Project Settings -> Environment Variables.
4. In **MongoDB Atlas** -> Network Access, allow access from Vercel (`0.0.0.0/0` or Vercel IP ranges) with a dedicated database user.
5. Deploy and verify `/`, `/clients`, `/projects`, `/tasks`, `/deliverables`, `/payments`, `/reports`, and `/activities`.

---

## Security & Project Limitations

- **No Authentication**: User login, registration, JWT, and role-based access control are intentionally not implemented per the official Semester 3 college project guidelines. Anyone who can access a deployed URL can view or edit records.
- **Public Deployment Warning**: Do not store real confidential client or financial data on a public Vercel deployment without adding authentication.
- **Manual Payment Tracking**: Payments are recorded manually (no live payment gateway integration).
- **100% Manual Data Entry**: No auto-seeding runs on startup or deployment; all application records are created manually via the UI forms and stored permanently in MongoDB.

---

## Links

- **GitHub Repository**: [https://github.com/RavalMunjal/NextJs-Crevanta](https://github.com/RavalMunjal/NextJs-Crevanta)
- **Live Vercel URL**: Not deployed yet (ready for Vercel deployment after setting `MONGODB_URI`).
