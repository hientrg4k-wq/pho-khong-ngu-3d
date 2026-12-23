/* ============ the key of the map: what every small icon means ============
   A panel over the big map with each icon as it is drawn and its name; pressing a row moves the map to
   the nearest place of that kind (pressing again: the next one). Zoomed in, names stand under the icons. */
const LEG = { open: null, rows: [], ring: null, last: '', k: 0 };
function legDot(c, col, r, edge) { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = edge || 'rgba(0,0,0,0.8)'; c.lineWidth = 1.5; c.stroke(); }
function legEmo(c, K) { c.fillStyle = 'rgba(12,10,16,0.9)'; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill(); c.strokeStyle = K.col; c.lineWidth = 1.6; c.stroke(); c.font = '11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(K.icon, 0, 0.6); }
function legArrow(c) { c.fillStyle = '#fff'; c.strokeStyle = '#241400'; c.lineWidth = 2; c.beginPath(); c.moveTo(10, 0); c.lineTo(-7, -7); c.lineTo(-3, 0); c.lineTo(-7, 7); c.closePath(); c.fill(); c.stroke(); }
// groups of rows: [name, what it is, draw(c), the places now]
function legendRows() {
  const zm = ZG.on, G1 = [], G2 = [], G3 = [], G4 = [], G5 = [], out = [];
  G1.push(['Anh đang ở đây', 'mũi tên chỉ hướng nhìn', legArrow, () => [P.car || P]]);
  if (G.waypoint) G1.push(['Điểm đến anh đặt', 'bấm lại để xoá', c => legDot(c, '#ff6ad5', 6), () => [G.waypoint]]);
  if (G.gpsTarget && G.mission) G1.push(['Điểm đến của nhiệm vụ', 'đi theo vạch vàng', c => legDot(c, '#ffb23e', 7), () => [G.gpsTarget]]);
  if (CUU.on) G1.push(['Điểm cứu trợ', 'hàng cứu trợ, người chờ cứu', c => cuuIcon(c, 0, 0, 0.95), () => cuuSpots()]);
  G1.push(['Đàn em, đồng đội', '', c => legDot(c, '#5be38a', 5), () => mates]);
  if (zm) G1.push(['Zombie', 'chấm to: zombie to xác', c => legDot(c, '#7ddf5a', 4), () => zombies.filter(z => z.state !== 'dead')]);
  if (!zm) {
    for (const ct of CONTACTS) G2.push([ct.who + ': ' + MINFO[ct.id].title, 'người giao việc', c => drawGlyphShape(c, ct.g || ct.id), () => [ct]]);
    if (storyBase()) G2.push(['Căn cứ của anh', 'gara: sơn, sửa, cất xe', c => storyIcon(c, 0, 0, 1), () => [STORY_GARA]]);
    G2.push(['Tiệm sơn, gara độ xe', 'sơn, sửa, nâng cấp, rửa xe', c => drawGlyphShape(c, 'paint'), () => paintZones]);
    G2.push(['Rửa xe', 'cổng rửa tự động, 15.000₫', c => washIcon(c, 0, 0, 1), () => HON.wash]);
    for (const [k, n, d] of [['gun', 'Tiệm súng', 'mua súng, đạn, áo giáp'], ['car', 'Salon xe', 'mua ô tô, xe máy']]) { const L = SHOPS.filter(S => k === 'gun' ? S.kind === 'gun' : S.kind !== 'gun'); if (L.length) G2.push([n, d, c => shopIcon(c, 0, 0, 1, L[0]), () => L]); }
    for (const K of BIZ_KINDS) { const L = BIZ.filter(B => B.K === K); if (L.length) G3.push(['Cơ sở: ' + K.name.toLowerCase().replace(/^./, q => q.toUpperCase()), 'mua để có tiền đều; viền vàng là của anh', c => bizIcon(c, 0, 0, 1, { own: false, col: K.col }), () => L]); }
    for (const H of hqList()) G3.push(['Trụ sở băng ' + H.def.name, hqMember(H) ? 'băng của anh' : 'bấm G ở cổng để gia nhập', c => hqIcon(c, 0, 0, 0.95, H), () => [H]]);
    G3.push(['Địa bàn', 'màu của băng đang giữ', c => legDot(c, '#ff8a3c', 5.5), () => ZONES.map(z => ({ x: z.cx, y: z.cy }))]);
    G3.push(['Địa bàn của anh', 'có sao, trả tiền mỗi ngày', c => { legDot(c, '#ffd34d', 7); c.fillStyle = '#111'; c.font = '700 9px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★', 0, 0.5); }, () => ZONES.filter(z => z.own === SIDE_ME).map(z => ({ x: z.cx, y: z.cy }))]);
    G3.push(['Tường sơn', 'phóng to bản đồ để thấy; xịt đủ 4 bức là lấy được khu', c => tagIcon(c, 0, 0, 1, '#ff8a3c'), () => TAGS.list]);
    if (CAP.pts.length) G3.push(['Bãi trông coi', 'hình thoi, màu băng đang giữ', c => { c.fillStyle = '#cfcfcf'; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -8); c.lineTo(8, 0); c.lineTo(0, 8); c.lineTo(-8, 0); c.closePath(); c.fill(); c.stroke(); }, () => CAP.pts]);
    G3.push(['Chỗ hai băng đánh nhau', '', c => legDot(c, '#ff5a3c', 6), () => GANG_WARS]);
    G4.push(['Sự kiện trên phố', 'đám cưới, tan trường, cháy nhà', c => seIcon(c, 0, 0, 0.95, SE.on ? SE.on.kind : 'cuoi'), () => SE.on ? [SE.on] : []]);
    G4.push(['Ga tàu', 'lên tàu 15.000₫, bấm G cạnh toa', c => trIcon(c, 0, 0, 1), () => TR.ST], ['Phố đường tàu', 'cà phê sát đường ray', c => trIcon(c, 0, 0, 1, '☕', 'rgba(90,52,28,0.95)'), () => [TR.street]], ['Tàu đang chạy', '', c => trIcon(c, 0, 0, 0.9, '🚂', 'rgba(20,24,32,0.95)'), () => TR.T.map(T => trAt(T.s))]);
    if (KM_ON) G4.push(['Lễ hội Việt', 'mỗi ngày một hội: hội làng, chọi trâu, Trung thu, đấu vật, đua thuyền', c => trIcon(c, 0, 0, 1, '🏮', 'rgba(176,52,96,0.95)'), () => { const s = lhSpot(LH.k || 'hoilang'); return [{ x: s[0], y: s[1] }]; }]);
    if (KM_ON) G4.push(['Hang Thần Kim Quy', 'hang động, sông ngầm, đền cổ, câu đố và báu vật', c => trIcon(c, 0, 0, 1, '🐢', 'rgba(52,92,84,0.95)'), () => [{ x: 8350, y: 7430 }]]);
    if (KM_ON) G4.push(['Chợ nổi Vịnh Ngọc', 'ghe trái cây, bún ghe, câu cá, bán cá', c => trIcon(c, 0, 0, 1, '🛶', 'rgba(24,104,128,0.95)'), () => [{ x: CN_X, y: CN_Y }]]);
    if (AER.on) G4.push(['Khu du lịch Bầu trời', 'khinh khí cầu, cáp treo, bia đáp dù', c => trIcon(c, 0, 0, 1, '🎈', 'rgba(52,120,196,0.95)'), () => [{ x: AER_PAD[0], y: AER_PAD[1] }]], ['Đỉnh Ngọc và bãi nhảy dù', 'ga cáp treo trên núi đá; chỗ nhảy dù lượn', c => trIcon(c, 0, 0, 1, '🪂', 'rgba(52,120,196,0.95)'), () => [{ x: AER_K[0], y: AER_K[1] }, { x: 3450, y: DEO.plaza.y + 60 }]]);
    if (GHO.on) G4.push(['Xóm Cũ', 'nhà hoang, nghĩa địa, giếng cổ, bến xe số 0: bí ẩn ban đêm', c => trIcon(c, 0, 0, 1, '👻', 'rgba(52,44,84,0.95)'), () => [{ x: GHO_X, y: GHO_Y }]]);
    G4.push(['Đua xe đêm', 'ban đêm, cược hoặc đua, coi chừng công an', c => ddIcon(c, 0, 0, 0.95), () => DD.on ? [DD.on.S] : []]);
    G4.push(['Đại chiến toàn thành phố', 'khu đang giành, trụ sở địch', c => tcIcon(c, 0, 0, 0.95), () => !TC.on ? [] : TC.st === 3 ? [TC.H] : TC.T.filter(T => !zoneMine(T.z)).map(T => ({ x: T.z.cx, y: T.z.cy }))]);
    G4.push(['Chốt chống dịch', 'giữ qua từng đêm', c => dpIcon(c, 0, 0, 0.95, 'chot'), () => DP.on ? [DP.S] : []], ['Khu nhiễm', 'chấm xanh: người cần cứu; ô vàng: vật tư', c => dpIcon(c, 0, 0, 0.95, 'zom'), () => DP.on ? DP.Q.map(z => ({ x: z.cx, y: z.cy })) : []]);
    G4.push(['Sinh vật truyền thuyết', 'trong rừng nguyên sinh; dấu ? là chưa gặp', c => ruIcon(c, 0, 0, 0.95, 'rong', true), () => RU.M.filter(a => !a.hide).map(a => a.fly ? { x: a.hx, y: a.hy } : a)]);
    G4.push(['Lễ duyệt binh', 'trên Đại lộ Đông Tây', c => prIcon(c, 0, 0, 0.95), () => DBI.on ? [DBI.at] : []]);
    // the places of the city's life: one row a kind
    const by = new Map();
    for (const V of CL.V) { if (V.k === 'choin' || V.K.tet && !TET.on) continue; const id = V.K.icon + '|' + V.K.name; if (!by.has(id)) by.set(id, { K: V.K, L: [] }); by.get(id).L.push(V.k === 'cho' && V.reg ? { x: V.reg.cx, y: V.reg.cy } : V); }
    for (const { K, L } of by.values()) { let n = K.name.charAt(0) + K.name.slice(1).toLowerCase(); n = n.replace('vườn sao', 'Vườn Sao').replace('chùa tĩnh tâm', 'chùa Tĩnh Tâm'); if (n === 'Tiệm súng' || n === 'Salon xe') n = 'Cửa vào ' + n.toLowerCase(); const h = K.open.map(([a, b]) => b - a >= 24 ? 'mở cả ngày' : Math.floor(a) + 'h đến ' + Math.floor(b % 24) + 'h').join(', '); G4.push([n, h, c => legEmo(c, K), () => L]); }
    if (TRO.H) G4.unshift(['Phòng trọ của anh', 'ngủ, nấu mì, thay đồ, sửa phòng', c => trIcon(c, 0, 0, 1, '🛏', 'rgba(216,120,40,0.96)'), () => [TRO.H]]); if (!XOM.off) G4.push(['Hàng xóm', 'Cô Mận, Bà Nụ, Bác Tư, Chú Sáu: giúp họ thì họ thương', c => trIcon(c, 0, 0, 1, '🍵', 'rgba(60,130,80,0.96)'), () => XOM.N]); if (KT.duel) G1.push(['Trận cuối', 'kẻ thù hẹn anh ở đây', c => trIcon(c, 0, 0, 1, '💢', 'rgba(150,26,40,0.96)'), () => KT.duel ? [KT.duel] : []]);
    const bt = KM.villas.filter(V => V.bt).map(V => ({ x: V.H.cx, y: V.H.cy })); if (bt.length) G4.push(['Biệt thự', 'mua được; nền vàng là nhà anh', c => legEmo(c, { icon: '🏡', col: '#e8b84a' }), () => bt]);
    G4.push(['Bến thuyền', 'ca nô, thuyền câu', c => { legDot(c, '#104a68', 9, '#bfe9ff'); c.font = 'bold 12px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('⚓', 0, 0.6); }, () => BOAT.docks.map(D => D.land)]);
    G4.push(['Đảo có rương kho báu', 'dấu ✓: đã mở', c => { legDot(c, '#ffcf3a', 8); c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1a1410'; c.fillText('?', 0, 0.6); }, () => BOAT.isl]);
  }
  if (RESPAWN.hospital) G5.push(['Bệnh viện', 'nơi hồi sức khi bị hạ', c => { legDot(c, '#e8eef5', 8); c.fillStyle = '#d62839'; c.fillRect(-1.6, -5, 3.2, 10); c.fillRect(-5, -1.6, 10, 3.2); }, () => [RESPAWN.hospital]]);
  if (RESPAWN.police) G5.push(['Đồn cảnh sát', '', c => legDot(c, '#3f8cff', 7), () => [RESPAWN.police]]);
  G5.push(['Trụ sở công an', 'khối nhà lớn', c => legDot(c, '#4dabf7', 7, '#fff'), () => [{ x: PHQ.cx, y: PHQ.cy }]], ['Căn cứ quân đội', 'ban đêm vào trú được', c => legDot(c, '#4d5a33', 8, '#c9f08a'), () => [{ x: BASE.cx, y: BASE.cy }]]);
  G5.push(['Kho vũ khí', 'lấy súng, đạn miễn phí', c => { c.fillStyle = '#4b5a32'; c.strokeStyle = '#c9f08a'; c.lineWidth = 1.6; c.fillRect(-7, -7, 14, 14); c.strokeRect(-7, -7, 14, 14); c.fillStyle = '#c9f08a'; c.fillRect(-4.5, -2, 9, 2.6); c.fillRect(-4.5, -2, 2.6, 5.5); }, () => ARMORIES]);
  const it = k => () => ITEMS.filter(i => i.t <= 0 && !i.drop && (k ? i.kind === k : i.kind !== 'health' && i.kind !== 'armor'));
  G5.push(['Hộp cứu thương', 'thêm máu', c => legDot(c, '#ff6b6b', 5), it('health')], ['Áo giáp', '', c => legDot(c, '#4dabf7', 5), it('armor')], ['Súng, đạn', 'nhặt trên phố', c => legDot(c, '#ffd98a', 5), it('')]);
  for (const [t, L] of [['CỦA ANH', G1], ['VIỆC LÀM, MUA BÁN', G2], ['BĂNG ĐẢNG', G3], ['ĂN CHƠI, SINH HOẠT', G4], ['CỨU TRỢ, VŨ KHÍ', G5]]) if (L.length) out.push([t, L]);
  return out;
}
function legendFill() {
  const box = $('mapLegList'), dpr = Math.min(2, window.devicePixelRatio || 1); box.textContent = ''; LEG.rows = [];
  for (const [title, L] of legendRows()) {
    const h = document.createElement('h4'); h.textContent = title; box.appendChild(h);
    for (const [name, sub, draw, at] of L) {
      const b = document.createElement('button'); b.type = 'button'; const cv = document.createElement('canvas'); cv.width = cv.height = 26 * dpr;
      const c = cv.getContext('2d'); c.scale(dpr, dpr); c.translate(13, 13); try { draw(c); } catch (e) { /* an icon that needs more than the panel knows */ }
      const t = document.createElement('span'); t.textContent = name; if (sub) { const s = document.createElement('small'); s.textContent = sub; t.appendChild(s); }
      const n = document.createElement('em'), cnt = at().length; n.textContent = cnt > 1 ? cnt : cnt ? '' : 'chưa có'; b.append(cv, t, n); if (!cnt) b.classList.add('off');
      b.addEventListener('click', () => { sfxClick(); legendGo(name, at()); }); box.appendChild(b); LEG.rows.push({ name, at });
    }
  }
}
// moves the map to the nearest place of the kind; the same row again: the next nearest
function legendGo(name, L) {
  if (!L.length) { $('mapTip').textContent = name + ': bây giờ trên bản đồ chưa có.'; return false; }
  const o = P.car || P, S = L.slice().sort((a, b) => dist2(a.x, a.y, o.x, o.y) - dist2(b.x, b.y, o.x, o.y));
  LEG.k = LEG.last === name ? (LEG.k + 1) % S.length : 0; LEG.last = name; const t = S[LEG.k];
  if (MAPV.z < 3) MAPV.z = 3.5; mapCenterOn(t.x, t.y); LEG.ring = { x: t.x, y: t.y, t: performance.now() };
  $('mapTip').textContent = name + (S.length > 1 ? ' (' + (LEG.k + 1) + '/' + S.length + ')' : '') + ' · cách anh ' + Math.round(dist(t.x, t.y, o.x, o.y) * 0.1) + ' m. Bấm vào chỗ đó trên bản đồ để đặt điểm đến.';
  if (matchMedia('(max-width:700px)').matches) legendShow(false);
  drawBigMap(); updateZoomLabel(); const tick = () => { if (G.state === 'map' && LEG.ring && performance.now() - LEG.ring.t < 2600) { drawBigMap(); requestAnimationFrame(tick); } else if (LEG.ring) { LEG.ring = null; if (G.state === 'map') drawBigMap(); } }; requestAnimationFrame(tick);
  return true;
}
function legendShow(on) { LEG.open = on; $('mapLeg').hidden = !on; $('mapLegBtn').classList.toggle('on', on); $('mapLegBtn').setAttribute('aria-expanded', on); if (on) legendFill(); }
function legendOpen() { if (LEG.open === null) LEG.open = window.innerWidth > 900 && window.innerHeight > 480; legendShow(LEG.open); }
// over the map: the ring round the found place, and short names when zoomed in
function legendMap(c, X, Y, u) {
  if (LEG.ring) { const k = ((performance.now() - LEG.ring.t) / 800) % 1; c.strokeStyle = '#ffe08a'; c.lineWidth = 3 * u; c.globalAlpha = 1 - k * 0.8; c.beginPath(); c.arc(X(LEG.ring.x), Y(LEG.ring.y), (10 + k * 26) * u, 0, TAU); c.stroke(); c.globalAlpha = 1; }
  if (MAPV.z < 2.6) return;
  const F = Math.max(10.5, 9 * u / BM.dpr) * BM.dpr, used = []; c.font = '600 ' + F.toFixed(1) + 'px "Be Vietnam Pro", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top'; c.lineJoin = 'round';
  for (const h of BM.hits) used.push([h.px - h.r * 0.7, h.py - h.r * 0.7, h.px + h.r * 0.7, h.py + h.r * 0.7]);
  let n = 0;
  for (const h of BM.hits) {
    if (h.px < 0 || h.py < 0 || h.px > bigmap.width || h.py > bigmap.height || h.r > 40 * u) continue;
    let t = h.name.split(' · ')[0].replace(/ \(.*$/, ''); if (/^(Anh đang|Hộp cứu|Áo giáp|Hộp đạn|Zombie)/.test(t) || CONTACTS.some(q => h.name.startsWith(MINFO[q.id].who))) continue; if (t.length > 24) t = t.slice(0, 23) + '…';
    const w = c.measureText(t).width / 2, x = h.px, y = h.py + h.r * 0.85, b = [x - w, y, x + w, y + F * 1.15];
    if (used.some((q, i) => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1])) continue;
    used.push(b); c.strokeStyle = 'rgba(0,0,0,0.8)'; c.lineWidth = 3 * BM.dpr; c.strokeText(t, x, y); c.fillStyle = '#fff'; c.fillText(t, x, y); if (++n > 90) break;
  }
  LEG.names = n;
}
document.getElementById('mapLegBtn').addEventListener('click', () => { sfxClick(); legendShow(!LEG.open); });
document.getElementById('mapLegX').addEventListener('click', () => { sfxClick(); legendShow(false); });
