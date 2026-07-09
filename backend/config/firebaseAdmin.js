const admin = require('firebase-admin');

const {
  FIREBASE_PROJECT_ID,
  FIREBASE_CLIENT_EMAIL,
  FIREBASE_PRIVATE_KEY,
} = process.env;

if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
  // Fail loudly at boot rather than silently degrading into fake/mocked behavior.
  console.warn(
    '[firebase] Missing FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY. ' +
    'Set these in backend/.env before starting the server — see .env.example.'
  );
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: FIREBASE_PROJECT_ID,
      clientEmail: FIREBASE_CLIENT_EMAIL,
      // Render literal \n from the .env file as real newlines in the PEM key.
      privateKey: FIREBASE_PRIVATE_KEY ? FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') : undefined,
    }),
  });
}

// Server-side only — uses the service account, so it bypasses Firestore
// Security Rules by design. Never expose these credentials to the frontend.
// requireAuth (see middleware/auth.middleware.js) verifies the caller's
// Firebase ID token before any of these are used on the user's behalf.
const auth = admin.auth();
const db = admin.firestore();

module.exports = { admin, auth, db };
