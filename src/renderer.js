const apps = {
  lm: { eyebrow: 'COBRALM', title: 'Think with CobraLM', description: 'Your private AI workspace, powered by Groq and openai/gpt-oss-20b.' },
  call: { eyebrow: 'COBRA CALL', title: 'Connect with your people', description: 'Voice and video calling, built directly into CobraOS.' },
  messaging: { eyebrow: 'COBRA MESSAGING', title: 'Your conversations', description: 'Private messaging with custom CobraOS authentication.' }
};

const homeView = document.querySelector('#home-view');
const appView = document.querySelector('#app-view');
const title = document.querySelector('#app-title');
const eyebrow = document.querySelector('#app-eyebrow');
const description = document.querySelector('#app-description');
const content = document.querySelector('#app-content');
const dock = document.querySelector('#dock');
const appNames = { lm: 'CobraLM', call: 'Cobra Call', messaging: 'Messaging' };
const appGrid = document.querySelector('.app-grid');
document.querySelector('#enter-desktop').addEventListener('click', () => {
  document.querySelector('#home-view').classList.add('welcome-dismissed');
  appGrid.classList.add('desktop-visible');
});
document.querySelector('#reset-layout').addEventListener('click', () => {
  localStorage.removeItem('cobraos_positions');
  const defaults = { lm: [72, 110], call: [72, 285], messaging: [72, 460] };
  document.querySelectorAll('.app-card').forEach((card) => { const [x, y] = defaults[card.dataset.app]; card.style.left = `${x}px`; card.style.top = `${y}px`; });
});
let pinnedApps = JSON.parse(localStorage.getItem('cobraos_pinned') || '["lm","messaging"]');

function renderDock() {
  dock.innerHTML = pinnedApps.map((name) => `<button class="dock-app" data-app="${name}" title="${appNames[name]}"><span>${name === 'lm' ? '◈' : name === 'call' ? '⌁' : '✦'}</span></button>`).join('');
  dock.querySelectorAll('[data-app]').forEach((button) => button.addEventListener('click', () => openApp(button.dataset.app)));
}

function updatePins() {
  document.querySelectorAll('[data-pin]').forEach((pin) => { pin.textContent = pinnedApps.includes(pin.dataset.pin) ? '★' : '☆'; });
}

document.querySelectorAll('[data-pin]').forEach((pin) => pin.addEventListener('click', (event) => {
  event.stopPropagation();
  const name = pin.dataset.pin;
  pinnedApps = pinnedApps.includes(name) ? pinnedApps.filter((item) => item !== name) : [...pinnedApps, name];
  localStorage.setItem('cobraos_pinned', JSON.stringify(pinnedApps));
  updatePins(); renderDock();
}));
const savedPositions = JSON.parse(localStorage.getItem('cobraos_positions') || '{}');
const defaultPositions = { lm: [72, 110], call: [72, 285], messaging: [72, 460] };
document.querySelectorAll('.app-card').forEach((card) => {
  const name = card.dataset.app;
  const [left, top] = savedPositions[name] || defaultPositions[name];
  card.style.left = `${left}px`; card.style.top = `${top}px`;
  let dragging = false; let moved = false; let offsetX = 0; let offsetY = 0;
  card.addEventListener('click', (event) => { if (moved) { event.preventDefault(); event.stopImmediatePropagation(); moved = false; } });
  card.addEventListener('pointerdown', (event) => {
    if (event.target.closest('[data-pin]')) return;
    dragging = true; moved = false; card.setPointerCapture(event.pointerId);
    const rect = card.getBoundingClientRect(); offsetX = event.clientX - rect.left; offsetY = event.clientY - rect.top;
  });
  card.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    moved = true;
    const x = Math.max(8, Math.min(window.innerWidth - card.offsetWidth - 8, event.clientX - offsetX));
    const y = Math.max(48, Math.min(window.innerHeight - card.offsetHeight - 80, event.clientY - offsetY));
    card.style.left = `${x}px`; card.style.top = `${y}px`;
  });
  card.addEventListener('pointerup', () => {
    if (!dragging) return; dragging = false;
    if (moved) { savedPositions[name] = [parseInt(card.style.left), parseInt(card.style.top)]; localStorage.setItem('cobraos_positions', JSON.stringify(savedPositions)); }
  });
});
renderDock(); updatePins();
setInterval(() => { document.querySelector('#desktop-clock').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }, 1000);

function openApp(name) {
  const app = apps[name];
  if (!app) return;
  eyebrow.textContent = app.eyebrow;
  title.textContent = app.title;
  description.textContent = app.description;
  content.className = name === 'lm' ? 'lm-panel' : 'coming-soon';
  content.innerHTML = name === 'lm'
    ? `<div class="chat-log" id="chat-log"><div class="chat-message assistant">CobraLM is ready. Ask me anything.</div></div><form class="chat-form" id="chat-form"><input id="chat-input" autocomplete="off" placeholder="Message CobraLM..." /><button type="submit">Send</button></form>`
    : name === 'messaging'
      ? `<div id="auth-area"><form class="auth-form" id="auth-form"><input id="auth-username" placeholder="Username" autocomplete="username" /><input id="auth-password" type="password" placeholder="Password" autocomplete="current-password" /><div class="auth-actions"><button type="submit">Log in</button><button type="button" id="register-button">Create account</button></div><p id="auth-status"></p></form></div><div id="messages-area" hidden><div class="message-toolbar"><span id="signed-in-as"></span><button type="button" id="logout-button">Log out</button></div><form class="recipient-form" id="recipient-form"><input id="recipient-username" placeholder="Recipient username" /><button type="submit">Load conversation</button></form><div class="chat-log" id="message-log"></div><form class="chat-form" id="message-form"><input id="message-input" placeholder="Write a message..." /><button type="submit">Send</button></form></div>`
      : name === 'call'
        ? `<div class="call-panel"><div class="call-videos"><video id="local-video" autoplay muted playsinline></video><div class="remote-placeholder" id="remote-status">Create or join a room to start</div></div><div class="call-actions"><input id="room-code" placeholder="Room name" /><button id="join-call">Join call</button><button id="mute-call">Mute</button><button id="camera-call">Camera off</button><button id="hangup-call">Hang up</button></div><p id="call-status"></p></div>`
        : 'This CobraOS workspace is ready for its next module.';
  if (name === 'lm') setupChat();
  if (name === 'messaging') setupMessaging();
  if (name === 'call') setupCall();
  homeView.hidden = true;
  appView.hidden = false;
  appGrid.classList.add('app-open');
  dock.classList.add('app-open');
}

function setupCall() {
  let stream; let socket; let peer; let room;
  const status = document.querySelector('#call-status');
  const localVideo = document.querySelector('#local-video');
  document.querySelector('#join-call').addEventListener('click', async () => {
    room = document.querySelector('#room-code').value.trim(); if (!room) return;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }); localVideo.srcObject = stream; } catch (error) { status.textContent = `Camera/microphone unavailable: ${error.message}`; return; }
    socket = new WebSocket('ws://127.0.0.1:8787/call');
    socket.onopen = () => { socket.send(JSON.stringify({ type: 'join', room })); status.textContent = `Connected to room: ${room}`; };
    socket.onmessage = async (event) => { const message = JSON.parse(event.data); if (message.type === 'peer-joined') status.textContent = 'Another participant joined. Full peer negotiation is next.'; };
  });
  document.querySelector('#mute-call').addEventListener('click', (event) => { if (!stream) return; const track = stream.getAudioTracks()[0]; track.enabled = !track.enabled; event.target.textContent = track.enabled ? 'Mute' : 'Unmute'; });
  document.querySelector('#camera-call').addEventListener('click', (event) => { if (!stream) return; const track = stream.getVideoTracks()[0]; track.enabled = !track.enabled; event.target.textContent = track.enabled ? 'Camera off' : 'Camera on'; });
  document.querySelector('#hangup-call').addEventListener('click', () => { if (socket) socket.close(); if (stream) stream.getTracks().forEach((track) => track.stop()); localVideo.srcObject = null; status.textContent = 'Call ended.'; });
}

const apiBase = 'http://127.0.0.1:8787';
let authToken = localStorage.getItem('cobraos_token');
let currentUser = localStorage.getItem('cobraos_username');

function setupMessaging() {
  const authArea = document.querySelector('#auth-area');
  const messagesArea = document.querySelector('#messages-area');
  const status = document.querySelector('#auth-status');
  const showMessages = () => { authArea.hidden = true; messagesArea.hidden = false; document.querySelector('#signed-in-as').textContent = `Signed in as ${currentUser}`; };
  let recipientId = null;
  let refreshTimer = null;
  if (authToken) showMessages();
  document.querySelector('#auth-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    await authenticate('/api/auth/login');
  });
  document.querySelector('#register-button').addEventListener('click', () => authenticate('/api/auth/register'));
  async function authenticate(path) {
    const username = document.querySelector('#auth-username').value.trim();
    const password = document.querySelector('#auth-password').value;
    status.textContent = 'Working…';
    try {
      const response = await fetch(apiBase + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      authToken = data.token; currentUser = data.username;
      localStorage.setItem('cobraos_token', authToken); localStorage.setItem('cobraos_username', currentUser);
      showMessages();
    } catch (error) { status.textContent = error.message; }
  }
  document.querySelector('#logout-button').addEventListener('click', () => { authToken = null; currentUser = null; localStorage.removeItem('cobraos_token'); localStorage.removeItem('cobraos_username'); messagesArea.hidden = true; authArea.hidden = false; });
  document.querySelector('#recipient-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const username = document.querySelector('#recipient-username').value.trim();
    const lookup = await fetch(`${apiBase}/api/users/lookup?username=${encodeURIComponent(username)}`, { headers: { Authorization: `Bearer ${authToken}` } });
    const data = await lookup.json();
    if (!lookup.ok) return alert(data.error);
    recipientId = data.user.id;
    await loadMessages();
    if (refreshTimer) clearInterval(refreshTimer);
    refreshTimer = setInterval(loadMessages, 2000);
  });
  document.querySelector('#message-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const body = document.querySelector('#message-input').value.trim();
    if (!body || !recipientId) return;
    const response = await fetch(apiBase + '/api/messages', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }, body: JSON.stringify({ recipientId, body }) });
    if (response.ok) { document.querySelector('#message-input').value = ''; await loadMessages(); }
  });
  async function loadMessages() {
    if (!recipientId) return;
    const response = await fetch(`${apiBase}/api/messages/${recipientId}`, { headers: { Authorization: `Bearer ${authToken}` } });
    if (!response.ok) return;
    const data = await response.json();
    document.querySelector('#message-log').innerHTML = data.messages.map((message) => `<div class="chat-message ${message.sender_id === 0 ? 'assistant' : 'user'}"></div>`).join('');
    [...document.querySelectorAll('#message-log .chat-message')].forEach((node, index) => { node.textContent = data.messages[index].body; });
  }
}

function setupChat() {
  const form = document.querySelector('#chat-form');
  const input = document.querySelector('#chat-input');
  const log = document.querySelector('#chat-log');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    log.insertAdjacentHTML('beforeend', `<div class="chat-message user"></div>`);
    log.lastElementChild.textContent = text;
    const pending = document.createElement('div');
    pending.className = 'chat-message assistant';
    pending.textContent = 'Thinking…';
    log.appendChild(pending);
    try {
      const response = await fetch('http://127.0.0.1:8787/api/lm/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content: text }] }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Request failed');
      pending.textContent = data.message?.content || 'No response received.';
    } catch (error) {
      pending.textContent = `CobraLM is offline: ${error.message}`;
    }
    log.scrollTop = log.scrollHeight;
  });
  input.focus();
}

document.querySelectorAll('[data-app]').forEach((button) => {
  button.addEventListener('click', () => openApp(button.dataset.app));
});

document.querySelector('#home-button').addEventListener('click', () => {
  appView.hidden = true;
  homeView.hidden = false;
  appGrid.classList.remove('app-open');
  dock.classList.remove('app-open');
});
