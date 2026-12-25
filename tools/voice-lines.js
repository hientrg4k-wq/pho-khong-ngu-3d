// Gom mọi câu thoại của NPC và cốt truyện, chia vai (câu nào cho những giọng nào đọc), ghi ra tools/voice-lines.json.
// Chạy: npm run build && node tools/voice-lines.js   (rồi tools/make-voices.py)
const fs = require('fs'), path = require('path');
const { openGame } = require('../test/lib');
const SRC = path.join(__dirname, '..', 'src');
/* Các giọng (khớp VOX_T trong src/6ze-voice.js và GIONG trong tools/make-voices.py):
   M nam thanh niên · N nam đứng tuổi · O ông cụ · F nữ trẻ · D cô, chị đứng tuổi · B bà cụ · K trẻ con
   G, A dân anh chị · C công an, bộ đội · Y, X Trẻ Trâu · H hú · T loa phường · U nhà sư · P người chơi kêu đau
   S:<tên> nhân vật cốt truyện */
const PHO = 'MNFDOB', DOI = 'MNFD';
const CAST = [
  [/^(troi|chat)|^(scared|angry|surprised|sad|hit|hands|phone|hello|rain|horn)$/, PHO], [/^car/, DOI],
  [/^cl(Dzo|Drink)$/, 'MNF'], [/^cl(Waiter|NoRoom|Greet)$/, 'FM'], [/^clVendor$/, 'DN'], [/^clShop$/, 'FMD'], [/^clBounce$/, 'ND'], [/^cl(Dj|Party|Yield)$/, 'MF'],
  [/^clCafe$/, 'NDMF'], [/^clSitHi$/, 'NFM'], [/^clThanks$/, 'DNF'], [/^hm(Hi|Water|Bye|Out)$/, 'NDOB'], [/^hm/, 'NDF'], [/^kc/, 'FM'],
  [/^st\w+(Hi|Sell)$/, 'DNF'], [/^st\w+(Ask|Talk)$/, 'FMDN'], [/^bhKid$/, 'K'], [/^bh/, 'FM'], [/^mkPorter$/, 'NM'], [/^mkSide$/, 'DBN'], [/^mkEat$/, 'FM'], [/^mkCook$/, 'DN'],
  [/^pvLoa$/, 'T'], [/^pvTra$/, 'DN'], [/^nvRong$/, 'BD'], [/^nvCo$/, 'ON'], [/^nvCau$/, 'MF'], [/^nvXeom$/, 'NM'], [/^nvMi$/, 'DN'], [/^nvThanks$/, 'DNB'],
  [/^tetWish$/, PHO], [/^tet(Lixi|No)$/, 'ONBD'], [/^tetHoa$/, 'DN'], [/^tetLan$/, 'MF'],
  [/^kmMonk$/, 'U'], [/^kmPray$/, 'DFNB'], [/^kmPilg$/, 'DFN'], [/^kmHoa$/, 'DF'], [/^kmRich$/, 'DN'], [/^kmGuard$/, 'NM'], [/^km/, 'FM'], [/^kqLenh$/, 'C'], [/^kq/, 'MC'],
  [/^(cop|riot)|^(soldier|guard)$/, 'CNF'], [/^(fight|melee|retreat|clear|down|up|car|hold|follow|heal|pickGun|arm$)/, 'MNFDCGA'], [/^bk|_tt$/, 'YX'], [/^(gang|brawl|hq)/, 'GAD'],   // the talk of the gangs
];
const GAT = /^(gang(You|War|Bump|Run|Cop|Z|Warn|Boss)|brawl|fight|melee|retreat|cop|riot|down$|bk(Rival|Hit|Stole|Defend|Flee)|scared|angry|hit$|carangry|car(jack|shot)|cl(Bounce)$|kq)/;   // quát, chửi, kêu cứu: đọc gắt
const castOf = k => (CAST.find(c => c[0].test(k)) || [0, DOI])[1];
(async () => {
  const g = await openGame({});
  const d = await g.page.evaluate(() => ({ SAY, PSAY, CSGT: CSGT_SAY, XT: voxExtra(), HOWL: VOX_HOWL, PAIN: VOX_PAIN }));
  await g.browser.close();
  const out = new Map(), add = (grp, t, o) => { t = String(t).trim(); const k = grp + '|' + t; if (t) out.set(k, Object.assign(out.get(k) || { g: grp, t }, o)); }, all = (cast, t, o) => { for (const c of cast) add(c, t, o); };
  // ngoài chợ: người mua nói câu chẵn, người bán nói câu lẻ
  const mk = new Map(); for (const [k, L] of Object.entries(d.PSAY)) if (k === 'mkTalk') L.forEach(t => mk.set(t, 'DN'));
  for (const L of [SAYS.MK_HAGGLE, SAYS.MK_GOSSIP, SAYS.MK_MEET].flat()) L.forEach((t, i) => mk.set(t, i % 2 ? 'DN' : 'FM'));
  for (const S of [d.SAY, d.PSAY]) for (const [k, L] of Object.entries(S)) for (const t of L) all(k === 'mkTalk' ? mk.get(t) : castOf(k), t, GAT.test(k) ? { gat: 1 } : null);
  for (const t of [...d.CSGT, 'Này! Dừng lại!']) all('CNF', t, { gat: 1 });
  for (const t of d.HOWL) add('H', t, { howl: 1 });
  for (const L of Object.values(d.PAIN)) for (const t of L) all('MNFDOBGACYXP', t, { pain: 1 });   // kêu đau: gắt, vút lên
  // câu viết thẳng trong code: cướp xe, xe ôm, đồng đội, lính
  for (const t of ['Ối! Xe của tôi!', 'Đừng mà!', 'Cướp! Cướp!']) all(DOI, t, { gat: 1 });
  for (const t of ['Ngồi yên, em chở đại ca tới!', 'Đại ca muốn đi đâu? Chỉ trên bản đồ nhé', 'Tới nơi rồi đại ca!', 'Em đỗ đây chờ đại ca nhé']) all('GAMN', t);
  for (const [f, text] of SAYS.src) for (const m of text.matchAll(/\b(say|heiSay|pedSay)\((?:[^,()']|\([^()]*\))+,\s*'((?:[^'\\]|\\.)*)'\s*[,)]/g)) if (/[ !?.]/.test(m[2])) all(m[1] === 'say' ? (/6c-gangs/.test(f) ? 'GA' : /Hết đạn/.test(m[2]) ? 'MNFDC' : 'CM') : m[1] === 'pedSay' ? 'MNF' : DOI, m[2].replace(/\\'/g, "'"));
  // cốt truyện: storySay('Ai', 'Câu') và storySay('Ai', pick([...]))
  const strs = s => [...s.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\'/g, "'"));
  for (const [, text] of SAYS.src) for (const m of text.replace(/^\s*(\/\/|\*).*$/gm, '').matchAll(/storySay\('([^']+)',\s*('(?:[^'\\]|\\.)*'|pick\(\[[^\]]*\]\))/g)) for (const t of strs(m[2])) add('S:' + m[1], t);
  for (const k of [...out.keys()]) if (/\($/.test(k)) out.delete(k);   // câu ghép tên phím trong ngoặc: đọc bỏ phần ngoặc (voxStory)
  for (const [w, t] of [['Chú Sáu', 'Lấy ván chặn mấy lối vào. Tụi nó sắp tới!'], ['Bé Na', 'Con to quá! Đừng đâm thẳng!'], ['Bé Na', 'Zombie trên đường kìa! Lách đi!'], ['Bé Na', 'Siêu xe của em đó. Anh lái, em ngồi bắn!'],
    ['Chú Sáu', 'Lấy siêu xe mà đi, nhanh vào nhanh ra.'], ['Bác sĩ Hùng', 'Cả đàn ở phía trước! Đừng dừng xe!'], ['Bác sĩ Hùng', 'Thêm một đàn nữa! Tông qua đi Minh!'], ['Long Sẹo', 'Hắc Long không sợ chết. Cho tụi tao đao, tụi tao mở đường máu cho mày.'],
    ['Tư Rắn', 'Rắn Lục bắn từ xa, không ai lại gần xe mày được. Nhưng tao lấy phần hơn.'], ['Ba Hổ', 'Hổ Vàng đông nhất phố. Tụi tao đi đâu, cả phố đi theo.'],
    ...['Hắc Long', 'Rắn Lục', 'Hổ Vàng'].flatMap(b => [['Minh', 'Chọn ' + b + '. Về gara thôi.'], ['Chú Sáu (bộ đàm)', 'Minh! Băng ' + b + ' biết chuyện rồi, đang kéo tới gara!']])]) add('S:' + w, t);
  for (const [who, t] of d.XT) add('S:' + who, t);   // the ones with a memory (6zzz-kethu.js)
  const list = [...out.values()].filter(x => !(x.g === 'S:Ai'));
  fs.writeFileSync(path.join(__dirname, 'voice-lines.json'), JSON.stringify(list, null, 0).replace(/},{/g, '},\n{'));
  const by = {}; for (const x of list) { const k = x.g.startsWith('S:') ? 'truyện' : x.g; by[k] = (by[k] || 0) + 1; }
  console.log(list.length, 'câu', new Set(list.map(x => x.t)).size, 'câu khác nhau', by);
})();
// những câu nằm trong các bảng không đọc được từ trang game
const SAYS = (() => {
  const src = fs.readdirSync(SRC).filter(f => f.endsWith('.js') && !/data\.js$|texhd|aohd/.test(f)).map(f => [f, fs.readFileSync(path.join(SRC, f), 'utf8')]);
  const t = src.find(s => s[0] === '6zm-places.js')[1], grab = n => { const m = new RegExp('const ' + n + ' = ([\\s\\S]*?);\\n').exec(t); return Function('return ' + m[1])(); };
  return { src, MK_HAGGLE: Object.values(grab('MK_HAGGLE')).flat(), MK_GOSSIP: grab('MK_GOSSIP'), MK_MEET: grab('MK_MEET') };
})();
