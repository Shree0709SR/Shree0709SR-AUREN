# AUREN — Local & Presentation Demo Setup Guide

Follow these steps after cloning the repository on a new machine (e.g. a teammate's or presentation laptop).

## 1. Prerequisites
- **Node.js 20+** and **npm 10+**
- A **MongoDB Atlas** cluster (or local MongoDB instance)
- Optional integrations (configure in `.env.local` if testing live external providers):
  - **Gemini AI**: `GEMINI_API_KEY` from Google AI Studio
  - **LiveKit Video**: `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`
  - **Google OAuth 2.0**: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (Authorized redirect URI: `http://localhost:3000/api/auth/google/callback`)
  - **Email OTP & Password Reset (SMTP)**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
  - **Mobile SMS OTP (Twilio)**: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`

## 2. Install Dependencies
```bash
cd auren-app
npm install
```

## 3. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
cp .env.example .env.local
```
Set at minimum:
- `MONGODB_URI`
- `SESSION_SECRET` (any long random string)
- `DEMO_MODE=true` (for presentation/demo mode)
- `DEMO_USER_EMAIL=presenter@auren.demo`
- `DEMO_USER_PASSWORD=<your-demo-password>`

> **Note:** In `DEMO_MODE=true`, if SMTP/Twilio keys are omitted, OTP codes and password reset links are generated locally and displayed safely on the login/reset screen so you can demonstrate the full auth flow offline without external email/SMS charges.

## 4. Reset & Seed Presentation Demo Data
```bash
npm run reset:demo
npm run seed:demo
```
- `npm run reset:demo` safely removes only demo/sample records (`isDemo: true`) and refuses to run if `NODE_ENV=production` or `DEMO_MODE` is not `'true'`.
- `npm run seed:demo` is idempotent and populates all demo accounts (`★ DEMO`), social connections, posts, skill swaps, webinars, courses, workshops, workspaces, notifications, and sample AI conversations.

## 5. Run the Application
### Development mode
```bash
npm run dev
```
### Production build & start (recommended for presentation)
```bash
npm run build
npm run start
```
Open `http://localhost:3000` in your browser.
