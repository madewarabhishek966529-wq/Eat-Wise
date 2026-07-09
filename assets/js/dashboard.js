window.EatWisePageHandlesAuth = true;
(function () {
  window.EatWiseAuth.requireSession().then((session) => {
    if (session) init(session);
  });

  async function init(session) {
    paintGreeting(session);

    try {
      const { data } = await window.EatWiseAPI.getHistory({ limit: 50 });
      const meals = data || [];
      renderStats(meals);
      renderRecent(meals.slice(0, 4));
      renderLabel(meals[0]);
    } catch (err) {
      document.getElementById('recent-list').innerHTML =
        `<p style="color: var(--rust); font-size: 13px;">${escapeHtml(err.message)}</p>`;
    }
  }

  function paintGreeting(session) {
    const hour = new Date().getHours();
    const part = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
    const name = (session.user.email || '').split('@')[0] || 'there';
    document.getElementById('greeting').textContent = `Good ${part}, ${capitalize(name)}.`;
    document.getElementById('today-label').textContent = new Date().toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  }

  function renderStats(meals) {
    const todayStr = new Date().toDateString();
    const todaysMeals = meals.filter((m) => m.eaten_at && new Date(m.eaten_at).toDateString() === todayStr);
    const calories = todaysMeals.reduce((sum, m) => sum + (Number(m.calories) || 0), 0);
    const protein = todaysMeals.reduce((sum, m) => sum + (Number(m.protein_g) || 0), 0);

    document.getElementById('stat-calories').textContent = calories.toLocaleString();
    document.getElementById('stat-protein').textContent = `${Math.round(protein)}g`;
    document.getElementById('stat-count').textContent = todaysMeals.length;
  }

  function renderRecent(meals) {
    const el = document.getElementById('recent-list');
    if (!meals.length) {
      el.innerHTML = `<p style="color: var(--ink-soft); font-size: 13px;">No meals logged yet — <a href="analyze.html">analyze your first one</a>.</p>`;
      return;
    }
    el.innerHTML = meals
      .map(
        (m) => `
      <div class="history-row">
        <div class="history-row__meta">
          <span class="history-row__name">${escapeHtml(m.food_name)}</span>
          <span class="history-row__time">${formatDate(m.eaten_at)}</span>
        </div>
        <span class="history-row__cal">${m.calories ?? '—'} cal</span>
      </div>`
      )
      .join('');
  }

  function renderLabel(m) {
    if (!m) return; // keep the empty state already in the HTML
    const slot = document.getElementById('label-slot');
    slot.innerHTML = `
      <div class="label-card" style="max-width: none;">
        <div class="eyebrow" style="margin-bottom: 4px;">Last Analysis</div>
        <div class="label-card__title">${escapeHtml(m.food_name)}</div>
        <div class="label-card__serving">
          <span>Serving size ${escapeHtml(m.serving_size || '—')}</span>
          <span>${formatDate(m.eaten_at)}</span>
        </div>
        <div class="label-card__cal">
          <span style="font-family: var(--mono); font-size: 13px;">Calories</span>
          <span class="label-card__cal-value">${m.calories ?? '—'}</span>
        </div>
        <div class="label-card__row"><b>Total Fat</b><span>${m.fat_g ?? '—'}g</span></div>
        <div class="label-card__row"><b>Protein</b><span>${m.protein_g ?? '—'}g</span></div>
        <div class="label-card__row"><b>Carbohydrates</b><span>${m.carbs_g ?? '—'}g</span></div>
        <div class="label-card__row indent"><span>Fiber</span><span>${m.fiber_g ?? '—'}g</span></div>
        <div class="label-card__row"><b>Sodium</b><span>${m.sodium_mg ?? '—'}mg</span></div>
        <div class="label-card__foot">Confidence: ${escapeHtml(m.confidence || 'unknown')}.</div>
        <div style="margin-top: 14px;">
          <a href="history.html" class="btn btn-yolk" style="width: 100%; justify-content: center;">View full history</a>
        </div>
      </div>`;
  }

  function formatDate(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
})();
