# MockForge

Technical interview simulator, browser-based JavaScript runner, and real-time 1v1 multiplayer coding competition platform.

## Overview

MockForge combines LLM-driven adaptive questioning (NVIDIA NIM / Meta LLaMA 3.1), Web Audio API frequency analysis, webcam luminance monitoring, sandboxed code execution, and Socket.io rooms for synchronized 1v1 coding and interview matches.

## Architecture

```text
+---------------------------------------+
|         Candidate Web Client          |
|  (React 19, Vite, Tailwind, Web Audio)|
+-------------------+-------------------+
                    |
   +----------------+----------------+
   | HTTPS / REST                    | WSS / WebSockets (/clash)
   v                                 v
+-------------------------------+  +-------------------------------+
|       Express 5 API Server    |  |    Socket.io Real-Time Engine |
|  - Firebase Auth Middleware   |  |  - Room State Synchronization |
|  - Interview Session Routing  |  |  - Live Progress Telemetry    |
|  - AI Generation & Evaluation |  |  - Match Lifecycle Management |
+---------------+---------------+  +---------------+---------------+
                |                                  |
   +------------+------------+                     |
   |                         |                     |
   v                         v                     v
+------------------+  +--------------------+  +--------------------+
|  PostgreSQL DB   |  |   NVIDIA NIM API   |  |  Firebase Auth SDK |
|  - Interviews    |  |  (LLaMA 3.1-70B)   |  |  - JWT Validation  |
|  - Clash Matches |  |  - Adaptive Q&A    |  |  - User Identity   |
|  - Evaluations   |  |  - Code Evaluation |  +--------------------+
+------------------+  |  - SWOT Reports    |
                      +--------------------+
```

## Capabilities

### 1. Adaptive Interviewer & SWOT Evaluation
- **Depth Scaling**: Adjusts follow-up difficulty across four tiers (Foundational, Intermediate, Advanced, Mastery) based on previous answers.
- **Role Rubrics**: Covers Frontend (React Fiber, event loop, CRP, INP/CLS, state management), Backend (libuv, connection pooling, B-Tree/Hash/GIN indexes, ACID isolation, concurrency, queues), System Design (consistent hashing, rate limiting, cache invalidation, CRDTs), and DevOps/Cloud (cgroups/namespaces, Kubernetes controllers, deployment strategies, IaC state locking, observability).
- **Structured Reports**: Produces SWOT assessments (Strengths, Weaknesses, Opportunities, Threats) and 0–100 scores across Technical Depth, Problem Solving, System Architecture, and Communication Clarity. Session totals are the exact sum of per-question marks; skipped answers score zero.

### 2. Real-Time 1v1 Code Clash
- Supports alternating technical interview rounds and parallel algorithmic coding rounds (1, 2, 3, 4, 5, 7, or 10 questions).
- Host-configured rooms (role, stack, difficulty, proctoring) joined via 6-character room codes.
- Synchronizes connection status, readiness, question progression, and submissions over Socket.io (`/clash`).
- Evaluates both submissions in parallel for correctness, time/space complexity, and cumulative score.

### 3. In-Browser Code Sandbox
- Runs JavaScript with custom `stdin` in an isolated browser worker with a time limit. Coding Arena scores public sample tests. Python, Java, and C++ are available for editing. Coding Clash uses AI code review.

### 4. Proctoring & Telemetry (Forge Guard)
- **Audio**: 512-point Web Audio API FFT isolating the 300 Hz–3400 Hz speech band, 25-frame ambient noise calibration (40th percentile baseline), transient burst detection (>40 units above baseline), and automatic suppression during active voice dictation.
- **Video**: Webcam luminance histogram and pixel variance checks for occlusion and lighting shifts, rendered in a draggable 280x185px overlay.
- **Browser Events**: Tracks `visibilitychange`, window focus/blur, and large clipboard pastes.
- **Pre-Session Check**: Verifies camera, microphone, and speaker availability before proctored sessions.

### 5. Voice & Analytics
- Web Speech Recognition STT (confidence threshold >= 0.45) and Web Speech Synthesis TTS.
- Tracks WPM, filler word frequency, visual focus, and historical coding pass rates.

## Tech Stack

- **Frontend**: React 19, Vite, React Router 7, Tailwind CSS v4, Lucide React, Framer Motion, Socket.io Client, Firebase Auth, Web Audio API, Web Speech API
- **Backend**: Node.js (ESM), Express 5, Socket.io, PostgreSQL (`pg`), NVIDIA NIM API (`meta/llama-3.1-70b-instruct`, `meta/llama-3.1-8b-instruct`), Firebase Admin SDK

## Database Schema

Run `npm run migrate` from `server/` before starting the API or deploying this update. PostgreSQL tables are defined in `server/src/sql/`.
- `interviews`, `interview_questions`, `interview_answers`, `interview_results` (with `evaluation_data JSONB`)
- `clash_rooms`, `clash_questions`, `clash_participants`, `clash_answers`, `clash_results`

## REST API

All protected routes require `Authorization: Bearer <FIREBASE_ID_TOKEN>`.

| Group | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| Interviews | `POST` | `/api/interviews` | Create session and generate questions |
| Interviews | `GET` | `/api/interviews` | List user interview history |
| Interviews | `GET` | `/api/interviews/:id` | Fetch session metadata, questions, and answers |
| Interviews | `POST` | `/api/interviews/adaptive/next` | Generate next adaptive follow-up question |
| Interviews | `POST` | `/api/interviews/adaptive/evaluate` | Generate SWOT and rubric report |
| Interviews | `POST` | `/api/interviews/coding/generate` | Generate coding problems with public sample tests |
| Interviews | `GET` | `/api/interviews/analytics/history` | Fetch the signed-in user’s saved interview scores |
| Answers | `POST` | `/api/answers` | Submit or update an answer |
| Results | `POST` | `/api/results/evaluate/:interviewId` | Run AI evaluation and persist results |
| Results | `GET` | `/api/results/:interviewId` | Fetch saved evaluation report |
| Clash | `POST` | `/api/clash/create` | Create multiplayer room |
| Clash | `GET` | `/api/clash/:roomCode` | Fetch room state, roster, and questions |
| Clash | `POST` | `/api/clash/:roomCode/submit` | Submit clash answers |
| Clash | `GET` | `/api/clash/:roomCode/result` | Fetch match results and winner |

## WebSocket Protocol (`/clash`)

Connect to the `/clash` namespace with a Firebase ID token in `auth.token`. The server derives player identity from the verified token.

| Event | Direction | Payload | Purpose |
| :--- | :--- | :--- | :--- |
| `join_room` | Client -> Server | `{ roomCode }` | Join room and register participant |
| `room_updated` | Server -> Client | `{ room, participants, questions }` | Broadcast updated room and roster state |
| `toggle_ready` | Client -> Server | `{ roomCode, ready }` | Toggle readiness; starts match when all ready |
| `match_started` | Server -> Client | `{ questions, durationSeconds, matchType }` | Trigger 3-second countdown and match timer |
| `update_progress` | Client -> Server | `{ roomCode, questionIndex }` | Report local question index |
| `opponent_progress` | Server -> Client | `{ userId, questionIndex }` | Broadcast opponent question index |
| `submit_answers` | Client -> Server | `{ roomCode, answers }` | Submit answers; triggers evaluation when all done |
| `participant_submitted` | Server -> Client | `{ userId, participants }` | Notify room of participant submission |
| `evaluating_match` | Server -> Client | `{ message }` | Indicate parallel evaluation in progress |
| `match_completed` | Server -> Client | `{ result }` | Deliver scores, critiques, and winner |

## Repository Structure

```text
MockForge/
├── client/          # React 19 + Vite SPA (components, hooks, pages, services, utils)
└── server/          # Express 5 + Socket.io API (config, controllers, middleware, repositories, routes, services, sql)
```

## Local Setup

### Prerequisites
- Node.js 18+ and npm 9+
- PostgreSQL instance
- Firebase project (Email/Password and Google OAuth)
- NVIDIA NIM API key (https://build.nvidia.com/)

### Backend

```bash
git clone https://github.com/Dhyanesh2603/MockForge.git
cd MockForge/server
npm install
```

Create `server/.env`:

```env
PORT=5000
DATABASE_URL=postgresql://username:password@localhost:5432/mockforge
# For hosted PostgreSQL, use ?sslmode=verify-full. Set DATABASE_CA_CERT for a private CA.
NVIDIA_API_KEY=your_nvidia_nim_api_key
NVIDIA_MODEL=meta/llama-3.1-70b-instruct
FIREBASE_PROJECT_ID=your_firebase_project_id
```

```bash
npm run migrate
npm run dev
```

### Frontend

```bash
cd ../client
npm install
```

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

```bash
npm run dev
```

Frontend runs at `http://localhost:5173`.

## Deployment

- **Frontend (Vercel)**: Set Root Directory to `client`, Framework Preset to `Vite`, configure `VITE_*` env vars, and add the Vercel domain to Firebase Authorized Domains. SPA routing rewrites are configured in `client/vercel.json`.
- **Backend (Persistent Container)**: Deploy `server/` to a host supporting long-lived WebSocket connections (Koyeb, Railway, Fly.io, or Render). Build command: `npm install`; start command: `node src/server.js`.

## License

ISC. See [LICENSE](LICENSE).
