// Requires the Firebase compat SDK scripts to be loaded first:
// <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
// <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
(function () {
  const cfg = window.EATWISE_CONFIG;
  if (!window.firebase) {
    console.error('Firebase JS SDK not loaded — check the CDN <script> tags on this page.');
    return;
  }

  if (!window.firebase.apps.length) {
    window.firebase.initializeApp(cfg.FIREBASE_CONFIG);
  }
  const client = window.firebase.auth();

  // Firebase resolves auth state asynchronously on page load, so anything
  // that needs to know "are we signed in?" should wait on this once before
  // trusting client.currentUser.
  const ready = new Promise((resolve) => {
    const unsubscribe = client.onAuthStateChanged((user) => {
      unsubscribe();
      resolve(user);
    });
  });

  async function getSession() {
    const user = await ready.then(() => client.currentUser);
    if (!user) return null;
    const token = await user.getIdToken();
    return { user, access_token: token };
  }

  async function requireSession() {
    const session = await getSession();
    if (!session) {
      window.location.href = 'auth.html';
      return null;
    }
    return session;
  }

  async function signOut() {
    await client.signOut();
    window.location.href = 'auth.html';
  }

  // Fill in the "Signed in as <email>" footer on app-shell pages, if present.
  async function paintUserFooter() {
    const el = document.querySelector('[data-user-email]');
    if (!el) return;
    const session = await getSession();
    if (session?.user?.email) el.textContent = session.user.email;
  }

  window.EatWiseAuth = { client, ready, getSession, requireSession, signOut, paintUserFooter };
})();
