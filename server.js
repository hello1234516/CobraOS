require('dotenv').config();
const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const Groq = require('groq-sdk');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sqlite3 = require('sqlite3').verbose();

const app = express();
app.use((_req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  next();
});
app.use(express.json());

const groq = process.env.GROQ_API_KEY ? new Groq({ apiKey: process.env.GROQ_API_KEY }) : null;
const db = new sqlite3.Database('./cobraos.db');
const jwtSecret = process.env.JWT_SECRET || 'cobraos-local-development-secret';
db.serialize(() => {
  db.run('CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP)');
  db.run('CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, sender_id INTEGER NOT NULL, recipient_id INTEGER NOT NULL, body TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP)');
});

function authenticate(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try { req.user = jwt.verify(token, jwtSecret); next(); }
  catch { res.status(401).json({ error: 'Authentication required.' }); }
}

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'CobraOS local service' }));

app.post('/api/auth/register', async (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!/^[a-z0-9_]{3,24}$/.test(username) || password.length < 8) return res.status(400).json({ error: 'Use a username of 3–24 letters/numbers/underscores and a password of at least 8 characters.' });
  const hash = await bcrypt.hash(password, 12);
  db.run('INSERT INTO users (username, password_hash) VALUES (?, ?)', [username, hash], function (error) {
    if (error) return res.status(409).json({ error: 'That username is already taken.' });
    res.status(201).json({ token: jwt.sign({ id: this.lastID, username }, jwtSecret), username });
  });
});

app.post('/api/auth/login', (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase();
  db.get('SELECT * FROM users WHERE username = ?', [username], async (error, user) => {
    if (error || !user || !(await bcrypt.compare(String(req.body.password || ''), user.password_hash))) return res.status(401).json({ error: 'Invalid username or password.' });
    res.json({ token: jwt.sign({ id: user.id, username: user.username }, jwtSecret), username: user.username });
  });
});

app.get('/api/users/lookup', authenticate, (req, res) => {
  const username = String(req.query.username || '').trim().toLowerCase();
  db.get('SELECT id, username FROM users WHERE username = ?', [username], (error, user) => {
    if (error || !user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user });
  });
});

app.get('/api/messages/:userId', authenticate, (req, res) => {
  db.all('SELECT id, sender_id, recipient_id, body, created_at FROM messages WHERE (sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?) ORDER BY id ASC', [req.user.id, req.params.userId, req.params.userId, req.user.id], (error, rows) => {
    if (error) return res.status(500).json({ error: 'Could not load messages.' });
    res.json({ messages: rows });
  });
});

app.post('/api/messages', authenticate, (req, res) => {
  const recipientId = Number(req.body.recipientId);
  const body = String(req.body.body || '').trim();
  if (!recipientId || !body) return res.status(400).json({ error: 'recipientId and body are required.' });
  db.run('INSERT INTO messages (sender_id, recipient_id, body) VALUES (?, ?, ?)', [req.user.id, recipientId, body], function (error) {
    if (error) return res.status(500).json({ error: 'Could not send message.' });
    res.status(201).json({ id: this.lastID });
  });
});

app.post('/api/lm/chat', async (req, res) => {
  if (!groq) return res.status(503).json({ error: 'GROQ_API_KEY is not configured.' });
  const messages = Array.isArray(req.body.messages) ? req.body.messages : [];
  if (!messages.length) return res.status(400).json({ error: 'messages are required.' });
  try {
    const completion = await groq.chat.completions.create({
      model: 'openai/gpt-oss-20b',
      messages,
      temperature: 0.7
    });
    res.json({ message: completion.choices[0]?.message || null });
  } catch (error) {
    res.status(502).json({ error: error.message || 'CobraLM request failed.' });
  }
});

const port = Number(process.env.PORT || 8787);
const httpServer = http.createServer(app);
const wss = new WebSocketServer({ server: httpServer, path: '/call' });
const rooms = new Map();
wss.on('connection', (socket) => {
  let room;
  socket.on('message', (raw) => {
    let message; try { message = JSON.parse(raw); } catch { return; }
    if (message.type === 'join' && message.room) {
      room = message.room;
      if (!rooms.has(room)) rooms.set(room, new Set());
      const peers = rooms.get(room);
      peers.forEach((peer) => peer.send(JSON.stringify({ type: 'peer-joined' })));
      peers.add(socket);
      return;
    }
    if (room && rooms.has(room)) rooms.get(room).forEach((peer) => { if (peer !== socket && peer.readyState === 1) peer.send(raw.toString()); });
  });
  socket.on('close', () => { if (room && rooms.has(room)) { rooms.get(room).delete(socket); if (!rooms.get(room).size) rooms.delete(room); } });
});
httpServer.listen(port, '127.0.0.1', () => console.log(`CobraOS service listening on http://127.0.0.1:${port}`));
