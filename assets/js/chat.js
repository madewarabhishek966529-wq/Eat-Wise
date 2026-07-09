window.EatWisePageHandlesAuth = true;
(function () {
  const logEl = document.getElementById('chat-log');
  const inputEl = document.getElementById('chat-input');
  const sendBtn = document.getElementById('chat-send');
  const history = []; // [{role, content}, ...] sent back to the backend for context

  window.EatWiseAuth.requireSession();

  sendBtn.addEventListener('click', send);
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') send();
  });

  async function send() {
    const message = inputEl.value.trim();
    if (!message) return;

    appendMessage('user', message);
    inputEl.value = '';
    sendBtn.disabled = true;

    const typingEl = appendMessage('assistant', 'Thinking…');

    try {
      const { reply } = await window.EatWiseAPI.chat(message, history);
      typingEl.textContent = reply;
      history.push({ role: 'user', content: message }, { role: 'assistant', content: reply });
    } catch (err) {
      typingEl.textContent = err.message || 'Something went wrong — try again.';
    } finally {
      sendBtn.disabled = false;
      inputEl.focus();
    }
  }

  function appendMessage(role, text) {
    const el = document.createElement('div');
    el.className = `chat-msg ${role}`;
    el.textContent = text;
    logEl.appendChild(el);
    logEl.scrollTop = logEl.scrollHeight;
    return el;
  }
})();
