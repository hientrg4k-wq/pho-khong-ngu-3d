// Gom mọi câu thoại của NPC và cốt truyện, chia theo nhóm giọng, ghi ra tools/voice-lines.json.
// Chạy: npm run build && node tools/voice-lines.js   (rồi python3 tools/make-voices.py <file giọng .onnx>)
const fs = require('fs'), path = require('path');
const { openGame } = require('../test/lib');
const SRC = path.join(__dirname, '..', 'src');
(async () => {
  const g = await openGame({});
  const d = await g.page.evaluate(() => ({ SAY, PSAY, CSGT: CSGT_SAY, XT: voxExtra(), HOWL: VOX_HOWL, PAIN: VOX_PAIN, PG: VOX_PAIN_GROUPS }));
  await g.browser.close();
  const out = new Map(), add = (grp, t) => { t = String(t).trim(); if (t) out.set(grp + '|' + t, { g: grp, t }); };
  // nhóm giọng của từng loại câu (phải khớp voxGroup trong src/6ze-voice.js)
  for (const [k, L] of Object.entries(d.SAY)) {
    const grp = voxKeyGroup(k);
    for (const t of L) { add(grp, t); if (grp !== 'Y') add('F', t); }   // người mẫu nữ trong băng / công an nữ
  }
  for (const [k, L] of Object.entries(d.PSAY)) for (const t of L) { add('M', t); if (!/^kq/.test(k)) add('F', t); }   // kq: bộ đội, toàn nam
  for (const t of d.CSGT) { add('C', t); add('F', t); }
  for (const t of d.HOWL) add('H', t);
  // tiếng kêu đau (voxHurt): mọi nhóm giọng, đọc gắt và vỡ giọng hơn (pain)
  for (const L of Object.values(d.PAIN)) for (const t of L) for (const grp of d.PG) out.set(grp + '|' + t, { g: grp, t, pain: 1 });
  // câu viết thẳng trong code
  const all = fs.readdirSync(SRC).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n');
  for (const t of ['Này! Dừng lại!']) add('C', t);
  for (const t of ['Ối! Xe của tôi!', 'Đừng mà!', 'Cướp! Cướp!']) { add('M', t); add('F', t); }
  for (const t of ['Ngồi yên, em chở đại ca tới!', 'Đại ca muốn đi đâu? Chỉ trên bản đồ nhé', 'Tới nơi rồi đại ca!', 'Em đỗ đây chờ đại ca nhé']) add('M', t);
  // cốt truyện: storySay('Ai', 'Câu') và storySay('Ai', pick([...]))
  const strs = s => [...s.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\'/g, "'"));
  for (const m of all.matchAll(/storySay\('([^']+)',\s*('(?:[^'\\]|\\.)*'|pick\(\[[^\]]*\]\))/g)) {
    const who = m[1]; for (const t of strs(m[2])) add('S:' + who, t);
  }
  for (const [who, t] of d.XT) add('S:' + who, t);   // the ones with a memory (6zzz-kethu.js)
  const list = [...out.values()];
  fs.writeFileSync(path.join(__dirname, 'voice-lines.json'), JSON.stringify(list, null, 0).replace(/},{/g, '},\n{'));
  const by = {}; for (const x of list) by[x.g] = (by[x.g] || 0) + 1;
  console.log(list.length, 'câu', by);
})();
// cùng quy tắc với voxKeyGroup trong src/6ze-voice.js
function voxKeyGroup(k) {
  if (/^(cop|riot)|^(soldier|guard)$/.test(k)) return 'C';
  if (/^bk|_tt$/.test(k)) return 'Y';
  if (/^(gang|brawl|hq)/.test(k)) return 'G';
  return 'M';
}
