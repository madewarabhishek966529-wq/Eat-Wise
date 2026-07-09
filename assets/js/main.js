// EatWise — shared behavior
document.addEventListener('DOMContentLoaded', () => {
  const page = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.sidebar__link').forEach((link) => {
    const href = link.getAttribute('href');
    if (href === page) link.classList.add('active');
  });

  if (window.EatWiseAuth) {
    window.EatWiseAuth.paintUserFooter();
    document.querySelectorAll('[data-signout]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        window.EatWiseAuth.signOut();
      });
    });
    // Pages with their own page-script (dashboard.js, analyze.js, etc.) already
    // call requireSession() themselves. This is a fallback for app-shell pages
    // that don't have one yet (saved, profile, settings) so they still redirect
    // unauthenticated visitors to auth.html.
    if (document.querySelector('.sidebar') && !window.EatWisePageHandlesAuth) {
      window.EatWiseAuth.requireSession();
    }
  }
});

