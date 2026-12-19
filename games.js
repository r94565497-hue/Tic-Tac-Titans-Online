// Ludo + Chess screens (online). Own visual design; rules live on the server.
(() => {
const T = window.TTT, C = window.Chess, $ = id => document.getElementById(id);
if (!T || !C) return;
const COL = ['#ff5a6e', '#3fd17f', '#ffc83d', '#35a7ff'], CNAME = ['Red', 'Green', 'Yellow', 'Blue'];
let game = 'ludo', st = null, sel = null, sock = null, bound = false;

document.head.insertAdjacentHTML('beforeend', '<style>#glIn{font:inherit;font-size:22px;text-align:center;color:var(--ink);background:var(--glass);border:1px solid rgba(255,255,255,.25);border-radius:14px;padding:8px;width:min(80vw,280px)}#glCode:empty{display:none}#gcv{touch-action:manipulation;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.5)}.dot{display:inline-block;width:14px;height:14px;border-radius:50%;margin-right:6px;vertical-align:-1px}</style>');
document.body.insertAdjacentHTML('beforeend', `
<div class="scr" id="glob"><h2 id="glTitle"></h2><p class="sub" id="glStat">Connecting…</p>
 <button class="gold" id="glCreate">Create private room</button><div class="chip" id="glCode" style="font-size:32px;letter-spacing:4px"></div>
 <div class="list" id="glPlayers" style="max-height:24vh"></div><button class="gold" id="glStart" style="display:none">Start game</button>
 <button class="alt" id="glShare">Invite a friend</button><input id="glIn" maxlength="5" placeholder="Room code" aria-label="Room code"><button id="glJoin">Join room</button><button class="alt" id="glBack">Back</button></div>
<div class="scr" id="gplay" style="gap:8px;justify-content:flex-start"><div class="bar" style="width:100%"><button class="alt" id="gpLeave" style="min-width:0;font-size:16px;padding:8px 16px">Leave</button><span class="chip" id="gpInfo"></span><button class="alt" id="gpResign" style="min-width:0;font-size:16px;padding:8px 16px">Resign</button></div>
 <div class="chip" id="gpStatus" style="font-size:22px;font-weight:800;text-align:center"></div><canvas id="gcv"></canvas>
 <div class="bar"><button class="gold" id="gpRoll" style="min-width:140px">Roll</button><span id="gpDie" style="font-size:56px;line-height:1"></span></div></div>`);

const bar = $('bDaily').parentNode;
[['ludo', 'Ludo (online)'], ['chess', 'Chess (online)']].forEach(([g, t]) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { T.SFX.click(); openLobby(g); }; bar.before(b); });
const tag = document.querySelector('#menu .tag'); if (tag) tag.textContent = 'Online play: Tic Tac Toe, Ludo and Chess.';

function connect() {
  const s = T.net(); if (!s) return null; sock = s;
  if (!bound) { bound = true;
    s.on('connect', () => { if ($('glob').classList.contains('on')) $('glStat').textContent = 'Connected'; });
    s.on('g:state', onState);
    s.on('g:rejected', () => { T.SFX.error(); });
    s.on('g:closed', m => { T.toast(m || 'Room closed'); st = null; T.show('menu'); });
  }
  return s;
}
function openLobby(g) {
  game = g; st = null; $('glTitle').textContent = g === 'ludo' ? 'Ludo online' : 'Chess online';
  $('glCode').textContent = ''; $('glPlayers').innerHTML = ''; $('glStart').style.display = 'none';
  $('glStat').textContent = g === 'ludo' ? '2 to 4 players. The host starts the game.' : 'Two players. White moves first.';
  T.show('glob'); connect();
}
$('glCreate').onclick = () => { const s = connect(); if (!s) return; s.emit('g:create', { game, name: T.S.name, av: T.S.av }, r => { if (!r || !r.code) T.toast('Could not create a room'); }); };
$('glJoin').onclick = () => { const s = connect(); if (!s) return; s.emit('g:join', { code: $('glIn').value.trim().toUpperCase(), name: T.S.name, av: T.S.av }, r => { if (!r || !r.ok) { T.SFX.error(); T.toast(r && r.error || 'Could not join'); } }); };
$('glStart').onclick = () => sock && sock.emit('g:start');
$('glShare').onclick = async () => { const c = $('glCode').textContent; if (!c) { T.toast('Create a room first'); return; } const t = 'Join my ' + (game === 'ludo' ? 'Ludo' : 'Chess') + ' room with code ' + c + ': ' + location.origin; try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); T.toast('Invite copied'); } } catch (e) {} };
const out = () => { if (sock) sock.emit('g:leave'); st = null; sel = null; T.show('menu'); };
$('glBack').onclick = $('gpLeave').onclick = () => { T.SFX.click(); out(); };
$('gpResign').onclick = () => { if (st && st.started && !st.over && confirm_()) sock.emit('g:resign'); };
let rc = 0; const confirm_ = () => { if (Date.now() - rc < 2500) return true; rc = Date.now(); T.toast('Tap Resign again to confirm'); return false; };
$('gpRoll').onclick = () => { if (sock) sock.emit('g:roll'); };

function onState(d) {
  const first = !st || !st.started; st = d; game = d.game; sel = null;
  if (!d.started) {                                   // lobby
    T.show('glob'); $('glTitle').textContent = game === 'ludo' ? 'Ludo online' : 'Chess online'; $('glCode').textContent = d.code;
    $('glStat').textContent = d.players.length < 2 ? 'Share the code. Waiting for friends…' : (d.you === 0 ? 'Ready. Start when everyone is here.' : 'Waiting for the host to start…');
    $('glPlayers').innerHTML = d.players.map(p => `<div class="row"><span>${p.av} ${p.name}</span>${game === 'ludo' ? `<span><i class="dot" style="background:${COL[p.seat]}"></i>${CNAME[p.seat]}</span>` : ''}</div>`).join('');
    $('glStart').style.display = game === 'ludo' && d.you === 0 && d.players.length >= 2 ? '' : 'none'; return;
  }
  if (!$('gplay').classList.contains('on')) { T.show('gplay'); }
  $('gpRoll').style.display = $('gpDie').style.display = game === 'ludo' ? '' : 'none';
  $('gpResign').style.display = game === 'chess' ? '' : 'none';
  $('gpInfo').textContent = game === 'ludo' ? 'Ludo · ' + d.code : 'Chess · vs ' + d.players[1 - d.you].name;
  fit(); status(); if (!first) T.SFX.click(); if (d.over && d.over.winner === d.you) T.SFX.win();
}
function status() {
  const d = st, s = d.st, me = d.you; let t;
  if (d.over) t = d.over.winner === null ? (d.over.why || 'Game over') : d.over.winner === me ? 'You win! 🏆' : d.players[d.over.winner].name + ' wins' + (d.over.why ? ' · ' + d.over.why : '');
  else if (game === 'chess') t = s.turn === (me ? 'b' : 'w') ? (C.check(s) ? 'Your turn · Check!' : 'Your turn') : 'Opponent’s turn';
  else if (s.turn === me) t = s.roll ? (mov().length ? 'Pick a token' : '') : 'Your turn: roll the die';
  else t = d.players[s.turn].name + '’s turn';
  $('gpStatus').textContent = t;
  if (game === 'ludo') {
    $('gpRoll').disabled = !!d.over || s.turn !== me || !!s.roll;
    const r = s.roll || (d.last && d.last.roll); $('gpDie').textContent = r ? '⚀⚁⚂⚃⚄⚅'[r - 1] : '';
    $('gpDie').style.color = COL[d.players[(d.last && !s.roll ? d.last.who : s.turn)].seat];
  }
}
const mov = () => { const s = st.st, r = s.roll; return r && s.turn === st.you ? s.tok[st.you].map((p, k) => k).filter(k => s.tok[st.you][k] < 0 ? r === 6 : s.tok[st.you][k] + r <= 56) : []; };

/* ---------- canvas ---------- */
const cv = $('gcv'), cx = cv.getContext('2d'); let W = 300;
function fit() { W = Math.floor(Math.min(innerWidth * .94, innerHeight - 260, 560)); const d = devicePixelRatio || 1; cv.style.width = cv.style.height = W + 'px'; cv.width = cv.height = Math.floor(W * d); cx.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', () => { if ($('gplay').classList.contains('on')) fit(); });

const TRACK = []; const seg = (r, c, dr, dc, n) => { for (let i = 0; i < n; i++) TRACK.push([r + dr * i, c + dc * i]); };
seg(6,1,0,1,5); seg(5,6,-1,0,6); seg(0,7,0,1,2); seg(1,8,1,0,5); seg(6,9,0,1,6); seg(7,14,1,0,2); seg(8,13,0,-1,5); seg(9,8,1,0,6); seg(14,7,0,-1,2); seg(13,6,-1,0,5); seg(8,5,0,-1,6); seg(7,0,-1,0,2);
const HOME = [[[7,1],[7,2],[7,3],[7,4],[7,5]], [[1,7],[2,7],[3,7],[4,7],[5,7]], [[7,13],[7,12],[7,11],[7,10],[7,9]], [[13,7],[12,7],[11,7],[10,7],[9,7]]];
const YB = [[0, 0], [0, 9], [9, 9], [9, 0]], SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
const cell = ([r, c]) => [c + .5, r + .5];
function tokPos(seat, p, k) {                          // position in board units
  if (p < 0) return [YB[seat][1] + (k % 2 ? 4.1 : 1.9), YB[seat][0] + (k > 1 ? 4.1 : 1.9)];
  if (p <= 50) return cell(TRACK[(seat * 13 + p) % 52]);
  if (p < 56) return cell(HOME[seat][p - 51]);
  return [7.5 + [-.5, 0, .5, 0][seat] + (k - 1.5) * .1, 7.5 + [0, -.5, 0, .5][seat] + (k - 1.5) * .1];
}
function drawLudo(t) {
  const u = W / 15, s = st.st; cx.clearRect(0, 0, W, W);
  cx.fillStyle = '#1b1040'; cx.fillRect(0, 0, W, W);
  for (let q = 0; q < 4; q++) {
    const [r, c] = YB[q]; cx.fillStyle = COL[q]; cx.globalAlpha = .9; cx.fillRect(c * u, r * u, 6 * u, 6 * u); cx.globalAlpha = 1;
    cx.fillStyle = 'rgba(20,10,50,.55)'; cx.fillRect((c + .8) * u, (r + .8) * u, 4.4 * u, 4.4 * u);
    for (let k = 0; k < 4; k++) { const [x, y] = tokPos(q, -1, k); cx.beginPath(); cx.arc(x * u, y * u, .42 * u, 0, 7); cx.fillStyle = 'rgba(255,255,255,.18)'; cx.fill(); }
  }
  const sq = (r, c, f) => { cx.fillStyle = f; cx.fillRect(c * u + 1, r * u + 1, u - 2, u - 2); };
  TRACK.forEach(([r, c], i) => { sq(r, c, i % 13 === 0 ? COL[i / 13] : '#f6f1ff'); if (SAFE.includes(i) && i % 13) { cx.fillStyle = '#9a86d8'; cx.font = u * .7 + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('★', (c + .5) * u, (r + .55) * u); } });
  HOME.forEach((h, q) => h.forEach(([r, c]) => sq(r, c, COL[q])));
  const tri = (a, b, c, f) => { cx.beginPath(); cx.moveTo(a[0] * u, a[1] * u); cx.lineTo(b[0] * u, b[1] * u); cx.lineTo(c[0] * u, c[1] * u); cx.fillStyle = f; cx.fill(); };
  tri([6,6],[6,9],[7.5,7.5],COL[0]); tri([6,6],[9,6],[7.5,7.5],COL[1]); tri([9,6],[9,9],[7.5,7.5],COL[2]); tri([6,9],[9,9],[7.5,7.5],COL[3]);
  const m = mov(), seen = {};
  st.players.forEach((pl, i) => s.tok[i].forEach((p, k) => {
    let [x, y] = tokPos(pl.seat, p, k); const key = x.toFixed(2) + y.toFixed(2), n = seen[key] = (seen[key] || 0) + 1; x += (n - 1) * .16; y -= (n - 1) * .16;
    const can = i === st.you && m.includes(k), pulse = can ? .06 * Math.sin(t / 150) : 0;
    cx.beginPath(); cx.arc(x * u, y * u + 2, (.36 + pulse) * u, 0, 7); cx.fillStyle = 'rgba(0,0,0,.4)'; cx.fill();
    cx.beginPath(); cx.arc(x * u, y * u, (.36 + pulse) * u, 0, 7); cx.fillStyle = COL[pl.seat]; cx.fill(); cx.lineWidth = can ? 4 : 2; cx.strokeStyle = can ? '#fff' : 'rgba(255,255,255,.8)'; cx.stroke();
    cx.beginPath(); cx.arc(x * u, y * u, .14 * u, 0, 7); cx.fillStyle = 'rgba(255,255,255,.7)'; cx.fill();
  }));
}
const GL = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟\uFE0E' };
const flip = () => st.you === 1, sqXY = (s, u) => { let r = s >> 3, c = s & 7; if (flip()) { r = 7 - r; c = 7 - c; } return [c * u, r * u]; };
function drawChess() {
  const u = W / 8, s = st.st, b = s.b, mine = st.you ? 'b' : 'w', lg = !st.over && s.turn === mine ? C.legal(s) : [];
  const ck = C.check(s) ? b.indexOf(s.turn + 'K') : -1;
  for (let i = 0; i < 64; i++) {
    const [x, y] = sqXY(i, u); cx.fillStyle = ((i >> 3) + (i & 7)) % 2 ? '#6b4cff' : '#e4d8ff'; cx.fillRect(x, y, u, u);
    if (st.last && (i === st.last.f || i === st.last.t)) { cx.fillStyle = 'rgba(255,200,61,.55)'; cx.fillRect(x, y, u, u); }
    if (i === ck) { cx.fillStyle = 'rgba(255,60,80,.6)'; cx.fillRect(x, y, u, u); }
    if (i === sel) { cx.fillStyle = 'rgba(53,214,232,.6)'; cx.fillRect(x, y, u, u); }
    const p = b[i];
    if (p) { cx.font = u * .8 + 'px "Segoe UI Symbol","Noto Sans Symbols 2",serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineWidth = 2.5; cx.strokeStyle = p[0] === 'w' ? '#2a1260' : '#f0e8ff'; cx.fillStyle = p[0] === 'w' ? '#fff' : '#1a0f3d'; cx.strokeText(GL[p[1]], x + u / 2, y + u * .55); cx.fillText(GL[p[1]], x + u / 2, y + u * .55); }
  }
  lg.filter(m => m.f === sel).forEach(m => { const [x, y] = sqXY(m.t, u); cx.beginPath(); cx.arc(x + u / 2, y + u / 2, b[m.t] ? u * .42 : u * .13, 0, 7); if (b[m.t]) { cx.lineWidth = 4; cx.strokeStyle = 'rgba(255,200,61,.9)'; cx.stroke(); } else { cx.fillStyle = 'rgba(255,200,61,.9)'; cx.fill(); } });
}
(function loop(t) { if (st && st.started && $('gplay').classList.contains('on')) { game === 'ludo' ? drawLudo(t) : drawChess(); } requestAnimationFrame(loop); })(0);

cv.addEventListener('pointerdown', e => {
  if (!st || !st.started || st.over) return;
  const rc_ = cv.getBoundingClientRect(), x = e.clientX - rc_.left, y = e.clientY - rc_.top;
  if (game === 'ludo') {
    const u = W / 15, s = st.st, seat = st.players[st.you].seat; let best = null, bd = .55;
    mov().forEach(k => { const [tx, ty] = tokPos(seat, s.tok[st.you][k], k), d = Math.hypot(tx * u - x, ty * u - y) / u; if (d < bd) { bd = d; best = k; } });
    if (best !== null) sock.emit('g:move', { k: best }); return;
  }
  const u = W / 8; let c = Math.floor(x / u), r = Math.floor(y / u); if (c < 0 || c > 7 || r < 0 || r > 7) return; if (flip()) { r = 7 - r; c = 7 - c; }
  const i = r * 8 + c, s = st.st, mine = st.you ? 'b' : 'w'; if (s.turn !== mine) return;
  if (sel !== null && C.legal(s).some(m => m.f === sel && m.t === i)) { sock.emit('g:move', { f: sel, t: i }); sel = null; return; }
  sel = s.b[i] && s.b[i][0] === mine ? i : null;
});
})();
