'use strict';
/* =====================================================================
   6zc-regjobs.js: a mission giver in every part of the map (người dùng yêu cầu: mỗi phần bản đồ
   đều có NPC với nhiệm vụ riêng). They join CONTACTS (so the dialog, map icon, ring and GPS work
   like the city's four), each with its own job made of stops (REGJOB_DEFS): drive to each stop in
   turn, stop there a moment (hold), all before the time runs out. Fragile loads / passengers
   (care) lose points on hard knocks (missionImpact). Loaded after 6x-biz.js / 6y-story.js on purpose:
   their load-time placement must not see these contacts.
   ===================================================================== */
const REGJOB = { n: 0 };   // jobs done (tests)
// a sidewalk-ish spot beside the nearest Gia Lâm town street to (x, y)
function regTownSpot(x, y) {
  let best = null, bd = 1e18;
  for (const sg of townSegs(x, y, 400)) {
    const vx = sg.bx - sg.ax, vy = sg.by - sg.ay, L2 = vx * vx + vy * vy || 1, t = clamp(((x - sg.ax) * vx + (y - sg.ay) * vy) / L2, 0.15, 0.85);
    const px = sg.ax + vx * t, py = sg.ay + vy * t, d = dist2(x, y, px, py);
    if (d < bd && sg.w >= 20) { bd = d; best = { px, py, sg }; }
  }
  if (!best) return { x, y, a: 0 };
  const { px, py, sg } = best, L = Math.hypot(sg.bx - sg.ax, sg.by - sg.ay) || 1;
  let nx = -(sg.by - sg.ay) / L, ny = (sg.bx - sg.ax) / L;
  if ((x - px) * nx + (y - py) * ny < 0) { nx = -nx; ny = -ny; }
  const o = sg.w / 2 + 8;
  return { x: px + nx * o, y: py + ny * o, a: Math.atan2(-ny, -nx) };
}
const regLabel = (town, re) => { const T = TOWNS.find(t => t.name === town); const L = T && (T.labels || []).find(l => re.test(l.t)); return L ? { x: L.x, y: L.y } : T ? { x: (T.box[0] + T.box[2]) / 2, y: (T.box[1] + T.box[3]) / 2 } : { x: -2500, y: 4000 }; };
const regSight = k => SIGHTS.find(s => s.key === k);
const regSpot = k => NSPOTS.find(s => s.key === k);
const regLoopSpot = R => { const L = R.loop; return { x: (L.x0 + L.x1) / 2, y: L.y1, a: Math.PI / 2 }; };
// a contact on a sightseeing square: by the road side of the square, facing the road
function regPlaza(S) {
  const p = S.plaza, cx = (p.x0 + p.x1) / 2, cy = (p.y0 + p.y1) / 2;
  const toRow = SY.reduce((m, v) => Math.abs(cy - v) < Math.abs(cy - m) ? v : m, 1e9);
  if (Math.abs(toRow - cy) < 400) return toRow < cy ? { x: cx, y: p.y0 + 22, a: -Math.PI / 2 } : { x: cx, y: p.y1 - 22, a: Math.PI / 2 };
  return { x: cx, y: cy, a: 0 };
}
const stopOf = (o, name) => ({ x: o.cx !== undefined ? o.cx : o.x, y: o.cy !== undefined ? o.cy : o.y, name });
// the next stops nearest first from (x, y), n of them
function regChain(list, x, y, n) {
  const pool = list.slice(), out = [];
  while (out.length < n && pool.length) {
    pool.sort((a, b) => dist2(x, y, a.x, a.y) - dist2(x, y, b.x, b.y));
    const k = Math.min(pool.length - 1, Math.random() < 0.35 ? 1 : 0), s = pool.splice(k, 1)[0];
    out.push(s); x = s.x; y = s.y;
  }
  return out;
}
const VN_SIGHTS = ['terrace', 'lake', 'pillar', 'golden', 'bay'], WORLD_SIGHTS = ['pyramid', 'iron', 'arena', 'clock', 'statue'];
const SIGHT_VN = { terrace: 'ruộng bậc thang', lake: 'hồ Tháp Rùa', pillar: 'chùa một cột', golden: 'cầu vàng', bay: 'bến vịnh', pyramid: 'kim tự tháp', iron: 'tháp sắt', arena: 'đấu trường', clock: 'tháp đồng hồ', statue: 'tượng nữ thần' };
const SPOT_VN = { swamp: 'trạm đầm lầy', bamboo: 'trạm rừng tre', canyon: 'trạm hẻm núi', pine: 'trạm rừng thông', snow: 'trạm núi tuyết', volcano: 'trạm núi lửa' };
// each job: where the giver stands (at), who, the dialog (info), the stops, seconds per stop and per unit, hold, care, pay
const REGJOB_DEFS = {
  rg_tour: { area: 'MIỀN NAM', g: 'xeom', at: () => regPlaza(regSight('terrace')), who: 'Chị Mai', look: { shirt: '#f2c14e', pants: '#2d3a4a', skin: '#e9c29a', hair: '#1c1410', hat: true },
    info: { who: 'CHỊ MAI · HƯỚNG DẪN VIÊN', title: 'Chở Đoàn Khách Tham Quan', text: 'Đoàn khách muốn ngắm 3 cảnh đẹp Việt Nam. Chở họ tới từng quảng trường, dừng cho khách chụp ảnh. Chạy êm thì được boa.', pay: '300.000 – 520.000₫' },
    stops: c => regChain(VN_SIGHTS.map(k => stopOf(regSight(k), SIGHT_VN[k])).filter(s => dist(s.x, s.y, c.x, c.y) > 300), c.x, c.y, 3),
    perStop: 28, perU: 1 / 230, hold: 3, care: true, holdText: 'KHÁCH ĐANG CHỤP ẢNH', pay: (m) => 300000 + m.stops.length * 40000, obj: s => 'Chở đoàn khách tới <b>' + s.name + '</b>' },
  rg_wonder: { area: 'MIỀN NAM', g: 'dua', at: () => regPlaza(regSight('clock')), who: 'Ông Tom', look: { shirt: '#5b8dd6', pants: '#c9b28a', skin: '#f1d2b8', hair: '#c9a35a', hat: true },
    info: { who: 'ÔNG TOM · KHÁCH TÂY', title: 'Kịp Ngắm Hoàng Hôn', text: 'Ông khách Tây muốn ghé 4 kỳ quan thế giới trước khi mặt trời lặn. Giờ rất gấp, cứ phóng cho nhanh.', pay: '420.000₫ + thưởng giờ' },
    stops: c => regChain(WORLD_SIGHTS.map(k => stopOf(regSight(k), SIGHT_VN[k])).filter(s => dist(s.x, s.y, c.x, c.y) > 300), c.x, c.y, 4),
    perStop: 14, perU: 1 / 300, hold: 1.5, holdText: 'ÔNG TOM CHỤP VỘI', pay: (m) => 420000 + Math.round(m.time) * 3000, obj: s => 'Đưa ông Tom tới <b>' + s.name + '</b>' },
  rg_forest: { area: 'MIỀN BẮC', g: 'giao', at: () => { const S = regSpot('swamp'); return { x: S.cx, y: S.cy, a: 0 }; }, who: 'Chú Lâm', look: { shirt: '#4f6b3a', pants: '#3b3a2c', skin: '#c99a6e', hair: '#2b2118', hat: true },
    info: { who: 'CHÚ LÂM · KIỂM LÂM', title: 'Tiếp Tế Các Trạm Rừng', text: 'Mang thùng lương thực tới 3 trạm kiểm lâm trong miền thiên nhiên. Đường núi tuyết trơn, cẩn thận kẻo trượt.', pay: '360.000 – 480.000₫' },
    stops: c => regChain(['bamboo', 'canyon', 'pine', 'snow', 'volcano'].map(k => stopOf(regSpot(k), SPOT_VN[k])), c.x, c.y, 3),
    perStop: 30, perU: 1 / 220, hold: 2.5, holdText: 'ĐANG DỠ THÙNG HÀNG', pay: (m) => 330000 + m.stops.length * 50000, obj: s => 'Mang thùng hàng tới <b>' + s.name + '</b>' },
  rg_rescue: { area: 'MIỀN BẮC', g: 'truy', at: () => { const S = regSpot('volcano'); return { x: S.cx, y: S.cy, a: 0 }; }, who: 'Cô Tuyết', look: { shirt: '#e8473b', pants: '#2b2f3a', skin: '#efcfae', hair: '#24160e', hat: false },
    info: { who: 'CÔ TUYẾT · CỨU HỘ', title: 'Cứu Người Bị Nạn', text: 'Có người leo núi bị thương. Chạy tới đón họ rồi đưa về trạm cứu hộ thật nhanh, đừng để xe xóc mạnh.', pay: '450.000₫' },
    stops: c => { const k = pick(['snow', 'pine', 'canyon']), S = regSpot(k); return [stopOf(S, 'người bị nạn ở ' + SPOT_VN[k].replace('trạm ', '')), { x: c.x, y: c.y, name: 'trạm cứu hộ' }]; },
    perStop: 25, perU: 1 / 250, hold: 3, care: true, needCar: 0, holdText: 'ĐƯA NGƯỜI BỊ NẠN LÊN XE', pay: () => 450000, obj: (s, k) => k === 0 ? 'Tới chỗ <b>' + s.name + '</b>' : 'Đưa người bị nạn về <b>trạm cứu hộ</b>' },
  rg_port: { area: 'KHU ĐÔNG', g: 'giao', at: () => regLoopSpot(EREGIONS.find(r => r.type === 'port')), who: 'Anh Khoa', look: { shirt: '#ff8c1a', pants: '#24324a', skin: '#c99a6e', hair: '#141110', hat: true },
    info: { who: 'ANH KHOA · BẾN CẢNG', title: 'Giao Hàng Hỏa Tốc', text: 'Ba kiện hàng vừa cập cảng phải tới các tòa tháp văn phòng trong khu đô thị mới. Giờ hành chính gấp lắm.', pay: '280.000₫ + thưởng giờ' },
    stops: c => regChain(EREGIONS.filter(r => r.type === 'tower' || r.type === 'downtown' || r.type === 'mall').map(r => stopOf(regLoopSpot(r), r.type === 'mall' ? 'trung tâm thương mại' : 'tòa tháp văn phòng')).filter(s => dist(s.x, s.y, c.x, c.y) > 500), c.x, c.y, 3),
    perStop: 12, perU: 1 / 260, hold: 1.5, holdText: 'ĐANG GIAO KIỆN HÀNG', pay: (m) => 280000 + Math.round(m.time) * 4000, obj: s => 'Giao kiện hàng tới <b>' + s.name + '</b>' },
  rg_pottery: { area: 'GIA LÂM', g: 'giao', at: () => regTownSpot(regLabel('Bát Tràng', /Gốm/i).x, regLabel('Bát Tràng', /Gốm/i).y), who: 'Bà Tư Gốm', look: { shirt: '#8a5a3c', pants: '#2a2a2a', skin: '#d8ab82', hair: '#bdbdbd', hat: true },
    info: { who: 'BÀ TƯ · LÒ GỐM BÁT TRÀNG', title: 'Chở Gốm Đi Chợ', text: 'Bà Tư có hai sọt gốm men lam cần đưa ra chợ Trâu Quỳ và một làng bên đê. Gốm dễ vỡ, ổ gà là mẻ.', pay: '260.000 – 420.000₫' },
    stops: c => { const ch = regLabel('Trâu Quỳ', /Chợ/i), v = VILLAGE_REGIONS.slice().sort((a, b) => dist2(c.x, c.y, a.loop.x0, a.loop.y0) - dist2(c.x, c.y, b.loop.x0, b.loop.y0))[3 + Math.floor(Math.random() * 6)];
      const s1 = regTownSpot(ch.x, ch.y); return [{ x: s1.x, y: s1.y, name: 'chợ Trâu Quỳ' }, stopOf(regLoopSpot(v), 'làng bên đê')]; },
    perStop: 30, perU: 1 / 220, hold: 2, care: true, holdText: 'ĐANG BỐC GỐM XUỐNG', pay: (m) => Math.round((260000 + m.d0 * 30) * (0.4 + 0.6 * m.care / 100) / 1000) * 1000, obj: s => 'Chở gốm tới <b>' + s.name + '</b>' },
  rg_veg: { area: 'GIA LÂM', g: 'xeom', at: () => { const ch = regLabel('Trâu Quỳ', /Học viện/i); return regTownSpot(ch.x, ch.y); }, who: 'Anh Hải', look: { shirt: '#3e8e5a', pants: '#4a3b2a', skin: '#c08a5c', hair: '#1a1410', hat: true },
    info: { who: 'ANH HẢI · NÔNG DÂN', title: 'Rau Sạch Vào Phố', text: 'Xe rau sạch phải qua cầu Sông Hồng, tới chợ trong thành phố trước giờ chợ sáng. Trễ là rau héo, mất giá.', pay: '320.000₫ + thưởng giờ' },
    stops: c => { const M = regions.filter(r => r.type === 'market' && r.loop); const R = M.length ? M.sort((a, b) => dist2(c.x, c.y, a.loop.x0, a.loop.y0) - dist2(c.x, c.y, b.loop.x0, b.loop.y0))[Math.min(M.length - 1, 1)] : null;
      return [R ? { x: (R.loop.x0 + R.loop.x1) / 2, y: R.loop.y0, name: 'chợ trong phố' } : { x: 1540, y: 3700, name: 'chợ trong phố' }]; },   // the market's far side: Cô Ba stands on the near one
    perStop: 40, perU: 1 / 250, hold: 2, holdText: 'ĐANG BỐC RAU XUỐNG', pay: (m) => 320000 + Math.round(m.time) * 2500, obj: s => 'Chở rau tới <b>' + s.name + '</b>' },
};
// they join CONTACTS and MINFO
for (const id in REGJOB_DEFS) {
  const D = REGJOB_DEFS[id], p = D.at();
  CONTACTS.push({ id, g: D.g, who: D.who, x: p.x, y: p.y, a: p.a || 0, color: '#ffb23e', look: D.look, inside: false, area: D.area });
  MINFO[id] = Object.assign({}, D.info, { who: D.info.who + ' · ' + D.area });
}
function regJobStart(m) {
  const D = REGJOB_DEFS[m.c.id] || VIEC_DEFS[m.c.id];
  m.D = D; m.reg = true; m.stops = D.stops(m.c); m.k = 0; m.holdT = 0; m.care = 100;
  let x = m.c.x, y = m.c.y, d = 0; for (const s of m.stops) { d += dist(x, y, s.x, s.y); x = s.x; y = s.y; }
  m.d0 = d; m.time = Math.round(d * D.perU * 1.25 + D.perStop * m.stops.length);
  m.stage = 'go'; m.obj = D.obj(m.stops[0], 0);
  toast(D.who + ': ' + pick(['Nhờ cậu nhé!', 'Đi cẩn thận nha!', 'Trông cả vào cậu đấy!']));
}
function regJobUpdate(m, dt) {
  const D = m.D, s = m.stops[m.k]; if (!s) return;
  m.time -= dt;
  m.sub = (m.stops.length > 1 ? 'ĐIỂM ' + (m.k + 1) + '/' + m.stops.length + ' · ' : '') + (D.care ? (m.c.id === 'rg_pottery' ? 'GỐM ' : (D.careName || 'HÀI LÒNG') + ' ') + Math.round(m.care) + '% · ' : '') + fmtTime(m.time);
  if (m.time <= 0) return endMission(false, 'Hết giờ rồi');
  vlStopPed(m, s);
  const d = dist(P.x, P.y, s.x, s.y), sp = P.car ? P.car.speed : 0;
  if (d < 70 && sp < 60) {
    m.holdT += dt; hintFlash(D.holdText + ' ' + Math.max(0, Math.ceil(D.hold - m.holdT)));
    if (m.holdT >= D.hold) {
      if (D.ask && !s.asked) { s.asked = 1; D.ask(m, s, () => { s.asked = 2; }); return; }   // a talk at the door first (6zq-vieclam.js)
      if (D.ask && s.asked !== 2) return;
      m.holdT = 0; m.k++; sfxPickup();
      if (m.k >= m.stops.length) { REGJOB.n++; if (D.done) D.done(m); return endMission(true, m.D.who + ' rất hài lòng', Math.max(100000, Math.round(D.pay(m) / 1000) * 1000)); }
      m.obj = D.obj(m.stops[m.k], m.k); toast('Xong ' + s.name + ', đi tiếp nào!');
    }
  } else { if (d < 70 && sp >= 60) hintFlash('DỪNG XE LẠI'); m.holdT = Math.max(0, m.holdT - dt); }
}
// hard knocks: fragile loads and passengers (missionImpact in 2-game.js)
function regJobImpact(m, impact) {
  if (!m.D.care || impact < 60) return;
  m.care = Math.max(0, m.care - (impact - 55) * 0.25);
  if (m.c.id === 'rg_pottery' && m.care <= 0) endMission(false, 'Gốm vỡ hết rồi');
  else if (m.D.spill && m.care <= 0) endMission(false, m.D.spill);
  else if (G.t - (m.lastHit || 0) > 1.2) { m.lastHit = G.t; toast(pick(m.D.knock ? m.D.knock : m.c.id === 'rg_pottery' ? ['Bà Tư: Ối gốm của tôi!', 'Nghe tiếng loảng xoảng sau xe...'] : ['Khách: Ối, chạy êm thôi!', 'Khách: Hú hồn!', 'Khách: Đau quá, chậm thôi!'])); }
}

/* ---------- landmarks spread over the map ---------- */
// (người dùng yêu cầu: cảnh đẹp tản ra khắp bản đồ, không dồn ở miền nam/bắc): a seven-storey bell tower
// and a village communal house under a banyan in Gia Lâm, a big wheel in the east. Each on its own
// square beside a straight road (lotNear, clear of roads, houses, trees, car parks; flat on Gia Lâm)
const LANDMARKS = [];
(function landmarks() {
  const okW = (x, y) => roadDist(x, y) > 3 && !solidAt(x, y) && !circAt(x, y, 4) && !inRect(BIKE_LOT, x, y, 160) && !inRect(ARENA, x, y, 250)
    && !inRect(BASE, x, y, 300) && dist(x, y, NEST.x, NEST.y) > 1000 && !townIn(x, y, 40) && !LANDMARKS.some(L => inRect(L, x, y, 60));
  const landE = e => e.land && !e.south && !e.north && !e.noTraffic && !e.bridge;
  const okE = (x, y) => x < EAST.x1 + SHORE - 40 && y > EAST.y0 - SHORE + 40 && !onRoadway(x, y) && !solidAt(x, y) && !circAt(x, y, 4) && !LANDMARKS.some(L => inRect(L, x, y, 60));
  const eastE = e => nodes[e.a].east && nodes[e.b].east && !e.deck && !e.bridge;
  const add = (key, r) => { if (!r) return; r.key = key; LANDMARKS.push(r); };
  for (const [ax, ay] of [[-5000, 2600], [-4600, 4400], [-4800, 1000], [-5400, 5800]]) { const r = lotNear(ax, ay, landE, okW, true, 170, 150); if (r) { add('tower', r); break; } }
  add('dinh', lotNear(-1300, -700, landE, okW, true, 210, 160));
  add('wheel', lotNear(EAST.x0 + 1200, EAST.y0 + 2700, eastE, okE, false, 220, 150));
  // what stands where (walls and trunks)
  for (const L of LANDMARKS) {
    const cx = L.cx, cy = L.cy;
    if (L.key === 'tower') addSolid(cx - 30, cy - 30, cx + 30, cy + 30);
    if (L.key === 'dinh') { const hor = L.face === 'N' || L.face === 'S'; L.hx = cx + (hor ? -30 : 0); L.hy = cy + (hor ? 0 : -30); addSolid(L.hx - (hor ? 45 : 28), L.hy - (hor ? 28 : 45), L.hx + (hor ? 45 : 28), L.hy + (hor ? 28 : 45)); L.tx = cx + (hor ? 62 : 0); L.ty = cy + (hor ? 0 : 62); addCirc(L.tx, L.ty, 9, 'tree'); }
    if (L.key === 'wheel') { L.along = L.face === 'N' || L.face === 'S'; for (const s of [-1, 1]) { const x = cx + (L.along ? 0 : s * 22), y = cy + (L.along ? s * 22 : 0); addSolid(x - 4, y - 4, x + 4, y + 4); } }
  }
})();
function buildLandmarks() {
  for (const L of LANDMARKS) {
    const cx = L.cx, cz = L.cy, h = L.h || 0, ch = chunkAt(cx, cz), s = ch.g.solid;
    ch.g.ground.box(L.x0 + 6, h - 12, L.y0 + 6, L.x1 - 6, h + 0.7, L.y1 - 6, mat(rgb01('#b8ae98'), 2));   // the paved square
    if (L.key === 'tower') {
      // THÁP CHUÔNG: seven storeys narrowing upward, red-brown tiled roofs with up-turned corners, a gilded top
      const wall = rgb01('#e9dcc0'), red = rgb01('#8e3a24'), roof = rgb01('#5d3426'), gold = rgb01('#d7b04c');
      s.box(cx - 34, h, cz - 34, cx + 34, h + 4, cz + 34, rgb01('#9c9482'));
      let y = h + 4;
      for (let k = 0; k < 7; k++) {
        const r = 26 - k * 2.6, fh = k ? 13 : 17;
        s.box(cx - r, y, cz - r, cx + r, y + fh, cz + r, wall);
        s.box(cx - r * 0.35, y, cz - r - 0.4, cx + r * 0.35, y + fh * 0.7, cz + r + 0.4, red);
        s.box(cx - r - 0.4, y, cz - r * 0.35, cx + r + 0.4, y + fh * 0.7, cz + r * 0.35, red);
        y += fh; const R = r + 6;
        s.hip(cx - R, cz - R, cx + R, cz + R, y, 4, R - r * 0.8, roof);
        for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) sBeam(s, [cx + sx * (R - 2), y + 1, cz + sz * (R - 2)], [cx + sx * (R + 3), y + 5, cz + sz * (R + 3)], 1.3, roof);
        y += 4;
      }
      s.cyl(cx, cz, y, y + 10, 2.2, 8, gold); s.ico(cx, y + 12, cz, 3, gold, 1);
      hgMark(cx - 34, cz - 34, cx + 34, cz + 34, y + 15);
    } else if (L.key === 'dinh') {
      // ĐÌNH LÀNG: a long wooden hall on a stone plinth, a huge sweeping roof, and the old banyan beside it
      const hor = L.face === 'N' || L.face === 'S', hx = L.hx, hz = L.hy, ax = hor ? 45 : 28, az = hor ? 28 : 45, wood = rgb01('#7a3a22'), roof = rgb01('#6a3b2a');
      s.box(hx - ax - 4, h, hz - az - 4, hx + ax + 4, h + 5, hz + az + 4, rgb01('#9c9482'));
      for (let i = -3; i <= 3; i++) for (const sd of [-1, 1]) { const px = hor ? hx + i * ax / 3.2 : hx + sd * (ax - 3), pz = hor ? hz + sd * (az - 3) : hz + i * az / 3.2; s.cyl(px, pz, h + 5, h + 24, 1.6, 6, wood); }
      s.box(hx - ax + 8, h + 5, hz - az + 8, hx + ax - 8, h + 22, hz + az - 8, rgb01('#c9a77a'));
      s.hip(hx - ax - 10, hz - az - 10, hx + ax + 10, hz + az + 10, h + 24, 22, Math.min(ax, az) * 0.75, roof);
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) sBeam(s, [hx + sx * (ax + 8), h + 25, hz + sz * (az + 8)], [hx + sx * (ax + 16), h + 33, hz + sz * (az + 16)], 2, roof);
      s.box(hx - (hor ? ax * 0.8 : 1), h + 46, hz - (hor ? 1 : az * 0.8), hx + (hor ? ax * 0.8 : 1), h + 49, hz + (hor ? 1 : az * 0.8), rgb01('#c9a54a'));
      // the banyan: a thick trunk, aerial roots, a wide crown of several parts
      const tx = L.tx, tz = L.ty, bark = rgb01('#5b4a3a');
      s.cyl(tx, tz, h, h + 42, 8, 10, bark);
      for (let k = 0; k < 10; k++) { const a = k * 0.63, r0 = 10 + (k % 3) * 9; sBeam(s, [tx + Math.cos(a) * r0, h, tz + Math.sin(a) * r0], [tx + Math.cos(a) * (r0 + 6), h + 48, tz + Math.sin(a) * (r0 + 6)], 0.8, bark); }
      for (let k = 0; k < 6; k++) { const a = k * 1.05; crown(s, tx + Math.cos(a) * 28, h + 58 + (k % 2) * 8, tz + Math.sin(a) * 28, 26, 0.65, rgb01(k % 2 ? '#2f6a2a' : '#3b7a32'), k + 3); }
      crown(s, tx, h + 74, tz, 30, 0.7, rgb01('#357530'), 11);
      hgMark(tx - 50, tz - 50, tx + 50, tz + 50, h + 95); hgMark(hx - ax, hz - az, hx + ax, hz + az, h + 49);
    } else if (L.key === 'wheel') {
      // VÒNG QUAY: two A-frames, a rim of 32 beams, 16 spokes and coloured cabins, in the plane along the road
      const along = L.along, R = 75, C = h + R + 14, steel = rgb01('#e8edf2'), rim = rgb01('#d94b6a');
      const P = (a, r, w) => along ? [cx + w, C + Math.sin(a) * r, cz + Math.cos(a) * r] : [cx + Math.cos(a) * r, C + Math.sin(a) * r, cz + w];
      for (const w of [-7, 7]) {
        for (let k = 0; k < 32; k++) sBeam(s, P(k / 32 * TAU, R, w), P((k + 1) / 32 * TAU, R, w), 1.6, rim);
        for (let k = 0; k < 16; k++) sBeam(s, P(0, 0, w), P(k / 16 * TAU, R, w), 0.7, steel);
      }
      sBeam(s, P(0, 0, -12), P(0, 0, 12), 2.4, steel);
      for (const sd of [-1, 1]) for (const w of [-12, 12]) { const top = P(0, 0, w), foot = along ? [cx + w, h, cz + sd * 22] : [cx + sd * 22, h, cz + w]; sBeam(s, foot, top, 2.2, steel); }
      const cols = ['#ffd23e', '#3ec1ff', '#7ee06b', '#ff8a3d', '#c77dff', '#ff5d7a'].map(rgb01);
      for (let k = 0; k < 16; k++) { const [x, y, z] = P(k / 16 * TAU, R, 0); s.box(x - 4.5, y - 9, z - 4.5, x + 4.5, y - 1, z + 4.5, cols[k % cols.length]); s.box(x - 0.5, y - 1, z - 0.5, x + 0.5, y + 1, z + 0.5, steel); }
      hgMark(cx - 30, cz - 30, cx + 30, cz + 30, C + R);
    }
  }
}
