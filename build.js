// Build: joins src/ into one self-contained page (no libraries, nothing to download at runtime
// except the Google font, which falls back to system fonts when offline).
//
//   dist/index.html             open this in a browser to play locally
//   dist/pho-khong-ngu-3d.html  the same game as a fragment, for publishing as a Claude artifact
//                               (claude.ai wraps it in <html>/<head>/<body> itself)
//
// Usage: node build.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

// Order matters: the files share one global scope, and code that runs at load time
// (constants, models, the city) needs what the earlier files define.
const ORDER = ['1-core.js', '1a-gialam.js', '1a-towns.js', '1b-land.js', '1c-east.js', '1d-south.js', '1e-north.js', '1f-merge.js', '1g-belt.js', '1h-island.js', '1i-elev.js', '1j-hill.js', '2-game.js', '3a-gl.js', '3x-leafdata.js', '3x-plants.js', '3g-texdata.js', '3m-kit.js', '3p-vnhouse.js', '3n-kitmesh.js', '3y-propdata.js', '3b-scene.js', '3y-props.js', '3f-land.js', '3i-south.js', '3j-north.js', '3q-merge.js', '3r-island.js', '3s-elev.js', '3k-rig.js', '3o-sfpeople.js', '3c-dyn.js', '3l-body.js', '3o-people.js', '3w-people.js', '3y-toc9x.js', '3h-vehicles2.js', '3u-cockpit.js', '3v-streets.js', '3d-view.js', '3e-maps.js', '5-net.js', '6-combat.js', '6b-allies.js', '6c-gangs.js', '6d-cars.js', '6e-zombies.js', '6f-hq.js', '6g-saves.js', '6h-info.js', '6i-brawl.js', '6j-turf.js', '6k-ride.js', '6l-horde.js', '6m-doors.js', '6n-bikers.js', '6o-wanted.js', '6p-cover.js', '6q-shops.js', '6r-seasons.js', '6s-fire.js', '6t-lamps.js', '6u-phone.js', '6v-bossjobs.js', '6w-ranks.js', '6x-biz.js', '6y-story.js', '6z-capture.js', '6za-carshot.js', '6zb-csgt.js', '6zc-regjobs.js', '6zd-story2.js', '3t-voicedata.js', '6ze-voice.js', '6zf-gangworld.js', '6zg-owngang.js', '6zh-story3.js', '6zi-fightphys.js', '6zj-citylife.js', '6zk-hangout.js', '6zl-homes.js', '6zm-places.js', '6zn-phoviet.js', '6zo-nguoiviet.js', '6zp-tet.js', '6zq-vieclam.js', '6zr-tiendo.js', '6zs-capdo.js', '6zt-hangngay.js', '6zu-khumoi.js', '6zv-quandoi.js', '6zw-bietthu.js', '6zx-nhapngu.js', '6zy-noithat.js', '4-ui.js'];

const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const parts = ORDER.map(f => ({ f, text: read(f) }));
const js = parts.map(p => p.text).join('');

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
fs.mkdirSync(DIST, { recursive: true });

const fragment = head + body + '<script>\n' + js + '</script>\n';
fs.writeFileSync(path.join(DIST, 'pho-khong-ngu-3d.html'), fragment);

const page = '<!doctype html>\n<html lang="vi">\n<head>\n<meta charset="utf-8">\n'
  + '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
  // the artifact host adds these base rules; the game relies on [hidden] beating its own display rules
  + '<style>:root{color-scheme:light}html,body{margin:0;padding:0}[hidden]{display:none!important}</style>\n'
  + head + '</head>\n<body>\n' + body + '<script>\n' + js + '</script>\n</body>\n</html>\n';
fs.writeFileSync(path.join(DIST, 'index.html'), page);

const kb = n => (n / 1024).toFixed(0) + ' KB';
console.log(`OK  dist/index.html ${kb(Buffer.byteLength(page))} · dist/pho-khong-ngu-3d.html ${kb(Buffer.byteLength(fragment))}`);
