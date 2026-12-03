# CREVANTA Backend Architecture

The backend of **CREVANTA** is implemented using **Next.js 14 API Route Handlers** running on the **Node.js runtime**.

## API Endpoints (`app/api/`)
- `/api/clients` & `/api/clients/[id]` — Client CRUD with safe deletion checks & activity logging
- `/api/projects` & `/api/projects/[id]` — Project CRUD, workspace aggregation, and status/budget validation
- `/api/tasks` & `/api/tasks/[id]` — Task & Milestone CRUD with automatic project progress recalculation
- `/api/deliverables` & `/api/deliverables/[id]` — Deliverable submission, approval, revision notes, and history array
- `/api/payments` & `/api/payments/[id]` — Payment ledger with concurrency-safe overpayment protection
- `/api/dashboard` — Executive KPI metrics, Task Progress Overview, Top Clients, and Recharts datasets
- `/api/reports` — Synchronized client, status, and date-range analytics
- `/api/activities` — Audited system activity history
