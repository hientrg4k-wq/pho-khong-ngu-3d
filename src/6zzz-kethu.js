/* =====================================================================
   6zzz-kethu.js: KẺ THÙ NHỚ MẶT (người dùng chọn: "Đạt Lùn và vài tên có tên riêng nhớ từng lần đụng độ, thua thì
   quay lại mạnh hơn, mang sẹo, chửi đúng chuyện cũ, cuối cùng hạ hẳn hoặc thu phục làm đàn em").
   KT_WHO: bốn người, KT.m[id]: những gì người đó nhớ { s: 0 chưa gặp · 1 đang thù · 2 đàn em · 3 đã đuổi khỏi phố,
   w: số lần anh thắng, l: số lần anh gục, n: số lần gặp, how: lần trước kết thúc thế nào, rob: tiền đã cướp của anh }.
   KT.on: cuộc đụng độ đang diễn ra { id, e, crew, end }. Lần thứ ba là kèo hẹn: KT.duel { id, x, y, t }.
   Người có e.kt không gục hẳn: ktHit (gọi trong hurtAlly) cho họ ngã rồi chạy, hoặc quỳ xuống ở trận cuối.
   Bài test tắt bằng window.NO_MODAU (KT.off). Save key `kt`.
   ===================================================================== */
const KT_FEM = { shirt: '#5a1f3a', pants: '#1b1c22', skin: '#d8ab82', hair: '#15100e', hat: false, fem: true, rpn: 'sophia' };
const KT_WHO = {
  dat: { name: 'Đạt Lùn', job: 'đòi nợ thuê của bà Tám', def: TAM_DEF, look: DAT_LOOK, hp: 130, weap: ['fist', 'pipe', 'machete', 'pistol'], open: () => HT.md === 2 || HT.free },
  ti: { name: 'Tí Sún', job: 'trùm cướp vặt', look: { shirt: '#c9a227', pants: '#30343c', skin: '#c08d5e', hair: '#2a1a10', hat: false, fem: false, rpn: 'nathan' }, hp: 110, weap: ['pigknife', 'nunchaku', 'machete', 'sawed'], open: () => G.done >= 3,
    def: { name: 'Tí Sún', shirt: '#c9a227', cap: '#30343c', color: '#e0b52e', hp: 65, spd: 124, sizes: [2], weap: ['fist', 'bottle', 'pigknife'], look: () => ({ shirt: pick(['#8a7430', '#4a4f58', '#6b5a2a']), pants: '#30343c', skin: pick(['#c08d5e', '#d8ab82']), hair: '#1c1410', hat: false, fem: false }) } },
  lieu: { name: 'Liễu Lam', job: 'chị đại chợ đêm', look: KT_FEM, hp: 150, weap: ['machete', 'sword', 'sword', 'smg'], open: () => (HT.c.gang || 0) >= 6 || G.done >= 9,
    def: { name: 'chợ đêm', shirt: '#5a1f3a', cap: '#2a1220', color: '#d0579a', hp: 80, spd: 122, sizes: [3], weap: ['fist', 'pan', 'machete'], look: () => ({ shirt: pick(['#5a1f3a', '#3a1a2c', '#22242b']), pants: '#1b1c22', skin: pick(['#d8ab82', '#c99466']), hair: '#15100e', hat: false, fem: Math.random() < 0.4 }) } },
  bay: { name: 'Bảy Búa', job: 'đầu nậu bến cảng', look: { shirt: '#28507a', pants: '#3a3226', skin: '#a8713f', hair: '#201a16', hat: false, fem: false, rpn: 'eric' }, hp: 230, weap: ['hammer', 'axe', 'axe', 'shotgun'], open: () => SKL.lv >= 6,
    def: { name: 'bến cảng', shirt: '#28507a', cap: '#3a3226', color: '#4f9be0', hp: 100, spd: 114, sizes: [3], weap: ['fist', 'pipe', 'dieucay'], look: () => ({ shirt: pick(['#28507a', '#3d4a56', '#5b6a74']), pants: '#3a3226', skin: pick(['#a8713f', '#b98255']), hair: '#201a16', hat: false, fem: false }) } },
};
// what they say: dau first meeting; the rest by how the last clash ended; chay running off; hen the last challenge;
// xin on their knees; theo joining; bien leaving for good
const KT_L = {
  dat: {
    dau: 'Có tiền mà không trả hả? Bà Tám nhờ tụi tao tới lấy!',
    dam: 'Răng tao còn đau vì cú đấm hôm nọ đấy. Hôm nay tao trả đủ cả lãi!', sung: 'Lần trước mày chơi súng. Vết đạn còn ngứa đây này, thằng hèn!', dao: 'Mày chém tao một nhát, tao khâu mười hai mũi. Hôm nay tính sổ!',
    xe: 'Lái xe tông người ta rồi chạy à? Tao nhớ biển số xe mày rồi nhé!', dan: 'Lần trước mày núp sau lưng đàn em. Hôm nay ra đây tay đôi!', thua: 'Hôm nọ mày nằm bẹp như con gián. Lại đây tao đạp thêm phát nữa!', tron: 'Chạy nhanh lắm mà? Hôm nay tao đi giày mới rồi!',
    chay: 'Mày cứ nhớ mặt tao đấy! Tao chưa xong với mày đâu!', hen: 'Tao với mày giải quyết một lần cho dứt điểm. Có gan thì ra chỗ tao hẹn!',
    xin: 'Thôi, tao chịu. Ba lần rồi, đánh không lại thì nhận. Mày muốn sao cũng được.', theo: 'Từ nay đại ca bảo đòi ai em đòi người đó. Trừ bà Tám, em sợ bà lắm.', bien: 'Tao về quê nuôi vịt. Phố này trả cho mày đấy!' },
  ti: {
    dau: 'Ví, điện thoại, giày. Để hết xuống đây rồi cút!',
    dam: 'Mày đấm rụng luôn cái răng cửa còn lại của tao! Đền răng đây!', sung: 'Cướp vặt thôi mà mày xách súng ra bắn? Đồ vô văn hóa!', dao: 'Vết sẹo này mẹ tao hỏi suốt. Tao bảo là mèo cào, nhục lắm!',
    xe: 'Tông tao văng ba mét mà không thèm xuống xin lỗi à?', dan: 'Có đàn em đông thì giỏi lắm! Tao cũng rủ hội đây này!', thua: 'Hôm nọ móc ví mày được có mấy đồng. Hôm nay mang nhiều hơn chưa?', tron: 'Ê, con thỏ! Hôm nọ chạy rớt cả dép, quay lại lấy không?',
    chay: 'Tao đau bụng nên tha cho mày đấy!', hen: 'Đêm nay tao với mày một trận cuối. Ai thua thì gọi người kia bằng cụ!',
    xin: 'Cụ ơi con lạy cụ! Con hết răng để gãy rồi!', theo: 'Đi theo cụ, con hứa chỉ cướp của kẻ cướp thôi ạ!', bien: 'Con đi bán kẹo kéo đây, từ nay con làm người tử tế!' },
  lieu: {
    dau: 'Thằng em tao nằm viện là vì mày. Hôm nay chị tới hỏi thăm!',
    dam: 'Đánh cả phụ nữ cơ đấy! Giỏi! Hôm nay chị cho mày biết tay!', sung: 'Mày bắn xuyên cái áo năm trăm nghìn của chị. Mày đền nổi không?', dao: 'Mày rạch tay chị một đường. Chị sẽ rạch lại cho cân!',
    xe: 'Chị đang đi giày cao gót mà mày lao xe vào! Đồ mất dạy!', dan: 'Lần trước mày cho đàn em xông vào hội đồng chị. Hèn vừa thôi!', thua: 'Tỉnh rồi à cưng? Hôm nọ nằm ngủ giữa đường trông ngoan lắm!', tron: 'Lại định bỏ chạy như hôm trước à? Chị chặn hết ngõ rồi!',
    chay: 'Chị nhớ mặt mày rồi. Đêm ngủ nhớ khóa cửa!', hen: 'Không lằng nhằng nữa. Ra đây, một trận cuối, chị đợi!',
    xin: 'Được. Cả phố này chỉ có mày làm chị phục.', theo: 'Từ nay chị đứng về phía mày. Đứa nào đụng vào mày là đụng vào chị!', bien: 'Chị đóng sạp, đi nơi khác buôn bán. Coi như mày thắng.' },
  bay: {
    dau: 'Cả bến cảng này nghe tên Bảy Búa là tránh đường. Còn mày thì sao?',
    dam: 'Tay không mà hạ được tao, lần trước là tao say. Hôm nay tao tỉnh!', sung: 'Đạn của mày còn nằm trong vai tao. Trời lạnh là nó nhức, tao lại nhớ mày!', dao: 'Tao vác búa ba mươi năm, chưa ai chém được tao. Trừ mày. Đứng im đó!',
    xe: 'Xe tải còn không làm gì được tao, mày tưởng cái xe cỏ của mày là gì?', dan: 'Dắt cả lũ đánh một ông già. Hôm nay tao cũng dắt cả lũ!', thua: 'Tao tưởng mày chết rồi. Còn đứng được thì tao đóng đinh tiếp!', tron: 'Bến cảng không có chỗ cho thằng bỏ chạy. Lần này đừng hòng!',
    chay: 'Búa tao chưa nguội đâu. Tao sẽ quay lại!', hen: 'Tao già rồi, không rảnh đánh lắt nhắt. Ra đây, một trận cho xong!',
    xin: 'Ba mươi năm rồi, giờ mới có người bắt tao quỳ. Khá lắm, con trai.', theo: 'Cây búa này từ nay nghe lời mày. Chỉ đâu tao gõ đó!', bien: 'Tao về đi biển với thằng con. Bến cảng này giao lại cho mày.' },
};
const KT_HOW = { dam: 'anh đấm gục', sung: 'anh bắn trúng', dao: 'anh chém trúng', xe: 'anh lái xe tông', dan: 'bị đàn em của anh đánh', thua: 'hạ gục được anh', tron: 'để anh chạy thoát' };
const KT = { off: !!window.NO_MODAU, m: {}, t: 240, on: null, duel: null, chk: 0, last: '', wins: 0 };
const ktNew = () => ({ s: 0, w: 0, l: 0, n: 0, how: '', rob: 0 });
for (const id in KT_WHO) KT.m[id] = ktNew();
const ktPow = K => Math.min(3, K.w + (K.l > 1 ? 1 : 0));

/* ---------- the look: a plaster, then a bandage round the head, then an eye patch ---------- */
function ktFit(mi, name) {
  const key = name + '_' + mi; if (PM[key]) return PM[key];
  const [ey, ny, zc] = PK_HD[RPD.m[mi].name] || PK_HD.eric, skin = PK_SK[mi] || (PK_SK[mi] = headSkin(mi, /tuan|lan/.test(RPD.m[mi].name) ? 40 : 200)), q = new Geo();
  const at = (az, y, off) => { let el = 0, p; for (let k = 0; k < 5; k++) { p = skin(az, el, off); el = clamp(el + (y - p[1]) * 0.8, -1.5, 1.5); } return p; };
  if (name === 'ktDan') {
    const s = (a0, a1, y0, y1, off, c) => pkSheet(q, 8, 4, (u, v) => at(a0 + (a1 - a0) * u, y0 + (y1 - y0) * v + (u - 0.5) * 0.12, off), c);
    s(0.42, 1.0, ny - 0.08, ny + 0.1, 0.035, [0.9, 0.78, 0.62]); s(0.6, 0.82, ny - 0.07, ny + 0.09, 0.05, [0.97, 0.93, 0.86]);
  } else if (name === 'ktBang') {
    for (const [d, w, tilt] of [[0.3, 0.2, 0.05], [0.42, 0.17, -0.06]]) pkSheet(q, 44, 3, (u, v) => { const az = u * TAU - Math.PI; return at(az, ey + d + w * v + tilt * Math.sin(az), 0.035 + 0.012 * Math.sin(v * Math.PI)); }, [0.95, 0.94, 0.9]);
    pkSheet(q, 6, 4, (u, v) => at(-0.75 + 0.32 * u, ey + 0.34 + 0.2 * v, 0.06), [0.62, 0.2, 0.17]);
  } else {
    const a = 0.4 + zc * 0.5;
    pkSheet(q, 12, 8, (u, v) => { const t = u * 2 - 1, w = v * 2 - 1, r = Math.max(0, 1 - 0.28 * t * t); return at(a + t * 0.21, ey - 0.02 + w * 0.17 * r, 0.1 + 0.03 * (1 - t * t) * (1 - w * w)); }, [0.05, 0.05, 0.06]);
    const n = 26; for (let i = 0; i < n; i++) { const f = j => { const az = a + j / n * TAU; return at(az, ey + 0.24 - 0.2 * Math.cos(az - a), 0.075); }; sBeam(q, f(i), f(i + 1), 0.03, [0.05, 0.05, 0.06]); }
  }
  return (PM[key] = glInst(q, 12));
}
function ktDraw(look, mi, hp) {   // from rpPerson: look.kt = how many times this one was beaten
  hp(ktFit(mi, 'ktDan'), RP_WHITE, 1); if (look.kt > 1) hp(ktFit(mi, 'ktBang'), RP_WHITE, 1); if (look.kt > 2) hp(ktFit(mi, 'ktMat'), RP_WHITE, 1);
}
const ktLook = id => Object.assign({}, KT_WHO[id].look, { pk: { h: [], b: null, n: null }, kt: KT.m[id].w });

/* ---------- a clash ---------- */
// the first of the crew becomes that person, as strong as the number of defeats says
function ktLead(crew, id) {
  const W = KT_WHO[id], K = KT.m[id], e = crew.members[0], p = ktPow(K);
  e.name = W.name; e.look = ktLook(id); e.kt = id; e.noCap = true; e.hp = e.max = Math.round((W.hp + HT.ch * 15) * (1 + p * 0.45)); e.spd = (W.def.spd || 118) * (1 + p * 0.04); e.yields = false; allyGive(e, W.weap[p]); e.inf = true;
  K.s = 1; K.n++; KT.on = { id, e, crew, t: 0, far: 0, end: false }; KT.last = id; return e;
}
const ktLine = id => { const K = KT.m[id]; return KT_L[id][K.how && K.n > 0 ? K.how : 'dau']; };
function ktCome(id, x, y) {
  const W = KT_WHO[id], K = KT.m[id], line = ktLine(id), n = Math.min(5, 2 + ktPow(K)), crew = spawnCrew(x, y, W.def, n);
  Object.assign(crew, { moveT: 1e9, home: null, called: true }); for (const e of crew.members) { e.hp = e.max = (W.def.hp || 80) + HT.ch * 14; if (ktPow(K) < 2 && !WEAP[e.weapon].melee) e.weapon = 'fist'; }
  const first = !K.n; ktLead(crew, id); gangProvoke(crew); storySay(W.name, line, 0); sfxFail();
  mdTitle(W.name.toUpperCase(), first ? W.job : 'Lần đụng độ thứ ' + K.n + ' · lần trước ' + KT_HOW[K.how], 4); return KT.on;
}
// called from hurtAlly: true when the blow is taken here
function ktHit(e, dmg, dx, dy) {
  if (e.ktOut) return true;
  if (e.hp - dmg / NPC_TOUGH > 0) return false;
  const by = e.ktBy && G.t - e.ktBy[1] < 0.5 ? e.ktBy[0] : P.car && dist(P.x, P.y, e.x, e.y) < 90 ? 'xe' : 'dam';
  e.ktOut = true; e.hp = 1; e.knockT = 1.5; e.vx = dx * 130; e.vy = dy * 130; releaseCover(e); bleed(e.x, e.y, dx, dy, 5); voxHurt(e, 'down'); ktWin(e, by); return true;
}
function ktWin(e, by) {
  const O = KT.on, K = KT.m[e.kt], W = KT_WHO[e.kt], last = K.w >= 2; K.w++; K.how = by; KT.wins++;
  const back = K.rob, cash = 40000 + 30000 * K.w; K.rob = 0; G.money += cash + back; sfxCash(); floatText(P.x, P.y - 24, '+' + fmtMoney(cash + back)); xpGain(20 + 15 * K.w);
  if (O) for (const q of O.crew.members) if (q !== e && !gangBeaten(q)) { q.state = 'run'; q.tgt = null; }
  e.tgt = null; if (O) O.crew.hate = 0;
  if (last) { e.state = 'surrender'; e.frisked = true; e.surrT = -1e9; if (O) O.end = true; toast(W.name + ' hết đường chạy rồi. Lại gần nói chuyện đi!', 5); }
  else {
    e.state = 'run'; storySay(W.name, KT_L[e.kt].chay, 0); bigMsg(W.name.toUpperCase() + ' BỎ CHẠY', '+' + fmtMoney(cash) + (back ? ' · lấy lại ' + fmtMoney(back) + ' bị cướp' : '') + ' · sẽ còn quay lại, mạnh hơn', 'good', 3.4);
    KT.on = null; KT.t = rr(420, 640);
  }
  save();
}
// the player went down in the middle of it
function ktLost() {
  const O = KT.on; if (!O) return; KT.on = null; if (O.end) return; const K = KT.m[O.id], n = Math.min(300000, Math.round(G.money * 0.12 / 1000) * 1000);
  K.l++; K.how = 'thua'; if (n > 0) { G.money -= n; K.rob += n; toast(KT_WHO[O.id].name + ' lục ví anh lấy mất ' + fmtMoney(n) + '. Hạ được thì lấy lại hết!', 6); }
  KT.t = rr(360, 560); for (const q of O.crew.members) if (!gangBeaten(q)) q.gone = true;
}
function ktEnd(e) {
  const id = e.kt, W = KT_WHO[id], K = KT.m[id], L = KT_L[id], full = mates.length >= MATE_MAX; storySay(W.name, L.xin, 0);
  storyChoice(W.name.toUpperCase() + ' QUỲ XUỐNG', 'Đụng độ ' + K.n + ' lần, anh thắng ' + K.w + (K.l ? ', gục ' + K.l : '') + '. Số phận của ' + W.name + ' do anh định.', ['Thu phục, nhận làm đàn em' + (full ? ' (đội đang đủ người, gọi sau)' : ''), 'Đuổi khỏi phố, thưởng 400.000₫'], i => {
    KT.on = null; KT.duel = null; KT.t = rr(400, 600); e.ktOut = true;
    if (i === 0) {
      K.s = 2; storySay(W.name, L.theo, 0); if (!full) { ktJoin(id, e.x, e.y); e.gone = true; } else e.state = 'run';
      bigMsg('THU PHỤC ' + W.name.toUpperCase(), full ? 'Gọi về trong màn HÀNH TRÌNH khi đội còn chỗ' : 'Từ kẻ thù thành đàn em của anh', 'good', 4);
    } else { K.s = 3; storySay(W.name, L.bien, 0); e.state = 'run'; G.money += 400000; floatText(P.x, P.y - 24, '+' + fmtMoney(400000)); bigMsg(W.name.toUpperCase() + ' RỜI KHỎI PHỐ', 'Không còn quay lại nữa · +' + fmtMoney(400000), 'good', 4); }
    xpGain(120, 'dứt điểm ' + W.name); sfxSuccess(); save();
  });
}
function ktJoin(id, x, y) {
  const W = KT_WHO[id], m = makeAlly('mate', x, y, ktLook(id), { name: W.name, trait: 'xathu', spd: 134, hp: 190, max: 190 }); allyGive(m, W.weap[3]); m.slot = mates.length; mates.push(m); return m;
}
// one of them already on the player's side and not in the team: called from the journey screen
function ktCall(id) {
  const W = KT_WHO[id]; if (KT.m[id].s !== 2 || mates.some(m => m.name === W.name)) return false;
  if (mates.length >= MATE_MAX) { toast('Đội đã đủ ' + MATE_MAX + ' người', 3); return false; }
  const s = freeSpotNear(P.x, P.y, 30, 90, false) || P; ktJoin(id, s.x, s.y); toast(W.name + ' đã tới', 3); save(); return true;
}

/* ---------- when they come ---------- */
const ktFree = () => P.active && !P.car && !G.over && G.state === 'play' && !G.mission && !G.stars && !HORDE.on && !BRAWL.on && !ZG.on && !CUT.on && !MGM.on && !HOMES.inside && !LEO.on && !TC.on && !DP.on && !NN.uni && !HT.crew && !HT.next && !CLP.sit && !AER.fly && !BC.rev;
// who comes next: the ones with a score to settle first, new faces now and then
function ktNext() {
  const L = Object.keys(KT_WHO).filter(id => { const K = KT.m[id]; return K.s < 2 && (K.n > 0 || KT_WHO[id].open()); }); if (!L.length) return null;
  const old = L.filter(id => KT.m[id].how && id !== KT.last), fresh = L.filter(id => !KT.m[id].how);
  return fresh.length && (!old.length || Math.random() < 0.4) ? fresh[0] : old.length ? old.sort((a, b) => KT.m[b].w - KT.m[a].w)[0] : L[0];
}
function ktHen(id) {
  let s = null; for (let k = 0; k < 30 && !s; k++) { const p = randomSidewalkPoint(500, 1200, P.x, P.y, DEST_TYPES); if (p && !solidAt(p.x, p.y) && !GANG_HQ.some(H => dist(H.x, H.y, p.x, p.y) < 380)) s = p; } if (!s) return false;
  KT.duel = { id, x: s.x, y: s.y, t: 1200 }; storySay(KT_WHO[id].name, KT_L[id].hen, 0); toast('📱 ' + KT_WHO[id].name + ' hẹn anh trận cuối. Chỗ hẹn có dấu 💢 trên bản đồ, đi lúc nào cũng được.', 7); if (!G.waypoint) { G.waypoint = { x: s.x, y: s.y, t: 'Trận cuối với ' + KT_WHO[id].name }; G.gps = null; } save(); return true;
}
function ktTick(dt) {
  if (KT.off || (KT.chk -= dt) > 0) return; KT.chk = 0.25; dt = 0.25; const O = KT.on;
  if (O) {
    if (G.over === 'wasted') { ktLost(); return; }
    const e = O.e; O.t += dt; if (e.gone || !gangers.includes(e)) { if (!O.end && dist(e.x, e.y, P.x, P.y) > 400) KT.m[O.id].how = 'tron'; KT.on = null; KT.t = rr(300, 480); return; }
    if (O.end) {
      if (e.state !== 'surrender') { KT.on = null; KT.m[O.id].w = 2; KT.t = rr(240, 400); return; }
      if (dist(e.x, e.y, P.x, P.y) < 42 && G.state === 'play' && !G.over && !CUT.on) { if (P.car) hintFlash('XUỐNG XE NÓI CHUYỆN VỚI ' + KT_WHO[O.id].name.toUpperCase()); else if (!(e.knockT > 0)) ktEnd(e); }
      return;
    }
    const d = dist(e.x, e.y, P.x, P.y); if (O.crew.hate < 20 && d < 700) O.crew.hate = 45;   // they do not lose interest
    O.far = d > 700 ? O.far + dt : 0;
    if (O.far > 6 || d > 1200) { const K = KT.m[O.id]; K.how = 'tron'; KT.on = null; KT.t = rr(300, 480); for (const q of O.crew.members) q.gone = true; toast('Anh đã cắt đuôi ' + KT_WHO[O.id].name + '. Chuyện này chưa xong đâu.', 4); save(); }
    return;
  }
  const D = KT.duel;
  if (D) {
    if (dist(D.x, D.y, P.x, P.y) < 300 && !G.mission && !G.over && !G.stars && !CUT.on && !ZG.on && !HORDE.on && !BRAWL.on) { if (G.waypoint && G.waypoint.x === D.x) G.waypoint = null; KT.duel = null; ktCome(D.id, D.x, D.y); }
    else if (ktFree() && (D.t -= dt) <= 0) { KT.duel = null; const K = KT.m[D.id]; K.how = 'tron'; ktAmbush(D.id); }
    return;
  }
  if (!ktFree() || (KT.t -= dt) > 0) return;
  const id = ktNext(); if (!id) { KT.t = 60; return; }
  if (KT.m[id].w >= 2) { if (!ktHen(id)) KT.t = 30; } else ktAmbush(id);
}
function ktAmbush(id) { const s = gangSpot(P.x, P.y, 130, 230, true); if (!s) { KT.t = 10; return false; } ktCome(id, s.x, s.y); return true; }

/* ---------- on the screen ---------- */
// the name and the health of the one leading, over the head
function ktTag() {
  const O = KT.on; if (!O || !inView(O.e.x, O.e.y, 30)) return; const e = O.e, p = project(e.x, 30, e.y, _pp); if (!p || p.w > 1200) return;
  tagPill('💢 ' + e.name.toUpperCase(), p.x, p.y - 30, KT_WHO[O.id].def.color, false); if (e.ktOut) return;
  const w = 48, c = octx; c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(p.x - w / 2, p.y - 19, w, 5); c.fillStyle = KT_WHO[O.id].def.color; c.fillRect(p.x - w / 2, p.y - 19, w * clamp(e.hp / e.max, 0, 1), 5);
}
function ktMap(c, pos, S0, u, mini, mapHit) {
  const D = KT.duel || (KT.on && !KT.on.e.ktOut ? { id: KT.on.id, x: KT.on.e.x, y: KT.on.e.y } : null); if (!D) return; let [x, y] = pos(D.x, D.y); if (mini) { x = clamp(x, 10 * u, S0 - 10 * u); y = clamp(y, 10 * u, S0 - 10 * u); }
  trIcon(c, x, y, mini ? 0.7 * u : u, '💢', 'rgba(150,26,40,0.96)'); if (mapHit) mapHit(x, y, 13 * u, KT.duel ? 'Trận cuối với ' + KT_WHO[D.id].name : KT_WHO[D.id].name);
}
// the list at the end of the journey screen
function ktRender(L) {
  const ids = Object.keys(KT_WHO).filter(id => KT.m[id].n > 0); if (KT.off && !ids.length) return;
  const d = document.createElement('div'); d.className = 'htC'; d.id = 'ktList'; const h = document.createElement('h3'); h.textContent = '💢 KẺ THÙ NHỚ MẶT'; d.append(h);
  if (!ids.length) { const p = document.createElement('p'); p.className = 'htG'; p.textContent = 'Chưa có ai. Đánh nhau ngoài phố thì sẽ có người nhớ mặt anh.'; d.append(p); }
  for (const id of ids) {
    const K = KT.m[id], W = KT_WHO[id], r = document.createElement('div'); r.className = 'dlR' + (K.s > 1 ? ' ok' : '');
    r.innerHTML = '<div class="dlT"><b></b><em></em></div><div class="dlW"></div><div class="dlB"><i></i></div>'; r.children[0].children[0].textContent = W.name + ' · ' + W.job;
    r.children[0].children[1].textContent = K.s === 2 ? 'ĐÀN EM' : K.s === 3 ? 'ĐÃ RỜI PHỐ' : 'ANH THẮNG ' + K.w + ' · GỤC ' + K.l;
    r.children[1].textContent = K.s === 2 ? 'Từng đánh nhau ' + K.n + ' lần, giờ theo anh' : K.s === 3 ? 'Không còn quay lại' : (K.how ? 'Còn nhớ lần trước ' + KT_HOW[K.how] : 'Mới gặp lần đầu') + (K.rob ? ' · đang giữ ' + fmtMoney(K.rob) + ' của anh' : '') + (K.w >= 2 ? ' · chỉ còn trận cuối' : '');
    r.children[2].firstChild.style.transform = 'scaleX(' + Math.min(1, K.w / 3).toFixed(3) + ')';
    const add = (t, f) => { const b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = t; b.addEventListener('click', () => { sfxClick(); f(); }); r.append(b); };
    if (KT.duel && KT.duel.id === id) add('CHỈ ĐƯỜNG TỚI CHỖ HẸN', () => { G.waypoint = { x: KT.duel.x, y: KT.duel.y, t: 'Trận cuối với ' + W.name }; G.gps = null; closeHt(true); });
    if (K.s === 2 && !mates.some(m => m.name === W.name)) add('GỌI VỀ ĐỘI', () => { closeHt(true); ktCall(id); });
    d.append(r);
  }
  L.append(d);
}

/* ---------- save ---------- */
function ktSaveData() { const D = KT.duel; return { m: KT.m, t: Math.round(KT.t), d: D ? { id: D.id, x: Math.round(D.x), y: Math.round(D.y) } : null }; }
function ktRestore(d) {
  const o = d && typeof d === 'object' ? d : {}, M = o.m && typeof o.m === 'object' ? o.m : {}, num = (v, b) => clamp(Math.round(+v || 0), 0, b);
  for (const id in KT_WHO) { const q = M[id] || {}, how = typeof q.how === 'string' && KT_HOW[q.how] ? q.how : ''; KT.m[id] = { s: num(q.s, 3), w: num(q.w, 3), l: num(q.l, 999), n: num(q.n, 999), how, rob: num(q.rob, 1e8) }; if (KT.m[id].s < 2) KT.m[id].w = Math.min(2, KT.m[id].w); }
  KT.on = null; KT.last = ''; KT.t = o.t > 0 && o.t < 3600 ? +o.t : 240; const D = o.d; KT.duel = D && KT_WHO[D.id] && Number.isFinite(D.x) && Number.isFinite(D.y) && KT.m[D.id].s < 2 ? { id: D.id, x: D.x, y: D.y, t: 1200 } : null;
}
// lines that are not written as storySay('Ai', 'Câu'): for tools/voice-lines.js
const voxExtra = () => Object.keys(KT_L).flatMap(id => Object.values(KT_L[id]).map(t => [KT_WHO[id].name, t]));
