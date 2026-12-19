// Offline arcade games (original designs): 8 Ball Pool, Carrom, Water Sort, Air Hockey, Hexa Fall, Crazy Knife, Block Puzzle, Dice Dom, Tile Dom.
(() => {
const T = window.TTT, $ = id => document.getElementById(id); if (!T) return;
const LW = 360, LH = 560, PAL = ['#ff5a6e', '#35d6e8', '#ffc83d', '#3fd17f', '#d96bff', '#ff9d1c'];
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
const txt = (c, s, x, y, sz, col = '#f6f1ff') => { c.font = '800 ' + sz + 'px "Baloo 2",system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); };

/* ---------- Water Sort ---------- */
function water() {
  let t, sel, mv, won;
  const init = () => { const u = []; for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) u.push(i);
    for (let i = u.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [u[i], u[j]] = [u[j], u[i]]; }
    t = [0, 1, 2, 3].map(i => u.slice(i * 4, i * 4 + 4)); t.push([], []); sel = -1; mv = 0; won = false; };
  init();
  return { init, info: () => 'Moves ' + mv,
    down(x, y) {
      if (won) return init();
      const i = Math.floor((x - 18) / 56); if (i < 0 || i > 5 || (x - 18) % 56 > 44) return;
      if (sel < 0) { if (t[i].length) sel = i; return; }
      if (i !== sel) { const a = t[sel], b = t[i], c = a[a.length - 1]; let n = 0;
        while (a.length && a[a.length - 1] === c && b.length < 4 && (!b.length || b[b.length - 1] === c)) { b.push(a.pop()); n++; }
        if (n) { mv++; T.SFX.coin(); won = t.every(x => !x.length || (x.length === 4 && x.every(v => v === x[0]))); if (won) T.SFX.win(); } else T.SFX.error(); }
      sel = -1; },
    draw(c) { t.forEach((u, i) => { const x = 18 + i * 56, y = 200 - (i === sel ? 16 : 0);
        u.forEach((v, k) => { c.fillStyle = PAL[v]; rr(c, x + 3, y + 184 - (k + 1) * 44 - 2, 38, 42, 8); c.fill(); });
        c.lineWidth = 3; c.strokeStyle = i === sel ? '#ffc83d' : '#b9a8ff'; rr(c, x, y, 44, 188, 14); c.stroke(); });
      txt(c, 'Water Sort', 180, 60, 34); txt(c, 'Tap a tube, then where to pour', 180, 100, 18, '#b9a8ff');
      if (won) { c.fillStyle = 'rgba(18,11,46,.85)'; c.fillRect(0, 220, LW, 120); txt(c, 'Solved in ' + mv + ' moves', 180, 262, 28, '#ffc83d'); txt(c, 'Tap for a new puzzle', 180, 304, 18); } } };
}

/* ---------- Block Puzzle ---------- */
function blocks() {
  const SH = [[[0,0]],[[0,0],[0,1]],[[0,0],[1,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[2,0]],[[0,0],[0,1],[1,0],[1,1]],[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]],[[0,0],[1,0],[1,1]],[[0,0],[0,1],[1,0]],[[0,0],[0,1],[0,2],[0,3]],[[0,0],[1,0],[2,0],[3,0]],[[0,0],[1,0],[2,0],[2,1],[2,2]]];
  let g, hand, drag, score, best = 0, over;
  const dim = p => [Math.max(...p.s.map(q => q[1])) + 1, Math.max(...p.s.map(q => q[0])) + 1];
  const fits = (p, gx, gy) => p.s.every(([r, c]) => { const y = gy + r, x = gx + c; return y >= 0 && y < 8 && x >= 0 && x < 8 && !g[y][x]; });
  const any = () => hand.some(p => p && g.some((_, y) => g[y].some((_, x) => fits(p, x, y))));
  const deal = () => hand = [0, 1, 2].map(() => ({ s: SH[Math.random() * SH.length | 0], col: PAL[Math.random() * 6 | 0] }));
  const init = () => { g = Array.from({ length: 8 }, () => Array(8).fill(0)); score = 0; over = false; drag = null; deal(); };
  init();
  const snap = () => { const p = hand[drag.i], [w, h] = dim(p); return [Math.round((drag.x - w * 20 - 20) / 40), Math.round((drag.y - 70 - h * 20 - 30) / 40)]; };
  return { init, info: () => 'Score ' + score + ' · Best ' + best,
    down(x, y) { if (over) return init(); if (y < 400) return; const i = Math.floor(x / 120); if (hand[i]) drag = { i, x, y }; },
    move(x, y) { if (drag) { drag.x = x; drag.y = y; } },
    up() { if (!drag) return; const p = hand[drag.i], [gx, gy] = snap();
      if (fits(p, gx, gy)) { p.s.forEach(([r, c]) => g[gy + r][gx + c] = p.col); score += p.s.length; hand[drag.i] = null; T.SFX.click();
        const rows = [], cols = []; for (let i = 0; i < 8; i++) { if (g[i].every(Boolean)) rows.push(i); if (g.every(r => r[i])) cols.push(i); }
        rows.forEach(r => g[r].fill(0)); cols.forEach(c => g.forEach(r => r[c] = 0)); const n = rows.length + cols.length; if (n) { score += 10 * n * n; T.SFX.coin(); }
        if (!hand.some(Boolean)) deal(); best = Math.max(best, score); if (!any()) { over = true; T.SFX.lose(); } }
      else T.SFX.error(); drag = null; },
    draw(c) { txt(c, 'Block Puzzle', 180, 14, 22, '#b9a8ff');
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.fillStyle = g[y][x] || 'rgba(255,255,255,.07)'; rr(c, 20 + x * 40 + 2, 30 + y * 40 + 2, 36, 36, 7); c.fill(); }
      if (drag) { const p = hand[drag.i], [gx, gy] = snap(); if (fits(p, gx, gy)) { c.globalAlpha = .4; c.fillStyle = p.col; p.s.forEach(([r, q]) => { rr(c, 20 + (gx + q) * 40 + 2, 30 + (gy + r) * 40 + 2, 36, 36, 7); c.fill(); }); c.globalAlpha = 1; } }
      hand.forEach((p, i) => { if (!p) return; const [w, h] = dim(p), d = drag && drag.i === i, k = d ? 40 : 24, cx0 = d ? drag.x : 60 + i * 120, cy0 = d ? drag.y - 70 : 480;
        c.fillStyle = p.col; p.s.forEach(([r, q]) => { rr(c, cx0 - w * k / 2 + q * k + 1, cy0 - h * k / 2 + r * k + 1, k - 2, k - 2, 5); c.fill(); }); });
      if (over) { c.fillStyle = 'rgba(18,11,46,.88)'; c.fillRect(0, 200, LW, 140); txt(c, 'No moves left', 180, 245, 30, '#ff8a98'); txt(c, 'Score ' + score, 180, 285, 22); txt(c, 'Tap to play again', 180, 318, 18, '#b9a8ff'); } } };
}

/* ---------- Dice Dom ---------- */
function dice() {
  const PIP = [0, [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]], COL = ['', '#f6c9a0', '#ff9db0', '#ffd75e', '#8be0a0', '#8fd4ff', '#d9a8ff'];
  let b, nx, score, best = 0, over;
  const roll = () => [1, 1, 2, 2, 3, 3, 4][Math.random() * 7 | 0];
  const init = () => { b = Array(25).fill(0); nx = roll(); score = 0; over = false; };
  init();
  function group(i) { const v = b[i], seen = new Set([i]), q = [i];
    while (q.length) { const k = q.pop(), r = k / 5 | 0, c = k % 5; [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([y, x]) => { const j = y * 5 + x; if (y >= 0 && y < 5 && x >= 0 && x < 5 && b[j] === v && !seen.has(j)) { seen.add(j); q.push(j); } }); }
    return seen; }
  return { init, info: () => 'Score ' + score + ' · Best ' + best,
    down(x, y) { if (over) return init(); const c = Math.floor((x - 20) / 64), r = Math.floor((y - 90) / 64); if (c < 0 || c > 4 || r < 0 || r > 4 || b[r * 5 + c]) return;
      const i = r * 5 + c; b[i] = nx; T.SFX.click();
      for (;;) { const gp = group(i); if (gp.size < 3) break; const v = b[i]; score += v * gp.size; gp.forEach(k => b[k] = 0); T.SFX.coin(); if (v < 6) b[i] = v + 1; else break; }
      best = Math.max(best, score); nx = roll(); if (b.every(Boolean)) { over = true; T.SFX.lose(); } },
    draw(c) { txt(c, 'Dice Dom', 180, 40, 32); txt(c, 'Join 3 or more equal dice to merge them', 180, 72, 16, '#b9a8ff');
      for (let i = 0; i < 25; i++) { const x = 20 + (i % 5) * 64, y = 90 + (i / 5 | 0) * 64; c.fillStyle = 'rgba(255,255,255,.07)'; rr(c, x + 2, y + 2, 60, 60, 12); c.fill(); if (b[i]) die(c, x + 6, y + 6, 52, b[i]); }
      txt(c, 'Next', 180, 440, 18, '#b9a8ff'); die(c, 150, 456, 60, nx);
      if (over) { c.fillStyle = 'rgba(18,11,46,.88)'; c.fillRect(0, 200, LW, 140); txt(c, 'Board full', 180, 245, 30, '#ff8a98'); txt(c, 'Score ' + score, 180, 285, 22); txt(c, 'Tap to play again', 180, 318, 18, '#b9a8ff'); } } };
  function die(c, x, y, s, v) { c.fillStyle = COL[v]; rr(c, x, y, s, s, s * .2); c.fill(); c.fillStyle = '#2a1260'; PIP[v].forEach(p => { c.beginPath(); c.arc(x + s * (.25 + (p % 3) * .25), y + s * (.25 + (p / 3 | 0) * .25), s * .075, 0, 7); c.fill(); }); }
}

/* ---------- Air Hockey vs AI ---------- */
function hockey() {
  const R = 30, PR = 18; let pk, me, ai, sc, serve, over, last = 0;
  const reset = dir => { pk = { x: 180, y: 280 + dir * 60, vx: 0, vy: 0 }; me = { x: 180, y: 490, vx: 0, vy: 0 }; ai = { x: 180, y: 70, vx: 0, vy: 0 }; serve = .8; };
  const init = () => { sc = [0, 0]; over = false; reset(1); };
  init();
  const hit = m => { const dx = pk.x - m.x, dy = pk.y - m.y, d = Math.hypot(dx, dy); if (d >= R + PR || !d) return;
    const nx = dx / d, ny = dy / d; pk.x = m.x + nx * (R + PR); pk.y = m.y + ny * (R + PR);
    const vn = (pk.vx - m.vx) * nx + (pk.vy - m.vy) * ny; if (vn < 0) { pk.vx -= 1.9 * vn * nx; pk.vy -= 1.9 * vn * ny; T.SFX.click(); }
    const s = Math.hypot(pk.vx, pk.vy); if (s > 950) { pk.vx *= 950 / s; pk.vy *= 950 / s; } };
  const setM = (m, x, y, dt) => { m.vx = (x - m.x) / dt; m.vy = (y - m.y) / dt; m.x = x; m.y = y; };
  return { init, info: () => 'You ' + sc[0] + ' : ' + sc[1] + ' AI',
    down(x, y) { if (over) return init(); this.move(x, y); },
    move(x, y) { me.tx = Math.max(R, Math.min(LW - R, x)); me.ty = Math.max(290 + R, Math.min(LH - R, y)); },
    tick(dt) { if (over) return; dt = Math.min(dt, .033);
      if (serve > 0) { serve -= dt; setM(me, me.x + ((me.tx ?? me.x) - me.x) * .6, me.y + ((me.ty ?? me.y) - me.y) * .6, dt); return; }
      for (let s = 0; s < 3; s++) { const h = dt / 3;
        setM(me, me.x + ((me.tx ?? me.x) - me.x) * .7, me.y + ((me.ty ?? me.y) - me.y) * .7, h);
        let gx = 180, gy = 80; if (pk.y < 330 && !(pk.y < ai.y - 4)) { gx = pk.x; gy = pk.y - 34; } else if (pk.y < 330) { gx = pk.x > ai.x ? ai.x + 40 : ai.x - 40; gy = 100; }
        const dx = gx - ai.x, dy = gy - ai.y, d = Math.hypot(dx, dy) || 1, sp = Math.min(d, 330 * h);
        setM(ai, Math.max(R, Math.min(LW - R, ai.x + dx / d * sp)), Math.max(R, Math.min(285 - R, ai.y + dy / d * sp)), h);
        pk.x += pk.vx * h; pk.y += pk.vy * h; const f = Math.pow(.55, h); pk.vx *= f; pk.vy *= f;
        if (pk.x < PR) { pk.x = PR; pk.vx = Math.abs(pk.vx); } if (pk.x > LW - PR) { pk.x = LW - PR; pk.vx = -Math.abs(pk.vx); }
        if (pk.y < PR || pk.y > LH - PR) { if (pk.x > 120 && pk.x < 240) { const top = pk.y < 280; sc[top ? 0 : 1]++; T.SFX[top ? 'coin' : 'error'](); if (sc[0] >= 7 || sc[1] >= 7) { over = true; (sc[0] >= 7 ? T.SFX.win : T.SFX.lose)(); } else reset(top ? 1 : -1); return; }
          pk.y = pk.y < PR ? PR : LH - PR; pk.vy = pk.y < 280 ? Math.abs(pk.vy) : -Math.abs(pk.vy); }
        hit(me); hit(ai); } },
    draw(c) { c.strokeStyle = 'rgba(185,168,255,.5)'; c.lineWidth = 3; c.strokeRect(2, 2, LW - 4, LH - 4);
      c.beginPath(); c.moveTo(0, 280); c.lineTo(LW, 280); c.stroke(); c.beginPath(); c.arc(180, 280, 50, 0, 7); c.stroke();
      c.fillStyle = '#ffc83d'; c.fillRect(120, 0, 120, 6); c.fillRect(120, LH - 6, 120, 6);
      [[ai, '#ff5a6e'], [me, '#35d6e8']].forEach(([m, col]) => { c.beginPath(); c.arc(m.x, m.y, R, 0, 7); c.fillStyle = col; c.fill(); c.beginPath(); c.arc(m.x, m.y, R * .5, 0, 7); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill(); });
      c.beginPath(); c.arc(pk.x, pk.y, PR, 0, 7); c.fillStyle = '#fff'; c.fill();
      txt(c, sc[1], 330, 250, 34, 'rgba(255,138,152,.8)'); txt(c, sc[0], 330, 310, 34, 'rgba(122,234,246,.8)');
      if (over) { c.fillStyle = 'rgba(18,11,46,.88)'; c.fillRect(0, 200, LW, 140); txt(c, sc[0] > sc[1] ? 'You win! 🏆' : 'AI wins', 180, 250, 32, '#ffc83d'); txt(c, 'Tap to play again', 180, 300, 18, '#b9a8ff'); } } };
}

/* ---------- shared physics (pool + carrom) ---------- */
function sim(bs, dt, B, P, PR, fr, e, onHit, onPot) {
  for (let s = 0; s < 4; s++) { const h = dt / 4;
    for (const b of bs) { if (b.out) continue; b.x += b.vx * h; b.y += b.vy * h; const f = Math.pow(fr, h); b.vx *= f; b.vy *= f; if (Math.hypot(b.vx, b.vy) < 4) b.vx = b.vy = 0;
      for (const p of P) if (Math.hypot(b.x - p[0], b.y - p[1]) < PR) { b.out = 1; b.vx = b.vy = 0; onPot(b); break; }
      if (b.out) continue;
      if (b.x < B[0] + b.r) { b.x = B[0] + b.r; b.vx = Math.abs(b.vx) * e; } if (b.x > B[2] - b.r) { b.x = B[2] - b.r; b.vx = -Math.abs(b.vx) * e; }
      if (b.y < B[1] + b.r) { b.y = B[1] + b.r; b.vy = Math.abs(b.vy) * e; } if (b.y > B[3] - b.r) { b.y = B[3] - b.r; b.vy = -Math.abs(b.vy) * e; } }
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i], c = bs[j]; if (a.out || c.out) continue;
      const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy), m = a.r + c.r; if (d >= m || !d) continue;
      const nx = dx / d, ny = dy / d, ov = (m - d) / 2; a.x -= nx * ov; a.y -= ny * ov; c.x += nx * ov; c.y += ny * ov;
      const vn = (a.vx - c.vx) * nx + (a.vy - c.vy) * ny; if (vn > 0) { a.vx -= vn * nx; a.vy -= vn * ny; c.vx += vn * nx; c.vy += vn * ny; onHit(a, c); } } }
}
const moving = bs => bs.some(b => !b.out && (b.vx || b.vy));
const ghost = (cx, cy, cr, t, p) => { const dx = p[0] - t.x, dy = p[1] - t.y, d = Math.hypot(dx, dy) || 1, gx = t.x - dx / d * (cr + t.r), gy = t.y - dy / d * (cr + t.r), ax = gx - cx, ay = gy - cy, ad = Math.hypot(ax, ay) || 1;
  return (ax * dx + ay * dy) / (ad * d) < .35 ? null : { a: Math.atan2(ay, ax), s: ad + d }; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- 8 Ball Pool (you vs AI, simplified rules) ---------- */
function pool() {
  const B = [30, 60, 330, 500], P = [[30, 60], [330, 60], [30, 280], [330, 280], [30, 500], [330, 500]], R = 10;
  const COLS = ['', '#f5d90a', '#1e40ff', '#e02020', '#7a1fd1', '#ff7a00', '#0a8f3a', '#8b1a1a', '#15151f'], typ = n => n < 8 ? 's' : n > 8 ? 't' : 'e';
  let bs, cue, turn, grp, state, over, msg, aim, first, potted, pre, timer;
  function init() { cue = { x: 180, y: 400, vx: 0, vy: 0, r: R, n: 0 }; bs = [cue]; const o = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15]; let k = 0;
    for (let r = 0; r < 5; r++) for (let i = 0; i <= r; i++) bs.push({ x: 180 + (i - r / 2) * R * 2.05, y: 170 + r * R * 1.78, vx: 0, vy: 0, r: R, n: o[k++] });
    turn = 0; grp = [null, null]; state = 'aim'; over = null; aim = null; msg = 'Your break'; timer = 0; }
  init();
  function fire(vx, vy) { first = null; potted = []; pre = grp[turn] ? bs.filter(b => !b.out && b !== cue && typ(b.n) === grp[turn]).length : 99; cue.vx = vx; cue.vy = vy; state = 'roll'; }
  function settle() { const me = turn, opp = 1 - me, pots = potted.filter(Boolean); let foul = potted.includes(0) || first === null, lost = false, won = false;
    if (grp[me] && first !== null) { const ft = typ(first); if (ft !== grp[me] && !(pre === 0 && ft === 'e')) foul = true; }
    if (pots.includes(8)) { if (pre === 0 && !foul && grp[me]) won = true; else lost = true; }
    if (!grp[me] && !foul && !lost) { const p = pots.find(n => n !== 8); if (p) { grp[me] = typ(p); grp[opp] = grp[me] === 's' ? 't' : 's'; } }
    const keep = !foul && grp[me] && pots.some(n => n !== 8 && typ(n) === grp[me]);
    if (potted.includes(0)) { cue.out = 0; cue.x = 180; cue.y = 400; cue.vx = cue.vy = 0; for (let g = 0; g < 30 && bs.some(b => b !== cue && !b.out && Math.hypot(b.x - cue.x, b.y - cue.y) < 2 * R + 1); g++) cue.y += 3; }
    if (won || lost) { over = won ? me : opp; state = 'over'; T.SFX[over === 0 ? 'win' : 'lose'](); msg = over === 0 ? 'You win! 🏆' : 'AI wins'; return; }
    turn = keep ? me : opp; state = 'aim'; timer = .9; msg = (foul ? 'Foul! ' : '') + (turn === 0 ? 'Your turn' : 'AI’s turn'); }
  function ai() { const g = grp[1], left = g ? bs.filter(b => !b.out && b !== cue && typ(b.n) === g).length : 99;
    const ts = bs.filter(b => !b.out && b !== cue && (g ? (typ(b.n) === g || (left === 0 && b.n === 8)) : b.n !== 8)); let bst = null;
    for (const t of ts) for (const p of P) { const s = ghost(cue.x, cue.y, R, t, p); if (s && (!bst || s.s < bst.s)) bst = s; }
    const a = bst ? bst.a + (Math.random() - .5) * .06 : Math.random() * 6.28, sp = bst ? Math.min(1100, 420 + bst.s * 1.6) : 700; fire(Math.cos(a) * sp, Math.sin(a) * sp); }
  return { init, info: () => grp[0] ? 'You: ' + (grp[0] === 's' ? 'solids' : 'stripes') : 'Groups open',
    down(x, y) { if (state === 'over') return init(); if (state === 'aim' && turn === 0) aim = { x, y }; },
    move(x, y) { if (aim) { aim.x = x; aim.y = y; } },
    up() { if (!aim) return; const dx = cue.x - aim.x, dy = cue.y - aim.y, d = Math.hypot(dx, dy); aim = null; if (d > 14) { const sp = Math.min(d, 140) / 140 * 1100; fire(dx / d * sp, dy / d * sp); } },
    tick(dt) { dt = Math.min(dt, .033); if (state === 'roll') { sim(bs, dt, B, P, 19, .45, .9, (a, c) => { if (first === null && (a === cue || c === cue)) first = (a === cue ? c : a).n; }, b => { potted.push(b.n); T.SFX.coin(); }); if (!moving(bs)) settle(); }
      else if (state === 'aim' && turn === 1) { timer -= dt; if (timer <= 0) ai(); } },
    draw(c) { c.fillStyle = '#5a3a1e'; rr(c, B[0] - 18, B[1] - 18, B[2] - B[0] + 36, B[3] - B[1] + 36, 18); c.fill(); c.fillStyle = '#1d7a4a'; c.fillRect(B[0], B[1], B[2] - B[0], B[3] - B[1]);
      P.forEach(p => { c.beginPath(); c.arc(p[0], p[1], 17, 0, 7); c.fillStyle = '#0b0b12'; c.fill(); });
      bs.forEach(b => { if (b.out) return; c.beginPath(); c.arc(b.x, b.y, R, 0, 7); c.fillStyle = b.n ? (b.n > 8 ? '#fff' : COLS[b.n]) : '#fff'; c.fill();
        if (b.n > 8) { c.save(); c.beginPath(); c.arc(b.x, b.y, R, 0, 7); c.clip(); c.fillStyle = COLS[b.n - 8]; c.fillRect(b.x - R, b.y - R * .5, R * 2, R); c.restore(); }
        if (b.n) { c.beginPath(); c.arc(b.x, b.y, R * .42, 0, 7); c.fillStyle = '#fff'; c.fill(); txt(c, b.n, b.x, b.y + .5, 8, '#111'); } });
      if (aim) { const dx = cue.x - aim.x, dy = cue.y - aim.y, d = Math.hypot(dx, dy) || 1, pw = Math.min(d, 140); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(cue.x, cue.y); c.lineTo(cue.x + dx / d * 220, cue.y + dy / d * 220); c.stroke(); c.setLineDash([]); c.fillStyle = '#ffc83d'; c.fillRect(20, 528, pw / 140 * 320, 8); }
      txt(c, msg, 180, 18, 22, '#ffc83d'); txt(c, grp[0] ? 'You: ' + (grp[0] === 's' ? 'solids' : 'stripes') + ' · AI: ' + (grp[1] === 's' ? 'solids' : 'stripes') : 'Pot a ball to pick solids or stripes', 180, 545, 15, '#b9a8ff');
      if (state === 'over') txt(c, 'Tap to play again', 180, 280, 24, '#fff'); } };
}

/* ---------- Carrom (you = white, AI = black) ---------- */
function carrom() {
  const B = [10, 110, 350, 450], P = [[10, 110], [350, 110], [10, 450], [350, 450]], R = 11, CL = { w: '#f3e9d2', b: '#3a2a2a', q: '#e0334c' };
  let bs, st, turn, score, state, over, mode, aim, potted, msg, timer;
  function init() { bs = [{ x: 180, y: 280, vx: 0, vy: 0, r: R, c: 'q' }];
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; bs.push({ x: 180 + Math.cos(a) * 24, y: 280 + Math.sin(a) * 24, vx: 0, vy: 0, r: R, c: i % 2 ? 'b' : 'w' }); }
    for (let i = 0; i < 12; i++) { const a = Math.PI / 12 + i * Math.PI / 6; bs.push({ x: 180 + Math.cos(a) * 46, y: 280 + Math.sin(a) * 46, vx: 0, vy: 0, r: R, c: i % 2 ? 'b' : 'w' }); }
    st = { x: 180, y: 420, vx: 0, vy: 0, r: 14, c: 's' }; bs.push(st); turn = 0; score = [0, 0]; state = 'aim'; over = false; mode = null; aim = null; msg = 'Your turn'; timer = 0; }
  init();
  function fire(vx, vy) { potted = []; st.vx = vx; st.vy = vy; state = 'roll'; }
  function settle() { const me = turn, opp = 1 - me, own = me ? 'b' : 'w', foul = potted.includes(st); let cont = false;
    potted.forEach(b => { if (b === st) return; if (b.c === 'q') { score[me] += 3; cont = true; } else if (b.c === own) { score[me]++; cont = true; } else score[opp]++; });
    if (foul) { score[me] = Math.max(0, score[me] - 1); cont = false; }
    if (!bs.some(b => b !== st && !b.out)) { over = true; state = 'over'; msg = score[0] > score[1] ? 'You win! 🏆' : score[0] < score[1] ? 'AI wins' : 'Draw'; T.SFX[score[0] > score[1] ? 'win' : 'lose'](); return; }
    turn = cont ? me : opp; st.out = 0; st.vx = st.vy = 0; st.x = 180; st.y = turn ? 140 : 420; state = 'aim'; timer = .9; msg = (foul ? 'Foul! ' : '') + (turn ? 'AI’s turn' : 'Your turn'); }
  function ai() { let ts = bs.filter(b => !b.out && b !== st && (b.c === 'b' || b.c === 'q')); if (!ts.length) ts = bs.filter(b => !b.out && b !== st); let bst = null, bx = 180;
    for (const t of ts) { const sx = clamp(t.x, 50, 310); for (const p of P) { const s = ghost(sx, 140, st.r, t, p); if (s && (!bst || s.s < bst.s)) { bst = s; bx = sx; } } }
    st.x = bx; const a = bst ? bst.a + (Math.random() - .5) * .05 : Math.PI / 2 + (Math.random() - .5) * .6; fire(Math.cos(a) * (bst ? Math.min(1000, 350 + bst.s * 1.5) : 600), Math.sin(a) * (bst ? Math.min(1000, 350 + bst.s * 1.5) : 600)); }
  return { init, info: () => 'You ' + score[0] + ' : ' + score[1] + ' AI',
    down(x, y) { if (state === 'over') return init(); if (state !== 'aim' || turn !== 0) return;
      if (Math.hypot(x - st.x, y - st.y) < 34) { mode = 'aim'; aim = { x, y }; } else if (Math.abs(y - 420) < 45) { mode = 'slide'; st.x = clamp(x, 50, 310); } },
    move(x, y) { if (mode === 'slide') st.x = clamp(x, 50, 310); else if (mode === 'aim') { aim.x = x; aim.y = y; } },
    up() { if (mode === 'aim') { const dx = st.x - aim.x, dy = st.y - aim.y, d = Math.hypot(dx, dy); if (d > 12) { const sp = Math.min(d, 130) / 130 * 1000; fire(dx / d * sp, dy / d * sp); } } mode = null; aim = null; },
    tick(dt) { dt = Math.min(dt, .033); if (state === 'roll') { sim(bs, dt, B, P, 22, .3, .8, () => {}, b => { potted.push(b); T.SFX.coin(); }); if (!moving(bs)) settle(); }
      else if (state === 'aim' && turn === 1) { timer -= dt; if (timer <= 0) ai(); } },
    draw(c) { c.fillStyle = '#8a5a2b'; rr(c, B[0] - 10, B[1] - 10, 360, 360, 14); c.fill(); c.fillStyle = '#e8c88a'; c.fillRect(B[0], B[1], 340, 340);
      c.strokeStyle = '#a07040'; c.lineWidth = 2; c.strokeRect(50, 150, 260, 260); c.beginPath(); c.arc(180, 280, 40, 0, 7); c.stroke(); c.beginPath(); c.arc(180, 280, 14, 0, 7); c.stroke();
      P.forEach(p => { c.beginPath(); c.arc(p[0], p[1], 22, 0, 7); c.fillStyle = '#17110c'; c.fill(); });
      bs.forEach(b => { if (b.out) return; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fillStyle = b === st ? '#35d6e8' : CL[b.c]; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(0,0,0,.35)'; c.stroke(); });
      if (aim) { const dx = st.x - aim.x, dy = st.y - aim.y, d = Math.hypot(dx, dy) || 1; c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(st.x, st.y); c.lineTo(st.x + dx / d * 200, st.y + dy / d * 200); c.stroke(); c.setLineDash([]); }
      txt(c, msg, 180, 40, 24, '#ffc83d'); txt(c, 'You are white · slide the striker, drag back to shoot', 180, 500, 14, '#b9a8ff');
      if (state === 'over') txt(c, 'Tap to play again', 180, 530, 22, '#fff'); } };
}

/* ---------- Hexa Fall (stack the blocks) ---------- */
function stack() {
  const H = 26; let bl, cur, dir, over;
  const init = () => { bl = [{ x: 100, w: 160 }]; cur = { x: 0, w: 160 }; dir = 1; over = false; };
  init();
  return { init, info: () => 'Height ' + (bl.length - 1),
    down() { if (over) return init(); const t = bl[bl.length - 1], ov = Math.min(cur.x + cur.w, t.x + t.w) - Math.max(cur.x, t.x);
      if (ov <= 0) { over = true; T.SFX.lose(); return; } const perfect = Math.abs(cur.x - t.x) < 5; bl.push(perfect ? { x: t.x, w: t.w } : { x: Math.max(cur.x, t.x), w: ov }); T.SFX[perfect ? 'coin' : 'click'](); cur = { x: cur.x, w: bl[bl.length - 1].w }; },
    tick(dt) { if (over) return; cur.x += dir * (150 + bl.length * 7) * Math.min(dt, .033); if (cur.x < 0) { cur.x = 0; dir = 1; } if (cur.x > 360 - cur.w) { cur.x = 360 - cur.w; dir = -1; } },
    draw(c) { const cam = Math.max(0, bl.length - 10), col = i => 'hsl(' + (i * 22 % 360) + ',80%,60%)';
      [...bl, cur].forEach((b, i) => { c.fillStyle = col(i); rr(c, b.x, 520 - (i - cam + 1) * H, b.w, H - 2, 6); c.fill(); });
      txt(c, bl.length - 1, 180, 50, 56, 'rgba(255,255,255,.9)'); txt(c, over ? 'Fell! Tap to retry' : 'Tap to drop the block', 180, 100, 20, '#b9a8ff'); } };
}

/* ---------- Crazy Knife ---------- */
function knife() {
  const R = 70, CY = 190, TAU = Math.PI * 2, norm = a => { a %= TAU; return a < 0 ? a + TAU : a; };
  let rot, stuck, fly, left, stage, over, tm;
  function setup() { rot = 0; tm = 0; left = 5 + Math.min(stage, 6); fly = null; stuck = []; const n = Math.min(1 + stage, 5); for (let i = 0; i < n; i++) stuck.push(i * TAU / n + Math.random() * .3); }
  const init = () => { stage = 0; over = false; setup(); };
  init();
  return { init, info: () => 'Stage ' + (stage + 1) + ' · Knives ' + left,
    down() { if (over) return init(); if (fly === null && left > 0) fly = 520; },
    tick(dt) { if (over) return; dt = Math.min(dt, .033); tm += dt; rot += (1.6 + stage * .25) * (stage > 2 ? Math.sin(tm * 1.4) + 1.2 : 1) * dt;
      if (fly !== null) { fly -= 1500 * dt; if (fly <= CY + R) { const a = norm(Math.PI / 2 - rot);
        if (stuck.some(s => { const d = Math.abs(norm(s) - a); return Math.min(d, TAU - d) < .2; })) { over = true; T.SFX.lose(); }
        else { stuck.push(a); left--; T.SFX.click(); fly = null; if (left === 0) { stage++; T.SFX.win(); setup(); } } } } },
    draw(c) { const kn = (x1, y1, x2, y2) => { c.lineCap = 'round'; c.strokeStyle = '#dfe6ff'; c.lineWidth = 7; c.beginPath(); c.moveTo(x1, y1); c.lineTo((x1 + x2) / 2, (y1 + y2) / 2); c.stroke(); c.strokeStyle = '#ffc83d'; c.lineWidth = 8; c.beginPath(); c.moveTo((x1 + x2) / 2, (y1 + y2) / 2); c.lineTo(x2, y2); c.stroke(); };
      stuck.forEach(s => { const a = rot + s; kn(180 + Math.cos(a) * (R - 12), CY + Math.sin(a) * (R - 12), 180 + Math.cos(a) * (R + 44), CY + Math.sin(a) * (R + 44)); });
      c.beginPath(); c.arc(180, CY, R, 0, 7); c.fillStyle = '#7a49ff'; c.fill(); c.beginPath(); c.arc(180, CY, R * .55, 0, 7); c.fillStyle = '#35d6e8'; c.fill(); c.beginPath(); c.arc(180, CY, R * .2, 0, 7); c.fillStyle = '#fff'; c.fill();
      if (fly !== null) kn(180, fly, 180, fly + 56); else if (left > 0) kn(180, 520, 180, 576);
      for (let i = 0; i < left; i++) { c.fillStyle = '#ffc83d'; c.fillRect(20 + i * 14, 530, 8, 22); }
      if (over) { c.fillStyle = 'rgba(18,11,46,.88)'; c.fillRect(0, 380, LW, 100); txt(c, 'Knives collided', 180, 410, 26, '#ff8a98'); txt(c, 'Tap to restart', 180, 450, 18, '#b9a8ff'); } } };
}

/* ---------- Tile Dom (link identical tiles with up to 2 turns) ---------- */
function tiles() {
  const SYM = ['🍎', '🍋', '🍇', '🍒', '🍓', '🥝', '🍉', '🍑', '🥥', '🌽', '🍄', '🍩'], W = 8, H = 10, D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let g, sel, score, won;
  const cells = () => { const o = []; for (let r = 1; r <= 8; r++) for (let c = 1; c <= 6; c++) o.push(r * W + c); return o; };
  function link(a, b) { const best = new Map(), q = []; for (let d = 0; d < 4; d++) q.push([a / W | 0, a % W, d, 0]);
    while (q.length) { const [r, c, d, t] = q.shift(); let nr = r + D[d][0], nc = c + D[d][1];
      while (nr >= 0 && nr < H && nc >= 0 && nc < W) { const k = nr * W + nc; if (k === b) return true; if (g[k]) break;
        if (t < 2) for (let nd = 0; nd < 4; nd++) { if (D[nd][0] + D[d][0] === 0 && D[nd][1] + D[d][1] === 0 || nd === d) continue; const key = k * 4 + nd; if (best.get(key) <= t + 1) continue; best.set(key, t + 1); q.push([nr, nc, nd, t + 1]); }
        nr += D[d][0]; nc += D[d][1]; } }
    return false; }
  const left = () => cells().filter(k => g[k]);
  function hasMove() { const l = left(); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (g[l[i]] === g[l[j]] && link(l[i], l[j])) return true; return false; }
  function shuffle() { const l = left(); for (let t = 0; t < 30; t++) { const v = l.map(k => g[k]); for (let i = v.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [v[i], v[j]] = [v[j], v[i]]; } l.forEach((k, i) => g[k] = v[i]); if (hasMove()) return; } }
  function init() { g = Array(W * H).fill(0); const v = []; for (let i = 0; i < 12; i++) for (let k = 0; k < 4; k++) v.push(i + 1); for (let i = v.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [v[i], v[j]] = [v[j], v[i]]; } cells().forEach((k, i) => g[k] = v[i]); sel = -1; score = 0; won = false; if (!hasMove()) shuffle(); }
  init();
  return { init, info: () => 'Pairs ' + score + ' / 24',
    down(x, y) { if (won) return init(); const c = Math.floor((x - 24) / 52), r = Math.floor((y - 100) / 52); if (c < 0 || c > 5 || r < 0 || r > 7) return; const k = (r + 1) * W + c + 1; if (!g[k]) return;
      if (sel < 0 || sel === k) { sel = sel === k ? -1 : k; return; }
      if (g[sel] === g[k] && link(sel, k)) { g[sel] = g[k] = 0; sel = -1; score++; T.SFX.coin(); if (score === 24) { won = true; T.SFX.win(); } else if (!hasMove()) shuffle(); } else { T.SFX.error(); sel = k; } },
    draw(c) { txt(c, 'Tile Dom', 180, 40, 32); txt(c, 'Join two equal tiles with a path of 2 turns or less', 180, 72, 14, '#b9a8ff');
      cells().forEach(k => { if (!g[k]) return; const x = 24 + ((k % W) - 1) * 52, y = 100 + ((k / W | 0) - 1) * 52; c.fillStyle = k === sel ? '#ffc83d' : '#f6f1ff'; rr(c, x + 2, y + 2, 48, 48, 10); c.fill(); txt(c, SYM[g[k] - 1], x + 26, y + 28, 30, '#000'); });
      if (won) { c.fillStyle = 'rgba(18,11,46,.88)'; c.fillRect(0, 230, LW, 110); txt(c, 'All tiles cleared! 🏆', 180, 270, 26, '#ffc83d'); txt(c, 'Tap to play again', 180, 310, 18, '#b9a8ff'); } } };
}

/* ---------- shell ---------- */
const LIST = [['pool', '8 Ball Pool', pool], ['carrom', 'Carrom', carrom], ['water', 'Water Sort', water], ['hockey', 'Air Hockey', hockey], ['stack', 'Hexa Fall', stack], ['knife', 'Crazy Knife', knife], ['blocks', 'Block Puzzle', blocks], ['dice', 'Dice Dom', dice], ['tiles', 'Tile Dom', tiles]];
document.body.insertAdjacentHTML('beforeend', `<div class="scr" id="amenu"><h2>More games</h2><div class="list" id="alist"></div><button class="alt" id="aBack">Back</button></div>
<div class="scr" id="arc" style="gap:8px;justify-content:flex-start"><div class="bar" style="width:100%"><button class="alt" id="arcLeave" style="min-width:0;font-size:16px;padding:8px 16px">Games</button><span class="chip" id="arcInfo"></span><button class="alt" id="arcNew" style="min-width:0;font-size:16px;padding:8px 16px">Restart</button></div><canvas id="acv" width="720" height="1120" style="touch-action:none;border-radius:16px;background:#1b1040;box-shadow:0 10px 30px rgba(0,0,0,.5)"></canvas></div>`);
const cv = $('acv'), cx = cv.getContext('2d'); let cur = null, lt = 0;
const fit = () => { const w = Math.min(innerWidth * .94, (innerHeight - 130) * LW / LH, 520); cv.style.width = w + 'px'; cv.style.height = w * LH / LW + 'px'; };
addEventListener('resize', fit);
LIST.forEach(([id, name, mk]) => { const r = document.createElement('div'); r.className = 'row'; r.innerHTML = '<span>' + name + '</span>'; const b = document.createElement('button'); b.textContent = 'Play'; b.onclick = () => { T.SFX.click(); cur = mk(); fit(); T.show('arc'); }; r.appendChild(b); $('alist').appendChild(r); });
const more = document.createElement('button'); more.textContent = 'More games'; more.onclick = () => { T.SFX.click(); T.show('amenu'); }; $('bDaily').parentNode.before(more);
$('aBack').onclick = () => { T.SFX.click(); T.show('menu'); };
$('arcLeave').onclick = () => { T.SFX.click(); cur = null; T.show('amenu'); };
$('arcNew').onclick = () => { T.SFX.click(); cur && cur.init(); };
const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * LW / r.width, (e.clientY - r.top) * LH / r.height]; };
cv.addEventListener('pointerdown', e => { if (!cur) return; cv.setPointerCapture(e.pointerId); cur.down(...pt(e)); });
cv.addEventListener('pointermove', e => { if (cur && cur.move) cur.move(...pt(e)); });
cv.addEventListener('pointerup', e => { if (cur && cur.up) cur.up(...pt(e)); });
(function loop(t) { const dt = (t - lt) / 1000; lt = t;
  if (cur && $('arc').classList.contains('on')) { cur.tick && cur.tick(dt); cx.setTransform(2, 0, 0, 2, 0, 0); cx.clearRect(0, 0, LW, LH); cur.draw(cx); $('arcInfo').textContent = cur.info(); }
  requestAnimationFrame(loop); })(0);
})();
