// Online rooms for Chess and Ludo. The server owns every rule; clients only ask.
const Chess = require('./public/chess-rules.js');
const rooms = new Map(), roomOf = new Map();
const SEATS = [0, 2, 1, 3];                       // join order -> board seat (2 players sit opposite)
const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const GRACE_MS = 45000;
const clean = (s, n) => String(s || '').replace(/[<>]/g, '').trim().slice(0, n);
const abs = (seat, p) => (seat * 13 + p) % 52;
function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c;
  do { c = Array.from({ length: 5 }, () => A[Math.floor(Math.random() * A.length)]).join(''); } while (rooms.has(c));
  return c;
}
const pub = (r, i) => ({ game: r.game, code: r.code, started: r.started, you: i, st: r.st, over: r.over, last: r.last,
  players: r.players.map((p, k) => ({ name: p.name, av: p.av, seat: SEATS[k], on: !!p.sock })) });
const push = r => r.players.forEach((p, i) => p.sock && p.sock.emit('g:state', pub(r, i)));

function begin(r) {
  r.started = true; r.over = null; r.last = null;
  r.st = r.game === 'chess' ? Chess.init()
    : { tok: r.players.map(() => [-1, -1, -1, -1]), turn: 0, roll: null, extra: false };
}
function movable(r, i) {
  const { tok, roll } = r.st; if (!roll) return [];
  return tok[i].map((p, k) => k).filter(k => tok[i][k] < 0 ? roll === 6 : tok[i][k] + roll <= 56);
}
function nextTurn(r) { r.st.turn = (r.st.turn + 1) % r.players.length; r.st.roll = null; }
function ludoMove(r, i, k) {
  const st = r.st, seat = SEATS[i], p = st.tok[i][k];
  st.tok[i][k] = p < 0 ? 0 : p + st.roll;
  const q = st.tok[i][k];
  if (q <= 50 && !SAFE.has(abs(seat, q))) {         // capture opponents on a non-safe square
    r.players.forEach((_, j) => { if (j !== i) st.tok[j] = st.tok[j].map(x => x >= 0 && x <= 50 && abs(SEATS[j], x) === abs(seat, q) ? -1 : x); });
  }
  if (st.tok[i].every(x => x === 56)) { r.over = { winner: i }; return; }
  if (st.roll === 6) st.roll = null; else nextTurn(r);
}
function leave(sid, notice = true) {
  const code = roomOf.get(sid), r = rooms.get(code); roomOf.delete(sid); if (!r) return;
  r.players.forEach(p => { if (p.timer) clearTimeout(p.timer); roomOf.delete(p.sid); if (notice && p.sid !== sid && p.sock) p.sock.emit('g:closed', 'Your opponent left the room.'); });
  rooms.delete(code);
}

module.exports = (io, sock, sid) => {
  const room = () => rooms.get(roomOf.get(sid));
  const me = r => r && r.players.findIndex(p => p.sid === sid);

  const r0 = room();                               // reconnect
  if (r0) { const p = r0.players[me(r0)]; if (p) { if (p.timer) { clearTimeout(p.timer); p.timer = null; } p.sock = sock; push(r0); } }

  const addPlayer = (r, d) => r.players.push({ sid, sock, name: clean(d && d.name, 14) || 'Player', av: clean(d && d.av, 4) || '🙂', timer: null });

  sock.on('g:create', (d, ack) => {
    if (typeof ack !== 'function') return;
    const game = d && d.game; if (game !== 'chess' && game !== 'ludo') return ack({});
    leave(sid); const code = newCode(), r = { code, game, players: [], started: false, st: null, over: null, last: null };
    addPlayer(r, d); rooms.set(code, r); roomOf.set(sid, code); ack({ code }); push(r);
  });
  sock.on('g:join', (d, ack) => {
    if (typeof ack !== 'function') return;
    const code = clean(d && d.code, 5).toUpperCase(), r = rooms.get(code);
    if (!r) return ack({ ok: false, error: 'Room not found. Check the code.' });
    if (r.players.some(p => p.sid === sid)) return ack({ ok: false, error: 'You are already in this room.' });
    if (r.started || r.players.length >= (r.game === 'chess' ? 2 : 4)) return ack({ ok: false, error: 'This room is full.' });
    leave(sid); addPlayer(r, d); roomOf.set(sid, code); ack({ ok: true, game: r.game });
    if (r.game === 'chess') begin(r);
    push(r);
  });
  sock.on('g:start', () => { const r = room(); if (r && r.game === 'ludo' && !r.started && me(r) === 0 && r.players.length >= 2) { begin(r); push(r); } });
  sock.on('g:roll', () => {
    const r = room(), i = me(r); if (!r || r.game !== 'ludo' || !r.started || r.over || r.st.turn !== i || r.st.roll) return;
    r.st.roll = 1 + Math.floor(Math.random() * 6); r.last = { who: i, roll: r.st.roll };
    if (!movable(r, i).length) { r.last.passed = true; nextTurn(r); }
    push(r);
  });
  sock.on('g:move', d => {
    const r = room(), i = me(r); if (!r || !r.started || r.over || !d) return;
    if (r.game === 'chess') {
      if (r.st.turn !== (i === 0 ? 'w' : 'b')) return;
      const m = Chess.legal(r.st).find(x => x.f === d.f && x.t === d.t); if (!m) return sock.emit('g:rejected');
      r.st = Chess.apply(r.st, m); r.last = { f: m.f, t: m.t };
      const s = Chess.status(r.st);
      if (s === 'mate') r.over = { winner: i, why: 'Checkmate' }; else if (s === 'stalemate') r.over = { winner: null, why: 'Stalemate' };
    } else {
      if (r.st.turn !== i || !Number.isInteger(d.k) || !movable(r, i).includes(d.k)) return sock.emit('g:rejected');
      ludoMove(r, i, d.k);
    }
    push(r);
  });
  sock.on('g:resign', () => { const r = room(), i = me(r); if (r && r.started && !r.over) { r.over = { winner: r.game === 'chess' ? 1 - i : null, why: 'Resigned' }; push(r); } });
  sock.on('g:leave', () => leave(sid));
  sock.on('disconnect', () => {
    const r = room(); if (!r) return; const p = r.players[me(r)]; if (!p || p.sock !== sock) return;
    p.sock = null; push(r); p.timer = setTimeout(() => leave(sid), GRACE_MS);
  });
};
