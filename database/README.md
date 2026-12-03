# CREVANTA Database Architecture

The database layer of **CREVANTA** uses **MongoDB Atlas** (or local MongoDB) with the **Mongoose ODM**.

## Connection (`lib/mongodb.js`)
- Uses a cached connection on `global.mongoose` to prevent multiple connections during Next.js hot reloads and serverless execution.
- Reads `process.env.MONGODB_URI`.

## Collections (`models/`)
1. `Client` — Client contacts, company details, and notes.
2. `Project` — Linked to `Client` via `ObjectId`, stores budget & agreed amount in integer paise, dates, priority, status, and calculated progress.
3. `Task` — Linked to `Project` via `ObjectId`, supports `Task` and `Milestone` types, statuses (`To Do`, `In Progress`, `Completed`).
4. `Deliverable` — Linked to `Project` via `ObjectId`, tracks external link, submission timestamp, revision notes, and `history` log.
5. `Payment` — Linked to `Project` via `ObjectId`, stores payment amount in integer paise, date, method, type, and reference number.
6. `Activity` — Tracks system actions and project events chronologically.
