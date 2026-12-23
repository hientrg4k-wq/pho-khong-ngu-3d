'use strict';
/* =====================================================================
   Nhập ngũ (người dùng yêu cầu: vào quân đội, tập luyện, lên quân hàm).
   Lều BAN TUYỂN QUÂN trước cổng thao trường (6zv-quandoi.js): G để đăng ký, mặc quân phục, lĩnh lương,
   nhận ca gác, nhận nhiệm vụ. Quân công (NN.p) có từ tập luyện, chào cờ, duyệt đội ngũ, gác đêm bắt kẻ
   đột nhập, dẹp băng quậy phá, diệt zombie; đủ quân công thì lên quân hàm (NN_RANK), mỗi hàm có quyền lợi.
   Quân phục thay P.look (NN.keep giữ đồ cũ); mặc quân phục thì ban ngày vào căn cứ không bị bắn.
   ===================================================================== */
const NN = { on: false, p: 0, uni: false, look: null, keep: null, V: null, t: 0, once: {}, luong: 0, zd: 0, zn: 0, mar: null, duty: null, job: null, carT: 0, menT: 0, ck: null, at: { x: -3294, y: 4923 } };
const NN_RANK = [
  { name: 'Binh nhì', p: 0, pay: 10000, perk: 'Mặc quân phục vào căn cứ không bị bắn' },
  { name: 'Binh nhất', p: 50, pay: 20000, perk: 'Được nhận nhiệm vụ dẹp băng quậy phá · lương 20.000₫' },
  { name: 'Hạ sĩ', p: 130, pay: 35000, perk: 'Xin được 2 chiến sĩ đi cùng · lương 35.000₫' },
  { name: 'Trung sĩ', p: 260, pay: 55000, perk: 'Mượn xe quân đội, được phát áo giáp · lương 55.000₫' },
  { name: 'Thượng sĩ', p: 450, pay: 80000, perk: 'Bộ đội giơ tay chào khi gặp anh · lương 80.000₫' },
  { name: 'Thiếu úy', p: 750, pay: 120000, perk: 'Thưởng nhiệm vụ gấp đôi · lương 120.000₫' },
];
const nnRank = () => { if (!NN.on) return -1; let r = 0; NN_RANK.forEach((q, k) => { if (NN.p >= q.p) r = k; }); return r; };
const nnName = () => NN_RANK[Math.max(0, nnRank())].name;
const NN_SPY = [[-3075, 5255], [-3075, 4990], [-3230, 4990], [-3230, 4925]];

/* ---------- the recruiting tent ---------- */
function nnBuild() {
  const C = KQC, B = kBox, x = -3294; kFlat(x - 24, 4918, x + 24, 4954, 0.24, C.conc);
  for (const s of [-1, 1]) for (const y of [4933, 4951]) kCyl(x + s * 19, y, 0, 27, 0.9, 8, C.ol, 1);
  B(x - 12, 0, 4935, x + 12, 9.4, 4940, KMC.wood, 1); B(x - 12.6, 9.4, 4934.4, x + 12.6, 10, 4940.6, C.od); B(x - 9, 10, 4936, x - 4, 10.4, 4939, C.wh); B(x + 3, 10, 4936, x + 6, 12, 4938.6, C.red);
  B(x - 20, 18, 4931.6, x + 20, 27, 4932.4, C.red); if (KM.draw) { signBoard(chunkAt(x, 4932), 'BAN TUYỂN QUÂN', '#ffe08a', 'label', x - 19, x + 19, 4931.4, 18.6, 26.6, 'N'); chunkAt(x, 4942).g.solid.gable(x - 22, 4930, x + 22, 4954, 27, 8, C.ol, C.ol); }
  kGlow(x - 8, 26, 4940, x + 8, 26.5, 4942, [0.95, 0.88, 0.65]);
}
(() => {
  clearTrees((x, y) => x > -3326 && x < -3262 && y > 4910 && y < 4960); KM.draw = false; nnBuild(); lights.push({ x: -3294, y: 4930, r: 70, warm: true });
  const V = NN.V = { k: 'nn', K: { name: 'BAN TUYỂN QUÂN', open: [[0, 24]], col: '#ffe08a', icon: '🪖', len: 0 }, name: 'BAN TUYỂN QUÂN', x: -3294, y: 4946, dx: 1, dy: 0, nx: 0, ny: -1, len: 40, reg: null, peds: [], live: false, inner: true }; CL.V.push(V);
})();
function buildNhapNgu() { KM.draw = true; nnBuild(); KM.draw = false; }

/* ---------- the uniform ---------- */
function nnDress() {
  if (NN.uni) return; NN.keep = P.look; NN.look = Object.assign({}, P.look, { shirt: '#4b5a32', pants: '#3a4428', uni: true, hat: false, emo: undefined, hair2: undefined, hair: P.look.hair2 || P.look.emo ? '#16110c' : P.look.hair }); P.look = NN.look; NN.uni = true;
}
function nnUndress() { if (!NN.uni) return; if (P.look === NN.look) P.look = NN.keep; if (G.ownLook === NN.look) G.ownLook = NN.keep; NN.uni = false; NN.look = NN.keep = null; }
// the base is open by day to a soldier in uniform (armyUpdate)
const nnPass = () => NN.on && NN.uni && !ARMY.hostile;

/* ---------- quân công ---------- */
// key: a thing counted once for each part of the day (training); none: every time
function nnGain(n, why, key) {
  if (!NN.on || !(n > 0)) return false;
  if (!NN.uni) { if (key && NN.nag !== KQ.ph) { NN.nag = KQ.ph; toast('Mặc quân phục mới được tính quân công · tới lều tuyển quân', 3.5); } return false; }
  if (key) { const k = (G.day || 0) + '|' + kqPhase()[0]; if (NN.once[key] === k) return false; NN.once[key] = k; }
  const was = nnRank(); NN.p += n; floatText(P.x, P.y - 30, '+' + n + ' quân công', '#ffd34d'); if (why) toast(why + ' · +' + n + ' quân công', 2.6);
  const now = nnRank(); if (now > was) { bigMsg('THĂNG HÀM: ' + NN_RANK[now].name.toUpperCase(), NN_RANK[now].perk, 'good', 5); if (typeof sfxSuccess === 'function') sfxSuccess(); kqCall([523, 659, 784, 1047]); xpGain(60 + now * 30, 'lên ' + NN_RANK[now].name); save(); }
  return true;
}
// a zombie shot in uniform: a point, at most 40 a day
function nnZombie(z) { if (!NN.on || !NN.uni) return; const d = dlyToday(); if (NN.zd !== d) { NN.zd = d; NN.zn = 0; } const n = Math.min(40 - NN.zn, z.king ? 20 : z.kind === 'tank' ? 4 : 1); if (n > 0) { NN.zn += n; nnGain(n); } }
// he turned on his own: out of uniform, points gone
function nnBetray() { if (!NN.on || !NN.uni) return; NN.p = Math.max(0, NN.p - 50); nnUndress(); NN.mar = NN.duty = null; toast('KỶ LUẬT: bị tước quân phục, trừ 50 quân công', 4); }
// fighting the gang of the task is no crime
function nnCrime(kind) { const J = NN.job; return !!(J && J.crew && NN.uni && (kind === 'gunfire' || kind === 'shootgang' || kind === 'fight') && dist2(P.x, P.y, J.x, J.y) < 700 * 700); }
// a sergeant is saluted by soldiers who stand about (kqJob)
const nnSalute = p => NN.uni && nnRank() >= 4 && clNearPlayer(p, 46);

/* ---------- what one can do ---------- */
const nnSlot = () => kqLoop(KQ.s - 51, 6);
function nnNear() {
  if (!kmFree() || KQ.run || KQ.sh) return null; if (NN.mar) return 'step';
  if (dist2(P.x, P.y, NN.at.x, NN.at.y) < 26 * 26) return ARMY.hostile ? null : 'desk';
  if (NN.on && !ARMY.hostile && KQ.V.live && (KQ.ph === 'tap' || KQ.ph === 'tap2') && !NN.duty) { const s = nnSlot(); if (dist2(P.x, P.y, s.x, s.y) < 44 * 44) return 'mar'; }
  return null;
}
function nnHint() { const k = nnNear(); return k ? clKey() + { desk: NN.on ? 'BAN CHỈ HUY · ' + nnName().toUpperCase() : 'ĐĂNG KÝ NHẬP NGŨ', mar: 'VÀO HÀNG, ĐI ĐỀU', step: 'GIẬM CHÂN KHI VẠCH VÀO GIỮA' }[k] : null; }
const nnU = () => Math.sin(NN.mar.t * (2.4 + NN.mar.n * 0.12));
function nnAction() {
  const k = nnNear(); if (!k) return false;
  if (k === 'desk') nnDesk();
  else if (k === 'mar') { if (!NN.uni) { toast('Phải mặc quân phục mới được vào hàng'); return true; } NN.mar = { t: 0, n: 0, sum: 0, cd: 0.5 }; toast('Đi đều! Bấm đúng lúc vạch trắng vào giữa · 8 bước', 3); }
  else { const M = NN.mar; if (M.cd > 0) return true; const off = Math.abs(nnU()), pt = off < 0.15 ? 10 : off < 0.4 ? 7 : off < 0.7 ? 3 : 0; M.cd = 0.4; M.n++; M.sum += pt; kqCall([pt > 6 ? 660 : 220], 0.04); floatText(P.x, P.y + 18, pt > 6 ? (M.n % 2 ? 'MỘT!' : 'HAI!') : 'LỆCH NHỊP', pt > 6 ? '#8fe08a' : '#ffb23e'); if (M.n >= 8) { const s = M.sum; NN.mar = null; const ok = s >= 52; bigMsg(ok ? 'ĐI ĐỀU ĐẸP LẮM' : 'CÒN LỆCH HÀNG', s + '/80 điểm', ok ? 'good' : '', 2.6); nnGain(ok ? 15 : 5, 'Duyệt đội ngũ', 'mar'); } }
  return true;
}
function nnDesk() {
  if (!NN.on) {
    storyChoice('BAN TUYỂN QUÂN', 'Tập luyện, gác đêm, làm nhiệm vụ để lên quân hàm. Có lương mỗi ngày.', ['Đăng ký nhập ngũ', 'Đi lính được gì?', 'Để sau'], i => {
      if (i === 0) { NN.on = true; NN.p = 0; nnDress(); bigMsg('CHÀO ĐỒNG CHÍ!', 'Anh là Binh nhì · vào thao trường tập để có quân công', 'good', 4.5); xpGain(80, 'nhập ngũ'); save(); }
      else if (i === 1) toast('Lương mỗi ngày, vào được căn cứ, xin lính đi cùng, mượn xe quân đội. Hàm càng cao quyền càng lớn.', 6);
    }); return;
  }
  const r = nnRank(), nx = NN_RANK[r + 1], need = k => r < k ? ' · cần ' + NN_RANK[k].name : '', O = [];
  O.push([NN.uni ? 'Thay thường phục' : 'Mặc quân phục', () => { if (NN.uni) nnUndress(); else nnDress(); fadeFlash(); }]);
  O.push([NN.luong === dlyToday() ? 'Lương hôm nay đã lĩnh' : 'Lĩnh lương (' + fmtMoney(NN_RANK[r].pay) + ')', nnPay]);
  O.push(['Nhận ca gác đêm (21 giờ đến 5 giờ)', nnDutyStart]);
  O.push(['Nhiệm vụ: dẹp băng quậy phá' + need(1), nnJobStart]);
  O.push(['Xin 2 chiến sĩ đi cùng' + need(2), nnMen]);
  O.push(['Mượn xe quân đội' + need(3), nnTruck]);
  O.push(['Kiếm quân công thế nào?', () => toast('Sáng chào cờ, giờ huấn luyện đi đều, bắn bia, vượt vật cản. Đêm đi gác. Diệt zombie cũng được tính.', 7)]);
  O.push(['Xuất ngũ', () => storyChoice('XUẤT NGŨ?', 'Anh sẽ mất hết ' + NN.p + ' quân công và quân hàm.', ['Ở lại', 'Xuất ngũ'], i => { if (i === 1) { nnUndress(); NN.on = false; NN.p = 0; NN.mar = NN.duty = null; nnJobEnd(); toast('Anh đã xuất ngũ', 3); save(); } })]);
  O.push(['Thôi', () => {}]);
  storyChoice(NN_RANK[r].name.toUpperCase(), 'Quân công ' + NN.p + (nx ? '/' + nx.p + ' để lên ' + nx.name : ' · hàm cao nhất') + ' · ' + NN_RANK[r].perk, O.map(q => q[0]), i => O[i][1]());
}
function nnCan(k) { if (nnRank() >= k) return true; toast('Phải là ' + NN_RANK[k].name + ' trở lên'); sfxFail(); return false; }
function nnPay() {
  const d = dlyToday(), r = nnRank(); if (NN.luong === d) { toast('Mai mới có lương tiếp'); return; }
  NN.luong = d; G.money += NN_RANK[r].pay; G.dispMoney = G.money; sfxCash(); P.ammo.rifle = Math.max(P.ammo.rifle || 0, WEAP.rifle.pick * 3); if (r >= 3) P.armor = 100;
  toast('Lĩnh lương ' + fmtMoney(NN_RANK[r].pay) + ', súng trường và đạn' + (r >= 3 ? ', áo giáp' : ''), 3.5); save();
}
function nnMen() {
  if (!nnCan(2)) return; if (G.t < NN.menT) { toast('Đơn vị chưa rút thêm người được, đợi chút nữa'); return; }
  let n = 0; for (; n < 2 && mates.length < MATE_MAX; n++) {
    const used = mates.map(m => m.name), s = freeSpotNear(P.x, P.y, 20, 60, false) || { x: P.x + 18, y: P.y }, L = SOLDIER_LOOK(), names = ['Chiến sĩ Hùng', 'Chiến sĩ Dũng', 'Chiến sĩ Nam', 'Chiến sĩ Sơn', 'Chiến sĩ Phong', 'Chiến sĩ Khoa'].filter(q => !used.includes(q));
    const m = makeAlly('mate', s.x, s.y, L, { name: pick(names), trait: 'xathu', mil: true, inf: true, spd: 118, hp: 160, max: 160, capCol: '#4b5a32' }); allyGive(m, 'rifle'); m.slot = mates.length; mates.push(m);
  }
  if (!n) { toast('Đội của anh đã đủ người'); return; } NN.menT = G.t + 180; toast(n + ' chiến sĩ đi cùng anh', 3);
}
function nnTruck() {
  if (!nnCan(3)) return; if (G.t < NN.carT) { toast('Xe chưa về, đợi chút nữa'); return; }
  for (let k = vehicles.length - 1; k >= 0; k--) { const o = vehicles[k]; if (o !== P.car && !o.mission && dist(o.x, o.y, -3230, 4934) < 46) removeVehicle(k); }
  if (NN.car && NN.car !== P.car) NN.car.keep = false; const v = nnApc(); NN.carT = G.t + 120; toast('Xe chở quân bọc thép đậu trước cổng thao trường', 3); return v;
}
// the troop carrier in front of the gate
function nnApc() { const v = armyCar(-3230, 4934, -Math.PI / 2, { role: 'parked', sleep: true }); v.keep = true; v.army = true; NN.car = v; return v; }

/* ---------- the night watch: round the camp by the rings; somebody climbs in ---------- */
function nnDutyStart() {
  if (!NN.uni) { toast('Mặc quân phục rồi mới đi gác'); return; } if (KQ.ph !== 'ngu') { toast('Ca gác từ 21 giờ đến 5 giờ sáng'); return; }
  if (NN.once.gac === (G.day || 0) + '|' + kqPhase()[0]) { toast('Đêm nay anh gác xong rồi, mai lại nhận ca'); return; }
  NN.duty = { k: 0, t: 0, way: [KQ_GAC[0], KQ_GAC[1], KQ_GAC[2], KQ_GAC[3], KQ_GAC[2], KQ_GAC[0]], spy: null, spied: false }; toast('Đi tuần theo vòng sáng · thấy kẻ lạ thì chạy tới bắt', 4);
}
function nnDutyEnd(ok, why) { const D = NN.duty; if (!D) return; NN.duty = null; if (D.spy && D.spy.job) D.spy.job.gone = true; if (!ok) { toast(why || 'Bỏ ca gác'); return; } bigMsg('HẾT CA GÁC', D.caught ? 'Đã bắt được kẻ đột nhập' : 'Kẻ đột nhập chạy thoát', 'good', 3); if (D.caught) { const m = 40000; G.money += m; floatText(P.x, P.y, '+' + fmtMoney(m), '#8fe08a'); sfxCash(); } nnGain(D.caught ? 30 : 10, 'Gác đêm', 'gac'); }
function nnDuty(dt) {
  const D = NN.duty; D.t += dt; if (KQ.ph !== 'ngu' || D.t > 240) { nnDutyEnd(false, 'Hết giờ gác'); return; } if (P.downT > 0 || !kqIn(P.x, P.y, 90) || !NN.uni) { nnDutyEnd(false, 'Rời vị trí gác: bỏ ca'); return; }
  const S = D.spy;
  if (S) {
    if (!S.job || S.state !== 'job') { D.spy = null; D.caught = true; }
    else if (!P.car && dist2(P.x, P.y, S.x, S.y) < 15 * 15) { S.act = 'hands'; D.caught = true; D.spy = null; S.job.held = 2.5; bigMsg('BẮT ĐƯỢC RỒI!', 'Đi nốt vòng gác', 'good', 2.4); kqCall([784, 1047]); }
    else if (S.job.out) { D.spy = null; S.job.gone = true; toast('Kẻ đột nhập chạy thoát mất rồi', 3); }
    return;
  }
  const w = D.way[D.k]; if (!P.car && dist2(P.x, P.y, w[0], w[1]) < 20 * 20) {
    sfxClick(); D.k++;
    if (D.k === 4 && !D.spied) { D.spied = true; const p = D.spy = kmAdd(NN.V, 'nnspy', -3075, 5300, -Math.PI / 2, { k: 0, wait: 0.8 }, { shirt: '#1c1c20', pants: '#141418', hat: false, who: 'Anh trộm' }); p.spd = 0; bigMsg('CÓ KẺ ĐỘT NHẬP!', 'Đuổi theo bắt lấy hắn', 'bad', 2.6); kqCall([880, 660, 880, 660]); }
    if (D.k >= D.way.length) nnDutyEnd(true);
  }
}
function nnJob(p, J, dt) {
  if (J.role !== 'nnspy') return false;
  if (J.held > 0) { J.held -= dt; J.mv = false; p.act = 'hands'; p.actT = 1; if (J.held <= 0) J.gone = true; return true; }
  if (J.wait > 0) { J.wait -= dt; J.mv = false; return true; }
  const w = NN_SPY[J.k]; if (!w) { J.out = true; J.mv = false; return true; } if (clMoveTo(p, J, w[0], w[1], 88, dt)) J.k++; return true;
}

/* ---------- the task: a gang that makes trouble somewhere near ---------- */
function nnJobStart() {
  if (!nnCan(1)) return; if (NN.job) { toast('Đang có nhiệm vụ rồi · xem chấm trên bản đồ'); return; } if (G.mission || ZG.on || HORDE.on || BRAWL.on) { toast('Đang có việc khác, làm xong đã'); return; } if (!NN.uni) { toast('Mặc quân phục rồi mới nhận nhiệm vụ'); return; }
  const L = LNODES.filter(n => { const d = dist(n.x, n.y, NN.at.x, NN.at.y); return d > 800 && d < 2200 && !inBase(n.x, n.y, 300) && !GANG_HQ.some(h => dist(h.x, h.y, n.x, n.y) < 500); }); let q = null;
  for (let k = 0; k < 30 && !q && L.length; k++) { const n = pick(L); q = offRoadNear(n.x, n.y, 200, 20); if (q && (solidAt(q.x, q.y) || circAt(q.x, q.y, 12))) q = null; }
  if (!q) { toast('Hôm nay yên bình, chưa có nhiệm vụ'); return; }
  // a squad waits in the troop carrier at the gate: driven there by the player, or it comes by itself (nnSquad)
  for (let k = vehicles.length - 1; k >= 0; k--) { const o = vehicles[k]; if (o !== P.car && !o.mission && dist(o.x, o.y, -3230, 4934) < 46) removeVehicle(k); } const apc = nnApc(); apc.troop = LOWEND ? 4 : 6;
  NN.job = { apc, x: q.x, y: q.y, t: 0, crew: null, def: pick(GANG_DEFS.filter(d => d !== myGang())) }; G.waypoint = { x: q.x, y: q.y }; G.gps = null; bigMsg('NHIỆM VỤ', 'Băng ' + NN.job.def.name + ' đang quậy phá dân · lên xe chở quân ở cổng, tới dẹp', '', 3.5);
}
// the soldiers of the task: they jump out when the carrier is there, fight beside the player, walk off when it is over
function nnUnload(v) {
  for (let k = 0; k < v.troop; k++) { const s = troopSpot(v, k), e = spawnSoldier(s.x, s.y, { escort: true, state: 'escort', nnSq: true, weapon: pick(['rifle', 'rifle', 'smg', 'shotgun']), hp: 260, max: 260 }); e.a = Math.atan2(NN.job.y - s.y, NN.job.x - s.x); if (!k) say(e, 'riotGo', true); }
  v.troop = 0; if (v.driver === 'ai') { v.driver = null; v.ai = null; v.throttle = 0; v.hb = true; v.role = 'parked'; } v.siren = false; toast('Bộ đội xuống xe, vào dẹp cùng anh!', 2.6);
}
function nnSquad(J, d) {
  let v = J.apc; if (!v || !v.troop) return; if (vehicles.indexOf(v) < 0 || v.dead) { J.apc = null; return; }
  if (dist2(v.x, v.y, J.x, J.y) < 260 * 260) { if (v.speed < 70 || J.met) nnUnload(v); return; }
  if (v !== P.car && !J.sent && d < 700) { J.sent = true; let s = roadSpot(J.x, J.y, 380, 760, 'van', true) || roadSpot(J.x, J.y, 380, 760, 'van', false);
    if (!s) { const L = LNODES.filter(n => dist2(n.x, n.y, J.x, J.y) > 340 * 340 && !anyVehicleNear(n.x, n.y, 60)).sort((a, b) => dist2(a.x, a.y, J.x, J.y) - dist2(b.x, b.y, J.x, J.y)), n = L[0]; if (!n) return; s = { x: n.x, y: n.y, a: Math.atan2(J.y - n.y, J.x - n.x) }; } const n = v.troop, k = vehicles.indexOf(v); if (NN.car === v) NN.car = null; removeVehicle(k); v = J.apc = armyCar(s.x, s.y, s.a, { driver: 'ai', role: 'convoy' }); v.ai = { kind: 'goto', T: { x: J.x, y: J.y, near: 130 }, via: [], aggr: 0.9, losT: 0, los: false, pathT: 0, cpts: null, k: 0, revT: 0, stuckT: 0 }; v.keep = true; v.siren = true; v.troop = n; v.army = true; toast('Xe chở quân đang tới chỗ anh', 2.6); }
}
function nnJobEnd() { const J = NN.job; NN.job = null; if (J && J.apc) { J.apc.troop = 0; if (J.apc.driver === 'ai') { J.apc.driver = null; J.apc.ai = null; J.apc.role = 'parked'; } if (J.apc !== NN.car) J.apc.keep = false; } for (const e of soldiers) if (e.nnSq) { e.nnSq = false; e.escort = false; e.kind = 'leaver'; e.state = 'leave'; e.thinkT = 0; } if (J && J.crew) for (const e of J.crew.members) e.post = null; if (J && G.waypoint && G.waypoint.x === J.x) G.waypoint = null; }
function nnJobTick(dt) {
  const J = NN.job; J.t += dt; if (G.over || P.downT > 0 && P.hp <= 0) { nnJobEnd(); toast('Nhiệm vụ thất bại', 3); return; } if (J.t > 900) { nnJobEnd(); toast('Hết giờ: băng kia đã đi mất', 3); return; }
  const x = P.car ? P.car.x : P.x, y = P.car ? P.car.y : P.y, d = dist(x, y, J.x, J.y);
  nnSquad(J, d);
  if (!J.crew) { if (d < 620) { J.crew = spawnCrew(J.x, J.y, J.def, 3 + Math.min(3, nnRank())); J.crew.hq = J; J.crew.moveT = 1e9; } return; }
  if (!GANG.crews.includes(J.crew) || !gangAlive(J.crew.members).length) {
    // cleared away before the player met them (too far from the camera): they come again, it is no win
    if (J.crew.members.some(e => e.state !== 'down' && (!e.gone || !J.met)) || (d > 1500 && !J.met)) { J.crew = null; return; }
    const m = 80000 * (nnRank() >= 5 ? 2 : 1); nnJobEnd(); G.money += m; sfxCash(); bigMsg('HOÀN THÀNH NHIỆM VỤ', 'Dân cảm ơn bộ đội · thưởng ' + fmtMoney(m), 'good', 4); nnGain(40, 'Dẹp băng quậy phá'); xpGain(60, 'nhiệm vụ quân đội'); save(); return;
  }
  if (d < 170 && !J.met) { J.met = true; gangProvoke(J.crew); }
}

/* ---------- every frame ---------- */
const nnBusy = () => NN.mar || NN.duty || NN.job && NN.job.crew;
function nnText() {
  if (NN.mar) return 'ĐI ĐỀU ' + Math.min(8, NN.mar.n + 1) + '/8 · ' + NN.mar.sum + ' ĐIỂM'; if (NN.duty) return NN.duty.spy ? 'BẮT KẺ ĐỘT NHẬP!' : 'GÁC ĐÊM · CHỐT ' + (NN.duty.k + 1) + '/' + NN.duty.way.length;
  return 'DẸP BĂNG · CÒN ' + gangAlive(NN.job.crew.members).length + ' TÊN';
}
function nnTick(dt) {
  // the days of the game: the clock went past midnight (meals and training count again)
  if (NN.ck !== null && G.clock < NN.ck - 600) G.day = (G.day || 0) + 1; NN.ck = G.clock;
  if (NN.uni && P.look !== NN.look) { if (G.ownLook === NN.look) G.ownLook = NN.keep; NN.uni = false; NN.look = NN.keep = null; }   // other clothes were put on (a gang's, the wardrobe's)
  const V = NN.V; for (const p of V.peds.slice()) if (p.job && p.job.gone) clGone(p);
  if (!V.live) V.full = false; else if (!V.full && !(V.coolT > 0)) { V.full = true; kmAdd(V, 'kmsell', -3294, 4945, -Math.PI / 2, { say: 'kqLinh', o: { cap: true, capCol: '#4b5a32' } }, Object.assign(SOLDIER_LOOK(), { who: 'Chỉ huy' })); }
  const M = NN.mar;
  if (M) { M.t += dt; if (M.cd > 0) M.cd -= dt; if (!kmFree() || !KQ.V.live || ARMY.hostile || M.t > 45 || (KQ.ph !== 'tap' && KQ.ph !== 'tap2')) { NN.mar = null; toast('Rời hàng'); } else { const s = nnSlot(), d = dist(P.x, P.y, s.x, s.y), k = d > 6 ? Math.min(1, 80 * dt / d) : 1; P.x += (s.x - P.x) * k; P.y += (s.y - P.y) * k; P.a = s.a; P.vx = Math.cos(s.a) * 21; P.vy = Math.sin(s.a) * 21; P.phase = KQ.s * 0.17; } }
  if (NN.duty) nnDuty(dt); if (NN.job) nnJobTick(dt);
  if (NN.car && (vehicles.indexOf(NN.car) < 0 || (NN.car !== P.car && dist(NN.car.x, NN.car.y, P.x, P.y) > 1500))) { NN.car.keep = false; NN.car = null; }
}
function drawNhapNgu() {
  const q = 0.75 + 0.25 * Math.sin(G.t * 6), R = (x, y, s, r, g, b, a) => qPush(QB.decA, x, 1.2, y, 0, s, s, ...atCell(AT.ring), r, g, b, a);
  if (inView(NN.at.x, NN.at.y, 60)) R(NN.at.x, NN.at.y, 26, 1, 0.85, 0.35, 0.4);
  if (NN.duty && !NN.duty.spy) { const w = NN.duty.way[NN.duty.k]; if (w) R(w[0], w[1], 34, 0.4, 1, 0.5, q); } if (NN.duty && NN.duty.spy) R(NN.duty.spy.x, NN.duty.spy.y, 26, 1, 0.3, 0.2, q);
}
function nnSaveData() { return { on: NN.on, p: NN.p, u: NN.uni, l: NN.luong, zd: NN.zd, zn: NN.zn }; }
function nnRestore(s) {
  const n = v => Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : 0; s = s && typeof s === 'object' ? s : {}; nnUndress(); NN.mar = NN.duty = NN.job = null; NN.once = {}; NN.carT = NN.menT = 0;
  NN.on = !!s.on; NN.p = NN.on ? Math.min(99999, n(s.p)) : 0; NN.luong = n(s.l); NN.zd = n(s.zd); NN.zn = n(s.zn); if (NN.on && s.u) nnDress();
}
