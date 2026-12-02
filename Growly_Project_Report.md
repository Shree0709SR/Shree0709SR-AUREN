# GROWLY: Unified Skill Exchange, Live Learning & Collaborative Workspace Platform

**Institution:** RNS Institute of Technology, Bengaluru - 98  
**Department:** Department of Computer Science & Engineering  
**Academic Year:** 2026 - 2027  
**Live Deployment URL:** https://shree0709-sr-growly.vercel.app  
**GitHub Repository:** https://github.com/Shree0709SR/Shree0709SR-AUREN.git (Branch: `master`)  

---

## 1. Abstract
Learners, educators, and engineering teams currently rely on fragmented tools—social networks for discovery, separate course portals for learning, external video apps for mentoring, and disconnected trackers for project work. **Growly** addresses this fragmentation by providing a unified, full-stack web platform for peer-to-peer skill exchange, live webinars, structured courses, and role-based team workspaces under a single verified identity.

Built with **Next.js 16**, **React 19**, **TypeScript**, and **MongoDB Atlas (Mongoose)**, the system implements HMAC-SHA256 session authentication, Indian (`+91`) mobile number validation, strict backend visibility and RBAC enforcement, opt-in skill matching, LiveKit WebRTC video rooms with pre-join camera/microphone checks, and server-side Gemini AI assistance. Deployed on **Vercel** with automated GitHub CI/CD and integration testing (`18/18` API workflow groups verified), Growly delivers a secure, production-ready ecosystem for collaborative learning and project execution.

---

## 2. Introduction
### 2.1 Context & Background
Students and early-career professionals frequently use multiple disconnected platforms for networking, taking courses, scheduling 1-on-1 mentoring calls, and managing team projects. Paid learning platforms create financial barriers, while informal peer-to-peer teaching lacks structure, scheduling, and accountability.

### 2.2 Relevance & Significance
Growly unifies these workflows around a single verified professional identity:
- **Zero-cost Skill Exchange (`Growly Swap`)**: Opt-in 1-on-1 skill bartering with structured availability and session scheduling.
- **Curated Live Learning (`Hunar Talks` & `Hunar Learn`)**: Featured webinars, workshops, and free-first structured courses.
- **Team Collaboration (`Growly Work`)**: Role-based workspaces with projects, stages, tasks, announcements, polls, and meetings.
- **Guest Exploration with Backend Security**: Public showcase browsing for guests while strictly blocking unauthenticated mutations (`401`).

---

## 3. Problem Statement & Objectives
### 3.1 Problem Identification
1. Fragmentation across social, learning, video, and project management tools.
2. Non-opted-in users receiving unwanted skill-exchange requests.
3. Unverified mobile/email signups and unsafe client-side error object rendering.
4. Unrestricted guest access or exposure of private posts, events, and meeting rooms.

### 3.2 Main Objectives
- Unify Social Feed, Skill Swap, Live Talks, Courses, and Workspaces in one full-stack application.
- Enforce backend RBAC, post visibility (`public`, `followers`, `connections`, `private`), and mutual-connection-only direct messaging.
- Validate Indian (`+91 XXXXX XXXXX`) mobile numbers using `libphonenumber-js` and centralize safe error extraction (`extractErrorMessage`).
- Provide pre-join browser camera/microphone permission checks for LiveKit video sessions.

---

## 4. System Requirements Specification (SRS)
### 4.1 Software & Technology Stack
- **Frontend**: Next.js 16.4.6 (App Router), React 19, TypeScript, CSS Modules.
- **Backend**: Next.js Route Handlers (`src/app/api/*`), Zod validation, `bcryptjs`, `nodemailer`, `libphonenumber-js`.
- **Database**: MongoDB Atlas + Mongoose ODM.
- **Video & AI**: `livekit-server-sdk`, `livekit-client`, Google Gemini API (`gemini-2.5-flash`).
- **Cloud Hosting**: Vercel (Production CI/CD) + MongoDB Atlas.

### 4.2 Hardware Requirements
- Any modern desktop, tablet, or mobile browser (Chrome, Edge, Firefox, Safari).
- Camera and microphone hardware for live video rooms and skill-swap sessions.

---

## 5. System Architecture & Database Design
### 5.1 Three-Tier Architecture
1. **Presentation Layer**: Next.js pages and reusable components (`TopBar`, `AppShell`, `UserAvatar`, `GuestGateModal`, `LiveKitRoomView`).
2. **API & Security Layer**: Route handlers protected by `requireUser`, `rateLimit`, Zod schemas, and RBAC (`src/server/rbac.ts`).
3. **Persistence & External Services Layer**: MongoDB Atlas via Mongoose (`src/server/models/*`), file storage (`src/server/storage.ts`), LiveKit, and Gemini AI.

### 5.2 Core Mongoose Models
- **Identity & Auth**: `User`, `Session`, `AuthToken`
- **Social & Messaging**: `Post`, `PostLike`, `PostSave`, `PostComment`, `PostReport`, `UserFollow`, `Connection`, `DirectMessage`
- **Skill Exchange**: `UserProfile`, `SkillExchangeRequest`, `SkillSwap`, `SwapSession`
- **Learning Hub**: `LearningEvent`, `EventRegistration`, `EventInteraction`, `EventPost`, `Course`, `CourseModule`, `CourseLesson`, `CourseEnrollment`, `CourseReview`
- **Workspaces**: `Workspace`, `WorkspaceMembership`, `WorkspaceInvitation`, `WorkspaceJoinRequest`, `Project`, `ProjectStage`, `Task`, `TaskDependency`, `Announcement`, `Discussion`, `Comment`, `DecisionPoll`, `Meeting`, `FileAttachment`, `Notification`, `ActivityLog`
- **AI Assistant**: `AIConversation`, `AIMessage`

---

## 6. Module Implementation Summary
1. **Landing & Guest Access**: `GET /api/public/showcase` exposes only `isFeatured: true` public events/courses without leaking attendee lists or room tokens.
2. **Authentication & Verification**: Registration with `+91` validation, HMAC-hashed sessions, OTP & password-reset flows (honest `503` when SMTP/Twilio keys are unconfigured), and Google OAuth 2.0.
3. **Profile & Activity History**: Permanent avatar upload/removal (`/api/me/avatar`), visibility-filtered publishing history (`/api/users/[userId]`), and private Saved posts (`/api/posts/saved`).
4. **Home Feed & People Search**: Compact Create Post modal, optimistic persistent Likes, internal post sharing (`/api/posts/[postId]/share`), Left Sidebar real metrics (`/api/home/summary`), and People search (`/api/social/network?q=...`).
5. **Skill Exchange**: Opt-in `exchangeEnabled` + `isExchangeReady` enforcement in `/api/skills/discover` and `/api/skills/requests`.
6. **Workspaces (`Growly Work`)**: Reordered Overview with **My Workspaces** first, followed by metric cards, RBAC roles, projects, tasks, polls, and meetings.
7. **Live Video Sessions**: Pre-join camera/microphone permission & device-selection lobby in `LiveKitRoomView.tsx` with `DEMO SESSION` labeling.

---

## 7. Testing & Live Deployment Results
All automated integration tests were executed against **`https://shree0709-sr-growly.vercel.app`**:
- **`GET /api/health`**: HTTP `200` (`database: "connected"`).
- **`npm run test:api`**: **Passed** (`18/18` Work Dashboard & RBAC workflow groups verified).
- **`npx tsx tests/platform.test.ts`**: **Passed** (Learning events, registration approvals, courses, skill swaps, posts, and social endpoints verified; AI endpoint returned expected `503` without `GEMINI_API_KEY`).
- **Build & Typecheck**: `npm run typecheck` (`tsc --noEmit`) and `npm run build` (`next build --webpack`) both passed with zero errors.

---

## 8. Conclusion & Future Enhancements
### 8.1 Conclusion
Growly successfully unifies peer skill exchange, live learning, social networking, and team project collaboration into a single deployed cloud application backed by MongoDB Atlas and Vercel.

### 8.2 Future Enhancements
- Migrate file uploads from serverless `/tmp` to persistent cloud object storage (AWS S3 / Cloudflare R2 / Vercel Blob).
- Configure production keys for SMTP, Twilio SMS, Google OAuth, LiveKit Cloud, and Gemini API.
- Add semantic vector-based skill matching and a React Native mobile companion app.

---

## 9. References (IEEE Format)
[1] Vercel Inc., "Next.js 16 App Router & Server Architecture Documentation," 2026.  
[2] MongoDB Inc., "MongoDB Atlas & Mongoose ODM Developer Guide," 2026.  
[3] LiveKit Inc., "LiveKit WebRTC Client & Server SDK Documentation," 2026.  
[4] Google AI, "Gemini Developer API Documentation," 2026.  
[5] A. Kumar et al., "Peer-to-Peer Skill Recommender Systems in Higher Education," *IEEE Access*, vol. 10, pp. 4120–4132, 2022.  
[6] R. Sharma and S. Rao, "Role-Based Access Control in Collaborative EdTech Platforms," *Springer LNCS*, pp. 115–128, 2023.  
[7] M. Patel et al., "Low-Latency WebRTC Classrooms for Remote Mentoring," *Proc. ACM Web Conf.*, pp. 210–219, 2023.  
[8] S. Gupta et al., "Integrating Large Language Models Safely in Student Portals," *IEEE Trans. Learn. Technol.*, vol. 17, 2024.  
[9] N. Verma et al., "Unified Campus Collaboration Hubs: A Survey," *Elsevier Comput. Educ.*, vol. 208, 2024.  
[10] N. Kuchumov, "libphonenumber-js: International Phone Number Parsing & Validation," 2025.
