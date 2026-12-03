# CREVANTA — College Viva & Technical Interview Guide

**Tagline**: *Create. Manage. Grow.*  
This guide explains the complete **CREVANTA** project in simple English so any Semester 3 Next.js student can confidently answer viva questions.

---

## 42 Project-Specific Viva Questions & Simple Answers

### Project & Architecture
**Q1: What is CREVANTA?**
> A: CREVANTA is a full-stack Freelance Project & Client Management Platform built with Next.js App Router, React, Tailwind CSS, and MongoDB. It helps freelancers manage clients, projects, tasks, milestones, deliverables, payments, and financial reports in one place.

**Q2: What problem does CREVANTA solve?**
> A: Freelancers often scatter client contacts, task lists, file links, and payment notes across spreadsheets and chat apps. CREVANTA puts the entire lifecycle—from onboarding a client to downloading a payment receipt—into one unified workspace.

**Q3: Why did you choose Next.js instead of separate React + Express apps?**
> A: Next.js App Router lets us build frontend pages and backend API Route Handlers (`app/api/.../route.js`) in a single codebase, without CORS issues and with one-click deployment to Vercel.

**Q4: Why is the codebase written in JavaScript instead of TypeScript?**
> A: To keep the code clean, readable, and beginner-friendly for a Semester 3 college submission without complex type gymnastics.

**Q5: Why did you not add Login or Authentication?**
> A: According to the official CodingGita college project guidelines, authentication and authorization are not required for this submission. We also display an educational demo banner reminding users to use fictional records.

---

### Next.js & Routing
**Q6: What is the App Router in Next.js?**
> A: It is Next.js's modern routing system inside the `app/` folder where special files like `page.js`, `layout.js`, `loading.js`, `error.js`, `not-found.js`, and `route.js` define pages, layouts, and APIs.

**Q7: Explain file-based routing with examples from CREVANTA.**
> A: Each folder inside `app/` maps directly to a URL: `app/page.js` is `/`, `app/clients/page.js` is `/clients`, `app/projects/page.js` is `/projects`, `app/tasks/page.js` is `/tasks`, `app/deliverables/page.js` is `/deliverables`, `app/payments/page.js` is `/payments`, `app/reports/page.js` is `/reports`, and `app/activities/page.js` is `/activities`.

**Q8: How does dynamic routing work?**
> A: Brackets like `[id]` capture dynamic URL values, such as `/clients/[id]` for a client profile or `/projects/[id]` for a Project Workspace. In Client Components, `useParams()` reads `id`; in API route handlers, `{ params }` gives `params.id`.

**Q9: What is the difference between Server Components and Client Components?**
> A: Server Components run on the server by default and send lighter HTML. Client Components start with `"use client"` so they can use React hooks (`useState`, `useEffect`), browser APIs, and click/change event handlers.

**Q10: What do `loading.js`, `error.js`, and `not-found.js` do?**
> A: `loading.js` shows a loading spinner during route transitions, `error.js` catches unexpected runtime errors with a retry button, and `not-found.js` renders a friendly 404 screen.

**Q11: Why do we use `@/` imports like `@/lib/calculations`?**
> A: Configured in `jsconfig.json`, `@/` maps to the project root so imports stay clean instead of writing `../../../lib/calculations`.

---

### React, Forms & State
**Q12: How does `useState` work in your components?**
> A: `useState` stores component data such as `clients`, `loading`, or `formData`. Calling the setter function updates the state and re-renders the UI.

**Q13: Why do you use `useEffect`?**
> A: `useEffect` fetches data from our backend APIs when a page loads or when a search/filter value changes.

**Q14: How do you prevent duplicate form submissions?**
> A: Each form tracks a `loading` state. When submitting, `if (loading) return;` prevents double clicks, and the submit button is disabled until `finally` resets `setLoading(false)`.

**Q15: How do you ensure a page never gets stuck on "Loading..."?**
> A: Every `fetch()` call is wrapped in `try / catch / finally`, and `setLoading(false)` is always executed inside `finally`.

---

### Backend APIs & Validation
**Q16: How do Next.js API Route Handlers work?**
> A: Files named `route.js` inside `app/api/` export async functions named `GET`, `POST`, `PATCH`, and `DELETE` that handle HTTP requests and return `Response.json(...)`.

**Q17: What JSON format do all CREVANTA APIs return?**
> A: Every API returns `{ success: boolean, message: string, data: any }` along with standard HTTP status codes (`200`, `201`, `400`, `404`, `409`, `500`).

**Q18: Why do you validate data on both frontend and backend?**
> A: Frontend validation gives instant feedback in the form, while backend validation protects MongoDB even if someone sends a direct API request with invalid data.

**Q19: How do you avoid passing arbitrary request fields into MongoDB updates?**
> A: In `PATCH` handlers, we explicitly destructure only allowed fields (`fullName`, `email`, `phone`, etc.) and build a clean `updateData` object before calling `findByIdAndUpdate`.

**Q20: What does `export const dynamic = "force-dynamic";` do in API routes?**
> A: It tells Next.js not to statically cache API routes that read `request.url` or query live MongoDB data during `next build`.

---

### MongoDB & Mongoose
**Q21: Why do we cache the MongoDB connection in `lib/mongodb.js`?**
> A: In Next.js development and serverless deployments, modules reload frequently. Caching the connection in `global.mongoose` reuses the existing connection instead of exhausting database limits.

**Q22: Why do models use `mongoose.models.Client || mongoose.model("Client", ClientSchema)`?**
> A: It prevents Mongoose's `OverwriteModelError` when Next.js hot-reloads files during development.

**Q23: How are database relationships modeled in CREVANTA?**
> A: Using `ObjectId` references: `Project` references `Client`, while `Task`, `Deliverable`, `Payment`, and `Activity` reference `Project`.

**Q24: What does `.populate()` do?**
> A: `.populate("client", "fullName company email")` tells Mongoose to replace the stored client `ObjectId` with the matching client's fields from the `clients` collection.

**Q25: How do you prevent orphan records and unsafe deletions?**
> A: `DELETE /api/clients/[id]` checks if any `Project` references that client; `DELETE /api/projects/[id]` checks if any `Task`, `Deliverable`, or `Payment` references that project. If found, it returns HTTP `409` Conflict and blocks deletion.

---

### Business Logic & Calculations
**Q26: How is Project Progress calculated?**
> A: Using `calculateProgress(tasks)` in `lib/calculations.js`: `Math.round((completedCount / tasks.length) * 100)`, clamped between `0` and `100`. If there are zero tasks, it returns `0`.

**Q27: When does project progress update automatically?**
> A: Whenever a task or milestone is created (`POST /api/tasks`), edited or status-changed (`PATCH /api/tasks/[id]`), or deleted (`DELETE /api/tasks/[id]`).

**Q28: Why do you store monetary amounts in integer paise instead of rupees?**
> A: JavaScript floating-point math can produce rounding errors like `0.1 + 0.2 = 0.30000000000000004`. Storing `1 INR = 100 Paise` as integers guarantees exact balances.

**Q29: How is Outstanding Balance calculated?**
> A: `Total Paid = Sum of recorded payments` and `Outstanding = Math.max(0, Agreed Amount - Total Paid)`.

**Q30: What are the three Payment Statuses?**
> A: `Unpaid` (totalPaid <= 0), `Partially Paid` (0 < totalPaid < agreedAmount), and `Fully Paid` (outstanding == 0).

**Q31: How does CREVANTA prevent overpayment?**
> A: Before saving a payment on `POST` or `PATCH`, the backend sums existing payments for that project and rejects any amount larger than `agreedAmount - totalPaidSoFar` with HTTP `400`.

**Q32: How do you prevent concurrent payment requests from creating an overpayment?**
> A: `lib/paymentHelper.js` uses a per-project async lock queue (`runWithProjectLock`) paired with a Mongoose `session.withTransaction()` (with clean standalone MongoDB fallback) so simultaneous payment requests execute sequentially and check the latest balance.

**Q33: Can a user reduce a project's agreed amount below what has already been paid?**
> A: No. `PATCH /api/projects/[id]` checks total received payments and returns HTTP `400` if the new `agreedAmount` is smaller than `totalPaid`.

---

### Features, Charts & Downloads
**Q34: What makes the Project Workspace (`/projects/[id]`) special?**
> A: A freelancer can manage one entire project from a single screen: change status/priority, add/update tasks, approve deliverables, record payments, inspect activity history, and download a Project Summary PDF without jumping across pages.

**Q35: How does the Deliverable Update History work?**
> A: Every status change (`Pending`, `Submitted`, `Revision Required`, `Approved`) pushes an object `{ status, date, notes }` into `deliverable.history`, which users can inspect in the Update History modal.

**Q36: What bug did you find and fix in `/api/reports` during your audit?**
> A: Originally, filtering reports by `client` or `status` only filtered `projects`, not `payments` or `tasks`. We fixed `app/api/reports/route.js` so `tasks` and `payments` filter by `project: { $in: filteredProjectIds }`, keeping charts, totals, and CSV exports consistent.

**Q37: How are PDFs generated in CREVANTA?**
> A: Using `jsPDF` on the client (`lib/pdfReceipt.js` and `lib/exportReports.js`), styled with CREVANTA's Midnight Plum and Burnt Clay palette, using `Rs.` for reliable cross-platform font rendering.

**Q38: How are CSV files generated?**
> A: `generatePaymentsCSV()` maps filtered payment records into CSV rows, wraps them in a `Blob` (`text/csv`), and triggers an automatic browser download via `URL.createObjectURL`.

**Q39: Which Recharts components do you use?**
> A: `BarChart` for Monthly Revenue and Client Revenue, and `PieChart` (donut style with `innerRadius`) for Project Status Distribution and Task Completion Statistics, inside `ResponsiveContainer`.

**Q40: How did you load the three brand fonts?**
> A: Using `next/font/google` in `app/layout.js` for `Sora`, `Plus Jakarta Sans`, and `IBM Plex Mono`, exposed as CSS variables and wired into `tailwind.config.js`.

**Q41: Does CREVANTA use any dummy data or auto-seeding?**
> A: No. All demo/seed scripts are removed so the application starts with zero records on an empty MongoDB database, and every client, project, task, deliverable, and payment is created manually by the user and persisted in MongoDB.

**Q42: How do you deploy CREVANTA to Vercel?**
> A: Push the code to GitHub, connect the repo in Vercel, set `MONGODB_URI` in Vercel Environment Variables, allow access in MongoDB Atlas Network Access, and trigger the build.
