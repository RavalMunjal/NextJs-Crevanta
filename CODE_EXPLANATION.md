# CREVANTA — Simple File-by-File Code Explanation

This document explains the important files in **CREVANTA** using plain language so a Next.js student can trace how data flows from the UI to the API and MongoDB.

---

## 1. Layout & Theme Files

### `app/layout.js`
- **Purpose**: Root layout wrapping every page in the application.
- **Important Variables**: `sora`, `jakarta`, `plexMono` (loaded via `next/font/google`), `metadata` (page title and SEO description).
- **Connections**: Renders `<LayoutShell>{children}</LayoutShell>` and attaches font CSS variables to `<html>`.

### `app/globals.css` & `tailwind.config.js`
- **Purpose**: Defines the **CREVANTA** color variables (Midnight Plum `#302735`, Warm Ivory `#FAF6F0`, Dusty Mauve `#826C7B`, Burnt Clay `#CE755D`, Botanical Sage `#557D65`) and font families (`font-heading`, `font-sans`, `font-mono`).

### `components/BrandLogo.jsx` & `app/icon.svg`
- **Purpose**: Renders the original geometric hexagon-and-growth SVG logo for CREVANTA in the sidebar and browser favicon tab.

### `components/Sidebar.jsx`, `components/Header.jsx`, `components/LayoutShell.jsx`
- **Purpose**: Provide shared navigation across all 8 routes (`/`, `/clients`, `/projects`, `/tasks`, `/deliverables`, `/payments`, `/reports`, `/activities`), mobile drawer toggle, educational demo notice banner, and `react-hot-toast` notifications.

---

## 2. Database & Core Helper Files

### `lib/mongodb.js`
- **Purpose**: Establishes and caches the Mongoose database connection.
- **Important Function**: `connectToDatabase()` checks `process.env.MONGODB_URI` and stores `{ conn, promise }` on `global.mongoose` so Next.js doesn't open extra connections on every request.

### `lib/calculations.js`
- **Purpose**: Holds pure math functions used by both backend routes and frontend pages.
- **Important Functions**:
  - `rupeesToPaise(rupees)` / `paiseToRupees(paise)` — Converts between INR and integer paise (`* 100` / `/ 100`).
  - `formatINR(amount, isPaise)` / `formatRsPlain(amount, isPaise)` — Formats numbers into Indian currency (`₹20,000` or `Rs. 20,000`).
  - `calculateProgress(tasks)` — Counts tasks where `status === "Completed"` and returns `Math.round((completed / total) * 100)`, clamped to `0..100`.
  - `getPaymentStatus(agreed, paid)` & `calculateBalance(agreed, payments)` — Computes `totalPaid`, `outstanding`, and `"Unpaid"` / `"Partially Paid"` / `"Fully Paid"`.

### `lib/paymentHelper.js`
- **Purpose**: Prevents race conditions when two payment requests arrive at the exact same moment.
- **Important Functions**:
  - `runWithProjectLock(projectId, taskFn)` — Chains payment writes for the same project in sequence.
  - `createPaymentSafely(...)` — Uses `mongoose.startSession()` + `session.withTransaction()` on MongoDB Atlas replica sets (with a clean fallback for standalone local MongoDB) to verify `amountPaise <= outstandingPaise` before inserting.

### `lib/utils.js`
- **Purpose**: Shared helpers for formatting and validation.
- **Important Functions**: `formatDate()`, `formatDateForInput()`, `isOverdue()`, `jsonResponse()`, `isValidEmail()`, `isValidPhone()`, `isValidHttpUrl()`, `getStatusBadgeClasses()`, `getPriorityBadgeClasses()`.

### `lib/activity.js`
- **Purpose**: Single helper `logActivity({ project, title, description, type })` that saves an `Activity` document into MongoDB without crashing the main action if logging fails.

---

## 3. Mongoose Models (`models/`)

| File | Fields & Connections |
| :--- | :--- |
| `models/Client.js` | `fullName`, `email`, `phone`, `company`, `address`, `notes`, `timestamps`. |
| `models/Project.js` | `title`, `client` (`ObjectId` ref `Client`), `description`, `budget`, `agreedAmount`, `startDate`, `deadline`, `priority`, `status`, `progress`, `timestamps`. |
| `models/Task.js` | `project` (`ObjectId` ref `Project`), `title`, `description`, `type` (`Task`/`Milestone`), `priority`, `dueDate`, `status`, `completedAt`, `timestamps`. |
| `models/Deliverable.js` | `project` (`ObjectId` ref `Project`), `title`, `description`, `dueDate`, `submissionDate`, `fileUrl`, `status`, `revisionNotes`, `history[]`, `timestamps`. |
| `models/Payment.js` | `project` (`ObjectId` ref `Project`), `amount` (paise), `paymentDate`, `paymentMethod`, `paymentType`, `referenceNumber`, `notes`, `timestamps`. |
| `models/Activity.js` | `project` (`ObjectId` ref `Project`), `title`, `description`, `type`, `createdAt`. |

---

## 4. Backend API Route Handlers (`app/api/`)

- **`app/api/clients/route.js` & `[id]/route.js`**:
  - `GET /api/clients` fetches clients, attaches `projectCount`, `totalPaidPaise`, and `outstandingPaise`, and supports `?search=` and `?filter=`.
  - `DELETE /api/clients/[id]` counts projects for that client and returns `409 Conflict` if any exist.
- **`app/api/projects/route.js` & `[id]/route.js`**:
  - `GET /api/projects/[id]` fetches the project plus its tasks, deliverables, payments, activities, and `calculateBalance()`.
  - `PATCH /api/projects/[id]` blocks lowering `agreedAmount` below already received payments.
- **`app/api/tasks/route.js` & `[id]/route.js`**:
  - `POST`, `PATCH`, and `DELETE` all re-query the project's tasks, call `calculateProgress(allTasks)`, and save the updated `progress` onto `Project`.
- **`app/api/deliverables/route.js` & `[id]/route.js`**:
  - Validates URLs with `isValidHttpUrl()`, updates `submissionDate` on `"Submitted"`, appends to `history[]` on status transitions, and logs activities.
- **`app/api/payments/route.js` & `[id]/route.js`**:
  - `POST` calls `createPaymentSafely()` so concurrent requests cannot overpay.
  - `PATCH` checks `availableBalance = agreedAmount - otherPayments` before updating.
- **`app/api/dashboard/route.js`**:
  - Queries all collections in parallel via `Promise.all` and builds KPI metrics, `taskOverview`, `topClients`, `monthlyRevenue`, `projectStatusDistribution`, `upcomingDeadlines`, and `recentActivities`.
- **`app/api/reports/route.js`**:
  - Filters projects by `client` & `status`, then filters `tasks` and `payments` to only those `filteredProjectIds` (plus `startDate`/`endDate`), ensuring charts and exports always match the selected filters.

---

## 5. Frontend Pages & PDF/CSV Generators

- **`app/page.js`**: Dashboard page fetching `/api/dashboard`, rendering 8 `StatCard`s, Recharts charts (`DashboardCharts.jsx`), Task Progress Overview, Top Clients, Recent Projects, Deadlines, Payments, Activities, and quick modals (`TaskForm`, `PaymentForm`).
- **`app/projects/[id]/page.js`**: Unified Project Workspace with tabs for Overview, Tasks & Milestones, Deliverables, Payments, and Activity History—allowing full project management without leaving the page.
- **`app/tasks/page.js`**: 3-column Kanban board (`To Do`, `In Progress`, `Completed`) with overdue/milestone summary cards and inline status dropdowns.
- **`app/deliverables/page.js`**: Table with Submit/Resubmit URL modal, Approve button, Request Revision modal, and Update History modal.
- **`app/payments/page.js`**: Searchable, filterable ledger with `generatePaymentReceiptPDF()` download button per row.
- **`app/reports/page.js`**: Multi-chart analytics page wired to `generateFinancialSummaryPDF()`, `generateProjectSummaryPDF()`, and `generatePaymentsCSV()`.
- **`lib/pdfReceipt.js` & `lib/exportReports.js`**: Use `jsPDF` with Midnight Plum / Burnt Clay / Warm Ivory colors and `Rs.` currency formatting to generate real downloadable PDFs, plus `Blob` CSV generation.
