# AUREN (Hunar) — Full-Stack Skill Swap & Work Collaboration Platform

**AUREN** is a full-stack Next.js 16 + React 19 + TypeScript + MongoDB Atlas application combining skill swapping, live learning, community groups, and a production-structured **Work Dashboard** for team workspaces, projects, milestones, tasks, dependencies, files, discussions, and notifications.

---

## Architecture Overview

- **Frontend (`src/app`, `src/components`, `src/contexts`)**
  - Next.js App Router pages with CSS Modules and design tokens (`src/styles/globals.css`, `src/styles/animations.css`).
  - `AuthContext` wired directly to HTTP-only database session endpoints (`/api/auth/*`, `/api/me`).
  - Dedicated **Work Dashboard** (`/work`) and **Workspace Detail** (`/work/[id]`) backed exclusively by REST APIs and MongoDB.
- **Backend (`src/server` + `src/app/api`)**
  - **Database Layer (`src/server/db/connection.ts`)**: Cached Mongoose connection supporting MongoDB Atlas (`mongodb+srv://...`) and local MongoDB.
  - **Models (`src/server/models/*`)**: 18 normalized Mongoose schemas (`User`, `Session`, `Workspace`, `WorkspaceMembership`, `WorkspaceInvitation`, `WorkspaceJoinRequest`, `Project`, `ProjectStage`, `Task`, `TaskDependency`, `Announcement`, `Discussion`, `Comment`, `DecisionPoll`, `Meeting`, `Notification`, `ActivityLog`, `FileAttachment`).
  - **Auth & RBAC (`src/server/auth/*`, `src/server/rbac.ts`)**: `bcryptjs` password hashing, `crypto` HMAC-SHA256 opaque session tokens stored in MongoDB (`Session`), per-endpoint rate limiting, and server-side workspace role enforcement (`owner`, `admin`, `project_manager`, `member`, `viewer`).
  - **Validation & Serialization (`src/server/validation.ts`, `src/server/serialize.ts`, `src/server/http.ts`)**: Zod schema validation, uniform JSON envelopes (`{ success, data }` / `{ success: false, error }`), and strict DTO serialization (`src/types/work.ts`).
  - **Services & Storage (`src/server/services.ts`, `src/server/storage.ts`)**: Cycle-safe task dependencies, project progress recalculation, `@mention` resolution, cascade workspace deletion, deadline reminders, and pluggable `StorageProvider` for attachments.

---

## Technology Stack

- **Framework**: Next.js 16 (App Router, webpack mode on Windows)
- **UI**: React 19, TypeScript, Lucide Icons, Vanilla CSS Modules
- **Database**: MongoDB Atlas / MongoDB with Mongoose 9
- **Validation & Security**: Zod 4, `bcryptjs`, Node `crypto` HMAC-SHA256 cookies
- **Testing**: `tsx` integration test suite (`tests/api.test.ts`)

---

## Folder Structure

```text
auren-app/
├── .env.example
├── package.json
├── scripts/seed.ts                  # Idempotent demo user & workspace seeder
├── tests/api.test.ts                # End-to-end Work Dashboard API test suite
└── src/
    ├── app/
    │   ├── api/                     # Next.js Route Handlers (Auth, Workspaces, Projects, Tasks, Comms, Notifications)
    │   ├── work/                    # Work Dashboard (/work) & Workspace Detail (/work/[id])
    │   └── ...                      # Auth, Home Feed, Skills, Learn, Groups, Messages, Business, Admin
    ├── components/
    │   ├── work/                    # WorkspaceProjectsTab, WorkspaceTasksTab, WorkspaceCommsTab
    │   └── ui/                      # Modal, ConfirmDialog, Notice, AIAssistant
    ├── contexts/                    # AuthContext, ThemeContext, DataSaverContext
    ├── lib/                         # apiClient.ts, format.ts, utils.ts, mockData.ts (other non-Work modules)
    ├── server/                      # Segregated backend layer (db, auth, models, rbac, services, storage, validation)
    └── types/work.ts                # Shared DTOs and enums
```

---

## Environment Configuration (MongoDB Atlas)

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Set your **MongoDB Atlas** connection string and secrets in `.env.local`:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/auren?retryWrites=true&w=majority&appName=AUREN
   SESSION_SECRET=<long-random-hex-secret>
   SESSION_COOKIE_NAME=hunar_session
   SESSION_TTL_DAYS=7
   UPLOAD_DIR=./data/uploads
   MAX_UPLOAD_BYTES=10485760
   DEMO_PASSWORD=Demo@12345
   CRON_SECRET=<long-random-cron-secret>
   ```
   > **Atlas Network Access**: Ensure your IP address (or `0.0.0.0/0` for development) is allowed under **Network Access** in MongoDB Atlas.

---

## Installation & Running

```bash
# 1. Install dependencies
npm install

# 2. Seed MongoDB Atlas with demo accounts & starter workspaces
npm run seed

# 3. Start the development server
npm run dev
```

Open `http://localhost:3000/work` (or sign in at `/auth/login` / `/demo`).

Production build & start:
```bash
npm run typecheck
npm run build
npm run start
```

---

## Testing

1. Ensure `.env.local` points to your MongoDB Atlas cluster and the Next.js server is running (`npm run dev` or `npm run start` on port `3000`).
2. Run the automated API integration test suite:
   ```bash
   npm run test:api
   ```
   Optionally override the target URL with `TEST_BASE_URL=http://127.0.0.1:3001 npm run test:api`.

---

## Implemented Work Dashboard APIs

- **Auth & Users**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/demo`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/me`, `GET /api/users/search`
- **Dashboard & Workspaces**: `GET /api/work/dashboard`, `GET /api/workspaces`, `POST /api/workspaces`, `GET/PATCH/DELETE /api/workspaces/[workspaceId]`, `POST /api/workspaces/[workspaceId]/archive`, `POST /api/workspaces/[workspaceId]/leave`, `POST /api/workspaces/[workspaceId]/transfer-ownership`
- **Members**: `GET /api/workspaces/[workspaceId]/members`, `PATCH/DELETE /api/workspaces/[workspaceId]/members/[memberId]`
- **Invitations**: `GET/POST /api/workspaces/[workspaceId]/invitations`, `GET /api/invitations`, `POST /api/invitations/accept-by-token`, `POST /api/invitations/[invitationId]/accept`, `POST /api/invitations/[invitationId]/reject`, `POST /api/invitations/[invitationId]/resend`, `DELETE /api/invitations/[invitationId]`
- **Join Requests**: `GET/POST /api/workspaces/[workspaceId]/join-requests`, `POST /api/join-requests/[requestId]/approve`, `POST /api/join-requests/[requestId]/reject`
- **Projects & Stages**: `GET/POST /api/workspaces/[workspaceId]/projects`, `GET/PATCH/DELETE /api/projects/[projectId]`, `GET/POST /api/projects/[projectId]/stages`, `PATCH /api/projects/[projectId]/stages/reorder`, `PATCH/DELETE /api/stages/[stageId]`
- **Tasks & Dependencies**: `GET/POST /api/projects/[projectId]/tasks`, `GET/PATCH/DELETE /api/tasks/[taskId]`, `POST/DELETE /api/tasks/[taskId]/dependencies`, `GET/POST /api/tasks/[taskId]/comments`
- **Communication, Polls, Meetings, Files & Activity**:
  - `GET/POST /api/workspaces/[workspaceId]/announcements`, `PATCH/DELETE /api/announcements/[announcementId]`
  - `GET/POST /api/workspaces/[workspaceId]/discussions`, `DELETE /api/discussions/[discussionId]`, `GET/POST /api/discussions/[discussionId]/comments`
  - `GET/POST /api/workspaces/[workspaceId]/polls`, `POST /api/polls/[pollId]/vote`, `PATCH/DELETE /api/polls/[pollId]`
  - `GET/POST /api/workspaces/[workspaceId]/meetings`, `PATCH/DELETE /api/meetings/[meetingId]`
  - `GET/POST /api/workspaces/[workspaceId]/attachments`, `GET /api/attachments/[fileId]/download`, `DELETE /api/attachments/[fileId]`
  - `GET /api/workspaces/[workspaceId]/activity`
- **Notifications**: `GET /api/notifications`, `PATCH/DELETE /api/notifications/[notificationId]`, `POST /api/notifications/mark-all-read`, `POST /api/notifications/deadline-reminders`

---

## Current Implementation Status & Known Limitations

- **Work Dashboard (`/work`, `/work/[id]`) & Notifications (`/notifications`)**: Full-stack MongoDB + API implementation complete.
- **Real-Time Messaging**: Discussions, comments, and notifications are persisted in MongoDB (no simulated WebSockets; Socket.IO real-time push is deferred for a dedicated custom server or Pusher/Ably integration).
- **Other Modules** (`/home`, `/skills`, `/learn`, `/groups`, `/messages`, `/business`, `/admin`): Remain frontend MVP screens using `mockData.ts`.
