import express from 'express';
import { createServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
const port = Number(process.env.PORT || 5173);

const dataDir = path.resolve('.data');
const dataFile = path.join(dataDir, 'boblox.json');
fs.mkdirSync(dataDir, { recursive: true });

const defaultState = {
  users: {
    'player-12345': {
      id: 'player-12345',
      name: 'Игрок 12345',
      bobux: 1240,
      infiniteBobux: false,
      flight: false,
      verified: false,
      friends: ['sunnyfox', 'maksimplay'],
      lastDailyClaim: null,
      inventory: ['shirt-blue', 'hair-cap'],
      equipped: { skin: '#ffc29b', shirt: '#69aef0', pants: '#30384a', hair: 'cap', accessory: 'none' },
    },
  },
  catalog: [
    { id: 'shirt-blue', type: 'shirt', name: 'Синяя футболка', price: 40, owner: 'BOBLOX', color: '#69aef0' },
    { id: 'shirt-neon', type: 'shirt', name: 'Неоновая майка', price: 90, owner: 'SunnyFox', color: '#69d6a7' },
    { id: 'pants-black', type: 'pants', name: 'Чёрные штаны', price: 45, owner: 'BOBLOX', color: '#30384a' },
    { id: 'hair-cap', type: 'hair', name: 'Красная кепка', price: 25, owner: 'BOBLOX', accessory: 'cap' },
    { id: 'hair-crown', type: 'hair', name: 'Золотая корона', price: 180, owner: 'MaksimPlay', accessory: 'crown' },
    { id: 'acc-sword', type: 'accessory', name: 'Неоновый меч', price: 150, owner: 'SunnyFox', accessory: 'sword' },
  ],
};

let state = fs.existsSync(dataFile)
  ? JSON.parse(fs.readFileSync(dataFile, 'utf8'))
  : structuredClone(defaultState);

const legacyUser = state.users?.['player-12345'];
if (legacyUser) {
  legacyUser.lastDailyClaim ??= null;
  legacyUser.inventory ??= ['shirt-blue', 'hair-cap'];
  legacyUser.equipped ??= { skin: '#ffc29b', shirt: '#69aef0', pants: '#30384a', hair: 'cap', accessory: 'none' };
}
state.catalog ??= structuredClone(defaultState.catalog);

const save = () => fs.writeFileSync(dataFile, JSON.stringify(state, null, 2));
const adminSessions = new Map();
const adminCode = process.env.ADMIN_CODE;
if (!adminCode) {
  throw new Error('ADMIN_CODE is not configured');
}

app.use(express.json());
app.use(express.static(path.resolve('dist')));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/user/:id', (req, res) => {
  const user = state.users[req.params.id];
  res.json(user || { error: 'Пользователь не найден' });
});

app.post('/api/friends/add', (req, res) => {
  const { userId = 'player-12345', friendId } = req.body;
  const user = state.users[userId];
  if (!user || !friendId) return res.status(400).json({ error: 'Недопустимые данные' });
  if (!user.friends.includes(friendId)) user.friends.push(friendId);
  save();
  res.json(user);
});

app.get('/api/catalog', (_req, res) => res.json(state.catalog));

app.post('/api/daily/:id', (req, res) => {
  const user = state.users[req.params.id];
  if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
  const today = new Date().toISOString().slice(0, 10);
  if (user.lastDailyClaim === today) {
    return res.status(409).json({ error: 'Награда уже получена сегодня', nextClaim: today });
  }
  user.lastDailyClaim = today;
  user.bobux = (user.bobux || 0) + 10;
  save();
  broadcast({ type: 'economy-update', user });
  res.json({ bobux: user.bobux, claimed: 10, nextClaim: today });
});

app.post('/api/catalog/:itemId/purchase', (req, res) => {
  const userId = req.body.userId || 'player-12345';
  const user = state.users[userId];
  const item = state.catalog.find(entry => entry.id === req.params.itemId);
  if (!user || !item) return res.status(404).json({ error: 'Предмет или пользователь не найден' });
  if (!user.inventory.includes(item.id)) {
    if (!user.infiniteBobux && (user.bobux || 0) < item.price) {
      return res.status(402).json({ error: 'Недостаточно Bobux' });
    }
    if (!user.infiniteBobux) user.bobux -= item.price;
    user.inventory.push(item.id);
  }
  save();
  broadcast({ type: 'economy-update', user });
  res.json({ user, item });
});

app.post('/api/avatar/:id', (req, res) => {
  const user = state.users[req.params.id];
  if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
  user.equipped = { ...user.equipped, ...req.body };
  save();
  broadcast({ type: 'avatar-update', id: user.id, equipped: user.equipped });
  res.json(user);
});

app.post('/api/catalog/create', (req, res) => {
  const { name, type = 'shirt', price = 50, color = '#69aef0', seller = 'Игрок 12345' } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Укажите название предмета' });
  const item = {
    id: `creator-${crypto.randomUUID()}`,
    type,
    name: name.trim(),
    price: Math.max(1, Math.min(10000, Number(price) || 50)),
    owner: seller,
    color,
  };
  state.catalog.push(item);
  const sellerUser = state.users['player-12345'];
  if (sellerUser && !sellerUser.inventory.includes(item.id)) sellerUser.inventory.push(item.id);
  save();
  broadcast({ type: 'catalog-update', item });
  res.status(201).json(item);
});

app.post('/api/admin/login', (req, res) => {
  if (req.body.code !== adminCode) {
    return res.status(401).json({ error: 'Неверный код админа' });
  }
  const token = crypto.randomBytes(24).toString('hex');
  adminSessions.set(token, Date.now());
  res.json({ token });
});

function requireAdmin(req, res, next) {
  const token = String(req.headers.authorization || '').replace(/^Bearer /, '');
  if (!adminSessions.has(token)) return res.status(401).json({ error: 'Нет доступа' });
  adminSessions.set(token, Date.now());
  next();
}

app.post('/api/admin/users/:id', requireAdmin, (req, res) => {
  const id = req.params.id;
  const user = state.users[id];
  if (!user) return res.status(404).json({ error: 'Пользователь не найден' });

  const allowed = ['name', 'bobux', 'infiniteBobux', 'flight', 'verified'];
  for (const key of allowed) {
    if (Object.hasOwn(req.body, key)) user[key] = req.body[key];
  }
  save();
  broadcast({ type: 'admin-update', user });
  res.json(user);
});

app.get('/api/admin/users', requireAdmin, (_req, res) => {
  res.json(Object.values(state.users));
});

const presence = new Map();
function broadcast(message) {
  const payload = JSON.stringify(message);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) client.send(payload);
  });
}

wss.on('connection', socket => {
  const id = crypto.randomUUID();
  presence.set(id, { id, x: 0, y: 0, z: 0, name: 'Игрок' });
  socket.send(JSON.stringify({ type: 'presence-init', id, players: [...presence.values()] }));
  broadcast({ type: 'presence-add', player: presence.get(id) });

  socket.on('message', raw => {
    try {
      const message = JSON.parse(raw.toString());
      if (message.type === 'move') {
        const player = presence.get(id);
        Object.assign(player, message.data);
        broadcast({ type: 'presence', id, data: message.data });
      }
    } catch {}
  });

  socket.on('close', () => {
    presence.delete(id);
    broadcast({ type: 'presence-remove', id });
  });
});

app.use((_req, res) => res.sendFile(path.resolve('dist/index.html')));

server.listen(port, '0.0.0.0', () => {
  console.log(`BOBLOX server listening on http://0.0.0.0:${port}`);
});
