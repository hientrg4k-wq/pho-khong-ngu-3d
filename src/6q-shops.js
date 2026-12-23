'use strict';
/* ---------- shops (the user asked: buy guns, buy cars) ----------
   TIỆM SÚNG: guns (with ammo), blades, bottles, body armour; SALON XE: new bikes and cars, the bought
   one parked at the kerb in front and the player sat in it. A ring on the pavement (SHOPS), G / ĐỘI
   inside it opens the shop (like a gang HQ). No selling while the police are after the player.
   No real brand names: the cars are named by what they look like. */
const GUN_SHOP = [
  { k: 'pistol', price: 6000 }, { k: 'smg', price: 18000 }, { k: 'shotgun', price: 22000 }, { k: 'rifle', price: 35000 },
  { k: 'sword', price: 9000 }, { k: 'spear', price: 9000 }, { k: 'machete', price: 12000 }, { k: 'pigknife', price: 7000 }, { k: 'bottle', price: 1500 },
  { k: 'armor', price: 12000 },
];
const CAR_SHOP = [
  { type: 'moto', model: 'moto_vi', name: 'Xe tay ga nhỏ gọn', price: 18000 },
  { type: 'moto', model: 'moto', name: 'Xe tay ga trắng', price: 25000 },
  { type: 'moto', model: 'moto_tg', name: 'Xe tay ga bánh lớn', price: 50000 },
  { type: 'moto', model: 'moto_sh2', name: 'Xe tay ga cao cấp', price: 40000 },
  { type: 'moto', model: 'moto_ex', name: 'Xe côn tay đen xanh', price: 45000 },
  { type: 'moto', model: 'moto_r15', name: 'Mô tô thể thao xanh', price: 70000 },
  { type: 'moto', model: 'moto_rr', name: 'Mô tô thể thao đen', price: 90000 },
  { type: 'moto', model: 'moto_su', name: 'Xe số phổ thông', price: 14000 },
  { type: 'moto', model: 'moto_di', name: 'Xe máy điện', price: 16000 },
  { type: 'moto', model: 'moto_ga', name: 'Xe tay ga đô thị', price: 28000 },
  { type: 'moto', model: 'moto_co', name: 'Xe tay ga dáng cổ', price: 32000 },
  { type: 'moto', model: 'moto_ve', name: 'Scooter cổ hai kỳ', price: 38000 },
  { type: 'moto', model: 'moto_ct', name: 'Xe côn tay thể thao', price: 48000 },
  { type: 'moto', model: 'moto_cf', name: 'Cafe racer', price: 75000 },
  { type: 'moto', model: 'moto_ma', name: 'Tay ga cỡ lớn', price: 85000 },
  { type: 'moto', model: 'moto_ph', name: 'Mô tô đi phượt có thùng', price: 110000 },
  { type: 'moto', model: 'moto_pk', name: 'Mô tô phân khối lớn', price: 150000 },
  { type: 'hatch', model: 'hatch', name: 'Xe nhỏ 5 cửa', price: 60000 },
  { type: 'sedan', model: 'sedan', name: 'Xe con 4 cửa', price: 90000 },
  { type: 'sedan', model: 'suv', name: 'Xe gầm cao', price: 120000 },
  { type: 'sedan', model: 'sedan_rs', name: 'Sedan trắng bản độ', price: 160000 },
  { type: 'sedan', model: 'suv_lx', name: 'SUV gầm cao 7 chỗ', price: 180000 },
  { type: 'sedan', model: 'sedan_lux', name: 'Sedan hạng sang', price: 200000 },
  { type: 'hatch', model: 'hatch_mi', name: 'Xe nhỏ đời mới', price: 70000 },
  { type: 'sedan', model: 'sedan_ki', name: 'Sedan đời mới', price: 100000 },
  { type: 'sedan', model: 'mpv_gd', name: 'Xe gia đình 7 chỗ', price: 125000 },
  { type: 'sedan', model: 'pickup_lb', name: 'Bán tải máy dầu', price: 150000 },
  { type: 'sport', model: 'sport_az', name: 'Coupe thể thao', price: 210000 },
  { type: 'sport', model: 'sport_r35', name: 'Xe thể thao GT đen', price: 220000 },
  { type: 'sport', model: 'sport_f8', name: 'Siêu xe đỏ', price: 300000 },
  { type: 'sport', model: 'sport_v12', name: 'Siêu xe mười hai máy', price: 420000 },
  { type: 'sport', model: 'sport_hy', name: 'Siêu xe cam đồng cánh gió lớn', price: 380000 },
  { type: 'sport', model: 'sport_sv', name: 'Siêu xe tím', price: 350000 },
];
const AMMO_K = 0.35;    // a box of ammo for a gun already owned, of the gun's price
const SHOPS = [
  { kind: 'gun', name: 'TIỆM SÚNG', col: '#ff5a3c', reg: regAt(4, 4), side: 'T' },
  { kind: 'gun', name: 'TIỆM SÚNG', col: '#ff5a3c', reg: regAt(10, 2), side: 'B' },
  { kind: 'car', name: 'SALON XE', col: '#3fc1ff', reg: regAt(5, 10), side: 'B' },
].map(S => {
  const L = S.reg.loop, mx = (L.x0 + L.x1) / 2, my = (L.y0 + L.y1) / 2, sd = { T: [mx, L.y0, 0, -1], B: [mx, L.y1, 0, 1], L: [L.x0, my, -1, 0], R: [L.x1, my, 1, 0] }[S.side];
  S.x = sd[0]; S.y = sd[1]; S.r = 34;
  // the kerb lane in front: out from the pavement to the road, a little in
  let d = 0; while (d < 120 && !onRoadway(S.x + sd[2] * d, S.y + sd[3] * d)) d += 2;
  S.lot = { x: S.x + sd[2] * (d + 12) + sd[3] * 30, y: S.y + sd[3] * (d + 12) - sd[2] * 30, a: Math.atan2(sd[2], -sd[3]) };
  return S;
});
const SHOP = { open: null };
function shopNear() {
  if (!P.active || P.car || P.downT > 0 || G.over) return null;
  if (HOMES.inside && HOMES.inside.shop) return HOMES.inside.shop;   // inside the shop (6zm-places.js)
  for (const S of SHOPS) if (dist(P.x, P.y, S.x, S.y) < S.r) return S;
  return null;
}
function openShop(S) {
  if (G.stars > 0) { toast('Đang bị truy nã · cửa hàng không bán, cắt đuôi cảnh sát trước đã'); return; }
  SHOP.open = S; G.state = 'shop'; releaseInputs(); showScreen('shopScreen', true); shopRender();
  if (!IN.touch) document.getElementById('shopLeave').focus();
}
function closeShop() {
  if (G.state !== 'shop') return;
  aoClose(); cheClose(); SHOP.open = null; showScreen('shopScreen', false); G.state = 'play'; sfxClick(); relock();
}
function shopItemText(it) {
  if (it.k === 'armor') return P.armor >= 100 ? 'ÁO GIÁP · ĐANG MẶC ĐỦ' : 'ÁO GIÁP · ' + fmtMoney(skPrice(it.price));
  const w = WEAP[it.k], have = P.ammo[it.k] > 0;
  if (w.melee) return w.name.toUpperCase() + (have ? ' · ĐÃ CÓ' : ' · ' + fmtMoney(skPrice(it.price)));
  if (w.throw) return w.name.toUpperCase() + ' · ' + w.pick + ' ' + (w.unit || 'chai').toUpperCase() + ' · ' + fmtMoney(skPrice(it.price)) + (have ? ' (đang có ' + P.ammo[it.k] + ')' : '');
  const full = P.ammo[it.k] >= w.pick * 4;
  return have ? 'ĐẠN ' + w.name.toUpperCase() + (full ? ' · ĐẦY' : ' · +' + w.pick + ' ' + (w.unit || 'viên').toUpperCase() + ' · ' + fmtMoney(skPrice(Math.round(it.price * AMMO_K)))) + ' (' + P.ammo[it.k] + ')'
    : 'MUA ' + w.name.toUpperCase() + ' · KÈM ' + w.pick * 2 + ' ' + (w.unit || 'viên').toUpperCase() + ' · ' + fmtMoney(skPrice(it.price));
}
function shopItemOff(it) {
  if (it.k === 'armor') return P.armor >= 100;
  const w = WEAP[it.k]; if (w.melee) return P.ammo[it.k] > 0;
  return P.ammo[it.k] >= w.pick * 4;
}
function shopRender() {
  const S = SHOP.open; if (!S) return;
  const el = id => document.getElementById(id), list = el('shopList');
  el('shopName').textContent = S.name; el('shopName').style.color = S.col;
  el('shopWho').textContent = S.kind === 'gun' ? 'MUA VŨ KHÍ' : 'MUA XE';
  el('shopInfo').textContent = 'Tiền: ' + fmtMoney(G.money) + (S.kind === 'car' ? ' · Xe mua xong đậu ngay trước cửa, anh lên lái luôn. Cất vào gara ở tiệm sơn để giữ lại.' : ' · Súng đã có thì mua thêm đạn.');
  list.textContent = ''; if (vkBagList(S, list)) return;   // 6zzo-vukhi.js
  const items = S.kind === 'gun' ? GUN_SHOP : CAR_SHOP;
  items.forEach((it, i) => {
    if (S.kind === 'gun') vkShelf(list, it.k);
    const b = document.createElement('button'); b.className = 'btn ghost';
    if (S.kind === 'gun') { b.textContent = shopItemText(it); b.disabled = shopItemOff(it); }
    else b.textContent = it.name.toUpperCase() + ' · ' + fmtMoney(skPrice(it.price));
    const lk = htShopLock(S.kind, it), own = S.kind === 'gun' && P.ammo[it.k] > 0; if (lk && !own) { b.textContent = it.name ? it.name.toUpperCase() + ' · ' + lk : WEAP[it.k].name.toUpperCase() + ' · ' + lk; b.disabled = true; }
    if (!b.disabled && G.money < skPrice(S.kind === 'gun' && P.ammo[it.k] > 0 && !WEAP[it.k].melee && !WEAP[it.k].throw ? Math.round(it.price * AMMO_K) : it.price)) b.classList.add('poor');
    b.addEventListener('click', () => { if (S.kind === 'gun') buyGun(i); else buyCar(i); });
    list.append(b);
  });
}
function pay(n) {
  n = skPrice(n);   // haggled down (6zs-capdo.js)
  if (G.money < n) { toast('Không đủ tiền · cần ' + fmtMoney(n)); sfxEmpty(); return false; }
  G.money -= n; sfxCash(); xpSpend(n); return true;
}
function buyGun(i) {
  const it = GUN_SHOP[i]; if (!it || shopItemOff(it) || !(P.ammo[it.k] > 0) && htShopLock('gun', it)) return false;
  if (it.k === 'armor') { if (!pay(it.price)) return false; P.armor = 100; toast('Đã mặc áo giáp'); }
  else {
    const w = WEAP[it.k], have = P.ammo[it.k] > 0;
    if (w.melee) { if (!pay(it.price)) return false; P.ammo[it.k] = Infinity; toast('Đã mua ' + w.name.toLowerCase()); }
    else if (w.throw) { if (!pay(it.price)) return false; P.ammo[it.k] = Math.min(P.ammo[it.k] + w.pick, w.pick * 4); toast('Thêm ' + w.pick + ' ' + w.name.toLowerCase()); }
    else if (have) { if (!pay(Math.round(it.price * AMMO_K))) return false; P.ammo[it.k] = Math.min(P.ammo[it.k] + w.pick, w.pick * 4); toast('Thêm đạn ' + w.name.toLowerCase()); sfxCock(); }
    else { if (!pay(it.price)) return false; P.ammo[it.k] = w.pick * 2; toast('Đã mua ' + w.name.toLowerCase() + ' · Tab để đổi vũ khí'); sfxCock(); }
    if (!have && (P.weapon === 'fist' || WEAP[P.weapon].melee)) P.weapon = it.k;
  }
  G.bought = (G.bought || 0) + 1; save(); shopRender();
  return true;
}
function buyCar(i) {
  const it = CAR_SHOP[i], S = SHOP.open; if (!it || !S || htShopLock('car', it)) return null;
  if (!pay(it.price)) return null;
  const L = S.lot;
  for (let k = vehicles.length - 1; k >= 0; k--) { const o = vehicles[k]; if (o !== P.car && !o.mission && dist(o.x, o.y, L.x, L.y) < 60) removeVehicle(k); }
  const v = makeVehicle(it.type, L.x, L.y, L.a, { model: it.model, color: MODEL_COLOR[it.model] || pick(it.type === 'moto' ? MOTO_COLORS : CAR_COLORS), role: 'player' });
  v.keep = true; v.owned = true;
  G.carsBought = (G.carsBought || 0) + 1;
  closeShop();
  P.x = v.x; P.y = v.y; enterCar(v);
  toast('Xe mới: ' + it.name.toLowerCase() + ' · chúc anh thượng lộ bình an!');
  save();
  return v;
}
document.getElementById('shopLeave').addEventListener('click', closeShop);
/* ---------- drawing: a ring and a sign at the door, an icon on both maps ---------- */
function drawShops3() {
  const t = G.t;
  for (const S of SHOPS) {
    if (!inView(S.x, S.y, 80) || ringIn(S.x, S.y, S.r)) continue;
    const c = rgb01(S.col), k = (t * 0.8) % 1;
    qPush(QB.decA, S.x, 0.8, S.y, 0, S.r * 2.2, S.r * 2.2, ...atCell(AT.ring), c[0], c[1], c[2], 0.8);
    qPush(QB.decA, S.x, 0.85, S.y, 0, S.r * 2.2 * (1 + k * 0.5), S.r * 2.2 * (1 + k * 0.5), ...atCell(AT.thin), c[0], c[1], c[2], 0.45 * (1 - k));
    qPush(QB.billA, S.x, 34 + Math.sin(t * 2.5) * 1.5, S.y, 9, ...atCell(AT.star), t * 0.6, 1, c[0], c[1], c[2], 0.95);
  }
}
function drawShopTags(c) {
  for (const S of SHOPS) {
    if (!inView(S.x, S.y, 40)) continue;
    const p = project(S.x, 46, S.y, _pp); if (!p || p.w > 1400) continue;
    tagPill(S.name, p.x, p.y, S.col, false);
  }
}
function shopIcon(c, x, y, s, S) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#141824'; c.strokeStyle = S.col; c.lineWidth = 2.2;
  c.beginPath(); c.roundRect ? c.roundRect(-9, -9, 18, 18, 4) : c.rect(-9, -9, 18, 18); c.fill(); c.stroke();
  c.fillStyle = S.col;
  if (S.kind === 'gun') { c.fillRect(-6, -3.5, 12, 3.5); c.fillRect(-6, -3.5, 3.5, 9); c.fillRect(4.5, -5, 1.5, 1.5); }
  else { c.fillRect(-7, -1, 14, 4.5); c.fillRect(-4, -4.5, 8, 4); c.beginPath(); c.arc(-4, 4.5, 2, 0, TAU); c.arc(4, 4.5, 2, 0, TAU); c.fill(); }
  c.restore();
}
function drawShopsMap(c, pos, S0, u, mini, mapHit) {
  for (const S of SHOPS) {
    let [bx, by] = pos(S.x, S.y);
    if (mini && (bx < 0 || bx > S0 || by < 0 || by > S0)) continue;
    shopIcon(c, bx, by, (mini ? 0.55 : 0.85) * u, S);
    if (mapHit) mapHit(bx, by, 12 * u, S.name + (S.kind === 'gun' ? ' · mua súng, đạn, áo giáp (G để vào)' : ' · mua xe máy, ô tô (G để vào)'));
  }
}
