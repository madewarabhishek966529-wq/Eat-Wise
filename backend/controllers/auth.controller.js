const fetch = require('node-fetch');
const { auth } = require('../config/firebaseAdmin');

/**
 * Most Firebase auth flows (signup, login, Google sign-in, password reset)
 * happen directly from the frontend using the Firebase JS SDK, which is the
 * pattern Firebase recommends — the backend doesn't need to sit in that
 * path. These endpoints exist for cases where you want the backend to own
 * the call (e.g. server-rendered flows) or to confirm a session.
 */

async function signUp(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }
    const user = await auth.createUser({ email, password });
    res.status(201).json({ user: { id: user.uid, email: user.email } });
  } catch (err) {
    if (err.code && err.code.startsWith('auth/')) {
      return res.status(400).json({ error: err.message });
    }
    next(err);
  }
}

async function signIn(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }
    const apiKey = process.env.FIREBASE_WEB_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error:
          'Server-side sign-in requires FIREBASE_WEB_API_KEY to be set. ' +
          'Prefer signing in directly from the frontend with the Firebase JS SDK.',
      });
    }

    // Password verification isn't available in firebase-admin — it has to
    // go through Firebase's Identity Toolkit REST API (same thing the
    // client SDK calls under the hood).
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      }
    );
    const data = await resp.json();
    if (!resp.ok) {
      return res.status(401).json({ error: data.error?.message || 'Invalid credentials' });
    }

    res.json({
      user: { id: data.localId, email: data.email },
      session: { access_token: data.idToken, refresh_token: data.refreshToken },
    });
  } catch (err) {
    next(err);
  }
}

async function signOut(req, res, next) {
  try {
    // Firebase ID tokens are stateless and can't be invalidated individually;
    // revoking refresh tokens forces the user to re-authenticate everywhere.
    await auth.revokeRefreshTokens(req.user.id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

async function me(req, res) {
  // req.user is populated by the requireAuth middleware.
  res.json({ user: req.user });
}

module.exports = { signUp, signIn, signOut, me };
