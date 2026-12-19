// Tic Tac Titan: authoritative multiplayer server.
// The server owns the board. Clients only send "I want to play cell i".
const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const srv = http.createServer(app);
const io = new Server(srv);
app.use(express.static(path.join(__dirname, 'public')));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));   // also works if index.html is in the main folder
app.get('/health', (req, res) => res.send('ok'));

const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const GRACE_MS = 30000;            // time a disconnected player has to come back
const rooms = new Map();           // code -> room
const roomOf = new Map();          // session id -> code

const winnerOf = b => { for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a]; return null; };
const clean = (s, n) => String(s || '').replace(/[<>]/g, '').trim().slice(0, n);
function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c;
  do { c = Array.from({ length: 5 }, () => A[Math.floor(Math.random() * A.length)]).join(''); } while (rooms.has(c));
  return c;
}
const other = (room, sid) => room.players.find(p => p.sid !== sid);
const info = p => ({ name: p.name, av: p.av });

function startMatch(room) {
  room.b = Array(9).fill(null); room.turn = 'X'; room.over = false; room.rematch.clear();
  for (const p of room.players) p.sock && p.sock.emit('start', { you: p.sym, opp: info(other(room, p.sid)), turn: 'X' });
}
function leaveRoom(sid, notify = true) {
  const code = roomOf.get(sid), room = rooms.get(code);
  roomOf.delete(sid);
  if (!room) return;
  const me = room.players.find(p => p.sid === sid);
  if (me && me.timer) clearTimeout(me.timer);
  const opp = other(room, sid);
  if (opp) { roomOf.delete(opp.sid); if (notify && opp.sock) opp.sock.emit('opp-left'); if (opp.timer) clearTimeout(opp.timer); }
  rooms.delete(code);
}

io.on('connection', sock => {
  const sid = clean(sock.handshake.auth && sock.handshake.auth.sid, 64);
  if (!sid) return sock.disconnect(true);
  let lastMove = 0;

  // Reconnect: put the player back into the match they were in.
  const code0 = roomOf.get(sid), room0 = rooms.get(code0);
  if (room0) {
    const p = room0.players.find(x => x.sid === sid);
    if (p) {
      if (p.timer) { clearTimeout(p.timer); p.timer = null; }
      p.sock = sock; sock.join(code0);
      const opp = other(room0, sid);
      if (opp) {
        sock.emit('sync', { you: p.sym, opp: info(opp), b: room0.b, turn: room0.turn });
        opp.sock && opp.sock.emit('opp-back');
      }
    }
  }

  sock.on('create', (d, ack) => {
    if (typeof ack !== 'function') return;
    leaveRoom(sid);
    const code = newCode();
    const room = { code, players: [{ sid, sock, name: clean(d && d.name, 14) || 'Player', av: clean(d && d.av, 4) || '🙂', sym: 'X', timer: null }],
                   b: Array(9).fill(null), turn: 'X', over: true, rematch: new Set() };
    rooms.set(code, room); roomOf.set(sid, code); sock.join(code);
    ack({ code });
  });

  sock.on('join', (d, ack) => {
    if (typeof ack !== 'function') return;
    const code = clean(d && d.code, 5).toUpperCase(), room = rooms.get(code);
    if (!room) return ack({ ok: false, error: 'Room not found. Check the code.' });
    if (room.players.some(p => p.sid === sid)) return ack({ ok: false, error: 'You are already in this room.' });
    if (room.players.length >= 2) return ack({ ok: false, error: 'This room is full.' });
    leaveRoom(sid);
    room.players.push({ sid, sock, name: clean(d && d.name, 14) || 'Player', av: clean(d && d.av, 4) || '🙂', sym: 'O', timer: null });
    roomOf.set(sid, code); sock.join(code);
    ack({ ok: true });
    startMatch(room);
  });

  sock.on('move', d => {
    const now = Date.now(); if (now - lastMove < 80) return; lastMove = now;   // flood guard
    const room = rooms.get(roomOf.get(sid)); if (!room) return;
    const p = room.players.find(x => x.sid === sid);
    const i = d && d.i;
    if (!p || room.players.length < 2 || room.over || room.turn !== p.sym ||
        !Number.isInteger(i) || i < 0 || i > 8 || room.b[i]) return sock.emit('rejected');
    room.b[i] = p.sym;
    const w = winnerOf(room.b);
    if (w || room.b.every(Boolean)) room.over = true; else room.turn = p.sym === 'X' ? 'O' : 'X';
    io.to(room.code).emit('moved', { i, p: p.sym, turn: room.turn });
  });

  sock.on('rematch', () => {
    const room = rooms.get(roomOf.get(sid));
    if (!room || !room.over || room.players.length < 2) return;
    room.rematch.add(sid);
    if (room.rematch.size === 2) { room.players.forEach(p => { p.sym = p.sym === 'X' ? 'O' : 'X'; }); startMatch(room); }
    else { const o = other(room, sid); o && o.sock && o.sock.emit('rematch-ask'); }
  });

  sock.on('leave', () => leaveRoom(sid));

  sock.on('disconnect', () => {
    const room = rooms.get(roomOf.get(sid)); if (!room) return;
    const p = room.players.find(x => x.sid === sid);
    if (!p || p.sock !== sock) return;           // an older socket of the same player
    p.sock = null;
    const o = other(room, sid); o && o.sock && o.sock.emit('opp-away');
    p.timer = setTimeout(() => leaveRoom(sid), GRACE_MS);
  });
});

const PORT = process.env.PORT || 3000;
srv.listen(PORT, () => console.log('Tic Tac Titan running on http://localhost:' + PORT));
