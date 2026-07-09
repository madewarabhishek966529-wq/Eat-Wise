// Thin fetch wrapper around the EatWise backend API.
// Depends on assets/js/config.js and assets/js/firebaseClient.js being
// loaded first.
window.EatWiseAPI = (function () {
  const BASE = window.EATWISE_CONFIG.API_BASE_URL;

  async function authHeader() {
    const session = await window.EatWiseAuth.getSession();
    return session ? { Authorization: `Bearer ${session.access_token}` } : {};
  }

  async function request(path, { method = 'GET', body, isFormData = false } = {}) {
    const headers = await authHeader();
    if (!isFormData && body !== undefined) headers['Content-Type'] = 'application/json';

    const res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (res.status === 204) return null;

    let payload = null;
    try {
      payload = await res.json();
    } catch {
      // no body
    }

    if (!res.ok) {
      const message = payload?.error || `Request failed (${res.status})`;
      throw new Error(message);
    }
    return payload;
  }

  return {
    analyze: ({ text, file }) => {
      const form = new FormData();
      if (text) form.append('text', text);
      if (file) form.append('image', file);
      return request('/analyze', { method: 'POST', body: form, isFormData: true });
    },
    saveMeal: (meal) => request('/save-meal', { method: 'POST', body: meal }),
    getHistory: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/history${qs ? `?${qs}` : ''}`);
    },
    updateMeal: (id, patch) => request(`/history/${id}`, { method: 'PUT', body: patch }),
    deleteMeal: (id) => request(`/history/${id}`, { method: 'DELETE' }),
    chat: (message, history) => request('/chat', { method: 'POST', body: { message, history } }),
    addWater: (ml) => request('/water', { method: 'POST', body: { ml } }),
    addWeight: (kg) => request('/weight', { method: 'POST', body: { kg } }),
  };
})();
