const { auth } = require('../config/firebaseAdmin');

/**
 * Verifies the Firebase-issued ID token sent by the frontend as:
 *   Authorization: Bearer <id_token>
 *
 * On success, attaches req.user = { id, email, ... } and calls next().
 */
async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Missing bearer token' });
  }

  try {
    const decoded = await auth.verifyIdToken(token);
    req.user = {
      id: decoded.uid,
      email: decoded.email,
      email_verified: decoded.email_verified,
    };
    req.accessToken = token;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}

module.exports = { requireAuth };
