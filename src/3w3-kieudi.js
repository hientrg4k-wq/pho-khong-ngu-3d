/* ============ everybody walks in their own way ============
   A style is a row of numbers on top of the walk of 3w2-gait.js. wkOf() gives a person theirs, once, from who
   they are: old people small steps, bent, some with a stick; gang members wide and swinging; soldiers straight;
   drunks weave; passers-by one of several. The numbers are eased, so getting drunk or sober shows slowly.
   len: length of the steps, lean: the back forward, head: the face up again, drop: knees stay bent, arm: swing,
   ab: arms away from the body, roll: hips, shy: shoulders, wide: feet apart, toe: feet outwards, dr: drunk,
   bob: skips, pk: hands in the pockets, cane: a stick */
const WK_KEYS = ['len', 'lean', 'head', 'drop', 'arm', 'ab', 'roll', 'shy', 'wide', 'toe', 'dr', 'bob', 'pk', 'cane'], WK_BASE = [1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0];
const WK_DEF = {
  gia: { len: 0.62, lean: 0.26, head: 0.2, drop: 0.022, arm: 0.45, ab: 0.02, roll: 0.8, shy: 0.45, wide: 0.012, toe: 0.12, spd: 0.52 },
  gay: { len: 0.55, lean: 0.33, head: 0.24, drop: 0.028, arm: 0.35, roll: 0.7, shy: 0.35, wide: 0.014, toe: 0.12, cane: 1, spd: 0.45 },
  anh: { len: 1.06, lean: -0.05, head: -0.03, arm: 1.25, ab: 0.2, roll: 1.9, shy: 2.1, wide: 0.045, toe: 0.24, spd: 0.8 },
  linh: { len: 1.05, lean: -0.03, arm: 1.25, roll: 0.55, shy: 0.6, toe: -0.04, spd: 1 },
  say: { len: 0.8, lean: 0.05, head: 0.1, drop: 0.012, arm: 0.6, ab: 0.2, roll: 1.5, shy: 1.2, wide: 0.05, toe: 0.12, dr: 1, spd: 0.62 },
  voi: { len: 1.1, lean: 0.06, head: 0.04, arm: 1.5, shy: 1.25, spd: 1.28 },
  lu: { len: 0.9, lean: 0.09, head: -0.07, drop: 0.006, arm: 0.2, roll: 0.9, shy: 0.6, toe: 0.08, pk: 1, spd: 0.85 },
  dien: { len: 1.05, lean: -0.03, arm: 1.1, ab: 0.05, roll: 1.75, shy: 1.2, wide: -0.03, spd: 0.95 },
  nhay: { len: 0.95, arm: 1.7, ab: 0.12, shy: 1.4, bob: 1, spd: 1.05 },
};
for (const k in WK_DEF) WK_DEF[k].v = WK_KEYS.map((n, i) => WK_DEF[k][n] === undefined ? WK_BASE[i] : WK_DEF[k][n]);
const wkGrey = c => { if (!c || c[0] !== '#' || c.length !== 7) return false; const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16); return Math.min(r, g, b) > 140 && Math.max(r, g, b) - Math.min(r, g, b) < 14; };
// the style of a person: look.wk when somebody chose it, else once from who they are ('' = plain)
function wkOf(look, o, ex) {
  if (look.wk !== undefined) return look.wk; const h = ex.h, who = o.who || look.who || '';
  if (look.uni || look.role === 'cop') return look.wk = 'linh'; if (look === P.look) return look.wk = ''; if (look.role === 'gang' || look.emo) return look.wk = 'anh';
  if (wkGrey(look.hair) || /^(Ông|Bà|Cụ)/u.test(who)) return look.wk = h % 5 < 2 ? 'gay' : 'gia';
  const q = (h >>> 7) % 100, fem = rpFem(look); return look.wk = q < 12 ? 'voi' : q < 24 ? (fem ? 'dien' : 'lu') : q < 34 ? 'dien' : q < 40 ? 'lu' : '';
}
// the eased numbers of this person now. o.dr: how drunk (the player)
function wkNow(st, look, o, ex, dt) {
  const kid = (o.scale || 1) < 0.76, k = kid ? 'nhay' : wkOf(look, o, ex), D = WK_DEF[k], T = D ? D.v : WK_BASE, S = WK_DEF.say.v, d = clamp(o.dr || 0, 0, 1);
  if (!st.W) st.W = Float32Array.from(T); const e = Math.min(1, dt * 1.5);
  for (let i = 0; i < T.length; i++) { const t = T[i] + (S[i] - T[i]) * d; st.W[i] += (t - st.W[i]) * e; }
  return st.W;
}
const WK_I = {}; WK_KEYS.forEach((n, i) => { WK_I[n] = i; });
const wkLen = (W, v) => W ? 1 + (W[0] - 1) * (1 - gaitRun(v)) : 1;
// where a drunk's foot comes down: off the line, another way each step
const wkMiss = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
/* ---------- passers-by ---------- */
function wkPed(p) {   // a new passer-by: some are old, at night some are drunk; the pace goes with the style
  const h = G.clock !== undefined ? (G.clock / 60) % 24 : 12, L = p.look, r = Math.random(), plain = !L.fit && !L.role && !L.uni && L.wk === undefined;
  if (plain && r < 0.1 && h > 5 && h < 21) { L.hair = pick(['#e6e6e6', '#cfcfcf']); L.rpn = L.fem === true || !L.fem && Math.random() < 0.5 ? 'claudia' : 'tuan'; }
  else if (plain && r > 0.88 && (h > 20.5 || h < 3)) { L.wk = 'say'; L.fem = false; }
  const k = wkOf(L, {}, lookExtra(L)), D = WK_DEF[k]; p.wk = k; p.pace = D ? D.spd : 1; p.spd *= p.pace; return p;
}
// frightened: the old ones hurry as well as they can
const wkFlee = p => p.pace && p.pace < 0.6 ? 0.42 : p.wk === 'say' ? 0.62 : 1;
function wkWeave(p) {   // a drunk does not keep to a line
  if (p.wk !== 'say' || p.panicT > 0) return; const f = p.phase * 0.21, w = Math.sin(f) * 3.2 + Math.sin(f * 2.3 + 1) * 1.4, sl = Math.cos(f) * 0.36 + Math.cos(f * 2.3 + 1) * 0.3; p.x -= Math.sin(p.a) * w; p.y += Math.cos(p.a) * w; p.a += clamp(sl, -0.6, 0.6);
}
