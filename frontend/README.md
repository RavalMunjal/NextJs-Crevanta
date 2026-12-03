# CREVANTA Frontend Architecture

The frontend of **CREVANTA** (*Create. Manage. Grow.*) is built with **Next.js 14 App Router**, **React 18**, and **Tailwind CSS**.

## Structure
- **Pages & Routes (`app/`)**:
  - `/` — CREVANTA Command Center Dashboard
  - `/clients` — Client Directory, Registration, and Client Profile with Billing History
  - `/projects` — Project Portfolio and Unified Project Workspace (`/projects/[id]`)
  - `/tasks` — Tasks & Milestones 3-Column Kanban Board
  - `/deliverables` — Deliverable Pipeline with Revision & Update History
  - `/payments` — Financial Ledger, Overpayment Guard & PDF Receipts
  - `/reports` — Business Analytics, Recharts Visualizations & PDF/CSV Exports
  - `/activities` — Chronological Activity History Timeline
- **Design System**:
  - Colors: Midnight Plum (`#302735`), Warm Ivory (`#FAF6F0`), Dusty Mauve (`#826C7B`), Burnt Clay (`#CE755D`)
  - Fonts: `Sora` (Headings & Numbers), `Plus Jakarta Sans` (Body & UI), `IBM Plex Mono` (References)
