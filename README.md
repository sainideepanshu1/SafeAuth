# SafeAuth - Security Management System

SafeAuth is a beginner-friendly MERN stack portfolio project designed to demonstrate fundamental web application security practices: authentication with `HttpOnly` JWT cookies, role-based access control, user account management, and security activity tracking.

> **Note:** SafeAuth is an educational and portfolio project. It is **not** a production-certified security platform or professional penetration-testing tool.

## Features

- **User Registration, Email Verification & Login**
  - Passwords require at least 12 characters and enforce bcrypt's 72-byte maximum without silent truncation.
  - Passwords are hashed using `bcryptjs` before saving to MongoDB.
  - Registration sends a 6-digit email verification code (10-minute expiry, HMAC-SHA256 hashed in MongoDB, maximum 5 attempts). Users must verify their email before logging in.
  - Single-device session enforcement: each login generates a new `activeSessionId`, automatically invalidating any previous device's session.
  - JWTs are stored in `HttpOnly` cookies with `SameSite=Lax` protection (and `Secure` flag in production).
  - Generic invalid credential error messages prevent user enumeration on wrong email/password.
- **Role-Based Access Control**
  - Public registration always creates a `user` account.
  - Admin accounts are created via a separate CLI seed script (`seedAdmin.js`) reading environment variables.
  - Server-side middleware protects private routes and restricts admin APIs to `admin` users.
- **Password Management**
  - Frontend password strength indicator and show/hide password toggles.
  - Password changes require verifying the current password, increment the user's `tokenVersion`, and issue a fresh JWT cookie.
- **Security Activity Tracking**
  - Logs `LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGOUT`, `PASSWORD_CHANGED`, `ACCOUNT_ACTIVATED`, and `ACCOUNT_DEACTIVATED` events with user ID (when available), normalized email, IP address, user agent, and timestamp.
  - Users can view only their own activity history.
- **Admin Dashboard & Management**
  - System-wide metrics (total users, active users, disabled users, total login attempts).
  - User search, user details view, and account activation/deactivation (role changes and self-deactivation are blocked).
  - Security log viewer with filtering by event type and date.
- **Security Hardening**
  - `helmet` HTTP security headers.
  - `express-rate-limit` on login and registration routes.
  - `zod` request validation.
  - `cors` restricted to the configured `CLIENT_URL` with credentials enabled.
  - Origin/Referer verification on state-changing browser requests.
  - JSON body size limit (`10kb`).

## Technology Stack

- **Frontend:** React, Vite, JavaScript, CSS, React Router, Fetch API
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, `bcryptjs`, `jsonwebtoken`, `nodemailer`, `zod`, `helmet`, `express-rate-limit`, `cors`, `cookie-parser`, `dotenv`

## Project Structure

```text
SafeAuth/
  client/
  server/
  package.json
  README.md
  .gitignore
```

## Installation

From the `SafeAuth` directory:

```bash
npm run install:all
```

Or install manually:

```bash
cd server && npm install
cd ../client && npm install
```

## MongoDB Setup

1. Install and start MongoDB locally (default URI: `mongodb://127.0.0.1:27017/safeauth`), **or** create a free MongoDB Atlas cluster and obtain its connection string.
2. Make sure your MongoDB service is running before starting the backend or running the admin seed script.

## Environment Variable Setup

Copy `server/.env.example` to `server/.env` and fill in your values:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/safeauth
JWT_SECRET=replace_with_a_random_string_of_at_least_32_characters
CLIENT_URL=http://localhost:5173
NODE_ENV=development
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_strong_admin_password_min_12_chars
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your_smtp_username
SMTP_PASS=your_smtp_password
SMTP_FROM=SafeAuth <no-reply@example.com>
```

Rules:
- Never commit `server/.env` to version control.
- `JWT_SECRET` must be at least 32 characters long.
- `ADMIN_PASSWORD` must be at least 12 characters and at most 72 UTF-8 bytes.

Optionally, if your backend runs on a different URL than `http://localhost:5000/api`, copy `client/.env.example` to `client/.env` and set `VITE_API_URL`.

## Creating the First Admin

With MongoDB running and `MONGODB_URI`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` configured in `server/.env`:

```bash
cd SafeAuth
npm run seed
```

## Running the Application

Start the backend (from `SafeAuth/`):

```bash
npm run server
```

In a second terminal, start the frontend (from `SafeAuth/`):

```bash
npm run client
```

- Frontend URL: `http://localhost:5173`
- Backend URL: `http://localhost:5000`

## Deploying on Vercel (Frontend + Backend)

`vercel.json` configures Vercel Services so both the Vite React frontend (`client`) and Express backend (`server`) deploy together under one Vercel project and domain.

1. Import the GitHub repository into Vercel (keep Root Directory as `./`).
2. Add these Environment Variables in **Vercel Project Settings → Environment Variables**:
   - `MONGODB_URI` (your MongoDB Atlas connection string)
   - `JWT_SECRET` (at least 32 random characters)
   - `CLIENT_URL` (`https://<your-vercel-project>.vercel.app`, without trailing slash)
   - `NODE_ENV` (`production`)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
3. Deploy from Vercel.
4. To create your first admin in MongoDB Atlas, run `npm run seed` locally once with `MONGODB_URI` pointing to your Atlas cluster (plus `ADMIN_EMAIL` and `ADMIN_PASSWORD`).

## API Endpoint Overview

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Register a standard `user` account and email a 6-digit verification code (rate-limited).
- `POST /api/auth/verify-email` - Verify a user's email with the 6-digit code (rate-limited, max 5 failed attempts).
- `POST /api/auth/resend-verification` - Resend a fresh 6-digit verification code (rate-limited).
- `POST /api/auth/login` - Authenticate verified user, rotate `activeSessionId` for single-device enforcement, and set `HttpOnly` JWT cookie (rate-limited).
- `POST /api/auth/logout` - Clear active session (when matching), log logout event, and clear cookie.
- `GET /api/auth/me` - Return current authenticated user profile.
- `POST /api/auth/change-password` - Verify current password, update hash, increment `tokenVersion`, rotate `activeSessionId`, and regenerate JWT cookie.

### User (`/api/user`)
- `GET /api/user/profile` - Return current user's profile and login stats.
- `GET /api/user/activity` - Return current user's security events and summary counts.

### Admin (`/api/admin`)
- `GET /api/admin/dashboard` - Return user and login metrics plus recent security events.
- `GET /api/admin/users` - Return all users with optional `?search=` filtering.
- `PATCH /api/admin/users/:id/status` - Activate or deactivate another user's account.
- `GET /api/admin/security-logs` - Return security logs with optional `?event=` and `?date=` filters.

## Security Limitations

- **No Multi-Factor Authentication (MFA):** Authentication relies on email and password plus initial email verification.
- **No Forgotten-Password Reset Flow:** Users must know their current password to change it; forgotten passwords cannot be reset via email yet.
- **In-Memory Rate Limiting:** `express-rate-limit` uses default in-memory storage, which resets on server restart and does not share counters across multiple server instances.
- **Basic Origin Checking:** Origin/Referer validation helps guard browser requests alongside `SameSite=Lax` cookies, but does not implement dedicated per-request anti-CSRF tokens.
- **No Automated Log Retention / Rotation:** `SecurityEvent` documents accumulate in MongoDB until manually archived or pruned.
- **Single-Server Local Setup:** Intended for learning and portfolio demonstration, not certified for regulated or high-risk production workloads.
