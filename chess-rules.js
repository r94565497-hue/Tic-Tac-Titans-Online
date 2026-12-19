// Chess rules shared by the server (authority) and the browser (move hints).
(function (g) {
  const D = { N: [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]], K: [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]], B: [[-1,-1],[-1,1],[1,-1],[1,1]], R: [[-1,0],[1,0],[0,-1],[0,1]] };
  D.Q = D.B.concat(D.R);
  const inb = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  const init = () => { const b = Array(64).fill(null), o = 'RNBQKBNR'; for (let c = 0; c < 8; c++) { b[c] = 'b' + o[c]; b[8 + c] = 'bP'; b[48 + c] = 'wP'; b[56 + c] = 'w' + o[c]; } return { b, turn: 'w', c: { w: [1, 1], b: [1, 1] }, ep: -1 }; };

  function att(b, s, by) {            // is square s attacked by colour `by`?
    const r = s >> 3, c = s & 7, at = (rr, cc) => inb(rr, cc) ? b[rr * 8 + cc] : null, pd = by === 'w' ? 1 : -1;
    for (const dc of [-1, 1]) if (at(r + pd, c + dc) === by + 'P') return true;
    for (const [a, d] of D.N) if (at(r + a, c + d) === by + 'N') return true;
    for (const [a, d] of D.K) if (at(r + a, c + d) === by + 'K') return true;
    for (const k of ['B', 'R']) for (const [a, d] of D[k]) {
      let rr = r + a, cc = c + d;
      while (inb(rr, cc)) { const p = b[rr * 8 + cc]; if (p) { if (p[0] === by && (p[1] === 'Q' || p[1] === k)) return true; break; } rr += a; cc += d; }
    }
    return false;
  }
  function pseudo(st) {
    const { b, turn: t, c, ep } = st, o = t === 'w' ? 'b' : 'w', out = [];
    for (let s = 0; s < 64; s++) {
      const p = b[s]; if (!p || p[0] !== t) continue;
      const r = s >> 3, cc = s & 7, k = p[1], add = (to, x) => out.push(Object.assign({ f: s, t: to }, x));
      if (k === 'P') {
        const d = t === 'w' ? -1 : 1, one = s + d * 8;
        if (!b[one]) { add(one); if (r === (t === 'w' ? 6 : 1) && !b[one + d * 8]) add(one + d * 8, { dp: 1 }); }
        for (const dc of [-1, 1]) { if (cc + dc < 0 || cc + dc > 7) continue; const to = one + dc; if (b[to] && b[to][0] === o) add(to); else if (to === ep) add(to, { ep: 1 }); }
      } else if (k === 'N' || k === 'K') {
        for (const [a, d] of D[k]) { if (!inb(r + a, cc + d)) continue; const to = (r + a) * 8 + cc + d; if (!b[to] || b[to][0] === o) add(to); }
        if (k === 'K' && s === (t === 'w' ? 60 : 4) && !att(b, s, o)) {
          if (c[t][0] && !b[s + 1] && !b[s + 2] && !att(b, s + 1, o) && !att(b, s + 2, o)) add(s + 2, { cs: 1 });
          if (c[t][1] && !b[s - 1] && !b[s - 2] && !b[s - 3] && !att(b, s - 1, o) && !att(b, s - 2, o)) add(s - 2, { cs: 2 });
        }
      } else {
        for (const [a, d] of D[k]) { let rr = r + a, c2 = cc + d; while (inb(rr, c2)) { const to = rr * 8 + c2; if (b[to]) { if (b[to][0] === o) add(to); break; } add(to); rr += a; c2 += d; } }
      }
    }
    return out;
  }
  function apply(st, m) {             // pawns that reach the last rank become queens
    const b = st.b.slice(), p = b[m.f], t = p[0], c = { w: st.c.w.slice(), b: st.c.b.slice() };
    b[m.t] = p; b[m.f] = null;
    if (m.ep) b[m.t + (t === 'w' ? 8 : -8)] = null;
    if (m.cs === 1) { b[m.t - 1] = b[m.t + 1]; b[m.t + 1] = null; } else if (m.cs === 2) { b[m.t + 1] = b[m.t - 2]; b[m.t - 2] = null; }
    if (p[1] === 'P' && (m.t >> 3) === (t === 'w' ? 0 : 7)) b[m.t] = t + 'Q';
    if (p[1] === 'K') c[t] = [0, 0];
    for (const s of [m.f, m.t]) { if (s === 63) c.w[0] = 0; if (s === 56) c.w[1] = 0; if (s === 7) c.b[0] = 0; if (s === 0) c.b[1] = 0; }
    return { b, turn: t === 'w' ? 'b' : 'w', c, ep: m.dp ? (m.f + m.t) / 2 : -1 };
  }
  const check = (st, t = st.turn) => att(st.b, st.b.indexOf(t + 'K'), t === 'w' ? 'b' : 'w');
  const legal = st => pseudo(st).filter(m => !check(apply(st, m), st.turn));
  const status = st => legal(st).length ? (check(st) ? 'check' : 'ok') : (check(st) ? 'mate' : 'stalemate');
  const api = { init, legal, apply, check, status };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.Chess = api;
})(typeof window !== 'undefined' ? window : globalThis);
