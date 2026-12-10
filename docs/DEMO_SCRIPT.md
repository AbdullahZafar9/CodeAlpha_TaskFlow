# TaskFlow — 3-minute demo script

Record at 1440×900 (or 1920×1080). Keep the cursor deliberate; the point is the flow, not speed.

## 0:00 — 0:20 Intro

> "This is TaskFlow, a collaborative project management tool I built for the CodeAlpha Full Stack
> Development internship. It's a Next.js 16 app with PostgreSQL, Prisma and Supabase Realtime, and
> it's deployed at codealpha-taskflow-alpha.vercel.app."

Show the landing page, then click **Get started** (or sign in with the demo account).

## 0:20 — 0:50 Auth and workspace

- Sign in with `demo@taskflow.app`.
- Land on the dashboard: point out assigned cards, inbox, workspaces.
- Open the workspace, show the invite code and the member list.

> "Each user registers with email and password. Passwords are bcrypt hashes, the session is a signed
> JWT in an httpOnly cookie, and every page and API route is gated."

## 0:50 — 1:40 Board and drag-and-drop

- Open **Product launch**.
- Drag a card from Backlog to In progress, then reorder two cards in the same list.
- Refresh the page.

> "Positions are stored as integers per list and recomputed in a Postgres transaction, so the order
> survives a refresh for everyone."

## 1:40 — 2:30 Card detail

- Open a card. Change priority, set a due date, assign a teammate, toggle a label.
- Add a comment.
- Close and reopen the card to show that changes persisted.

> "Autosave goes through PATCH /api/cards/:id. Comments notify the assignee and the card creator."

## 2:30 — 3:00 Realtime and activity

- Open the same board in a second window (different account or incognito), drag a card in window A,
  show it appear in window B.
- Open the **Activity** drawer.

> "Every mutation writes a marker row. Supabase Realtime broadcasts the insert, the other client
> refreshes and gets authoritative data through the authenticated API. Card content never leaves the
> server."

## Closing

> "That's TaskFlow: full auth, workspaces and roles, boards, comments, notifications and live sync.
> Source code and setup instructions are in the GitHub repo."

## Checklist before recording

- [ ] Demo data seeded (`npm run db:seed`)
- [ ] Browser zoom at 100%, no unrelated tabs
- [ ] Second window already signed in as `sara@taskflow.app`
- [ ] Notifications cleared so the board looks tidy
- [ ] Repo link in the description
- [ ] Live URL in the description: https://codealpha-taskflow-alpha.vercel.app
