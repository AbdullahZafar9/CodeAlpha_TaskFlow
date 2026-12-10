# TaskFlow — Collaborative Project Management Tool

TaskFlow is a full-stack kanban board for small teams: workspaces, projects, lists, drag-and-drop
cards, assignees, due dates, labels, comment threads, activity history, notifications and real-time
sync between open browsers.

Built for **Task 3 — Project Management Tool** of the CodeAlpha Full Stack Development Internship.

- **Live app:** https://codealpha-taskflow-alpha.vercel.app
- **Demo login:** `demo@taskflow.app` / `demo12345`
- **Repo:** https://github.com/AbdullahZafar9/CodeAlpha_TaskFlow

## Screenshots

| Board | Dashboard |
| --- | --- |
| ![Kanban board](docs/screenshots/04-board.jpeg) | ![Dashboard](docs/screenshots/02-dashboard.jpeg) |

| Workspace | Landing page |
| --- | --- |
| ![Workspace](docs/screenshots/03-workspace.jpeg) | ![Landing page](docs/screenshots/01-landing.jpeg) |

---

## Features

| Area | What it does |
| --- | --- |
| Auth | Register, login, logout. Passwords hashed with bcrypt; sessions are signed JWTs in an httpOnly cookie. Routes are protected by a Next.js proxy. |
| Workspaces | Every user gets a workspace on signup. Create more, or join a teammate's workspace with a short invite code. Roles: owner, admin, member. |
| Projects | Colour-coded projects with descriptions. New projects seed three lists (`Backlog`, `In progress`, `Done`). |
| Board | Horizontal kanban with inline list rename, list deletion, card composers and drag-and-drop across lists. Positions are stored per list and recomputed transactionally. |
| Cards | Title, rich description, priority, due date, assignee, labels, comment count. Edit in a detail dialog with auto-save. |
| Collaboration | Comment threads per card, per-project activity feed, in-app notifications for assignments and comments. |
| Realtime | Every mutation writes a marker row; Supabase Realtime broadcasts it to subscribers, who refresh the board. The header shows a live/connecting/offline indicator. |
| Search | Filter by text, “my cards”, and priority. Dragging is disabled while filters are active so ordering stays predictable. |

## Stack

- **Next.js 16** (App Router, Server Components, Route Handlers, `proxy.ts`)
- **React 19** + **TypeScript**
- **Tailwind CSS v4**
- **Prisma 6** + **PostgreSQL** (Supabase)
- **Supabase Realtime** (Postgres change feed)
- **dnd-kit** for accessible drag-and-drop
- **jose** (JWT), **bcryptjs**, **Zod**, **sonner**, **lucide-react**

## Architecture

```mermaid
flowchart LR
  Browser[React 19 client] -->|fetch /api/*| Routes[Next.js Route Handlers]
  Routes --> Prisma[Prisma Client]
  Prisma --> DB[(Supabase Postgres)]
  Routes -->|marker row| DB
  DB -->|postgres_changes| RT[Supabase Realtime]
  RT -->|INSERT RealtimeEvent| Browser
  Browser -->|router.refresh| Server[Server Components]
  Server --> Prisma
```

**Why marker rows?** The browser subscribes with the Supabase anon key, but permission checks live in
our own JWT/session layer — we do not mirror app auth into Supabase. So the client is only told *that*
a project changed; it then re-fetches the authoritative board through the authenticated Next.js route.
Marker rows carry ids only, never card content.

## Data model

```mermaid
erDiagram
  User ||--o{ Membership : joins
  Workspace ||--o{ Membership : has
  Workspace ||--o{ Project : contains
  Workspace ||--o{ Label : defines
  Project ||--o{ List : contains
  List ||--o{ Card : holds
  Card ||--o{ Comment : has
  Card ||--o{ CardLabel : tagged
  Label ||--o{ CardLabel : applied
  Card ||--o{ Activity : logs
  User ||--o{ Notification : receives
  Project ||--o{ RealtimeEvent : emits
```

Full schema: [`prisma/schema.prisma`](prisma/schema.prisma).

## Getting started

### 1. Install

```bash
npm install
```

### 2. Create a Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. **Project Settings → Database → Connection string** — copy the pooler string (port `6543`) and the
   direct string (port `5432`).
3. Copy `.env.example` to `.env` and fill in:

```env
DATABASE_URL="postgresql://...:6543/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://...:5432/postgres"
AUTH_SECRET="<openssl rand -base64 32>"
NEXT_PUBLIC_SUPABASE_URL="https://<ref>.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="<anon key>"
```

### 3. Push the schema

```bash
npm run db:push
npm run db:realtime
```

`db:realtime` runs [`prisma/sql/realtime.sql`](prisma/sql/realtime.sql): it enables RLS on
`RealtimeEvent`, grants read access to `anon`, and adds the table to the `supabase_realtime`
publication. (You can also paste that file into the Supabase SQL Editor.)

> `prisma/sql/init.sql` contains the full DDL if you prefer running SQL by hand.

### 4. Seed the demo workspace

```bash
npm run db:seed
```

### 5. Run

```bash
npm run dev
```

Open http://localhost:3000 and sign in with `demo@taskflow.app` / `demo12345`, or create a new
account (it comes with a starter board).

### 6. Deploy (Vercel)

1. Import the GitHub repo in Vercel and add the same five environment variables.
2. Set the **function region to match the database** (`syd1` for a Sydney Supabase project).
   Server-side queries then run next to Postgres instead of across an ocean.
3. In the hosted environment use `connection_limit=1` in `DATABASE_URL`
   (`...?pgbouncer=true&connection_limit=1&pool_timeout=20`). Serverless functions each open their
   own pool, and Supavisor's per-project pool is 15 connections; queries are local there, so a
   single connection per function is plenty. Locally, a higher limit keeps parallel dashboard
   queries from queueing.
4. Redeploy after setting env vars. Then open the deployed URL and check the board shows **Live**.


## Scripts
| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server (Turbopack) |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:push` | Apply the Prisma schema to Postgres |
| `npm run db:realtime` | Enable RLS + publication for Realtime marker rows |
| `npm run db:seed` | Seed demo users, project and cards |
| `npm run db:studio` | Open Prisma Studio |

## Project structure

```
src/
  app/
    api/                 Route Handlers (auth, workspaces, projects, lists, cards, comments, labels)
    dashboard/           Workspace overview, assigned cards, inbox
    w/[slug]/            Workspace page + project board
    login, register      Auth screens
    proxy.ts             Session gate for pages and APIs
  components/
    board/               Board, card dialog, activity drawer
    layout/              App shell with sidebar + mobile drawer
    ui/                  Button, input, modal, avatar
    workspace/           Workspace and project dialogs
  lib/
    auth.ts, jwt.ts      Sessions and access checks
    data.ts              Read models for server components
    permissions.ts       Project/list/card authorisation
    realtime.ts          Marker-row writer
```

## Design decisions

- **Positions are integers, recomputed in a transaction.** Moving within a list renumbers that list;
  moving across lists closes the gap in the source and opens one in the destination. This keeps the
  board deterministic and avoids floating-point drift.
- **Filters are read-only for drag.** Reordering a filtered list would persist an order the user
  cannot see, so dragging is disabled while any filter is active.
- **Authorisation is centralised.** `assertWorkspaceMember` / `assertListAccess` / `assertCardAccess`
  are used by every route, so a card id from another workspace cannot be read or mutated.
- **Realtime is additive.** A failed marker insert never fails the mutation it describes.

## Roadmap

- Card templates and checklists
- Keyboard-first command palette
- Per-card attachments via Supabase Storage
- Weekly digest email (Resend)
- Playwright smoke tests for the drag-and-drop flow

## Internship deliverables

- [ ] LinkedIn status post tagging `@CodeAlpha`
- [ ] Video walkthrough (script in [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md))
- [ ] Submission form
