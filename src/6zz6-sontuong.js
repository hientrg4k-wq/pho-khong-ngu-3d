/* ============ painted walls: a gang's name on the walls of its turf ============
   Four plaster panels in every zone (ZONES, 6j-turf.js). G in front of one: spray the own gang's name over
   what is there. All four of a zone: the zone changes hands. Rival gangs come back and paint over. */
const TAGS = { list: [], job: null, back: 120, tex: null, meKey: '', seen: false };
const TAG_N = 4, TAG_CELL = 256, TAG_W = 27, TAG_H = 14;
const tagMe = () => { const g = myGang(); return { name: g ? g.name : 'TỰ DO', tag: g ? g.tag : '#ffd34d' }; };
const tagKey = () => { const m = tagMe(); return m.name + m.tag; };
const tagDef = o => o === SIDE_ME ? tagMe() : GANG_DEFS[o];
/* ---------- the walls ---------- */
function tagInit() {
  const keep = homeKeep().concat(CL.V); TAGS.list.length = 0;
  for (const z of ZONES) {
    const got = [];
    for (let ring = 0; ring < 7 && got.length < TAG_N; ring++) for (let k = 0; k < 16 && got.length < TAG_N; k++) {
      const a = (k + ring * 0.37) / 16 * TAU, x0 = z.cx + Math.cos(a) * (40 + ring * 62), y0 = z.cy + Math.sin(a) * (40 + ring * 62);
      if (zoneAt(x0, y0) !== z || solidAt(x0, y0)) continue; const r = regionAtPoint(x0, y0); if (!r || !r.loop || r.type !== 'block' && r.type !== 'downtown') continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let t = 0; for (t = 4; t < 90; t += 6) if (solidAt(x0 + dx * t, y0 + dy * t, true)) break; if (t >= 90) continue;
        const w = wallHit(x0, y0, dx, dy, t); if (!w || w.s.ob || Math.cos(w.a) * dx + Math.sin(w.a) * dy > -0.9) continue;
        // room for the panel along the wall and to stand in front of it
        const tx = -Math.sin(w.a), ty = Math.cos(w.a), nx = Math.cos(w.a), ny = Math.sin(w.a), px = w.x + nx * 1.5, py = w.y + ny * 1.5;
        let ok = true; for (const s of [-13, 0, 13]) if (!solidAt(w.x + tx * s - nx * 2, w.y + ty * s - ny * 2, true) || solidAt(px + tx * s + nx * 3, py + ty * s + ny * 3) || circAt(px + tx * s + nx * 8, py + ty * s + ny * 8, 7)) { ok = false; break; }
        if (!ok || solidAt(px + nx * 14, py + ny * 14) || !regionAtPoint(px + nx * 9, py + ny * 9) || got.some(g => dist(g.x, g.y, px, py) < 90) || TAGS.list.some(g => dist(g.x, g.y, px, py) < 70) || keep.some(q => dist(q.x, q.y, px, py) < 34)) continue;
        got.push({ x: px, y: py, a: w.a }); break;
      }
    }
    for (const g of got) TAGS.list.push({ i: TAGS.list.length, z, x: g.x, y: g.y, a: g.a, own: z.own, v: TAGS.list.length % 2, k: 1, was: null });
  }
  const conc = rgb01('#9c978d'), pl = mat(rgb01('#cfc8b8'), 7);
  for (const g of TAGS.list) {
    const s = chunkAt(g.x, g.y).g.solid, tx = -Math.sin(g.a), ty = Math.cos(g.a), nx = Math.cos(g.a), ny = Math.sin(g.a), B = (u0, u1, w0, w1, y0, y1, c) => { const X = [g.x + tx * u0 + nx * w0, g.x + tx * u1 + nx * w1], Y = [g.y + ty * u0 + ny * w0, g.y + ty * u1 + ny * w1]; s.box(Math.min(...X), y0, Math.min(...Y), Math.max(...X), y1, Math.max(...Y), c); };
    B(-14.6, 14.6, -1.4, 0, 0, 17.6, pl); B(-15.2, 15.2, -1.5, 0.5, 17.4, 18.6, conc); B(-15.2, -13.9, -1.5, 0.35, 0, 17.5, conc); B(13.9, 15.2, -1.5, 0.35, 0, 17.5, conc); B(-15.2, 15.2, -1.5, 0.35, 0, 1.4, conc);
  }
}
/* ---------- the paint: 16 cells, two for every side ---------- */
function tagCell(g, i, def, v) {
  const S = TAG_CELL, r = mulberry32(900 + i * 37), c = def.tag, sh = def.shirt === '#17171c' || !def.shirt ? '#15151b' : def.shirt; g.save(); g.beginPath(); g.rect((i % 4) * S, Math.floor(i / 4) * S, S, S); g.clip(); g.translate((i % 4) * S, Math.floor(i / 4) * S); g.clearRect(0, 0, S, S);
  g.translate(S / 2, S / 2); g.scale(1, TAG_W / TAG_H);   // the panel is wider than high: drawn squeezed
  const H = S / 2 * TAG_H / TAG_W, haze = (x, y, q, col, a) => { const G0 = g.createRadialGradient(x, y, 0, x, y, q); G0.addColorStop(0, col); G0.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = G0; g.fillRect(x - q, y - q, q * 2, q * 2); g.globalAlpha = 1; };
  for (let k = 0; k < 7; k++) haze((r() - 0.5) * 170, (r() - 0.5) * H * 1.1, 34 + r() * 30, v ? sh : c, 0.5);
  g.lineCap = 'round'; for (let k = 0; k < 5; k++) { const x = (r() - 0.5) * 180, y = r() * H * 0.4; g.strokeStyle = c; g.globalAlpha = 0.75; g.lineWidth = 1.6 + r() * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 14 + r() * 28); g.stroke(); } g.globalAlpha = 1;
  const T = def.name.toUpperCase(), W = T.split(' '), L = W.length > 1 && T.length > 7 && v ? [W.slice(0, Math.ceil(W.length / 2)).join(' '), W.slice(Math.ceil(W.length / 2)).join(' ')] : [T]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.rotate(v ? -0.05 : 0.04); g.transform(1, 0, -0.16, 1, 0, 0);
  L.forEach((t, n) => {
    let fs = L.length > 1 ? 46 : 62; g.font = fs + 'px ' + SIGNFONT; const w = g.measureText(t).width; if (w > 218) fs *= 218 / w; g.font = fs.toFixed(1) + 'px ' + SIGNFONT; const y = L.length > 1 ? (n - 0.5) * 47 : 2;
    for (let q = 7; q > 0; q--) { g.fillStyle = '#0d0b12'; g.strokeStyle = '#0d0b12'; g.lineWidth = 6; g.strokeText(t, q, y + q * 0.8); }
    g.strokeStyle = '#fff'; g.lineWidth = 11; g.strokeText(t, 0, y); g.strokeStyle = '#0d0b12'; g.lineWidth = 6; g.strokeText(t, 0, y);
    const gr = g.createLinearGradient(0, y - fs / 2, 0, y + fs / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, c); gr.addColorStop(1, v ? sh : c); g.fillStyle = gr; g.fillText(t, 0, y);
  });
  g.fillStyle = c; if (!v) { g.strokeStyle = '#0d0b12'; g.lineWidth = 3; g.beginPath(); const y = -H + 9; g.moveTo(-22, y + 14); g.lineTo(-26, y - 4); g.lineTo(-11, y + 5); g.lineTo(0, y - 8); g.lineTo(11, y + 5); g.lineTo(26, y - 4); g.lineTo(22, y + 14); g.closePath(); g.stroke(); g.fill(); }   // a crown
  for (let k = 0; k < 26; k++) { g.globalAlpha = 0.5 + r() * 0.5; g.beginPath(); g.arc((r() - 0.5) * 230, (r() - 0.5) * H * 1.9, 0.6 + r() * 1.8, 0, TAU); g.fill(); }
  g.restore();
}
function tagTexture() {
  const S = TAG_CELL * 4; if (!TAGS.cv) { TAGS.cv = cnv(S, S); const g = TAGS.cv.getContext('2d'); GANG_DEFS.forEach((d, i) => { tagCell(g, i * 2, d, 0); tagCell(g, i * 2 + 1, d, 1); }); }
  const g = TAGS.cv.getContext('2d'), i = GANG_DEFS.length * 2; tagCell(g, i, tagMe(), 0); tagCell(g, i + 1, tagMe(), 1); TAGS.meKey = tagKey();
  if (TAGS.tex) gl.deleteTexture(TAGS.tex); TAGS.tex = glTex(TAGS.cv, false, true, false);
}
const tagIdx = (o, v) => (o === SIDE_ME ? GANG_DEFS.length : o) * 2 + v;
function tagDraw(m) {
  if (!QB.tag) QB.tag = glQuads(80); if (!TAGS.tex || TAGS.meKey !== tagKey()) tagTexture(); QB.tag.count = 0;
  const put = (g, o, v, a) => { const i = tagIdx(o, v); qPush(QB.tag, g.x + Math.cos(g.a) * 0.25, 9.4, g.y + Math.sin(g.a) * 0.25, g.a, TAG_W, TAG_H, i % 4, Math.floor(i / 4), 1, 1, 1, a); };
  for (const g of TAGS.list) { if (!inView(g.x, g.y, 30) || dist2(g.x, g.y, cam.x, cam.y) > 1200 * 1200) continue; if (g.k < 1 && g.was !== null) put(g, g.was, g.v, 1 - smooth01(g.k, 0.25, 1)); put(g, g.own, g.v, smooth01(g.k, 0, 0.9)); }
  if (!QB.tag.count) return; useProg(P_WALL); gl.uniform1f(P_WALL.u.uCell, 1 / 4); QB.tag.dirty = true; drawQuads(P_WALL, QB.tag, TAGS.tex, false, m);
}
/* ---------- spraying ---------- */
function tagNear() { if (!P.active || P.car || P.downT > 0 || P.z > 1) return null; let b = null, bd = 24 * 24; for (const g of TAGS.list) { const d = dist2(g.x + Math.cos(g.a) * 6, g.y + Math.sin(g.a) * 6, P.x, P.y); if (d < bd) { bd = d; b = g; } } return b; }
const tagCount = z => { let n = 0, t = 0; for (const g of TAGS.list) if (g.z === z) { t++; if (g.own === SIDE_ME) n++; } return [n, t]; };
function tagHint() {
  if (TAGS.job) return 'ĐANG XỊT SƠN · ' + Math.round(TAGS.job.t / TAGS.job.T * 100) + '% · ĐỨNG YÊN';
  const g = tagNear(); if (!g || g.own === SIDE_ME || ZG.on) return null; const [n, t] = tagCount(g.z);
  return clKey() + 'XỊT TÊN ' + tagMe().name.toUpperCase() + ' LÊN TƯỜNG · ' + g.z.name.toUpperCase() + ' ' + n + '/' + t;
}
function tagAction() {
  if (TAGS.job) return true; const g = tagNear(); if (!g || ZG.on) return false; if (g.own === SIDE_ME) return false;
  TAGS.job = { g, t: 0, T: 3.4, x: P.x, y: P.y }; g.was = g.own; P.a = g.a + Math.PI; sfxSpray(); return true;
}
function tagFinish(g) {
  g.own = SIDE_ME; g.k = 1; g.was = null; TAGS.job = null; const z = g.z, [n, t] = tagCount(z), d = GANG_DEFS[z.own];
  sfxCash(); G.money += 3000; xpGain(8, 'xịt tường'); floatText(P.x, P.y - 18, '+3.000₫', '#8fe08a');
  for (const c of GANG.crews) if (z.own >= 0 && c.def === d && c.members.some(e => e.state !== 'down' && dist2(e.x, e.y, P.x, P.y) < 300 * 300)) gangProvoke(c, 'xịt tường');   // seen by the owners
  if (cops.some(q => q.state !== 'down' && dist2(q.x, q.y, P.x, P.y) < 260 * 260)) { addHeat('vandal', 1, 1); toast('Công an thấy anh vẽ bậy!'); }
  if (n >= t && z.own !== SIDE_ME) { z._tag = SIDE_ME; zoneTaken(z); phAdd('Đàn em', 'Tường ở ' + z.name + ' toàn tên mình rồi. Khu đó giờ của anh!', null); }
  else toast(z.name + ': ' + n + '/' + t + ' bức tường' + (z.own === SIDE_ME ? ' đã sửa lại' : ' · đủ ' + t + ' là khu về tay anh'), 3.2);
  save();
}
function tagTick(dt) {
  if (G.state !== 'play') return; const J = TAGS.job;
  for (const z of ZONES) if (z._tag !== z.own) { if (z._tag !== undefined) for (const g of TAGS.list) if (g.z === z && g.own !== z.own) { g.was = g.own; g.own = z.own; g.k = 0; } z._tag = z.own; }   // the zone changed hands in a fight
  for (const g of TAGS.list) if (g.k < 1 && !(J && J.g === g)) { g.k = Math.min(1, g.k + dt / 2.5); if (g.k >= 1) g.was = null; }
  if (J) {
    const g = J.g; if (Math.hypot(P.vx, P.vy) < 25 && !(P.downT > 0) && dist(P.x, P.y, J.x, J.y) < 14) { P.x = J.x; P.y = J.y; }   // someone brushing past does not spoil it
    if (P.car || P.downT > 0 || P.hp <= 0 || dist(P.x, P.y, J.x, J.y) > 9) { TAGS.job = null; toast('Bỏ dở, tường chưa đổi'); return; }
    J.t += dt; P.a = g.a + Math.PI; const u = Math.sin(J.t * 3.1) * 9, tx = -Math.sin(g.a), ty = Math.cos(g.a), c = tagMe().tag; CLP.act = 'spray'; CLP.actT = 0.25;
    if (Math.random() < dt * 34) addPart('puff', g.x + tx * u + Math.cos(g.a) * 2, g.y + ty * u + Math.sin(g.a) * 2, Math.cos(g.a) * 8 + rr(-8, 8), Math.sin(g.a) * 8 + rr(-8, 8), rr(0.3, 0.6), rr(1.4, 2.8), { c, h: rr(8, 14), vh: -4 });
    if (Math.floor(J.t * 1.2) !== Math.floor((J.t - dt) * 1.2)) sfxSpray(); if (J.t >= J.T) tagFinish(g);
    return;
  }
  // a rival gang paints over a wall while the player is away
  if ((TAGS.back -= dt) <= 0) {
    TAGS.back = rr(140, 260); if (ZG.on || HORDE.on || G.mission) return; const L = TAGS.list.filter(g => g.own === SIDE_ME && dist2(g.x, g.y, P.x, P.y) > 500 * 500); if (!L.length || Math.random() < 0.4) return;
    const g = pick(L), o = g.z.home; if (myGang() === GANG_DEFS[o]) return; g.was = g.own; g.own = o; g.k = 0; phAdd('Đàn em', 'Băng ' + GANG_DEFS[o].name + ' vừa xịt đè lên hình của mình ở ' + g.z.name + '. Anh qua xịt lại nhé!', null);
  }
}
function tagMap(c, pos, S0, u, mini, mapHit) {
  if (!mini && MAPV.z < 2.2) return;
  for (const g of TAGS.list) { const [x, y] = pos(g.x, g.y); if (mini && (x < 0 || x > S0 || y < 0 || y > S0)) continue; tagIcon(c, x, y, (mini ? 0.5 : 0.8) * u, tagDef(g.own).tag); if (mapHit) mapHit(x, y, 9 * u, 'Tường sơn · tên băng ' + tagDef(g.own).name + (g.own === SIDE_ME ? ' (của anh)' : ' · xịt đè được')); }
}
function tagIcon(c, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#1b1622'; c.strokeStyle = '#e8e2d4'; c.lineWidth = 1.3; c.fillRect(-9, -6, 18, 12); c.strokeRect(-9, -6, 18, 12); c.strokeStyle = col; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6, 2.5); c.quadraticCurveTo(-3, -5, 0, 1); c.quadraticCurveTo(3, 5, 6, -3); c.stroke(); c.restore(); }
function tagSaveData() { return TAGS.list.map(g => g.own); }
function tagRestore(s) { TAGS.job = null; TAGS.back = rr(140, 260); for (const z of ZONES) z._tag = z.own; TAGS.list.forEach((g, i) => { g.k = 1; g.was = null; const o = Array.isArray(s) && s.length === TAGS.list.length ? s[i] : g.z.own; g.own = o === SIDE_ME || o >= 0 && o < GANG_DEFS.length ? o : g.z.own; }); }
