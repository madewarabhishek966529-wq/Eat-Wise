window.EatWisePageHandlesAuth = true;
(function () {
  const listEl = document.getElementById('history-list');
  const searchInput = document.getElementById('search-input');
  let debounceTimer = null;

  window.EatWiseAuth.requireSession().then((session) => {
    if (session) loadHistory();
  });

  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(loadHistory, 300);
  });

  async function loadHistory() {
    listEl.innerHTML = '<p class="mono" style="color: var(--ink-soft); font-size: 13px;">Loading…</p>';
    try {
      const { data } = await window.EatWiseAPI.getHistory({
        search: searchInput.value.trim() || undefined,
        limit: 100,
      });
      render(data || []);
    } catch (err) {
      listEl.innerHTML = `<p style="color: var(--rust); font-size: 13px;">${escapeHtml(err.message)}</p>`;
    }
  }

  function render(meals) {
    if (!meals.length) {
      listEl.innerHTML = `
        <div class="empty-state" style="border: none; padding: 30px 10px;">
          <p style="margin-bottom: 16px;">No meals logged yet.</p>
          <a href="analyze.html" class="btn btn-primary">Analyze your first meal</a>
        </div>`;
      return;
    }

    listEl.innerHTML = meals
      .map(
        (m) => `
      <div class="history-row" data-id="${m.id}">
        <div class="history-row__meta">
          <span class="history-row__name">${escapeHtml(m.food_name)}</span>
          <span class="history-row__time">${formatDate(m.eaten_at)}</span>
        </div>
        <span class="history-row__cal">${m.calories ?? '—'} cal</span>
        <button class="btn btn-ghost delete-btn" style="padding: 6px 10px; font-size: 12px; margin-left: 12px;">Delete</button>
      </div>`
      )
      .join('');

    listEl.querySelectorAll('.delete-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        const row = e.target.closest('.history-row');
        const id = row.dataset.id;
        btn.disabled = true;
        btn.textContent = '…';
        try {
          await window.EatWiseAPI.deleteMeal(id);
          row.remove();
          window.EatWiseToast('Meal deleted.');
        } catch (err) {
          window.EatWiseToast(err.message || 'Could not delete meal.', 'error');
          btn.disabled = false;
          btn.textContent = 'Delete';
        }
      });
    });
  }

  function formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
})();
