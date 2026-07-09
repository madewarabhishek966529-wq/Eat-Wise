(function () {
  const form = document.getElementById('auth-form');
  const emailEl = document.getElementById('email');
  const passwordEl = document.getElementById('password');
  const errorEl = document.getElementById('form-error');
  const submitBtn = document.getElementById('submit-btn');
  const toggleLink = document.getElementById('toggle-mode');
  const toggleCopy = document.getElementById('toggle-copy');
  const titleEl = document.getElementById('form-title');
  const googleBtn = document.getElementById('google-btn');

  let mode = 'signin'; // or 'signup'

  function setMode(next) {
    mode = next;
    errorEl.textContent = '';
    if (mode === 'signup') {
      titleEl.textContent = 'Create your account';
      submitBtn.textContent = 'Sign up';
      toggleCopy.textContent = 'Already have an account?';
      toggleLink.textContent = 'Log in';
    } else {
      titleEl.textContent = 'Log in';
      submitBtn.textContent = 'Log in';
      toggleCopy.textContent = "Don't have an account?";
      toggleLink.textContent = 'Sign up';
    }
  }

  toggleLink.addEventListener('click', (e) => {
    e.preventDefault();
    setMode(mode === 'signin' ? 'signup' : 'signin');
  });

  // If already signed in, skip straight to the dashboard.
  window.EatWiseAuth.getSession().then((session) => {
    if (session) window.location.href = 'dashboard.html';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.textContent = '';
    submitBtn.disabled = true;

    const email = emailEl.value.trim();
    const password = passwordEl.value;
    const client = window.EatWiseAuth.client;

    try {
      if (mode === 'signup') {
        await client.createUserWithEmailAndPassword(email, password);
        window.EatWiseToast('Account created — you\'re signed in.');
        window.location.href = 'dashboard.html';
      } else {
        await client.signInWithEmailAndPassword(email, password);
        window.location.href = 'dashboard.html';
      }
    } catch (err) {
      errorEl.textContent = err.message || 'Something went wrong. Try again.';
    } finally {
      submitBtn.disabled = false;
    }
  });

  googleBtn.addEventListener('click', async () => {
    const client = window.EatWiseAuth.client;
    const provider = new window.firebase.auth.GoogleAuthProvider();
    try {
      await client.signInWithPopup(provider);
      window.location.href = 'dashboard.html';
    } catch (err) {
      errorEl.textContent = err.message || 'Something went wrong. Try again.';
    }
  });
})();
