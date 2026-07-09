# EatWise — Backend

Express API for the EatWise frontend: auth verification, AI food analysis,
meal history, and water/weight tracking, all backed by Firebase (Auth +
Firestore).

## Setup

```bash
cd backend
npm install
cp .env.example .env   # then fill in real values, see below
```

### Required environment variables

| Variable | Where to get it |
|---|---|
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Firebase console → Project Settings → Service Accounts → Generate new private key |
| `FIREBASE_WEB_API_KEY` (optional) | Firebase console → Project Settings → General → Web API Key. Only needed if you want the backend's `/api/auth/signin` route to work; the frontend can sign in directly via the Firebase JS SDK instead. |
| `OPENCODE_API_KEY`, `OPENCODE_API_URL` | Your OpenCode.ai account |
| `CLIENT_ORIGIN` | The URL your frontend runs on (e.g. `http://localhost:5173`) |

**Never commit `.env`.** It's already in `.gitignore`. Only `.env.example`
(placeholders, no real secrets) should be tracked.

### Database

EatWise stores data in Cloud Firestore — no schema migration to run. Each
user's data lives under `users/{userId}/meals`, `users/{userId}/waterLogs`,
and `users/{userId}/weightLogs`. Deploy the included security rules with:

```bash
firebase deploy --only firestore:rules
```

(`firestore.rules` locks every subcollection to `request.auth.uid == userId`,
matching what the backend already enforces via `requireAuth`.)

### Run

```bash
npm run dev     # nodemon, auto-restart
npm start        # production
```

Health check: `GET /health`

## API surface

- `POST /api/auth/signup`, `/signin`, `/signout`, `GET /api/auth/me`
- `POST /api/analyze` — multipart form, fields: `image` (file, optional), `text` (string, optional). Requires auth.
- `POST /api/save-meal`, `GET /api/history`, `PUT /api/history/:id`, `DELETE /api/history/:id`
- `POST /api/chat` — body: `{ message, history? }`. Grounded in the caller's recent meals.
- `POST /api/water` — body: `{ ml }`
- `POST /api/weight` — body: `{ kg }`

All routes except `/health` and `/api/auth/signup|signin` require
`Authorization: Bearer <firebase_id_token>`.

## Notes on the AI provider

`services/opencode.service.js` calls `POST {OPENCODE_API_URL}/chat/completions`
with an OpenAI-style chat payload. OpenCode.ai's actual request/response shape
wasn't something I could verify against live docs — check your account's API
reference and adjust the request body / response parsing in that file if the
field names differ. Everything else (auth, rate limiting, error handling,
Firestore writes) is independent of that detail.

## Security notes already baked in

- The Firebase service account is only ever used server-side (`config/firebaseAdmin.js`), never sent to the frontend.
- Every mutating route runs through `requireAuth`, which validates the caller's Firebase ID token before any Firestore write.
- `firestore.rules` mean even a direct Firestore SDK call from the client (bypassing this backend) is scoped to the signed-in `uid`.
- `helmet`, CORS restricted to `CLIENT_ORIGIN`, and rate limiting (tighter on the AI endpoints) are on by default.
