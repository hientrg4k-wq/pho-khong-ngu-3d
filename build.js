// Build: joins src/ into one self-contained page (no libraries, nothing to download at runtime
// except the Google font, which falls back to system fonts when offline).
//
//   dist/index.html + dist/data/   the game page and its data files: the play link; also opens locally
//   dist/pho-khong-ngu-3d.html     everything in one file, to keep or send as a single file
//
// Usage: node build.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

// Order matters: the files share one global scope, and code that runs at load time
// (constants, models, the city) needs what the earlier files define.
const ORDER = ['0-config.js', '1-core.js', '1a-gialam.js', '1a-towns.js', '1a2-lienmien.js', '1b-land.js', '1c-east.js', '1d-south.js', '1e-north.js', '1f-merge.js', '1g-belt.js', '1g2-tutien.js', '1h-island.js', '1m-tocdo.js', '1i-elev.js', '1j-hill.js', '2-game.js', '3a5-pho.js', '3a7-den.js', '3a8-phanchieu.js', '3a6-probedata.js', '3a-gl.js', '3a2-hieuung.js', '3a4-trangdata.js', '3a3-troi.js', '3x-leafdata.js', '3x-plants.js', '3g-texdata.js', '3g-texhd.js', '3m-kit.js', '3p-vnhouse.js', '3n-kitmesh.js', '3p2-nhamoi.js', '3y-propdata.js', '3b-scene.js', '3y-props.js', '3y7-nhaviet.js', '3y3-noithatdata.js', '3y3-noithat.js', '3y4-tranhnha.js', '3y5-baixe.js', '3y6-ben.js', '3f-land.js', '3i-south.js', '3j-north.js', '3q-merge.js', '3q2-venpho.js', '3q3-mien.js', '3r-island.js', '3s-elev.js', '3k-rig.js', '3o4-zomdata.js', '3c-dyn.js', '3l-body.js', '3o-people.js', '3o2-matdata.js', '3o3-aohd.js', '3w0-patterns.js','3w1-tailor.js','3w-people.js','3w1-mocap.js', '3w2-gait.js', '3w3-zombie.js', '3w3-kieudi.js', '3w2-phukien.js', '3y-toc9x.js', '3h-vehicles2.js', '3h2-xemoi.js', '3u-cockpit.js', '3u2-guong.js', '3u3-mat.js', '3u4-camnha.js', '3u5-guongnha.js', '3z-xedata.js', '3z2-xethat.js', '3z3-thanthudata.js', '3z4-chieudata.js', '3z5-chieu.js', '3z6-tutien.js', '3v-streets.js', '3d-view.js', '3e-maps.js', '5-net.js', '6-combat.js', '6b-allies.js', '6c-gangs.js', '6d-cars.js', '6e-zombies.js', '6f-hq.js', '6g-saves.js', '6g2-chuyenluu.js', '6g3-luumay.js', '6h-info.js', '6i-brawl.js', '6j-turf.js', '6k-ride.js', '6l-horde.js', '6m-doors.js', '6n-bikers.js', '6o-wanted.js', '6p-cover.js', '6q-shops.js', '6r-seasons.js', '6s-fire.js', '6t-lamps.js', '6u-phone.js', '6v-bossjobs.js', '6w-ranks.js', '6x-biz.js', '6y-story.js', '6z-capture.js', '6za-carshot.js', '6zb-csgt.js', '6zc-regjobs.js', '6zd-story2.js', '3t-voicedata.js', '3t2-voicephodata.js', '6ze-voice.js', '6zf-gangworld.js', '6zg-owngang.js', '6zh-story3.js', '6zi-fightphys.js', '6zj-citylife.js', '6zk-hangout.js', '6zl-homes.js', '6zm-places.js', '6zm2-tiem.js', '6zn-phoviet.js', '6zo-nguoiviet.js', '6zp-tet.js', '6zq-vieclam.js', '6zr-tiendo.js', '6zs-capdo.js', '6zt-hangngay.js', '6zu-khumoi.js', '6zv-quandoi.js', '6zw-bietthu.js', '6zx-nhapngu.js', '6zy-noithat.js', '6zz-thuyen.js', '6zz2-dienthoai.js', '6zz2b-bangtin.js', '6zz3-story5.js','6zz4-chuthich.js','6zz5-phohon.js','6zz6-sontuong.js','6zz7-sukien.js','6zz8-duyetbinh.js','6zz9-cuutro.js', '6zza-duadem.js', '6zzb-tongchien.js', '6zzc-daidich.js', '6zzd-rung.js', '6zze-phochoi.js', '6zzf-cancu.js', '6zzf2-bangviet.js', '6zzi-trongcancu.js', '6zzj-tauhoa.js', '6zzk-lehoi.js', '6zzl-hangdong.js', '6zzm-chonoi.js', '6zzn-bautroi.js', '6zzo-vukhi.js', '6zzo2-dangvukhi.js', '6zzp-chuyenma.js', '6zzq-dasung.js', '6zzr-maunguoi.js', '6zzs-vothuat.js', '6zzs2-danhlai.js', '6zzs3-donvukhi.js', '6zzt-zombiedem.js', '6zzu-quanao.js', '6zzv-leotreo.js', '6zzw-chedo.js', '6zzx-modau.js', '6zzy-hanhtrinh.js', '6zzz-kethu.js', '6zzz1-bienco.js', '6zzz2-phongtro.js', '6zzz3-xomlang.js', '6zzz4-dodac.js', '6zzz5-noithatnha.js', '6zzz6-thienvan.js', '6zzz7-thanthu.js', '6zzz8-phivu.js', '6zzz9-tutien.js', '6zzza-giaothoa.js', '6zzg-lenxe.js', '6zzh-tiengpo.js', '6zo2-viahe.js', '6zo3-bansac.js', '6zzzb-nhipsong.js', '6zzzc-cudan.js', '6zzzd-cuuho.js', '6zzze-lopxe.js', '6zzzf-dongdoi.js', '6zzzg-lam-an.js', '4-ui.js'];

const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const quay = fs.readFileSync(path.join(ROOT,'assets','ben-reflection.webp')).toString('base64');
const parts = ORDER.map(f => ({ f, text: f==='3d-view.js' ? read(f).replace('__BEN_REFLECTION_WEBP__',quay) : read(f) }));
const js = parts.map(p => p.text).join('');

// Two functions of one name: the later one silently wins and the first one's work is lost. (The street things of
// 3y-props.js were not drawn for weeks after the parade got a prInit and prDraw of its own.)
{
  const seen = new Map(); let bad = 0;
  for (const p of parts) if (p.f !== '3z4-chieudata.js') for (const m of p.text.matchAll(/^(?:async )?function\*? ([\w$]+)/gm)) { if (seen.has(m[1])) { console.error(`Hai hàm trùng tên ${m[1]}: src/${seen.get(m[1])} và src/${p.f}`); bad++; } else seen.set(m[1], p.f); }
  if (bad) process.exit(1);
}

// Syntax check, reporting the error in terms of the source file it came from.
try {
  new vm.Script(js, { filename: 'game.js' });
} catch (e) {
  const m = /game\.js:(\d+)/.exec(e.stack || '');
  let where = '';
  if (m) {
    let line = +m[1];
    for (const p of parts) {
      const n = p.text.split('\n').length - 1;
      if (line <= n) { where = `src/${p.f}:${line}`; break; }
      line -= n;
    }
  }
  console.error(`Lỗi cú pháp${where ? ' ở ' + where : ''}: ${e.message}`);
  process.exit(1);
}

const head = read('head.html');
const body = read('body.html');
fs.mkdirSync(path.join(DIST, 'data'), { recursive: true });

// Big data (pictures, 3D models, voices) go in files of their own beside the page, so the page stays small and there is
// room for more. Each name carries a hash of its content: a page always gets the data it was built with.
// The voices (LAZY) come after the game has started.
// so do the sharp textures and clothes, only for the CAO graphics level
const LAZY = ['3a6-probedata.js', '3t-voicedata.js', '3t2-voicephodata.js', '3g-texhd.js', '3o3-aohd.js', '3z-xedata.js', '3z3-thanthudata.js', '3z4-chieudata.js'], DATA = ORDER.filter(f => /(data|texhd|aohd)\.js$/.test(f) || ['3m-kit.js', '3p-vnhouse.js', '3k-rig.js', '3o-people.js'].includes(f));
const files = new Map();
for (const p of parts) if (DATA.includes(p.f)) {
  const out = p.f.replace(/^\w+-/, '').replace(/\.js$/, '') + '-' + crypto.createHash('sha256').update(p.text).digest('hex').slice(0, 10) + '.js';
  files.set(p.f, 'data/' + out); fs.writeFileSync(path.join(DIST, 'data', out), p.text);
}
const keep = new Set([...files.values()].map(f => path.basename(f)));
for (const f of fs.readdirSync(path.join(DIST, 'data'))) if (/^[a-z]+-[0-9a-f]{10}\.js$/.test(f) && !keep.has(f)) fs.unlinkSync(path.join(DIST, 'data', f));   // data of earlier builds

const now = DATA.filter(f => !LAZY.includes(f)), size = f => Buffer.byteLength(parts.find(p => p.f === f).text), total = now.reduce((s, f) => s + size(f), 0);
let done = 0;
const tags = now.map(f => { done += size(f); return `<script src="${files.get(f)}" onerror="BOOT.err()"></script><script>BOOT.p(${(done / total).toFixed(3)})</script>\n`; }).join('');
const code = parts.filter(p => !DATA.includes(p.f)).map(p => p.text).join('');
const wrap = (links, main) => '<!doctype html>\n<html lang="vi">\n<head>\n<meta charset="utf-8">\n'
  + '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n'
  // put on the home screen of a phone, the page opens without the browser's bars (the only full screen an iPhone has)
  + '<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Phố Không Ngủ">\n'
  // the artifact host adds these base rules; the game relies on [hidden] beating its own display rules
  + '<style>:root{color-scheme:light}html,body{margin:0;padding:0}[hidden]{display:none!important}</style>\n'
  + links + head + '</head>\n<body class="booting">\n' + body + main + '</body>\n</html>\n';
fs.copyFileSync(path.join(__dirname, 'assets', 'icon.png'), path.join(DIST, 'icon.png'));   // for the home screen of a phone
fs.copyFileSync(path.join(SRC, 'sw.js'), path.join(DIST, 'sw.js'));   // keeps the game on the device (GitHub Pages, see 6g3-luumay.js)
const page = wrap('<link rel="icon" href="icon.png"><link rel="apple-touch-icon" href="icon.png">\n', tags + `<script>BOOT.late = ${JSON.stringify(LAZY.map(f => files.get(f)))}; BOOT.lazy = BOOT.late.slice(); BOOT.now = ${JSON.stringify(now.map(f => files.get(f)))};</script>\n<script>\n` + code + '</script>\n');
const one = wrap('', '<script>\n' + js + '</script>\n');
fs.writeFileSync(path.join(DIST, 'index.html'), page);
fs.writeFileSync(path.join(DIST, 'pho-khong-ngu-3d.html'), one);

const kb = n => (n / 1024).toFixed(0) + ' KB', all = [...files.keys()].reduce((s, f) => s + size(f), 0);
console.log(`OK  dist/index.html ${kb(Buffer.byteLength(page))} + ${files.size} file dữ liệu ${kb(all)} · dist/pho-khong-ngu-3d.html (một file) ${kb(Buffer.byteLength(one))}`);
if (Buffer.byteLength(page) > 16 * 1024 * 1024 || all > 60 * 1024 * 1024) { console.error('Quá dung lượng đăng link chơi'); process.exit(1); }
