'use strict';
/* =====================================================================
   NGƯỜI VIỆT + XE VIỆT (người dùng yêu cầu):
   - người đi đường mặc áo dài, áo bà ba đội nón lá, bác xe ôm áo khoác xanh (vnLook)
   - bà bán hàng rong gánh quang gánh đi dọc vỉa hè, có tiếng rao; đến gần bấm G mua quà (NV.rong)
   - chỗ sinh hoạt vỉa hè trong CL.V (k 'nv'): bàn cờ tướng, nhóm đá cầu, bãi xe ôm, xe bánh mì, chợ hoa và múa lân (6zp-tet.js)
   - xích lô, xe ba gác, xe máy chở hàng cao ngất chạy trong dòng xe (nvMoto, v.cargo)
   Chỗ đặt dùng mulberry32 riêng, chạy sau 6zn-phoviet.js.
   ===================================================================== */
const NV = { on: true, rong: [], rongT: 2, bought: 0, kicks: 0, cries: 0, stands: [] };
Object.assign(CL_KINDS, {
  co: { name: 'BÀN CỜ TƯỚNG', open: [[6.5, 18.5]], col: '#d9a86c', icon: '♟', len: 34 },
  cau: { name: 'NHÓM ĐÁ CẦU', open: [[5.5, 9], [15.5, 20]], col: '#9be15d', icon: '🪶', len: 40 },
  xeom: { name: 'BÃI XE ÔM', open: [[5, 23.8]], col: '#4fd08a', icon: '🛵', len: 44 },
  banhmi: { name: 'XE BÁNH MÌ', open: [[5.5, 22.5]], col: '#ffc45e', icon: '🥖', len: 34 },
  hoa: { name: 'CHỢ HOA TẾT', open: [[6, 23.5]], col: '#ff8fb8', icon: '🌸', len: 96, tet: true },
  lan: { name: 'MÚA LÂN', open: [[7.5, 22]], col: '#ff5a3c', icon: '🦁', len: 80, tet: true },
});
Object.assign(PSAY, {
  nvRong: ['Ai xôi lạc bánh khúc đây!', 'Bánh rán nóng giòn đây!', 'Tào phớ đê, tào phớ!', 'Ai ngô luộc, khoai luộc nào!', 'Bánh giò nóng, bánh chưng nóng đây!', 'Đồng nát sắt vụn bán đi!'],
  nvCo: ['Chiếu tướng!', 'Ấy, ông đi con xe thế thì chết!', 'Hoãn cái, tôi chưa nhìn thấy!', 'Hạ thủ bất hoàn, không hoãn!', 'Pháo đầu, mã đội, sợ gì!'],
  nvCau: ['Đỡ này!', 'Đẹp quá, quả búng ngang!', 'Ối, rơi mất rồi!', 'Chuyền cho tôi!', 'Mấy quả rồi, đừng làm rơi!'],
  nvXeom: ['Xe ôm không em ơi?', 'Đi đâu anh chở, rẻ thôi!', 'Ngồi chờ khách từ sáng tới giờ!', 'Đội mũ vào rồi hẵng lên xe nhé!'],
  nvMi: ['Bánh mì nóng giòn đây!', 'Bánh mì đê, mới ra lò đây!', 'Trứng, pa tê, chả, đủ cả nhé!', 'Ăn cay không để cho ớt?'],
  nvThanks: ['Cảm ơn nhé, lần sau lại ủng hộ!', 'Ăn đi cho nóng!', 'Mua mở hàng thế này là may lắm đấy!'],
});
const NV_BABA = ['#6b3f6e', '#8a4b3a', '#4b5f7a', '#d9cdb8', '#5c6b3f', '#a5574f'], NV_DAI = ['#f6f4ee', '#f6f4ee', '#e85d75', '#d62839', '#5fb3c9', '#f2b8c6', '#f4c542', '#7a5fc0'];
// one passer-by's Vietnamese clothes, or null for the ordinary ones (called from seasonLook)
function vnLook() {
  if (!NV_ON || !NV.on) return null;
  const r = Math.random(), t = TET.on ? 2.6 : 1;
  if (r < 0.08 * t) return vnDress('aodai');
  if (r < 0.08 * t + 0.11) return vnDress('baba');
  if (r < 0.08 * t + 0.14) return vnDress('xeom');
  return null;
}
function vnDress(k) {
  const skin = pick(SKINS), hair = pick(HAIRS);
  if (k === 'aodai') { const c = TET.on && Math.random() < 0.6 ? pick(['#d62839', '#f4c542', '#e85d75']) : pick(NV_DAI); return Object.assign(fitLook('nu_ao_dai'), { shirt: c, pants: c === '#f6f4ee' ? '#f6f4ee' : pick(['#f6f4ee', '#1b1b1f']), hat: Math.random() < 0.35 }); }
  if (k === 'xeom') return Object.assign(fitLook('nam_xe_om'), { skin });
  if (k === 'old') { const ba = Math.random() < 0.45, g = pick(['#e6e6e6', '#cfcfcf', '#9a9a9a']); return { rpn: ba ? 'claudia' : 'tuan', fem: ba, ao: { toc: ba ? 13 : 11, col: g }, shirt: pick(['#e9e4d8', '#b8c4c9', '#d8cdb0', '#8fa08a']), pants: pick(['#4a4a4a', '#6d6250', '#2c3e50']), skin, hair: g, hat: false }; }
  return { shirt: pick(NV_BABA), pants: '#17171a', skin, hair, hat: true, fem: true };
}

/* ---------- placement ---------- */
function nvPlace(kind, n, seed, w0, regs, towns, lim) {
  const rnd = mulberry32(seed), K = CL_KINDS[kind], H = K.len / 2; let made = 0;
  const keep = [...GANG_HQ, ...SHOPS, ...CONTACTS, ...BIZ];
  const put = (x, y, dx, dy, reg) => {
    const V = { k: 'nv', nv: kind, K, name: K.name, title: K.name, x, y, dx, dy, nx: dy, ny: -dx, len: K.len, reg, peds: [], live: false, tables: [], grill: 0, gw: 0 };
    if (keep.some(o => dist(o.x, o.y, x, y) < H + 60) || CL.V.some(o => dist(o.x, o.y, x, y) < (o.nv === kind ? lim : (o.len || 60) / 2 + H + 12))) return false;
    for (let u = -H; u <= H; u += 5) for (const w of [w0, w0 + 5, 0, 4]) { const [px, py] = clPt(V, u, w); if (!pvFree(px, py, 2)) return false; }
    V.face = CL_FACE(V.nx, V.ny); CL.V.push(V); NV.stands.push(V); made++; return true;
  };
  const sides = L => [[L.x0, L.y0, 1, 0, L.x1 - L.x0], [L.x1, L.y0, 0, 1, L.y1 - L.y0], [L.x1, L.y1, -1, 0, L.x1 - L.x0], [L.x0, L.y1, 0, -1, L.y1 - L.y0]];
  for (let t = 0; t < 2500 && made < n; t++) { const r = regs[Math.floor(rnd() * regs.length)], S = sides(r.loop)[Math.floor(rnd() * 4)]; if (S[4] < K.len + 80) continue; const d = 40 + H + rnd() * (S[4] - 80 - K.len); put(S[0] + S[2] * d, S[1] + S[3] * d, S[2], S[3], r); }
  const te = edges.filter(e => e.town && e.w >= 24), want = made + towns;
  for (let t = 0; t < 2500 && made < want && te.length; t++) {
    const e = te[Math.floor(rnd() * te.length)], A = nodes[e.a], B = nodes[e.b], L = dist(A.x, A.y, B.x, B.y), s = rnd() < 0.5 ? 1 : -1, ux = (B.x - A.x) / L * s, uy = (B.y - A.y) / L * s, d = 0.15 + rnd() * 0.7, o = e.w + 5 + rnd() * 6;
    put(lerp(A.x, B.x, d) - uy * o, lerp(A.y, B.y, d) + ux * o, ux, uy, regionAtPoint(A.x, A.y) || VILLAGE_REGIONS[0]);
  }
  return made;
}
(function nvPlaceAll() {
  const city = landRegions.filter(r => r.loop && ['block', 'downtown', 'tower', 'park', 'pagoda', 'hospital', 'market'].includes(r.type) && r.loop.x0 > 40 && r.loop.x1 < EAST.x1 - 40 && r.loop.y0 > 40 && r.loop.y1 < SPAN - 40);
  const calm = city.filter(r => r.type === 'park' || r.type === 'pagoda'), all = city.concat(VILLAGE_REGIONS, SOUTH_REGIONS, NORTH_REGIONS);
  nvPlace('lan', 5, 41001, -8, city, 1, 900); nvPlace('hoa', 4, 41002, -8, city, 1, 900);
  nvPlace('co', 8, 41003, -10, calm.length ? calm.concat(city.slice(0, 12)) : city, 3, 500); nvPlace('co', 5, 41004, -10, VILLAGE_REGIONS.concat(SOUTH_REGIONS, NORTH_REGIONS), 0, 700);
  nvPlace('cau', 8, 41005, -8, calm.length ? calm.concat(city) : city, 3, 500);
  nvPlace('xeom', 10, 41006, -10, city, 4, 600); nvPlace('banhmi', 14, 41007, -10, all, 4, 500);
  // a motorbike waiting at each stand, a cyclo at every second one
  let i = 0; for (const V of NV.stands) if (V.nv === 'xeom') { const a = Math.atan2(V.dy, V.dx), [x, y] = clPt(V, -14, 7); spots.push({ x, y, a, type: 'moto', model: 'moto_vi', color: '#1f7a4d' }); if (i++ % 2 === 0) { const [x2, y2] = clPt(V, 16, 6); spots.push({ x: x2, y: y2, a, type: 'moto', model: 'moto_xl', color: '#1f6fb0' }); } }
  NV_ON = true;
})();

/* ---------- static meshes: chess table, stand sign, bánh mì cart ---------- */
function buildNguoiViet() {
  const wood = rgb01('#8a5a34'), pale = rgb01('#e6cf9c'), red = rgb01('#c9302c'), dark = rgb01('#26221f'), steel = rgb01('#aeb6bc'), glass = rgb01('#cfe6ea'), crust = rgb01('#d99a45'), blue = rgb01('#2f6fd6');
  for (const V of NV.stands) {
    const ch = chunkAt(V.x, V.y), g = ch.g.solid, a = Math.atan2(V.dy, V.dx);
    const B = (u0, u1, w0, w1, y0, y1, c, top) => { const [x, z] = clPt(V, (u0 + u1) / 2, (w0 + w1) / 2); g.rbox(x, z, a, u1 - u0, w1 - w0, y0, y1, c, top); }, C = (u, w, y0, y1, r, n, c, t) => { const [x, z] = clPt(V, u, w); g.cyl(x, z, y0, y1, r, n, c, t || c); };
    if (V.nv === 'co') {
      B(-3, 3, -9, -3, 0, 4.4, wood, pale);
      for (let k = 0; k <= 4; k++) { B(-2.6 + k * 1.3 - 0.05, -2.6 + k * 1.3 + 0.05, -8.6, -3.4, 4.4, 4.45, dark); B(-2.6, 2.6, -8.6 + k * 1.3 - 0.05, -8.6 + k * 1.3 + 0.05, 4.4, 4.46, dark); }
      for (let k = 0; k < 12; k++) C(-2.6 + (k * 5 % 5) * 1.3 * ((k % 3) / 2 + 0.2), -8.4 + (k * 7 % 11) * 0.46, 4.4, 4.8, 0.36, 8, k % 2 ? red : dark, pale);
      for (const u of [-6.8, 6.8]) { B(u - 1.6, u + 1.6, -7.6, -4.4, 0, 2.1, blue); } C(9.5, -9, 0, 3.4, 0.6, 7, glass, rgb01('#c98a2e'));
    } else if (V.nv === 'xeom') {
      C(0, -9.5, 0, 17, 0.35, 6, steel); B(-5.5, 5.5, -9.8, -9.2, 11.5, 16.5, rgb01('#1f7a4d'));
      const [x, z] = clPt(V, 0, -9.1); pvText(ch, 'XE ÔM', '#ffe36b', 'shop', x, 14, z, V.ny, -V.nx, 10, 3.4);
      B(5, 10, -9.5, -7.5, 0, 2.2, blue);
    } else if (V.nv === 'banhmi') {
      B(-6, 6, -8, -3, 1.6, 7, red, steel); for (const u of [-4.4, 4.4]) for (const w of [-8.2, -2.8]) { const [x, z] = clPt(V, u, w); g.rbox(x, z, a, 2.8, 0.4, 0.2, 3, dark); }
      B(-5.6, 5.6, -7.4, -3.6, 11.4, 11.9, red); for (const u of [-5.4, 5.4]) for (const w of [-7.3, -3.7]) B(u - 0.15, u + 0.15, w - 0.15, w + 0.15, 7, 11.4, steel);
      for (let k = 0; k < 9; k++) B(-4.8 + k * 1.1, -4.1 + k * 1.1, -6.9, -4.2, 7, 7.9 + (k % 2) * 0.7, crust);
      B(-5.4, 5.4, -5.6, -5.4, 9.2, 9.4, glass); for (let k = 0; k < 4; k++) C(-4 + k * 2.4, -5.5, 9.4, 10.6, 0.5, 6, [red, rgb01('#e8b53a'), rgb01('#5a8f3a'), rgb01('#f2efe6')][k]);
      C(7.5, -7, 0, 24, 0.3, 6, steel); { const [x, z] = clPt(V, 3, -5); g.cone(x, z, 21, 25, 12, 10, rgb01('#f2b632')); }
      const [x, z] = clPt(V, 0, -2.92); pvText(ch, 'BÁNH MÌ', '#ffe36b', 'shop', x, 4.4, z, V.ny, -V.nx, 9.4, 3);
    }
  }
}

/* ---------- who is there and what they do ---------- */
function nvStaff(V) {
  if (VH_KIND[V.nv]) { vhStaff(V); return; }   // (6zo2-viahe.js)
  const outA = Math.atan2(V.ny, V.nx), D = (role, u, w, a, o, k) => { const p = clAdd(V, role, u, w, a, o); if (k) p.look = vnDress(k); if (V.residents) residentBind(p); return p; };
  if (V.nv === 'co') {
    D('co', -6.8, -6, clFaceTo(V, -6.8, -6, 0, -6), { sit: true, sy: CL_SIT_LOW }, 'old'); D('co', 6.8, -6, clFaceTo(V, 6.8, -6, 0, -6), { sit: true, sy: CL_SIT_LOW }, 'old');
    D('coxem', 1.5, 0.5, clFaceTo(V, 1.5, 0.5, 0, -6), {}, 'old'); if (Math.random() < 0.7) D('coxem', -4, 0, clFaceTo(V, -4, 0, 0, -6), {});
  } else if (V.nv === 'cau') {
    V.cau = { i: 0, j: 1, t: 0, d: 1.1 };
    for (let k = 0; k < 4; k++) { const t = k / 4 * TAU + 0.4, u = Math.cos(t) * 13, w = Math.sin(t) * 7 - 1; D('cau', u, w, clFaceTo(V, u, w, 0, -1), { k }); }
  } else if (V.nv === 'xeom') { D('xeom', 7.5, -8, outA, { sit: true, sy: CL_SIT_LOW }, 'xeom'); D('xeom', -6, -3, outA, {}, 'xeom'); }
  else if (V.nv === 'banhmi') { D('mi', 0, -10.6, outA, {}, 'baba'); if (Math.random() < 0.6) D('mikhach', 2, 1, outA + Math.PI, {}); }
  else if (V.nv === 'hoa' || V.nv === 'lan') tetStaff(V, D, outA);
}
function nvJob(p, J, dt) {
  const V = J.V; if (V.k !== 'nv') return false;
  if (VH_KIND[V.nv]) return vhJob(p, J, dt);
  if (J.hop > 0) { J.hop -= dt; J.y = Math.max(0, Math.sin(Math.max(0, J.hop) / 0.35 * Math.PI) * 1.3); }
  if (J.t > 0) return true;
  const near = clNearPlayer(p, 110);
  if (J.role === 'co') { J.t = rr(6, 14); p.act = Math.random() < 0.6 ? 'talk' : null; p.actT = 1.6; if (near && Math.random() < 0.7) { pedSay(p, 'nvCo'); p.emo = pick(['happy', 'angry', 'surprised']); p.emoT = 3; } }
  else if (J.role === 'coxem') { J.t = rr(8, 18); if (near && Math.random() < 0.4) pedSay(p, 'nvCo'); }
  else if (J.role === 'xeom') { J.t = rr(8, 16); p.act = Math.random() < 0.4 ? 'phone' : 'wave'; p.actT = 1.6; if (near) pedSay(p, 'nvXeom'); }
  else if (J.role === 'mi') { J.t = rr(6, 13); p.act = 'wave'; p.actT = 1.4; if (near) pedSay(p, 'nvMi'); }
  else if (J.role === 'mikhach') { J.t = rr(5, 10); p.act = Math.random() < 0.5 ? 'talk' : 'text'; p.actT = 3; }
  else if (J.role !== 'cau') tetJob(p, J, near);
  return true;
}
// the shuttlecock goes from foot to foot; now and then it drops and somebody picks it up
function nvCauTick(V, dt) {
  const S = V.cau, ps = V.peds.filter(p => p.job && p.job.role === 'cau'); if (!S || ps.length < 2) { V.cau && (V.cau.hid = true); return; }
  S.hid = false; S.i %= ps.length; S.j %= ps.length; if (S.i === S.j) S.j = (S.i + 1) % ps.length;
  S.t += dt / S.d; if (S.t < 1) return;
  const p = ps[S.j]; S.t = 0; S.i = S.j;
  if (Math.random() < 0.06) { S.t = -1.5; if (clNearPlayer(p, 110)) pedSay(p, 'Ối, rơi mất rồi!'); } else { p.job.hop = 0.35; NV.kicks++; if (clNearPlayer(p, 90) && Math.random() < 0.12) pedSay(p, 'nvCau'); }
  do S.j = Math.floor(Math.random() * ps.length); while (S.j === S.i); S.d = rr(0.9, 1.3);
}
// street vendors with a shoulder pole: an ordinary walker out of sight takes up the pole
function nvRongTick(dt) {
  for (let k = NV.rong.length - 1; k >= 0; k--) { const p = NV.rong[k]; if (peds.indexOf(p) < 0 || p.state === 'down' || dist2(p.x, p.y, cam.x, cam.y) > 900 * 900) { p.rong = null; NV.rong.splice(k, 1); continue; } if ((p.rongT -= dt) <= 0) { p.rongT = rr(7, 13); if (dist2(p.x, p.y, cam.x, cam.y) < 260 * 260 && p.state === 'walk') { pedSay(p, 'nvRong', true); p.sayT = 3; NV.cries++; } } }
  if ((NV.rongT -= dt) > 0) return; NV.rongT = 3;
  const h = G.clock / 60; if (ZG.on || HORDE.on || h < 5 || h > 21.5 || NV.rong.length >= (LOWEND ? 2 : 4)) return;
  const L = peds.filter(p => p.state === 'walk' && p.role === 'ped' && !p.rong && !p.job && dist2(p.x, p.y, cam.x, cam.y) < 700 * 700 && !inView(p.x, p.y, 40)); if (!L.length) return;
  const p = pick(L); p.look = vnDress('baba'); p.rong = { c: Math.floor(Math.random() * 3) }; p.rongT = rr(1, 5); p.spd = rr(12, 15); NV.rong.push(p);
}
function nguoiVietUpdate(dt) { if (!NV.on) return; for (const V of NV.stands) if (V.live && V.nv === 'cau') nvCauTick(V, dt); nvRongTick(dt); }

/* ---------- key G ---------- */
const NV_RONG_MENU = [['Gói xôi lạc', 15000, 0.2], ['Bánh rán nóng', 10000, 0.12], ['Bát tào phớ', 12000, 0.15]];
function nvRongNear() { if (!P.active || P.car || P.downT > 0 || G.over || ZG.on || CLP.sit) return null; let b = null, bd = 20 * 20; for (const p of NV.rong) { const d = dist2(p.x, p.y, P.x, P.y); if (d < bd && p.state !== 'down') { bd = d; b = p; } } return b; }
function nvHint(V) {
  if (VH_KIND[V.nv]) return vhHint(V);
  if (V.nv === 'co') return clKey() + 'NGỒI XEM CỜ, MÁCH NƯỚC'; if (V.nv === 'cau') return clKey() + 'VÀO ĐÁ CẦU CÙNG';
  if (V.nv === 'xeom') return clKey() + 'NHẬN CHẠY XE ÔM'; if (V.nv === 'banhmi') return clKey() + 'MUA BÁNH MÌ, HOẶC ĐỨNG BÁN HỘ';
  return tetVHint(V);
}
function nvAction(V) {
  if (VH_KIND[V.nv]) { vhAction(V); return; }
  if (V.nv === 'co') {
    storyChoice('BÀN CỜ TƯỚNG', 'Hai cụ đang căng thẳng. Mách nước không?', ['Mách cho cụ bên trái', 'Mách cho cụ bên phải', 'Đánh cược ván này (20.000₫)', 'Chỉ đứng xem'], i => {
      const ps = V.peds.filter(p => p.job && p.job.role === 'co');
      if (i < 2) { const w = Math.random() < 0.5, p = ps[i] || ps[0], q = ps[1 - i] || p; if (p) { p.emo = w ? 'happy' : 'angry'; p.emoT = 6; } if (q && !w) pedSay(q, 'Hạ thủ bất hoàn, không hoãn!', true); toast(w ? 'Cụ ông: "Nước hay! Cậu này được!" Cụ mời anh chén trà' : 'Cụ ông: "Mách kiểu gì mất con xe của tôi rồi, đi chỗ khác chơi!"', 5); if (w) clHeal(0.05); }
      else if (i === 2 && clPay(20000)) { const w = Math.random() < 0.48; if (w) { G.money += 40000; sfxCash(); } toast(w ? 'Cụ anh chọn thắng! Anh ăn 40.000₫' : 'Chiếu hết! Anh thua cược rồi', 4); }
    });
  } else if (V.nv === 'cau') nvCauGame(V, 0);
  else if (V.nv === 'banhmi') miMenu(V);
  else if (V.nv === 'xeom') xeomMenu(V);
  else tetVAction(V);
}
// a short rally: each time the shuttle comes from another side, choose the right kick
const NV_CAU = [['Cầu bay thẳng vào người!', 'Tâng bằng lòng bàn chân', 'Đánh gót ra sau', 'Đứng nhìn'], ['Cầu bay qua đầu ra sau lưng!', 'Đánh gót ra sau', 'Tâng bằng lòng bàn chân', 'Dùng tay bắt'], ['Cầu bay lệch sang phải!', 'Má ngoài hất ngang', 'Đánh đầu', 'Đánh gót ra sau'], ['Cầu bổng, rơi ngay trước trán!', 'Đánh đầu', 'Má ngoài hất ngang', 'Nằm xuống né']];
function nvCauGame(V, n) {
  const Q = NV_CAU[Math.floor(Math.random() * NV_CAU.length)], o = Q.slice(1).sort(() => Math.random() - 0.5);
  storyChoice('ĐÁ CẦU · ' + n + ' QUẢ', Q[0], [...o, 'Thôi, mệt rồi'], i => {
    if (i === 3) { if (n) toast('Tâng được ' + n + ' quả!'); return; }
    if (o[i] === Q[1]) { NV.kicks++; sfxPickup(); if (n + 1 >= 6) { G.money += 30000; clHeal(0.1); bigMsg('SIÊU CẦU!', '6 quả liền · cả nhóm góp thưởng 30.000₫', 'good', 2.6); return; } nvCauGame(V, n + 1); }
    else { sfxFail(); toast('Rơi cầu! Được ' + n + ' quả', 3); const p = V.peds[0]; if (p) pedSay(p, 'Ối, rơi mất rồi!', true); }
  });
}
function nvRongMenu(p) {
  p.holdT = 2.5; p.a = Math.atan2(P.y - p.y, P.x - p.x);
  storyChoice('BÀ BÁN HÀNG RONG', 'Mua giúp bà đi cháu · máu ' + Math.round(P.hp / PLAYER_HP * 100) + '%', [...NV_RONG_MENU.map(m => m[0] + ' (' + fmtMoney(m[1]) + ', hồi ' + Math.round(m[2] * 100) + '% máu)'), 'Cảm ơn bà, để sau'], i => { const m = NV_RONG_MENU[i]; if (!m || !clPay(m[1])) return; clHeal(m[2]); CLP.meals++; NV.bought++; pedSay(p, 'nvThanks', true); });
}

/* ---------- vehicles: cyclo, three-wheeler, towers of goods on a motorbike ---------- */
MODEL_DEF.moto_xl = { L: 30, W: 15, max: 170, acc: 110, brake: 420, turn: 2.6, grip: 10, mass: 0.4, hp: 45, cruise: [90, 120] };
MODEL_DEF.moto_bg = { L: 42, W: 18, max: 290, acc: 170, brake: 480, turn: 2.2, grip: 8.5, mass: 0.8, hp: 80, cruise: [140, 180] };
MODEL_COLOR.moto_xl = '#1f6fb0'; MODEL_COLOR.moto_bg = '#3a6b46';
MOTO_RIDE.moto_xl = { x: -7.6, y: 2.7, px: 4.4, py: -1.5, lean: 0, bar: [-2.2, 12.6, 3.4], ft: [-4.8, 4.2, 1.2], pf: [9.4, 5.1, 1.6] }; MOTO_RIDE.moto_bg = { x: 4.6, y: 0.6, px: -2.4, py: -1.9, lean: 0, bar: [12.7, 12.4, 3.4], ft: [7.4, 4.2, 2.6], pf: [2.6, 4.6, 2.8] };
const NV_CARGO = ['thung', 'ga', 'nhua', 'nuoc', 'bong', 'mi', 'chieu'];
function nvMoto() { const r = Math.random(); return !NV_ON || !NV.on ? undefined : r < 0.05 ? 'moto_xl' : r < 0.1 ? 'moto_bg' : undefined; }
function nvLoad(v) {   // called for each new motorbike of the ordinary traffic
  if (!NV_ON || !NV.on) return;
  if (v.model === 'moto_xl') { v.rider = { shirt: pick(['#4b5f7a', '#d9cdb8', '#6d6250']), helmet: '#5b6b45' }; if (Math.random() < 0.6) { const L = vnDress(Math.random() < 0.5 ? 'aodai' : 'baba'); L.hat = false; v.passenger = { shirt: L.shirt, helmet: null, look: L, bare: true }; } return; }
  if (v.model === 'moto_bg') return;
  if (Math.random() < 0.24) { v.passenger = null; v.cargo = TET.on && Math.random() < 0.65 ? pick(['dao', 'quat']) : pick(NV_CARGO); }
}
function buildXichLo(C) {
  const P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo(), st = [0.78, 0.8, 0.83], dk = [0.1, 0.1, 0.11], seat = [0.72, 0.13, 0.12], hood = [0.86, 0.2, 0.16], R = 3.7;
  const wh = (x, z) => wheelBike(T, x, R, R, 0.6, { rim: [0.75, 0.77, 0.8], spokes: 9, discs: [] });
  { const zs = [-6.3, 6.3]; for (const z of zs) { const g = new Geo(); const keep = T.vc; wheelBike(T, 6.5, R, R, 0.6, { rim: [0.75, 0.77, 0.8], spokes: 9, discs: [] }); for (let i = keep; i < T.vc; i++) T.P[i * 3 + 2] += z; T.min[2] = Math.min(T.min[2], z - 1); T.max[2] = Math.max(T.max[2], z + 1); } }
  wh(-11, 0);
  P.box(1, 3.4, -5.2, 10, 4.2, 5.2, W1); P.box(0.2, 3.4, -5.4, 1.4, 11, 5.4, W1); for (const z of [-5.4, 4.8]) { P.box(1, 4, z, 7.5, 7.4, z + 0.6, W1); T.box(1, 7.4, z - 0.1, 7.8, 7.8, z + 0.7, st); }
  T.box(1.4, 4.2, -4.8, 6.6, 6.2, 4.8, seat); T.box(1.3, 6.2, -4.8, 2.4, 10.8, 4.8, seat); T.box(10, 2.2, -4.4, 13, 2.6, 4.4, st);
  for (const z of [-5, 5]) { tube(T, [0.8, 11, z], [0.8, 20, z], 0.22, 0.22, 6, st); tube(T, [0.8, 20, z], [9.5, 20.6, z], 0.22, 0.22, 6, st); }
  T.box(0, 20.2, -5.6, 5, 20.8, 5.6, hood); T.box(5, 20.5, -5.6, 10.5, 21, 5.6, [0.95, 0.85, 0.7]); T.box(-0.3, 15.5, -5.5, 0.2, 20.6, 5.5, hood);
  tube(T, [0.6, 4, 0], [-11, R, 0], 0.35, 0.35, 7, dk); tube(T, [-5.5, 3.9, 0], [-7.6, 9.6, 0], 0.32, 0.32, 7, dk); tube(T, [-11, R, 0], [-7.4, 9, 0], 0.26, 0.26, 7, dk); T.box(-9.4, 9.5, -1.2, -6.2, 10.4, 1.2, dk);
  for (const z of [-4.6, 4.6]) tube(T, [0.4, 11, z], [-2.2, 12.4, z * 0.75], 0.25, 0.25, 6, st);
  LF.box(12.8, 3, -4, 13.2, 3.8, -3, [1, 0.97, 0.9]); LF.box(12.8, 3, 3, 13.2, 3.8, 4, [1, 0.97, 0.9]); LR.box(-14.9, 4.5, -0.6, -14.6, 5.4, 0.6, [0.9, 0.08, 0.1]);
  return { P, T, LF, LR };
}
function buildBaGac(C) {
  const P = new Geo(), T = new Geo(), LF = new Geo(), LR = new Geo(), dk = [0.1, 0.1, 0.11], st = [0.7, 0.72, 0.75], wd = [0.55, 0.38, 0.22], sack = [0.86, 0.8, 0.66];
  const wheel = (x, z, r, w) => { const k = T.vc; wheelBike(T, x, r, r, w, { rim: [0.4, 0.42, 0.45], spokes: 6, discs: [] }); for (let i = k; i < T.vc; i++) T.P[i * 3 + 2] += z; T.min[2] = Math.min(T.min[2], z - 1); T.max[2] = Math.max(T.max[2], z + 1); };
  wheel(16.5, 0, 3, 1.1); wheel(-11, -7.4, 3.1, 1.4); wheel(-11, 7.4, 3.1, 1.4);
  for (const z of [-1, 1]) tube(T, [16.5, 3, z], [12.6, 11.6, z], 0.3, 0.3, 7, st); tube(T, [12.8, 12, -4], [12.8, 12, 4], 0.3, 0.3, 6, dk); P.box(13, 9, -1.8, 15, 11.6, 1.8, W1);
  P.box(5.5, 6.2, -1.7, 12.6, 9.2, 1.7, W1); T.box(1, 7.4, -2, 6, 8.4, 2, dk); T.box(2, 2.4, -2, 10, 6.2, 2, dk);
  P.box(-20, 5, -8, 0.6, 5.8, 8, W1); for (const z of [-8, 7.4]) P.box(-20, 5.8, z, 0.6, 9, z + 0.6, W1); P.box(0, 5.8, -8, 0.6, 9, 8, W1); T.box(-20.2, 4.4, -1, 2, 5, 1, dk);
  // the load: sacks of rice, a wardrobe on its side, a rolled mat, a plastic chair on top of it all
  for (let k = 0; k < 6; k++) T.box(-19 + (k % 3) * 5, 5.8 + Math.floor(k / 3) * 2.6, -7.2, -14.6 + (k % 3) * 5, 8.3 + Math.floor(k / 3) * 2.6, -0.4, sack, sack, true);
  T.box(-18.6, 5.8, 0.4, -2, 15.6, 7, wd, wd, true); T.box(-10.4, 7, 7, -10.2, 14.6, 7.2, dk); tube(T, [-19.5, 12.6, -4], [-1.5, 12.6, -4], 1.5, 1.5, 9, [0.85, 0.72, 0.4]);
  T.box(-12, 15.6, 2, -8, 18, 6, [0.2, 0.45, 0.85]); T.box(-12, 18, 2, -11.5, 22, 6, [0.2, 0.45, 0.85]);
  LF.box(15, 9.6, -1, 15.3, 11, 1, [1, 0.97, 0.9]); for (const z of [-7.4, 6.2]) LR.box(-20.4, 6, z, -20.1, 7, z + 1.2, [0.9, 0.08, 0.1]);
  return { P, T, LF, LR };
}

/* ---------- moving pieces drawn as instances ---------- */
const NVM = {};
function nvModels() {
  if (NVM.ready) return; NVM.ready = true;
  const add = (k, f, max) => { const g = new Geo(); f(g); NVM[k] = IM['nv_' + k] = glInst(g, max || 40); }, r = rgb01, cardboard = r('#b98a58'), straw = r('#d9b36a'), green = r('#5a8f3a'), wood = r('#8a5a34'), white = r('#f2efe6');
  add('ganh', g => {   // shoulder pole along x, two hanging baskets
    g.box(-13, 14.6, -2.5, 13, 15, -1.9, wood);
    for (const s of [-1, 1]) { const x = s * 11.5; for (const [dx, dz] of [[2.6, 2.6], [-2.6, 2.6], [2.6, -2.6], [-2.6, -2.6]]) sBeam(g, [x, 14.6, -2.2], [x + dx, 4.6, -2.2 + dz], 0.14, straw); g.cyl(x, -2.2, 2, 4.8, 3.4, 9, straw, s > 0 ? white : green); g.ico(x - 0.9, 5, -2.8, 1.5, s > 0 ? r('#d99a45') : r('#f4d35e'), 0.7); g.ico(x + 1.1, 5, -1.4, 1.4, s > 0 ? r('#d99a45') : green, 0.7); }
  });
  add('cau', g => { g.cyl(0, 0, -0.2, 0.2, 0.55, 8, r('#d63a2f')); for (let k = 0; k < 4; k++) { const t = k * TAU / 4; sBeam(g, [0, 0.2, 0], [Math.cos(t) * 0.7, 2.2, Math.sin(t) * 0.7], 0.3, white); } }, 12);
  add('thung', g => { for (let k = 0; k < 4; k++) for (const z of [-1, 1]) g.box(-12 + (k % 2) * 0.6, 8 + k * 4.2, z < 0 ? -5 : 0.2, -3.6, 12 + k * 4.2, z < 0 ? -0.2 : 5, k % 2 ? cardboard : r('#a97b4a'), undefined, true); for (const z of [-2.6, 2.6]) g.box(-12.3, 8, z - 0.2, -3.3, 25, z + 0.2, r('#c33')); });
  add('ga', g => { for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const y = 3.6 + k * 5; g.box(-12, y, s * 5 - 2.6, -3, y + 0.4, s * 5 + 2.6, straw, undefined, true); g.box(-12, y + 4, s * 5 - 2.6, -3, y + 4.3, s * 5 + 2.6, straw, undefined, true); for (let i = 0; i < 6; i++) for (const e of [-2.5, 2.5]) g.box(-11.8 + i * 1.7, y, s * 5 + e - 0.12, -11.5 + i * 1.7, y + 4, s * 5 + e + 0.12, wood); for (let i = 0; i < 3; i++) { g.ico(-10 + i * 2.6, y + 1.8, s * 5, 1.2, i % 2 ? white : r('#a4552a'), 0.9); g.box(-9.4 + i * 2.6, y + 2.8, s * 5 - 0.2, -8.9 + i * 2.6, y + 3.4, s * 5 + 0.2, r('#d62828')); } } g.box(-12, 8.4, -2, -4, 9, 2, wood); });
  add('nhua', g => { const c = ['#2f8be0', '#e0483a', '#3fae5a', '#f2b632', '#e86aa6'].map(r); for (let k = 0; k < 7; k++) { g.cyl(-8, 0, 8 + k * 2.3, 10 + k * 2.3, 5.4 - (k % 2) * 0.7, 10, c[k % 5]); } for (let k = 0; k < 6; k++) { const s = k % 2 ? 1 : -1; g.cyl(-10 + (k >> 1) * 3.4, s * 5.6, 4 + (k % 3) * 3, 7 + (k % 3) * 3, 2, 8, c[(k + 2) % 5]); } });
  add('nuoc', g => { for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const x = -11 + (k % 2) * 4.6, y = 4 + (k >> 1) * 6; g.cyl(x, s * 4.6, y, y + 4.8, 2.1, 9, r('#6db7e8')); g.cyl(x, s * 4.6, y + 4.8, y + 5.6, 0.8, 7, r('#2456a8')); } g.box(-13, 3.6, -7, -4, 4, 7, r('#666a70'), undefined, true); });
  add('bong', g => { const c = ['#ff4d6d', '#ffd23e', '#3ec1ff', '#7ee06b', '#c77dff', '#ff8a3d'].map(r); for (let k = 0; k < 22; k++) { const t = k * 2.4, q = 2 + (k % 5) * 1.6, x = -8 + Math.cos(t) * q, z = Math.sin(t) * q, y = 22 + (k * 7 % 11); g.ico(x, y, z, 2.2, c[k % 6], 1.1); if (k % 3 === 0) sBeam(g, [-8, 9, 0], [x, y - 2, z], 0.08, white); } });
  add('mi', g => { g.box(-13, 7.6, -5, -3.4, 9.6, 5, r('#c9302c'), undefined, true); for (const x of [-12.8, -3.8]) for (const z of [-4.8, 4.6]) g.box(x, 9.6, z, x + 0.25, 15, z + 0.25, r('#c8ced2')); g.box(-13, 15, -5, -3.4, 15.6, 5, r('#f2b632'), undefined, true); for (let k = 0; k < 8; k++) g.box(-12.2 + (k % 4) * 2.1, 9.6 + (k >> 2) * 1.2, -4, -10.6 + (k % 4) * 2.1, 10.7 + (k >> 2) * 1.2, 4, r(k % 2 ? '#d99a45' : '#c98634')); });
  add('chieu', g => { for (let k = 0; k < 7; k++) { const z = -4.5 + (k % 4) * 3, y = 9.6 + (k >> 2) * 3; tube(g, [-19, y, z], [5 - (k % 2), y, z], 1.4, 1.4, 8, r(['#d63a2f', '#d9b36a', '#3fae5a', '#e8dcb8'][k % 4])); } for (const x of [-14, -5]) g.box(x, 8, -6.4, x + 0.4, 14.4, 6.4, r('#2b2b2f')); });
  tetModels(add); vhModels(add); bvModels(add); bsModels(add);
}
const _nvw = [1, 1, 1];
function nvDraw() {
  if (!NV_ON || !NV.on || ZG.on) return; nvModels();
  const push = (k, x, y, z, a, p, r, s) => instPush(NVM[k], x, y, z, a, p || 0, r || 0, s || 1, 1, 1, 1, 0);
  for (const p of NV.rong) if (p.state !== 'down' && inView(p.x, p.y, 30)) { const mv = p.holdT > 0 ? 0 : Math.sin(p.phase * 2) * 0.35; push('ganh', p.x, (p.ez || 0) + mv, p.y, p.a); }
  for (const v of vehicles) if (v.cargo && NVM[v.cargo] && inView(v.x, v.y, 40)) push(v.cargo, v.x, v.ez || 0, v.y, v.a, v._pitch, v.wreck || v.fallen ? 1.3 : v.sus ? v.sus.r : 0);
  for (const V of NV.stands) if (V.live && V.nv === 'cau' && V.cau && !V.cau.hid && inView(V.x, V.y, 40)) {
    const S = V.cau, ps = V.peds.filter(p => p.job && p.job.role === 'cau'), A = ps[S.i], B = ps[S.j]; if (!A || !B) continue;
    const t = clamp(S.t, 0, 1), fx = p => p.x + Math.cos(p.a) * 2.5, fy = p => p.y + Math.sin(p.a) * 2.5; push('cau', lerp(fx(A), fx(B), t), S.t < 0 ? 0.4 : 3 + Math.sin(t * Math.PI) * 17, lerp(fy(A), fy(B), t), G.t * 5, 0, 0, 1.3);
  }
  tetDraw(push); vhDraw(push); bvDraw(push); bsDraw(push);
}
