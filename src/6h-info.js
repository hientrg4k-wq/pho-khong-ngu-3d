/* =====================================================================
   THÔNG TIN GAME screen (setting, main characters, how to play, hidden modes)
   and the hidden modes themselves: secret codes typed into that screen.
   Hidden modes last until the page is reloaded; typing a toggle code again turns it off.
   ===================================================================== */
const CHEAT = { god: false, moon: false, night: false, ghost: false, endless: false };
const CHEATS = [
  { code: 'BATTU', name: 'Bất tử', text: 'Không mất máu, đạn hay zombie cũng không hạ được anh.', flag: 'god' },
  { code: 'NHAYCAO', name: 'Trọng lực mặt trăng', text: 'Nhảy cao như bay, rơi xuống chậm rãi.', flag: 'moon' },
  { code: 'VOHINH', name: 'Vô hình với cảnh sát', text: 'Gây chuyện gì cũng không bị truy nã.', flag: 'ghost' },
  { code: 'DEMDAI', name: 'Đêm dài', text: 'Đồng hồ dừng ở 23:30, phố luôn là ban đêm.', flag: 'night' },
  { code: 'TANTHE', name: 'Tận thế', text: 'Đêm Zombie không có đợt cuối: trụ được bao nhiêu đợt thì trụ.', flag: 'endless' },
  { code: 'KHOSUNG', name: 'Kho súng', text: 'Nhận đủ mọi súng và vũ khí lạnh, đầy đạn, kèm áo giáp.', run: cheatGuns },
  { code: 'SIEUXE', name: 'Siêu xe', text: 'Gọi một siêu xe tới ngay chỗ anh đứng.', run: cheatCar },
  { code: 'GIAUTO', name: 'Giàu to', text: 'Cộng ngay 1.000.000₫ vào ví.', run: () => { G.money += 1000000; return 'Ví vừa có thêm ' + fmtMoney(1000000); } },
];
const INFO = { from: null, tab: 'story' };
// codes that need the player in the street
function cheatGuns() {
  for (const k of GUNS) P.ammo[k] = Math.max(P.ammo[k] || 0, WEAP[k].pick * 4);
  for (const k of BLADES) P.ammo[k] = Infinity;
  for (const k of THROWN) P.ammo[k] = Math.max(P.ammo[k] || 0, WEAP[k].pick * 4);
  P.armor = 100; P.weapon = 'rifle';
  return 'Đã nhận đủ súng, đạn và áo giáp';
}
function cheatCar() {
  if (P.car) return 'Xuống xe rồi hãy gọi siêu xe';
  for (let k = vehicles.length - 1; k >= 0; k--) { const o = vehicles[k]; if (!o.mission && dist(o.x, o.y, P.x, P.y) < 50) removeVehicle(k); }
  const v = makeVehicle('sport', P.x, P.y, P.a, { role: 'player', color: pick(['#f4a300', '#d62839', '#1d3f73', '#e9e6de', '#202124']) });
  enterCar(v);
  return 'Siêu xe đã tới';
}
function cheatClock() { if (!ZG.on) G.clockLock = CHEAT.night ? 23.5 * 60 : null; }
function enterCheat(raw) {
  const code = String(raw || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').replace(/[^a-z0-9]/gi, '').toUpperCase();
  const c = CHEATS.find(x => x.code === code);
  if (!c) { sfxFail(); return 'Mã không đúng'; }
  let msg;
  if (c.flag) {
    CHEAT[c.flag] = !CHEAT[c.flag];
    if (c.flag === 'night') cheatClock();
    if (c.flag === 'ghost' && CHEAT.ghost && P.active) setStars(0);
    msg = 'Chế độ ẩn: ' + c.name + (CHEAT[c.flag] ? ' · BẬT' : ' · TẮT');
  } else {
    if (!P.active || G.state === 'title') { sfxFail(); return 'Vào game rồi hãy nhập mã này'; }
    msg = c.run();
  }
  sfxSuccess();
  return msg;
}
function cheatRender() {
  const box = document.getElementById('cheatList');
  box.textContent = '';
  for (const c of CHEATS) {
    const li = document.createElement('li'), b = document.createElement('b'), t = document.createElement('span'), code = document.createElement('button');
    li.classList.toggle('on', !!(c.flag && CHEAT[c.flag]));
    b.textContent = c.name; t.textContent = c.text;
    code.type = 'button'; code.className = 'code'; code.textContent = 'BẤM ĐỂ XEM MÃ';
    code.addEventListener('click', () => { code.textContent = 'MÃ: ' + c.code; code.classList.add('shown'); });
    li.append(b, t, document.createElement('br'), code);
    box.append(li);
  }
}
function infoTab(tab) {
  INFO.tab = tab;
  for (const b of document.querySelectorAll('#info .itab')) b.setAttribute('aria-selected', b.dataset.tab === tab ? 'true' : 'false');
  for (const p of document.querySelectorAll('#info .ipanel')) p.hidden = p.dataset.panel !== tab;
  if (tab === 'secret') cheatRender();
}
function openInfo(from) {
  INFO.from = from;
  if (from === 'pause') { showScreen('pause', false); G.state = 'info'; }
  fillKeys(); infoTab(INFO.tab);
  showScreen('info', true);
}
function closeInfo() {
  const el = document.getElementById('info');
  if (el.hidden) return;
  showScreen('info', false);
  if (INFO.from === 'pause' && G.state === 'info') { G.state = 'play'; openPause(); }
}
for (const b of document.querySelectorAll('#info .itab')) b.addEventListener('click', () => { sfxClick(); infoTab(b.dataset.tab); });
document.getElementById('infoBack').addEventListener('click', () => { sfxClick(); closeInfo(); });
document.getElementById('cheatForm').addEventListener('submit', e => {
  e.preventDefault();
  const inp = document.getElementById('cheatIn'), msg = enterCheat(inp.value);
  inp.value = ''; document.getElementById('cheatMsg').textContent = msg; cheatRender();
});
