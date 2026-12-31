/* =========================================================
   3D renderer, part 2: textures and the static city
   ========================================================= */
const TEX = {};
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/* ---------- facade textures (ground floor = bottom row, uploaded flipped) ---------- */
function facadeSize() {
  return LOWEND ? 512 : GFX.laptop ? GAME_CONFIG.laptop.facade : 1024;
}
function makeWindowTex(tower) {
  // Each cell maps to one storey. Paint at the same logical scale on every
  // device, with half-sized targets for phones. Day and night share silhouettes.
  const E = LOWEND ? 512 : 1024, S = tower ? E : facadeSize();
  const base = cnv(S, S), emi = cnv(E, E);
  const b = base.getContext('2d'), e = emi.getContext('2d'), rnd = mulberry32(tower ? 991 : 773);
  b.scale(S / 1024, S / 1024); e.scale(E / 1024, E / 1024);
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const grad = (g, top, mid, bottom, y, h) => {
    const v = g.createLinearGradient(0, y, 0, y + h);
    v.addColorStop(0, top); v.addColorStop(0.46, mid); v.addColorStop(1, bottom);
    return v;
  };
  r(e, '#000', 0, 0, 1024, 1024);
  const stock = ['#d69a40', '#ab4436', '#afced0', '#ece2bc', '#547461', '#b8713b', '#527692'];
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const shop = j === 7 && !tower, wide = tower || shop || rnd() < 0.46;
    const x = tower ? 4 : shop ? 6 : wide ? 14 : 27, y = tower ? 7 : shop ? 17 : 25;
    const w = 128 - x * 2, h = tower ? 106 : shop ? 108 : 73;
    for (const g of [b, e]) { g.save(); g.translate(i * 128, j * 128); }
    const wall = tower ? '#c5d0d7' : '#faf8f4';
    r(b, grad(b, '#a6a39d', wall, '#e1ddd6', 0, 128), 0, 0, 128, 128);
    // Recess, sill and lintel
    r(b, '#737879', x - 3, y - 3, w + 6, h + 6);
    r(b, '#e9ebe8', x - 4, y + h + 1, w + 8, 2);
    r(b, '#93918c', x - 4, y + h + 3, w + 8, 2);
    r(b, grad(b, '#24313d', tower ? '#7597aa' : '#556575', '#1c2731', y, h), x, y, w, h);
    const lit = shop || rnd() < (tower ? 0.47 : 0.37), warm = rnd() < (tower ? 0.28 : 0.8);
    if (lit) r(e, warm ? grad(e, '#985732', '#f9d590', '#784326', y, h) :
      grad(e, '#4b6174', '#bad5dd', '#516277', y, h), x, y, w, h);
    if (shop) {
      // Recessed display cases. Each product obscures the backlight to a different degree.
      r(b, '#382d29', x, y, w, h);
      r(e, '#937050', x, y, w, h);
      for (let k = 0; k < 4; k++) {
        const v = 49 + k * 22;
        for (let u = x + 2; u < 114;) {
          const ht = 7 + Math.floor(rnd() * 11), wd = 5 + Math.floor(rnd() * 6);
          r(b, stock[Math.floor(rnd() * stock.length)], u, v - ht, wd, ht);
          r(b, '#e2d7b9', u + 1, v - ht * 0.65, wd - 2, 3);
          r(e, '#443121', u, v - ht, wd, ht);
          u += wd + 1;
        }
        r(b, '#ae8d6c', x, v, w, 3); r(e, '#211912', x, v, w, 3);
        r(e, '#ffd69b', x + 3, v + 3, w - 6, 2);
      }
      r(b, '#f1d6a0', 19, y + 4, 90, 3); r(e, '#ffebae', 19, y + 4, 90, 3);
    } else {
      // Blinds at different heights, furniture and reflected skyline.
      const drop = rnd() * h * 0.63;
      for (let v = y; v < y + drop; v += 4) {
        r(b, 'rgba(190,195,180,.38)', x, v, w, 2);
        r(e, 'rgba(0,0,0,.56)', x, v, w, 2);
      }
      for (let u = x; u < x + w - 9; u += 9) {
        const ht = (0.12 + rnd() * 0.3) * h;
        r(b, 'rgba(15,26,34,.33)', u, y + h - ht, 9, ht);
        r(e, 'rgba(0,0,0,.46)', u, y + h - ht * 0.55, 9, ht * 0.55);
      }
    }
    if (S > 1024) {
      // Half-unit bevels, a recessed rubber seal, latch and blind pull.
      // Do not consume the shared RNG, so lit windows still line up at night.
      r(b,'#111b25',x,y,w,1.5); r(b,'#15232c',x,y,1.5,h);
      r(b,'#b4c1c7',x+w-1,y,0.5,h); r(b,'#b4c1c7',x,y+h-1,w,0.5);
      r(b,'#42515a',x-3,y+h+5,w+6,0.5);
      r(b,'#919ca2',61,y,0.5,h); r(b,'#f1f6f6',66,y,0.5,h);
      r(b,'#1e252c',67,y+h*0.57,2.5,shop?13:6);
      r(b,'#c8c2b4',67.5,y+h*0.57,1,shop?12:5);
      if (!shop) {
        const end = y+h*(0.48+0.05*((i+j)%6));
        r(b,'#dacdb999',x+w-5,y+1,0.5,end-y);
        r(b,'#e1d1b0',x+w-5.5,end,1.5,2);
        if ((i+3*j)%4 === 0) {
          for(let f=0;f<16;f++) r(b,f%2?'#987963aa':'#e1c5aa99',x+2+f,y+2,1,h-4);
        }
      }
    }
    for (const g of [b, e]) {
      const c = g === b ? '#28333c' : '#030303';
      r(g, c, 62, y, 4, h); r(g, c, x, y + h * 0.21, w, 3);
      g.restore();
    }
  }
  return { base, emi };
}

/* ---------- sprite atlas for decals / billboards / beams (8x8 cells of 128px) ---------- */
const AT = { soft: 0, pool: 1, cone: 2, ring: 3, shadow: 4, arrow: 5, spark: 6, smoke: 7, fire: 8, beam: 9, pillar: 10, star: 11, g_giao: 12, g_xeom: 13, g_dua: 14, g_truy: 15, g_paint: 16, chevron: 17, flash: 18, thin: 19, skid: 20, box: 21, splat: 22, scorch: 23, debris: 24, disc: 25 };
const atCell = i => [i % 8, Math.floor(i / 8)];
function makeAtlas() {
  const S = 1024, cs = 128, c = cnv(S, S), g = c.getContext('2d');
  const cell = (i, fn) => { const [u, v] = atCell(i); g.save(); g.translate(u * cs, v * cs); g.beginPath(); g.rect(0, 0, cs, cs); g.clip(); fn(g); g.restore(); };
  const radial = (stops) => g2 => { const gr = g2.createRadialGradient(64, 64, 0, 64, 64, 62); for (const [o, col] of stops) gr.addColorStop(o, col); g2.fillStyle = gr; g2.fillRect(0, 0, cs, cs); };
  cell(AT.soft, radial(Array.from({ length: 17 }, (_, i) => { const r = i / 16, k = 1 - r * r * (3 - 2 * r); return [r, `rgba(255,255,255,${(k ** 1.35).toFixed(3)})`]; })));   // fades out with no edge: a light in the night, not a disc
  cell(AT.pool, radial(Array.from({ length: 17 }, (_, i) => { const r = i / 16, k = 1 - r * r * (3 - 2 * r); return [r, `rgba(255,255,255,${(0.95 * k ** 1.6).toFixed(3)})`]; })));
  cell(AT.cone, g2 => { const gr = g2.createRadialGradient(0, 64, 0, 0, 64, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.beginPath(); g2.moveTo(0, 54); g2.quadraticCurveTo(70, 4, 128, 0); g2.lineTo(128, 128); g2.quadraticCurveTo(70, 124, 0, 74); g2.closePath(); g2.fill(); });
  cell(AT.ring, g2 => { g2.strokeStyle = '#fff'; g2.lineWidth = 9; g2.beginPath(); g2.arc(64, 64, 54, 0, TAU); g2.stroke(); g2.fillStyle = 'rgba(255,255,255,0.18)'; g2.beginPath(); g2.arc(64, 64, 50, 0, TAU); g2.fill(); });
  cell(AT.shadow, radial([[0, 'rgba(0,0,0,0.9)'], [0.55, 'rgba(0,0,0,0.6)'], [1, 'rgba(0,0,0,0)']]));
  cell(AT.arrow, g2 => { g2.fillStyle = '#fff'; g2.beginPath(); g2.moveTo(104, 64); g2.lineTo(52, 22); g2.lineTo(52, 46); g2.lineTo(18, 46); g2.lineTo(18, 82); g2.lineTo(52, 82); g2.lineTo(52, 106); g2.closePath(); g2.fill(); });
  cell(AT.spark, radial([[0, 'rgba(255,255,255,1)'], [0.18, 'rgba(255,255,255,0.9)'], [0.4, 'rgba(255,255,255,0.2)'], [1, 'rgba(255,255,255,0)']]));
  cell(AT.smoke, g2 => { const r = mulberry32(5); for (let k = 0; k < 14; k++) { const x = 64 + (r() - 0.5) * 50, y = 64 + (r() - 0.5) * 50, rr2 = 20 + r() * 26, gr = g2.createRadialGradient(x, y, 0, x, y, rr2); gr.addColorStop(0, 'rgba(255,255,255,0.32)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, cs, cs); } });
  cell(AT.fire, radial([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,0.75)'], [1, 'rgba(255,255,255,0)']]));
  cell(AT.beam, g2 => { const gr = g2.createLinearGradient(0, 0, cs, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, cs, cs); });
  cell(AT.pillar, g2 => { for (let y = 0; y < cs; y++) { const a = Math.pow(y / cs, 1.6); const gr = g2.createLinearGradient(0, 0, cs, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.18, `rgba(255,255,255,${a * 0.85})`); gr.addColorStop(0.5, `rgba(255,255,255,${a * 0.35})`); gr.addColorStop(0.82, `rgba(255,255,255,${a * 0.85})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(0, y, cs, 1); } });
  cell(AT.star, g2 => { g2.fillStyle = '#fff'; g2.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 22 : 54; g2.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g2.closePath(); g2.fill(); });
  ['giao', 'xeom', 'dua', 'truy', 'paint'].forEach((k, i) => cell(AT.g_giao + i, g2 => { g2.translate(64, 64); g2.scale(5, 5); g2.translate(-0, -0); drawGlyphShape(g2, k); }));
  cell(AT.chevron, g2 => { g2.fillStyle = '#fff'; g2.strokeStyle = 'rgba(0,0,0,0.75)'; g2.lineWidth = 8; g2.beginPath(); g2.moveTo(22, 30); g2.lineTo(106, 30); g2.lineTo(64, 104); g2.closePath(); g2.stroke(); g2.fill(); });
  cell(AT.flash, g2 => { g2.translate(64, 64); for (let k = 0; k < 6; k++) { g2.rotate(Math.PI / 3); const gr = g2.createLinearGradient(0, 0, 60, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.beginPath(); g2.moveTo(0, -7); g2.lineTo(60, 0); g2.lineTo(0, 7); g2.fill(); } const gr = g2.createRadialGradient(0, 0, 0, 0, 0, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(-64, -64, 128, 128); });
  cell(AT.thin, g2 => { g2.strokeStyle = '#fff'; g2.lineWidth = 4; g2.beginPath(); g2.arc(64, 64, 58, 0, TAU); g2.stroke(); });
  cell(AT.skid, g2 => { const gr = g2.createLinearGradient(0, 0, 0, cs); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.3, 'rgba(255,255,255,1)'); gr.addColorStop(0.7, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, cs, cs); });
  cell(AT.box, g2 => { g2.fillStyle = '#fff'; g2.fillRect(8, 8, cs - 16, cs - 16); });
  cell(AT.debris, g2 => { g2.fillStyle = '#fff'; g2.beginPath(); g2.moveTo(30, 40); g2.lineTo(96, 26); g2.lineTo(102, 90); g2.lineTo(40, 100); g2.closePath(); g2.fill(); });
  // a splash of liquid on the ground: a blob with drops thrown out to one side (+x)
  cell(AT.splat, g2 => {
    const r = mulberry32(11); g2.fillStyle = '#fff';
    for (let k = 0; k < 9; k++) { g2.beginPath(); g2.arc(56 + (r() - 0.5) * 26, 64 + (r() - 0.5) * 26, 10 + r() * 14, 0, TAU); g2.fill(); }
    for (let k = 0; k < 16; k++) { const a = (r() - 0.5) * 1.6, d = 34 + r() * 26; g2.beginPath(); g2.arc(56 + Math.cos(a) * d, 64 + Math.sin(a) * d, 1.5 + r() * 4, 0, TAU); g2.fill(); }
  });
  // a scorch mark: ragged soot, darkest in the middle
  cell(AT.scorch, g2 => {
    const r = mulberry32(23);
    for (let k = 0; k < 22; k++) { const a = r() * TAU, d = r() * 30, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, rr2 = 14 + r() * 22, gr = g2.createRadialGradient(x, y, 0, x, y, rr2); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, cs, cs); }
    for (let k = 0; k < 12; k++) { const a = r() * TAU; g2.strokeStyle = 'rgba(255,255,255,0.35)'; g2.lineWidth = 2 + r() * 3; g2.beginPath(); g2.moveTo(64, 64); g2.lineTo(64 + Math.cos(a) * (40 + r() * 22), 64 + Math.sin(a) * (40 + r() * 22)); g2.stroke(); }
  });
  honAtlas(cell);   // leaves, wings, footprints, bullet holes (6zz5-phohon.js)
  cell(AT.disc, g2 => { g2.fillStyle = '#fff'; g2.beginPath(); g2.arc(64, 64, 58, 0, TAU); g2.fill(); });
  return c;
}
// contact glyph icons (also used by the minimap)
function drawGlyphShape(c, kind) {
  c.fillStyle = '#ffb23e'; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill();
  c.strokeStyle = '#241400'; c.lineWidth = 1.6; c.stroke();
  c.fillStyle = '#241400'; c.strokeStyle = '#241400'; c.lineWidth = 1.8; c.lineJoin = 'round';
  switch (kind) {
    case 'giao': c.beginPath(); c.moveTo(-2, -7); c.lineTo(2, -7); c.lineTo(2, -4.5); c.quadraticCurveTo(7, -2, 5.5, 3.5); c.quadraticCurveTo(4.5, 7, 0, 7); c.quadraticCurveTo(-4.5, 7, -5.5, 3.5); c.quadraticCurveTo(-7, -2, -2, -4.5); c.closePath(); c.fill(); c.fillStyle = '#ffb23e'; c.fillRect(-4.5, 0, 9, 1.6); break;
    case 'xeom': c.beginPath(); c.arc(0, 1.5, 6, Math.PI, 0); c.closePath(); c.fill(); c.fillRect(-7, 1.5, 14, 2); break;
    case 'dua': c.fillRect(-5, -6, 1.6, 12); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0) c.fillRect(-3.4 + i * 3, -6 + j * 3, 3, 3); c.strokeRect(-3.4, -6, 9, 6); break;
    case 'truy': c.beginPath(); c.ellipse(0, 0, 6.5, 4, 0, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, 2.1, 0, TAU); c.fill(); break;
    case 'paint': c.fillRect(-3, -2, 6, 8); c.fillRect(-1.5, -5, 3, 3); c.beginPath(); c.arc(4.5, -5, 1, 0, TAU); c.arc(6, -2.5, 1, 0, TAU); c.fill(); break;
  }
}
function glyph(c, kind, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); drawGlyphShape(c, kind); c.restore(); }

/* ---------- sign atlas (shop boards and civic letters) ---------- */
const SIGN_H = 4096 + (LOWEND ? 852 : 1704), SIGN3 = { c: null, g: null, x: 0, y: 0, row: 0, list: [], map: new Map() };
function signSlot(text, color, kind) {
  const key = kind + '|' + text + '|' + color;
  let s = SIGN3.map.get(key);
  if (s) return s;
  if (TV_SLOT[kind]) { s = tvSlot(text, color, kind); SIGN3.map.set(key, s); SIGN3.list.push(s); return s; }   // (3y7-nhaviet.js)
  const w = kind === 'label' ? 512 : 256, h = kind === 'label' || kind === 'tem' ? 96 : 64;
  if (SIGN3.x + w > 2048) { SIGN3.x = 0; SIGN3.y += SIGN3.row; SIGN3.row = 0; }
  s = { text, color, kind, x: SIGN3.x, y: SIGN3.y, w, h, u0: SIGN3.x / 2048, v0: SIGN3.y / SIGN_H, u1: (SIGN3.x + w) / 2048, v1: (SIGN3.y + h) / SIGN_H };
  SIGN3.x += w; SIGN3.row = Math.max(SIGN3.row, h);
  SIGN3.map.set(key, s); SIGN3.list.push(s);
  return s;
}
// Three local sign makers: enamel on steel, raised letters on timber,
// cream paint on deep-coloured shop fascia. Keep the existing shared atlas.
function paintShopFascia(g,s) {
  const t = s.text, W = s.w, H = s.h;
  let id=17;
  for (const c of t) id=(Math.imul(id,31)+c.charCodeAt(0))>>>0;
  const rnd=mulberry32(id), c=rgb01(s.color);
  const tea=/CÀ PHÊ|TRÀ|BÁNH|PHỞ|BÚN|CƠM|BIA/.test(t);
  const garage=/SỬA XE|RỬA XE|PHỤ TÙNG/.test(t);
  const enamel=!tea && (garage || id%4===0);
  const wood=tea && id%3!==0;
  const trim=wood?'#ceab6b':enamel?'#943b2b':'#e3caa2';
  const ink=enamel?'#173239':wood?'#ffedbf':'#f7f0db';
  const tone=n=>'rgb('+c.map(v=>Math.round((.1+.68*v)*n)).join(',')+')';
  const base=g.createLinearGradient(0,0,0,H);
  base.addColorStop(0,enamel?'#cec6ae':wood?'#34241d':tone(125));
  base.addColorStop(.22,enamel?'#fff7df':wood?'#66422c':tone(207));
  base.addColorStop(1,enamel?'#d2cbb6':wood?'#442b24':tone(148));
  g.fillStyle=base; g.fillRect(0,0,W,H);
  if (wood) for(let x=3;x<W;x+=9) {
    g.fillStyle='#261b1877';g.fillRect(x,0,1,H);
    g.fillStyle='#f9d59725';g.fillRect(x+1,0,1,H);
  }
  g.strokeStyle=trim;g.lineWidth=1.2;g.strokeRect(3,3,W-6,H-6);
  const cx = garage || tea ? 24 : 0;
  if (cx) {
    // A trade mark engraved in a disc: a wheel hub or a steaming bowl.
    g.strokeStyle=ink; g.lineWidth=1.6;
    g.beginPath(); g.arc(cx,31,15,0,TAU); g.stroke();
    if(tea) {
      g.beginPath();g.arc(cx,31,9,0,Math.PI);g.lineTo(cx+9,31);g.stroke();
      for(let j=-1;j<=1;j++){
        g.beginPath();g.moveTo(cx+j*4,28);g.bezierCurveTo(cx+3+j*4,25,cx-2+j*4,23,cx+j*4,21);g.stroke();
      }
    } else {
      g.beginPath();g.arc(cx,31,9,0,TAU);g.stroke();
      for(let k=0;k<6;k++){
        g.beginPath();g.moveTo(cx,31);g.lineTo(cx+9*Math.cos(k*TAU/6),31+9*Math.sin(k*TAU/6));g.stroke();
      }
    }
  }
  g.textAlign='center';g.textBaseline='middle';
  const center=W*.5+cx*.78, max=W-22-cx*1.58;
  const font=wood?'Georgia,serif':enamel?'Arial,sans-serif':'"Arial Black",Arial,sans-serif';
  g.font='bold 34px '+font;
  const size=Math.min(34,34*max/Math.max(1,g.measureText(t).width));
  g.font='bold '+size.toFixed(1)+'px '+font;
  if(!enamel) {g.fillStyle='#0b0b0ad9';g.fillText(t,center+1.3,28.6);}
  g.fillStyle=ink;g.fillText(t,center,27);
  g.font='bold 8px Arial,sans-serif';g.fillStyle=trim;
  const caption='ĐC: SỐ '+(1+id%198)+'  •  '+(garage?'DỊCH VỤ - PHỤ TÙNG':tea?'MỞ CỬA MỖI NGÀY':'KÍNH CHÀO QUÝ KHÁCH')+'  •  ĐT: 0900 000 '+(100+id%900);
  g.fillText(caption,center,50,max);
  for(const x of [7,W-7]) for(const y of [7,H-7]){
    g.fillStyle='rgba(0,0,0,.6)';g.fillRect(x-1,y,2.6,2.6);
    g.fillStyle='#e4dbbc';g.fillRect(x-1,y-1,1.8,1.8);
  }
  for(let k=0;k<110;k++) {
    g.fillStyle=k%3?'rgba(28,17,9,.135)':'rgba(249,232,205,.115)';
    g.fillRect(rnd()*W,rnd()*H,.6+rnd()*2, .5+rnd()*1.2);
  }
}

function paintSigns() {
  // a phone whose largest texture is shorter than the sheet gets it squeezed; the uv are fractions, so nothing else changes
  const H = Math.min(SIGN_H, gl.getParameter(gl.MAX_TEXTURE_SIZE)); if (!SIGN3.c) { SIGN3.c = cnv(2048, H); SIGN3.g = SIGN3.c.getContext('2d'); }
  const g = SIGN3.g; g.setTransform(1, 0, 0, H / SIGN_H, 0, 0); g.clearRect(0, 0, 2048, SIGN_H);
  for (const s of SIGN3.list) {
    g.save(); g.translate(s.x, s.y);
    if (s.tv) tvPaint(g, s);
    else if (s.kind === 'ben') benEnamel(g,s);
    else if (s.kind === 'tem') {   // stencil on paper: two lines split at | (6zn-phoviet.js)
      g.fillStyle = s.color; g.textAlign = 'center'; g.textBaseline = 'middle';
      s.text.split('|').forEach((t, k) => { let fs = k ? 34 : 40; g.font = 'bold ' + fs + 'px Arial, sans-serif'; const tw = g.measureText(t).width; if (tw > s.w - 10) fs = fs * (s.w - 10) / tw; g.font = 'bold ' + fs.toFixed(1) + 'px Arial, sans-serif'; g.fillText(t, s.w / 2, k ? 70 : 28); });
    } else if (s.kind === 'label') {
      let fs = 70; g.font = fs + 'px ' + SIGNFONT; const tw = g.measureText(s.text).width; if (tw > s.w - 20) fs = fs * (s.w - 20) / tw;
      g.font = fs.toFixed(1) + 'px ' + SIGNFONT; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.strokeText(s.text, s.w / 2, s.h / 2 + 4);
      g.fillStyle = s.color; g.fillText(s.text, s.w / 2, s.h / 2 + 4);
    } else if (!LOWEND && s.kind === 'shop') {
      paintShopFascia(g,s);
    } else {
      // a painted sheet-metal board, as over real shops: a strong colour, thick letters, a line under them
      const c = rgb01(s.color), l = c[0] * 0.35 + c[1] * 0.5 + c[2] * 0.15, hs = hash3(s.text.length, s.text.charCodeAt(0), s.text.charCodeAt(1) || 7) >>> 0, pale = hs % 4 === 0;
      const deep = '#' + c.map(v => Math.round(clamp(l > 0.5 ? v * 0.62 : v * 0.88, 0, 1) * 235).toString(16).padStart(2, '0')).join(''), ink = pale ? deep : l > 0.62 || hs % 3 ? '#f2e9d2' : '#ffe14a';
      g.fillStyle = pale ? '#cfcabb' : deep; g.fillRect(0, 0, s.w, s.h);
      const gr = g.createLinearGradient(0, 0, 0, s.h); gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.22)'); g.fillStyle = gr; g.fillRect(0, 0, s.w, s.h);
      g.fillStyle = pale ? deep : ink; g.globalAlpha = 0.9; g.fillRect(0, s.h - 13, s.w, 11); g.globalAlpha = 1;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 9px Arial, sans-serif'; g.fillStyle = pale ? '#fff' : deep; g.fillText(['UY TÍN - CHẤT LƯỢNG - GIÁ RẺ', 'PHỤC VỤ TẬN TÌNH - MỞ CỬA CẢ TUẦN', 'BÁN BUÔN - BÁN LẺ', 'KÍNH CHÀO QUÝ KHÁCH', 'GIA TRUYỀN - LÂU ĐỜI'][hs % 5], s.w / 2, s.h - 7);
      let fs = 38; const F = f => '900 ' + f + 'px "Arial Black", Arial, sans-serif'; g.font = F(fs); const tw = g.measureText(s.text).width; if (tw > s.w - 22) fs = fs * (s.w - 22) / tw;
      g.font = F(fs.toFixed(1)); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = pale ? '#fff' : 'rgba(0,0,0,0.45)'; g.strokeText(s.text, s.w / 2, 27); g.fillStyle = ink; g.fillText(s.text, s.w / 2, 27);
      // rust and dirt from the edges
      const r = mulberry32(hs); for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(70,45,25,${0.05 + r() * 0.12})`; const x = r() * s.w; g.fillRect(x, 0, 1 + r() * 2, 6 + r() * 30); }
    }
    g.restore();
  }
  if (TEX.signs) glUpdateTex(TEX.signs, SIGN3.c, true); else TEX.signs = glTex(SIGN3.c, false, true);
  // Keep the full-resolution GL texture. A font change recreates the source canvas.
  if (LOWEND) { SIGN3.c.width = SIGN3.c.height = 1; SIGN3.c = SIGN3.g = null; }
}

/* ---------- city geometry, grouped in chunks for culling ---------- */
const HSCALE = 1.5, TSCALE = 1.35, BASEY = 0.25;
const CH3 = { size: 880, o: -1000, map: new Map(), list: [], glob: null };
function chunkAt(x, z) {
  const i = Math.floor((x - CH3.o) / CH3.size), j = Math.floor((z - CH3.o) / CH3.size), key = i * 1000 + j;
  let c = CH3.map.get(key);
  if (!c) { c = { i, j, g: { ground: new Geo(), solid: new Geo(), thin: new Geo(), leaf: new Geo(true), house: new Geo(true), tower: new Geo(true), sign: new Geo(true), glow: new Geo(), nglow: new Geo() }, m: {} }; CH3.map.set(key, c); CH3.list.push(c); }
  return c;
}
// palette colour; ground colours carry their photo material (DET_MATS in 3a-gl.js)
const CMAT = { asphalt: 1, lot: 1, walk: 2, plaza: 3, prom: 3, alley: 3, court: 7, curb: 7, grass: 4, path: 5 };
const cc = k => CMAT[k] ? mat(rgb01(COL[k]), CMAT[k]) : rgb01(COL[k]);
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
// height grid for camera collision (max building height per 8x8 cell)
const HG = { s: 8, ox: WORLD.x0 - 40, oz: WORLD.y0 - 40, nx: Math.ceil((WORLD.x1 - WORLD.x0 + 80) / 8), nz: Math.ceil((WORLD.y1 - WORLD.y0 + 80) / 8), h: null };
HG.h = new Uint16Array(HG.nx * HG.nz);
function hgMark(x0, z0, x1, z1, h) {
  const i0 = Math.max(0, Math.floor((x0 - HG.ox) / HG.s)), i1 = Math.min(HG.nx - 1, Math.floor((x1 - HG.ox) / HG.s)), j0 = Math.max(0, Math.floor((z0 - HG.oz) / HG.s)), j1 = Math.min(HG.nz - 1, Math.floor((z1 - HG.oz) / HG.s));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = i + j * HG.nx; if (h > HG.h[k]) HG.h[k] = h; }
}
// tallest thing at a point (buildings, trees, and on the mainland the hills and karst peaks)
function heightAt(x, z) {
  const i = Math.floor((x - HG.ox) / HG.s), j = Math.floor((z - HG.oz) / HG.s), g = i < 0 || j < 0 || i >= HG.nx || j >= HG.nz ? 0 : HG.h[i + j * HG.nx];
  return x < LAND.x1 || ISL_READY ? Math.max(g, HILL.on ? Math.max(groundZ(x, z), x < LAND.x1 ? peakH(x, z) : 0) : landHeight(x, z)) : g;
}

// a facade wall with window UVs (cell width cw, floor height fh), from (ax,az) to (bx,bz)
function facade(g, ax, az, bx, bz, y0, y1, n, col, cw, fh, ou) {
  const len = Math.hypot(bx - ax, bz - az), cols = Math.max(1, Math.round(len / cw)), v1 = Math.max(1, Math.round((y1 - y0) / fh)) / 8, u0 = ou / 8, u1 = (ou + cols) / 8;
  g.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], n, col, [u0, 0, u1, 0, u1, v1, u0, v1]);
}
function plank(g, x, y, z, yaw, pitch, len, wid, th, col) {
  const ca = Math.cos(yaw), sa = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const f = [ca * cp, sp, sa * cp], r = [-sa, 0, ca], u = [-ca * sp, cp, -sa * sp];
  const P = (a, b, c) => [x + f[0] * a + r[0] * b + u[0] * c, y + f[1] * a + r[1] * b + u[1] * c, z + f[2] * a + r[2] * b + u[2] * c];
  const hw = wid / 2, ht = th / 2;
  g.quad(P(0, -hw, ht), P(len, -hw, ht), P(len, hw, ht), P(0, hw, ht), u, col);
  g.quad(P(0, -hw, -ht), P(len, -hw, -ht), P(len, hw, -ht), P(0, hw, -ht), [-u[0], -u[1], -u[2]], col);
  g.quad(P(0, hw, -ht), P(len, hw, -ht), P(len, hw, ht), P(0, hw, ht), r, col);
  g.quad(P(0, -hw, -ht), P(len, -hw, -ht), P(len, -hw, ht), P(0, -hw, ht), [-r[0], -r[1], -r[2]], col);
  g.quad(P(len, -hw, -ht), P(len, hw, -ht), P(len, hw, ht), P(len, -hw, ht), f, col);
}
// wheel: cylinder with its axis along local z
function wheel(g, cx, cy, cz, r, w, seg, col, hub) {
  for (let k = 0; k < seg; k++) {
    const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU, am = (a0 + a1) / 2;
    const p0 = [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r], p1 = [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r];
    g.quad([p0[0], p0[1], cz - w / 2], [p1[0], p1[1], cz - w / 2], [p1[0], p1[1], cz + w / 2], [p0[0], p0[1], cz + w / 2], [Math.cos(am), Math.sin(am), 0], col);
    g.tri([cx, cy, cz + w / 2], [p0[0], p0[1], cz + w / 2], [p1[0], p1[1], cz + w / 2], hub || col, [0, 0, 1]);
    g.tri([cx, cy, cz - w / 2], [p0[0], p0[1], cz - w / 2], [p1[0], p1[1], cz - w / 2], hub || col, [0, 0, -1]);
  }
}

function buildCity() {
  const gl0 = { land: new Geo(), water: new Geo() };
  CH3.glob = gl0;
  const L = -SHORE, R = SPAN + SHORE, ry0 = RIVER * CELL + MARG, ry1 = (RIVER + 1) * CELL - MARG;
  const prom = cc('prom'), wall = rgb01('#d9d3c4'), bank = rgb01('#5d5a52');
  // land slabs north/south of the river
  const slab = (x0, z0, x1, z1, sides) => {
    gl0.land.flat(x0, z0, x1, z1, 0, prom);
    if (sides.n) gl0.land.quad([x0, -16, z0], [x1, -16, z0], [x1, 0, z0], [x0, 0, z0], [0, 0, -1], sides.n);
    if (sides.s) gl0.land.quad([x0, -16, z1], [x1, -16, z1], [x1, 0, z1], [x0, 0, z1], [0, 0, 1], sides.s);
    gl0.land.quad([x0, -16, z0], [x0, -16, z1], [x0, 0, z1], [x0, 0, z0], [-1, 0, 0], wall);
    gl0.land.quad([x1, -16, z0], [x1, -16, z1], [x1, 0, z1], [x1, 0, z0], [1, 0, 0], wall);
  };
  slab(L, L, R, ry0, { n: wall, s: bank }); slab(L, ry1, R, R, { n: bank, s: wall });
  // the sea and the river share one water plane below street level
  gl0.water.flat(WORLD.x0 - 4000, WORLD.y0 - 4000, Math.max(SPAN + 6000, WORLD.x1 + 4000), WORLD.y1 + 4000, -7, cc('water'));
  // promenade railing and palms
  const rail = rgb01('#e6e0d2');
  if (!MERGED) for (const [x0, z0, x1, z1] of [[L, L, R, L + 3], [L, R - 3, R, R], [L, L, L + 3, R], [R - 3, L, R, R]]) {
    const segs = [[z0, z1]];
    if (x1 - x0 < 10) { segs.length = 0; segs.push([z0, ry0], [ry1, z1]); }
    // the west and east railings open where the sea bridges leave the city
    if (x1 - x0 < 10) for (const c of SEA_ROWS) for (let k = segs.length - 1; k >= 0; k--) { const [a, b] = segs[k]; if (a < c + SEA_BRIDGE_W && b > c - SEA_BRIDGE_W) segs.splice(k, 1, [a, c - SEA_BRIDGE_W], [c + SEA_BRIDGE_W, b]); }
    // (the south railing opens where the bridge to the south leaves, SBR in 1-core.js)
    if (z0 > SPAN) { gl0.land.box(x0, 0, z0, SBR[0] - SEA_BRIDGE_W, 5, z1, rail); gl0.land.box(SBR[0] + SEA_BRIDGE_W, 0, z0, x1, 5, z1, rail); continue; }
    if (x1 - x0 > 10 && z1 < 0) { gl0.land.box(x0, 0, z0, NBR[0] - SEA_BRIDGE_W, 5, z1, rail); gl0.land.box(NBR[0] + SEA_BRIDGE_W, 0, z0, x1, 5, z1, rail); continue; }   // (and the north's, NBR)
    for (const [a, b] of segs) gl0.land.box(x0, 0, a, x1, 5, b, rail);
  }
  // bridges: decks over the river at the bridge columns
  for (const bx of BRIDGES) {
    const x = bx * CELL, ch = chunkAt(x, (ry0 + ry1) / 2), g = ch.g.ground;
    g.box(x - MARG, -3, ry0, x + MARG, 0.1, ry1, cc('walk'), cc('walk'), true);
    for (const s of [-1, 1]) ch.g.solid.box(x + s * (MARG - 2) - 1.5, 0.1, ry0 - 2, x + s * (MARG - 2) + 1.5, 9, ry1 + 2, rail);
    // pillars
    for (let z = ry0 + 70; z < ry1 - 40; z += 120) ch.g.solid.box(x - MARG + 12, -16, z - 6, x + MARG - 12, -3, z + 6, rgb01('#7d7a72'));
  }
  buildEast(gl0);
  // regions: sidewalks and interiors
  for (const r of regions) buildRegion(r);
  buildStreets();   // lòng đường, vạch sơn, bó vỉa, góc phố (3v-streets.js)
  for (const b of buildings) buildBuilding(b);
  buildLand(gl0);
  buildSouth(gl0);
  buildNorth(gl0);
  buildMerge(gl0);
  buildBelt(gl0);
  buildIsland(gl0);   // the wild land round everything, beaches, the new ranges (3r-island.js)
  buildTuTien(gl0);   // the immortals' land and its avenue (3z6-tutien.js)
  buildFlyovers(); buildDeo();   // cầu vượt (3s-elev.js)
  buildCapLots();
  buildLandmarks();
  buildCityLife(); buildPlaces(); buildPhoViet(); buildXom(); buildNguoiViet(); buildViaHe(); buildBanSac(); buildKhuMoi(); buildQuanDoi(); buildNhapNgu(); buildThatViet(); prHouses(); prStreets(); buildRung(); buildPhoChoi(); buildCanCu(); buildTau(); buildLeHoi(); buildHangDong(); buildChoNoi(); buildBauTroi(); buildChuyenMa();     // quán nhậu, karaoke, phố đèn đỏ, chợ (6zj-citylife.js)   // tháp chuông, đình làng, vòng quay (6zc-regjobs.js)
  buildDoXe(); buildTranhTuong();   // car parks, painted walls (3y5-baixe.js)
  benStreet();
  khLeaves(); buildTrees(); buildLamps(); buildSignals();
  // finish meshes
  CH3.glob = { land: glMesh(gl0.land), water: glMesh(gl0.water) };
  let tris = 0;
  for (const c of CH3.list) {
    const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
    for (const k in c.g) { const g = c.g[k]; if (!g.ic) continue; for (let a = 0; a < 3; a++) { min[a] = Math.min(min[a], g.min[a]); max[a] = Math.max(max[a], g.max[a]); } (c.packed ||= {})[k] = cityPack(g); tris += g.ic / 3; }
    c.min = min; c.max = max; c.g = null;
  }
  R3.cityTris = tris;
}

// the east district's land slab, promenade railing and its two bridges over the strait
function buildEast(gl0) {
  const B = EBOUND, prom = cc('prom'), wall = rgb01('#d9d3c4'), rail = rgb01('#e6e0d2');
  gl0.land.flat(B.x0, B.y0, B.x1, B.y1, 0, prom);
  gl0.land.quad([B.x0, -16, B.y0], [B.x1, -16, B.y0], [B.x1, 0, B.y0], [B.x0, 0, B.y0], [0, 0, -1], wall);
  gl0.land.quad([B.x0, -16, B.y1], [B.x1, -16, B.y1], [B.x1, 0, B.y1], [B.x0, 0, B.y1], [0, 0, 1], wall);
  gl0.land.quad([B.x0, -16, B.y0], [B.x0, -16, B.y1], [B.x0, 0, B.y1], [B.x0, 0, B.y0], [-1, 0, 0], wall);
  gl0.land.quad([B.x1, -16, B.y0], [B.x1, -16, B.y1], [B.x1, 0, B.y1], [B.x1, 0, B.y0], [1, 0, 0], wall);
  if (!MERGED) {
  gl0.land.box(B.x1 - 3, 0, B.y0, B.x1, 5, B.y1, rail);
  gl0.land.box(B.x0, 0, B.y0, NBR[1] - SEA_BRIDGE_W, 5, B.y0 + 3, rail); gl0.land.box(NBR[1] + SEA_BRIDGE_W, 0, B.y0, B.x1, 5, B.y0 + 3, rail); gl0.land.box(B.x0, 0, B.y1 - 3, SBR[1] - SEA_BRIDGE_W, 5, B.y1, rail); gl0.land.box(SBR[1] + SEA_BRIDGE_W, 0, B.y1 - 3, B.x1, 5, B.y1, rail);
  let z = B.y0; for (const c of SEA_ROWS) { gl0.land.box(B.x0, 0, z, B.x0 + 3, 5, c - SEA_BRIDGE_W, rail); z = c + SEA_BRIDGE_W; } gl0.land.box(B.x0, 0, z, B.x0 + 3, 5, B.y1, rail);
  }
  for (const b of EBRIDGES) {
    const x0 = b.x0 - 10, x1 = b.x1 + 10, c = b.y, g = chunkAt((x0 + x1) / 2, c).g;
    if (c === AVE_Y) avePylons(g.solid, b.x0, b.x1, c);
    g.ground.box(x0, -3, c - SEA_BRIDGE_W, x1, 0.1, c + SEA_BRIDGE_W, cc('walk'), cc('walk'), true);
    g.ground.flat(x0, c - RW + 5, x1, c + RW - 5, 0.16, cc('asphalt'));
    for (let x = x0 + 20; x + 18 < x1; x += 32) g.ground.flat(x, c - 1.1, x + 18, c + 1.1, 0.22, cc('line'));
    if (!MERGED) for (const s of [-1, 1]) g.solid.box(x0, 0.1, c + s * (SEA_BRIDGE_W - 2) - 1.5, x1, 9, c + s * (SEA_BRIDGE_W - 2) + 1.5, rail);
    if (!MERGED) for (let x = x0 + 60; x < x1 - 20; x += 120) g.solid.box(x - 6, -16, c - SEA_BRIDGE_W + 12, x + 6, -3, c + SEA_BRIDGE_W - 12, rgb01('#7d7a72'));
  }
}

// the avenue's bridges (ĐẠI LỘ ĐÔNG TÂY) are cable-stayed: two pylons, each an H of two towers either side
// of the deck with a crossbeam, and fans of stay cables (thin ribbons) down to the deck both ways
function avePylons(g, x0, x1, c) {
  if (MERGED) return;   // the straits are land now (1f-merge.js): no cable-stayed bridge
  const L = x1 - x0, tower = rgb01('#d9d4c8'), cab = rgb01('#f1efe8'), top = 118, half = SEA_BRIDGE_W + 6;
  for (const px of [x0 + L * 0.3, x0 + L * 0.7]) {
    for (const s of [-1, 1]) g.box(px - 5, -16, c + s * half - 4, px + 5, top, c + s * half + 4, tower);
    for (const y of [top - 14, 46]) g.box(px - 4, y, c - half, px + 4, y + 8, c + half, tower);
    for (const s of [-1, 1]) for (const dir of [-1, 1]) for (let k = 1; k <= 5; k++) {
      const ax = px, ay = top - 8 - k * 9, az = c + s * half, bx = px + dir * k * L * 0.05, by = 6, bz = c + s * (SEA_BRIDGE_W - 4);
      g.quad([ax, ay + 0.7, az], [bx, by + 0.7, bz], [bx, by - 0.7, bz], [ax, ay - 0.7, az], [0, 0, s], cab);
      g.quad([ax, ay - 0.7, az], [bx, by - 0.7, bz], [bx, by + 0.7, bz], [ax, ay + 0.7, az], [0, 0, -s], cab);
    }
  }
}

function buildRegion(r) {
  const I = r.in, gg = r.g, cx = (I.x0 + I.x1) / 2, cz = (I.y0 + I.y1) / 2;
  const ch = chunkAt(r.cx, r.cy), g = ch.g.ground, S = ch.g.solid;
  const B = r.bound || { x0: -SHORE, y0: -SHORE, x1: SPAN + SHORE, y1: SPAN + SHORE };
  const clip = (x0, z0, x1, z1) => [Math.max(x0, B.x0), Math.max(z0, B.y0), Math.min(x1, B.x1), Math.min(z1, B.y1)];
  if (r.type === 'water') {
    // only the riverside walkways belong to the land
    const [a0, , a1] = clip(gg.x0, 0, gg.x1, 0);
    g.flat(a0, gg.y0, a1, I.y0, 0.1, cc('walk')); g.flat(a0, I.y1, a1, gg.y1, 0.1, cc('walk'));
    const rail = rgb01('#e6e0d2');
    for (const z of [I.y0 + 1.5, I.y1 - 1.5]) {
      const x0 = Math.max(I.x0, -SHORE), x1 = Math.min(I.x1, SPAN + SHORE);
      if (x1 <= x0) continue;
      if (z === 3452.5 && x0 <= 2280 && x1 >= 3050) benQuay(S, x0, x1, z, rail);
      else S.box(x0, 0.1, z - 1.2, x1, 6, z + 1.2, rail);
    }
    return;
  }
  const [gx0, gz0, gx1, gz1] = clip(gg.x0, gg.y0, gg.x1, gg.y1);
  g.flat(gx0, gz0, gx1, gz1, 0.1, walkTint(r));
  const [ix0, iz0, ix1, iz1] = clip(I.x0, I.y0, I.x1, I.y1), iw = ix1 - ix0, ih = iz1 - iz0;
  const Y = BASEY;
  const pond = (p) => { S.cyl(p.x, p.y, -0.5, 1.6, p.r + 3, 20, rgb01('#b9ad90'), rgb01('#b9ad90')); waterDisc(S, p.x, p.y, p.r - 1, 1.7); };
  switch (r.type) {
    case 'block':
      g.flat(ix0, iz0, ix1, iz1, Y, cc('court'));
      if (r.alley) { const a = r.alley; g.flat(a.x0, a.y0, a.x1, a.y1, Y + 0.05, cc('alley')); }
      break;
    case 'park':
      g.flat(ix0, iz0, ix1, iz1, Y, cc('grass'));
      g.flat(cx - 11, iz0, cx + 11, iz1, Y + 0.05, cc('path')); g.flat(ix0, cz - 11, ix1, cz + 11, Y + 0.05, cc('path'));
      for (const [a, b, c2, d] of [[ix0 + 38, iz0 + 38, ix1 - 38, iz0 + 54], [ix0 + 38, iz1 - 54, ix1 - 38, iz1 - 38], [ix0 + 38, iz0 + 38, ix0 + 54, iz1 - 38], [ix1 - 54, iz0 + 38, ix1 - 38, iz1 - 38]]) g.flat(a, b, c2, d, Y + 0.05, cc('path'));
      if (r.pond) pond(r.pond);
      for (let k = 0; k < 10; k++) { const bx = cx + (k % 2 ? 1 : -1) * (40 + (k >> 1) * 70), bz = cz + 20; bench(S, bx, bz, 0); }
      break;
    case 'pagoda':
      g.flat(ix0, iz0, ix1, iz1, Y, cc('brick'));
      for (let x = ix0 + 18; x < ix1; x += 18) g.flat(x - 0.4, iz0, x + 0.4, iz1, Y + 0.02, shade(cc('brick'), 0.8));
      for (let z = iz0 + 18; z < iz1; z += 18) g.flat(ix0, z - 0.4, ix1, z + 0.4, Y + 0.02, shade(cc('brick'), 0.8));
      if (r.pond) pond(r.pond);
      break;
    case 'downtown': {
      g.flat(ix0, iz0, ix1, iz1, Y, cc('plaza'));
      for (let x = ix0 + 40; x < ix1; x += 40) g.flat(x - 0.6, iz0, x + 0.6, iz1, Y + 0.02, shade(cc('plaza'), 0.88));
      for (let z = iz0 + 40; z < iz1; z += 40) g.flat(ix0, z - 0.6, ix1, z + 0.6, Y + 0.02, shade(cc('plaza'), 0.88));
      const f = r.fountain;
      S.cyl(f.x, f.y, 0, 5, f.r + 5, 24, rgb01('#d6d0c2'), rgb01('#d6d0c2'));
      waterDisc(S, f.x, f.y, f.r - 2, 5.1);
      S.cyl(f.x, f.y, 5, 16, 3, 8, rgb01('#d6d0c2'), rgb01('#cfe8f5'));
      S.cyl(f.x, f.y, 14, 15.5, 11, 12, rgb01('#d6d0c2'), rgb01('#2a6a8c'));
      break;
    }
    case 'tower':
      g.flat(ix0, iz0, ix1, iz1, Y, cc('plaza'));
      for (let x = ix0 + 40; x < ix1; x += 40) g.flat(x - 0.6, iz0, x + 0.6, iz1, Y + 0.02, shade(cc('plaza'), 0.9));
      for (let z = iz0 + 40; z < iz1; z += 40) g.flat(ix0, z - 0.6, ix1, z + 0.6, Y + 0.02, shade(cc('plaza'), 0.9));
      break;
    case 'port':
      g.flat(ix0, iz0, ix1, iz1, Y, cc('lot'));
      for (let z = iz0 + 150; z < iz1 - 40; z += 150) g.flat(ix0 + 20, z - 1.2, ix1 - 20, z + 1.2, Y + 0.04, rgb01('#d8c24a'));
      break;
    case 'mall':
      g.flat(ix0, iz0, ix1, iz1, Y, cc('lot'));
      for (const b of r.bays) { g.flat(b.x - 0.8, b.y, b.x + 0.8, b.y + b.h, Y + 0.04, cc('bay')); g.flat(b.x + b.w - 0.8, b.y, b.x + b.w + 0.8, b.y + b.h, Y + 0.04, cc('bay')); }
      break;
    case 'stadium': case 'police': case 'paint': case 'gas':
      g.flat(ix0, iz0, ix1, iz1, Y, cc('lot'));
      if (r.type === 'stadium') for (let x = ix0 + 20; x < ix1 - 20; x += 30) { g.flat(x - 0.8, iz0 + 10, x + 0.8, iz0 + 50, Y + 0.04, cc('bay')); g.flat(x - 0.8, iz1 - 50, x + 0.8, iz1 - 10, Y + 0.04, cc('bay')); }
      if (r.pumps) for (const p of r.pumps) { S.box(p.x - 6, Y, p.y - 8, p.x + 6, 15, p.y + 8, rgb01('#e8e6e0')); S.box(p.x - 6.3, 12, p.y - 8.3, p.x + 6.3, 15.5, p.y + 8.3, rgb01('#c62f2f')); S.box(p.x - 9, Y, p.y - 11, p.x + 9, 1.4, p.y + 11, rgb01('#9a9a96')); }
      break;
    case 'parking':
      g.flat(ix0, iz0, ix1, iz1, Y, cc('lot'));
      for (const b of r.bays) {
        g.flat(b.x - 0.8, b.y, b.x + 0.8, b.y + b.h, Y + 0.04, cc('bay')); g.flat(b.x + b.w - 0.8, b.y, b.x + b.w + 0.8, b.y + b.h, Y + 0.04, cc('bay'));
        const yy = b.top ? b.y : b.y + b.h; g.flat(b.x, yy - 0.8, b.x + b.w, yy + 0.8, Y + 0.04, cc('bay'));
      }
      break;
    case 'hospital':
      g.flat(ix0, iz0, ix1, iz1, Y, cc('plaza'));
      { const x0 = ix0 + 40, z0 = iz0 + ih * 0.7, red = rgb01('#d62839'); g.flat(x0, z0, x0 + 66, z0 + 2.5, Y + 0.04, red); g.flat(x0, z0 + 40, x0 + 66, z0 + 42.5, Y + 0.04, red); g.flat(x0, z0, x0 + 2.5, z0 + 42.5, Y + 0.04, red); g.flat(x0 + 63.5, z0, x0 + 66, z0 + 42.5, Y + 0.04, red); }
      break;
    case 'market':
      g.flat(ix0, iz0, ix1, iz1, Y, cc('court'));
      // string lights between stall rows
      if (r.bulbs) for (const b of r.bulbs) ch.g.glow.box(b.x - 1.2, 22, b.y - 1.2, b.x + 1.2, 24.4, b.y + 1.2, rgb01('#ffd98a'));
      break;
  }
}
function waterDisc(g, x, z, r, y) { const c = cc('water'); for (let k = 0; k < 20; k++) { const a0 = k / 20 * TAU, a1 = (k + 1) / 20 * TAU; g.tri([x, y, z], [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r], [x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], c, [0, 1, 0]); } }
function bench(g, x, z, a) {   // wooden slats on a cast-iron frame
  const c = Math.cos(a), n = Math.sin(a), wood = [0.55, 0.36, 0.22, 10], iron = [0.16, 0.17, 0.19, 18], at = (u, v) => [x + u * c - v * n, z + u * n + v * c];
  for (let k = 0; k < 4; k++) { const p = at(0, -2.1 + k * 1.3); g.rbox(p[0], p[1], a, 16, 1.05, 4.3, 4.75, wood); }
  for (let k = 0; k < 3; k++) { const p = at(0, 2.7 + k * 0.25); g.rbox(p[0], p[1], a, 16, 0.4, 5.6 + k * 1.6, 6.8 + k * 1.6, wood); }
  for (const u of [-6.6, 6.6]) { for (const v of [-2.3, 2.4]) { const p = at(u, v); g.rbox(p[0], p[1], a, 0.6, 0.6, 0, v > 0 ? 10 : 4.3, iron); } const q = at(u, 0); g.rbox(q[0], q[1], a, 0.6, 5.2, 3.8, 4.3, iron); g.rbox(q[0], q[1], a, 0.6, 5, 6.6, 7.1, iron); const p = at(u, -2.3); g.rbox(p[0], p[1], a, 0.6, 0.6, 4.3, 6.6, iron); }
}

function buildBuilding(b) {
  const ch = chunkAt((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2), S = ch.g.solid;
  const x0 = b.x0, x1 = b.x1, z0 = b.y0, z1 = b.y1, w = x1 - x0, d = z1 - z0, Y = BASEY;
  const wallC = rgb01(b.wall), roofC = rgb01(b.roof);
  const ou = (b.seed >>> 3) % 8;
  if (b.open) { buildHome(b); return; }   // a house you can walk into (6zl-homes.js)
  if (b.kind === 'xuong') { bsFactory(b, ch); return; }   // a workshop (6zo3-bansac.js)
  if (b.kind === 'stadium') { buildStadium(b, ch); return; }
  if (b.kind === 'pagoda') { buildPagoda(b, ch); return; }
  if (b.kind === 'choi') { bxBooth(b, S, ch); return; }   // the booth of a car park (3y5-baixe.js)
  if (b.kind === 'canopy') {
    const h = 46;
    for (const [px, pz] of [[x0 + 10, z0 + 10], [x1 - 10, z0 + 10], [x0 + 10, z1 - 10], [x1 - 10, z1 - 10]]) S.box(px - 2.5, Y, pz - 2.5, px + 2.5, h, pz + 2.5, rgb01('#d8d8d2'));
    S.box(x0, h, z0, x1, h + 6, z1, rgb01('#c62f2f'), rgb01('#f1f1ec'), true);
    ch.g.glow.quad([x0 + 6, h - 0.1, z0 + 6], [x1 - 6, h - 0.1, z0 + 6], [x1 - 6, h - 0.1, z1 - 6], [x0 + 6, h - 0.1, z1 - 6], [0, -1, 0], rgb01('#f3f6ff'));
    signBoard(ch, b.label, '#ffffff', 'label', x0 + w * 0.2, x1 - w * 0.2, z1 + 0.6, h + 0.4, h + 5.6, 'S');
    hgMark(x0, z0, x1, z1, h + 6);
    return;
  }
  if (b.kind === 'container') {
    // stacked shipping containers: one box per level, ribbed sides, doors on the short end
    for (let k = 0; k < b.lv; k++) {
      const c = rgb01(b.cols[k] || b.wall), y0 = Y + k * 26, y1 = y0 + 25;
      S.box(x0, y0, z0, x1, y1, z1, c, shade(c, 0.85));
      for (let x = x0 + 4; x < x1 - 2; x += 6) { S.box(x, y0 + 1.5, z0 - 0.5, x + 1.6, y1 - 1.5, z0, shade(c, 0.78)); S.box(x, y0 + 1.5, z1, x + 1.6, y1 - 1.5, z1 + 0.5, shade(c, 0.78)); }
    }
    hgMark(x0, z0, x1, z1, b.lv * 26);
    return;
  }
  if (b.kind === 'crane') {
    // gantry crane: four legs, two top beams and a hoist trolley
    const h = b.z, c = rgb01(b.wall), dark = rgb01('#3a3d42');
    for (const lx of [x0, x1]) for (const lz of [z0, z1]) S.box(lx - 3.5, Y, lz - 3.5, lx + 3.5, h, lz + 3.5, c);
    for (const lz of [z0, z1]) S.box(x0 - 4, h - 8, lz - 4, x1 + 4, h, lz + 4, c);
    for (const lx of [x0, x1]) S.box(lx - 3, h - 10, z0, lx + 3, h - 2, z1, c);
    const tz = lerp(z0, z1, (b.seed % 100) / 100 * 0.6 + 0.2);
    S.box(x0 - 2, h - 14, tz - 9, x1 + 2, h - 6, tz + 9, dark);
    S.box((x0 + x1) / 2 - 0.6, h * 0.45, tz - 0.6, (x0 + x1) / 2 + 0.6, h - 14, tz + 0.6, dark);
    S.box((x0 + x1) / 2 - 10, h * 0.45 - 4, tz - 6, (x0 + x1) / 2 + 10, h * 0.45, tz + 6, rgb01('#f4c430'));
    ch.g.glow.box((x0 + x1) / 2 - 1.5, h, tz - 1.5, (x0 + x1) / 2 + 1.5, h + 3, tz + 1.5, rgb01('#ff4040'));
    return;
  }
  if (b.kind === 'stall') {
    const h = b.z * 1.25, hb = h * 0.55;
    S.box(x0, Y, z0, x1, hb, z1, rgb01('#6b5a4a'));
    const c1 = roofC, c2 = rgb01(b.roof2), alongX = w >= d, n = Math.max(2, Math.round((alongX ? w : d) / 7));
    for (let k = 0; k < n; k++) {
      const col = k % 2 ? c2 : c1;
      if (alongX) S.gable(x0 + w * k / n, z0 - 2, x0 + w * (k + 1) / n, z1 + 2, hb, h - hb, col, col);
      else S.gable(x0 - 2, z0 + d * k / n, x1 + 2, z0 + d * (k + 1) / n, hb, h - hb, col, col);
    }
    hgMark(x0, z0, x1, z1, h);
    return;
  }
  const tower = b.kind === 'tower', civic = b.kind === 'civic';
  const h = tower ? b.z * TSCALE : civic ? b.z * 1.3 : b.z * HSCALE;
  const G2 = tower ? ch.g.tower : ch.g.house, cw = tower ? 18 : 16, fh = tower ? 34 : 30;
  const kt = kitBuilding(b, ch, h);   // the CC0 kit model (3n-kitmesh.js); 0 = the old facades
  if (!kt) {
  facade(G2, x0, z0, x1, z0, Y, h, [0, 0, -1], wallC, cw, fh, ou);
  facade(G2, x1, z1, x0, z1, Y, h, [0, 0, 1], wallC, cw, fh, ou + 1);
  facade(G2, x0, z1, x0, z0, Y, h, [-1, 0, 0], wallC, cw, fh, ou + 2);
  facade(G2, x1, z0, x1, z1, Y, h, [1, 0, 0], wallC, cw, fh, ou + 3);
  hgMark(x0, z0, x1, z1, h);
  // roof
  if (b.roofType === 'tile' || b.roofType === 'tin') {
    const rh = Math.min(w, d) * (b.roofType === 'tile' ? 0.34 : 0.2);
    S.gable(x0 - 1.5, z0 - 1.5, x1 + 1.5, z1 + 1.5, h, rh, roofC, shade(wallC, 0.85));
    hgMark(x0, z0, x1, z1, h + rh);
  } else {
    S.flat(x0, z0, x1, z1, h, roofC);
    const pc = shade(roofC, 0.82);
    if (tower || civic || w * d > 1800) {
      S.box(x0, h, z0, x1, h + 3, z0 + 1.6, pc); S.box(x0, h, z1 - 1.6, x1, h + 3, z1, pc);
      S.box(x0, h, z0, x0 + 1.6, h + 3, z1, pc); S.box(x1 - 1.6, h, z0, x1, h + 3, z1, pc);
    }
    for (const dt of b.det) {
      const dx = x0 + dt.x, dz = z0 + dt.y;
      switch (dt.t) {
        case 'tank': S.box(dx - dt.r * 0.8, h, dz - dt.r * 0.8, dx + dt.r * 0.8, h + 2.5, dz + dt.r * 0.8, rgb01('#5c5f66')); S.cyl(dx, dz, h + 2.5, h + 2.5 + dt.r * 1.5, dt.r, 8, rgb01('#c9cdd3'), rgb01('#e2e5e9')); break;
        case 'ac': S.box(dx, h, dz, dx + dt.w, h + 4.5, dz + dt.h, rgb01('#d6d6ce')); break;
        case 'plant': S.ico(dx, h + dt.r * 0.7, dz, dt.r, rgb01('#3e7d3a'), 0.8); break;
        case 'solar': S.quad([dx, h + 1, dz], [dx + dt.w, h + 1, dz], [dx + dt.w, h + 5, dz + dt.h], [dx, h + 5, dz + dt.h], [0, 0.8, -0.6], rgb01('#26385e')); break;
        case 'box': S.box(dx, h, dz, dx + dt.w, h + 9, dz + dt.h, rgb01('#60666f')); break;
      }
    }
    if (b.helipad) {
      const hx = (x0 + x1) / 2, hz = (z0 + z1) / 2, r = Math.min(w, d) * 0.3;
      S.cyl(hx, hz, h, h + 0.6, r, 24, rgb01('#464a52'), rgb01('#464a52'));
      const wc = rgb01('#e6e6dc');
      S.flat(hx - r * 0.34, hz - r * 0.42, hx - r * 0.2, hz + r * 0.42, h + 0.7, wc); S.flat(hx + r * 0.2, hz - r * 0.42, hx + r * 0.34, hz + r * 0.42, h + 0.7, wc); S.flat(hx - r * 0.2, hz - 0.07 * r, hx + r * 0.2, hz + 0.07 * r, h + 0.7, wc);
      ch.g.glow.box(hx - 1.5, h, hz - r - 1.5, hx + 1.5, h + 2, hz - r + 1.5, rgb01('#ff4040')); ch.g.glow.box(hx - 1.5, h, hz + r - 1.5, hx + 1.5, h + 2, hz + r + 1.5, rgb01('#ff4040'));
    }
  }
  }
  if (civic && b.label) civicDeco(b, ch, kt || h);
  if (b.sign) {
    const s = b.sign, f = b.front;
    if (f === 'N') signBoard(ch, s.text, s.color, 'shop', x0 + w * 0.08, x1 - w * 0.08, z0 - 1.2, 30, 0, 'N');
    else if (f === 'S') signBoard(ch, s.text, s.color, 'shop', x0 + w * 0.08, x1 - w * 0.08, z1 + 1.2, 30, 0, 'S');
    else if (f === 'W') signBoard(ch, s.text, s.color, 'shop', z0 + d * 0.08, z1 - d * 0.08, x0 - 1.2, 30, 0, 'W');
    else signBoard(ch, s.text, s.color, 'shop', z0 + d * 0.08, z1 - d * 0.08, x1 + 1.2, 30, 0, 'E');
  }
}
// sign quad on a facade. For N/S faces a,b run along x and c is the z plane; for W/E a,b run along z and c is x.
const SIGNGLOW = [];
function signBoard(ch, text, color, kind, a, b, c, y0, y1, face) {
  const s = signSlot(text, color, kind);
  let len = b - a, h;
  if (kind === 'shop') { len = Math.min(len, 46); h = len / 4; const m = (a + b) / 2; a = m - len / 2; b = m + len / 2; y1 = y0 + h; }
  else h = y1 - y0;
  const g = ch.g.sign, col = [1, 1, 1];
  let P, n;
  if (face === 'N') { P = [[b, y0, c], [a, y0, c], [a, y1, c], [b, y1, c]]; n = [0, 0, -1]; }
  else if (face === 'S') { P = [[a, y0, c], [b, y0, c], [b, y1, c], [a, y1, c]]; n = [0, 0, 1]; }
  else if (face === 'W') { P = [[c, y0, a], [c, y0, b], [c, y1, b], [c, y1, a]]; n = [-1, 0, 0]; }
  else { P = [[c, y0, b], [c, y0, a], [c, y1, a], [c, y1, b]]; n = [1, 0, 0]; }
  g.quad(P[0], P[1], P[2], P[3], n, col, [s.u0, s.v1, s.u1, s.v1, s.u1, s.v0, s.u0, s.v0]);
  if (!LOWEND && kind === 'shop') {
    const x=(P[0][0]+P[2][0])/2, z=(P[0][2]+P[2][2])/2, yaw=Math.atan2(-n[0],n[2]);
    const trim=[0.28,0.28,0.25,18], metal=[0.51,0.49,0.41,18];
    ch.g.solid.rbox(x-n[0]*.67,z-n[2]*.67,yaw,len+.68,1.20,y0-.34,y1+.27,trim,metal);
    ch.g.solid.rbox(x,z,yaw,len+.96,1.85,y1+.27,y1+.62,metal);
    // LED rail under the overhang. The night pass draws only the light strip.
    ch.g.glow.rbox(x+n[0]*.61,z+n[2]*.61,yaw,len*.87,.24,y1-.12,y1+.11,[1,.84,.62]);
  }
  if (kind === 'shop') { const mx = (P[0][0] + P[2][0]) / 2, mz = (P[0][2] + P[2][2]) / 2; SIGNGLOW.push({ x: mx + n[0] * 3, y: (y0 + y1) / 2, z: mz + n[2] * 3, s: len * 1.25, c: rgb01(color) }); }
}
function civicDeco(b, ch, h) {
  const x0 = b.x0, x1 = b.x1, z0 = b.y0, z1 = b.y1, w = x1 - x0, S = ch.g.solid;
  if (b.deco === 'stripe') { const c = rgb01('#1f3c88'); S.box(x0 - 0.6, h * 0.42, z0 - 0.6, x1 + 0.6, h * 0.42 + 4, z1 + 0.6, c); }
  if (b.deco === 'cross') {
    const cx = x0 + w * 0.82, red = rgb01('#d62839'), y = h * 0.62;
    ch.g.glow.box(cx - 3, y - 10, z1 + 0.3, cx + 3, y + 10, z1 + 1.5, red); ch.g.glow.box(cx - 10, y - 3, z1 + 0.3, cx + 10, y + 3, z1 + 1.5, red);
    S.cyl(cx, (z0 + z1) / 2, h, h + 0.5, 16, 16, rgb01('#f2f2ee'), rgb01('#f2f2ee'));
    S.flat(cx - 3.5, (z0 + z1) / 2 - 11, cx + 3.5, (z0 + z1) / 2 + 11, h + 0.6, red); S.flat(cx - 11, (z0 + z1) / 2 - 3.5, cx + 11, (z0 + z1) / 2 + 3.5, h + 0.6, red);
    signBoard(ch, b.label, '#d62839', 'label', x0 + w * 0.08, x0 + w * 0.68, z1 + 0.8, h * 0.52, h * 0.52 + 18, 'S');
    return;
  }
  if (b.deco === 'garage') {
    const dz = z1 + 0.25, gx0 = x0 + w * 0.2, gx1 = x1 - w * 0.2;
    S.quad([gx0, BASEY, dz], [gx1, BASEY, dz], [gx1, 30, dz], [gx0, 30, dz], [0, 0, 1], rgb01('#1d1b22'));
    ch.g.glow.box(gx0, 30, dz, gx1, 31.5, dz + 1, rgb01('#ff4f8b'));
    signBoard(ch, b.label, '#ff6aa3', 'label', x0 + w * 0.15, x1 - w * 0.15, z1 + 0.8, 34, 50, 'S');
    return;
  }
  signBoard(ch, b.label, b.labelColor === '#ffffff' ? '#e8eeff' : b.labelColor, 'label', x0 + w * 0.15, x1 - w * 0.15, z1 + 0.8, h * 0.56, h * 0.56 + 16, 'S');
}
function buildStadium(b, ch) {
  const S = ch.g.solid, cx = b.cx, cz = b.cy, rx = b.rx, ry = b.ry, H = 72, seg = 56;
  const wallC = rgb01(b.wall), roofC = rgb01(b.roof), s1 = rgb01('#c43e3a'), s2 = rgb01('#3c5caa'), pitch = rgb01('#348042');
  const P = (k, f, y) => { const a = k / seg * TAU; return [cx + Math.cos(a) * rx * f, y, cz + Math.sin(a) * ry * f]; };
  for (let k = 0; k < seg; k++) {
    const am = (k + 0.5) / seg * TAU, n = [Math.cos(am), 0, Math.sin(am)];
    S.quad(P(k, 1, 0), P(k + 1, 1, 0), P(k + 1, 1, H), P(k, 1, H), n, wallC);
    // stands slope down toward the pitch
    const sc = (k % 8) < 4 ? s1 : s2;
    S.quad(P(k, 0.97, H - 4), P(k + 1, 0.97, H - 4), P(k + 1, 0.7, 10), P(k, 0.7, 10), [-n[0] * 0.6, 0.8, -n[2] * 0.6], sc);
    S.quad(P(k, 0.7, 10), P(k + 1, 0.7, 10), P(k + 1, 0.68, 0.6), P(k, 0.68, 0.6), [-n[0], 0, -n[2]], wallC);
    // roof ring
    S.quad(P(k, 1.02, H + 2), P(k + 1, 1.02, H + 2), P(k + 1, 0.86, H + 6), P(k, 0.86, H + 6), [0, 1, 0], roofC);
    S.quad(P(k, 1, H), P(k + 1, 1, H), P(k + 1, 1.02, H + 2), P(k, 1.02, H + 2), n, roofC);
  }
  // pitch
  for (let k = 0; k < seg; k++) S.tri([cx, 0.6, cz], P(k + 1, 0.68, 0.6), P(k, 0.68, 0.6), pitch, [0, 1, 0]);
  const pw = rx * 0.55, ph = ry * 0.44, lc = rgb01('#eef2e6'), y = 0.7;
  S.flat(cx - pw, cz - ph, cx + pw, cz - ph + 1.6, y, lc); S.flat(cx - pw, cz + ph - 1.6, cx + pw, cz + ph, y, lc);
  S.flat(cx - pw, cz - ph, cx - pw + 1.6, cz + ph, y, lc); S.flat(cx + pw - 1.6, cz - ph, cx + pw, cz + ph, y, lc); S.flat(cx - 0.8, cz - ph, cx + 0.8, cz + ph, y, lc);
  hgMark(cx - rx, cz - ry, cx + rx, cz + ry, H);
}
function buildPagoda(b, ch) {
  const S = ch.g.solid, x0 = b.x0, x1 = b.x1, z0 = b.y0, z1 = b.y1, Y = BASEY;
  const stone = rgb01('#b9ad90'), wallC = rgb01('#7a2a20'), roofC = rgb01('#a8322a'), gold = rgb01('#e8b23a');
  S.box(x0 - 8, Y, z0 - 8, x1 + 8, 5, z1 + 8, stone);
  S.box(x0, 5, z0, x1, 32, z1, wallC);
  for (let k = 0; k <= 6; k++) { const x = x0 + (x1 - x0) * k / 6; S.box(x - 2.5, 5, z1 - 0.5, x + 2.5, 32, z1 + 2.5, rgb01('#5a1d15')); }
  S.hip(x0 - 14, z0 - 14, x1 + 14, z1 + 14, 32, 12, 26, roofC);
  S.box(x0 + 30, 44, z0 + 22, x1 - 30, 56, z1 - 22, wallC);
  S.hip(x0 + 18, z0 + 10, x1 - 18, z1 - 10, 56, 10, 24, roofC);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  S.cyl(cx, cz, 66, 74, 4, 8, gold, gold); S.cone(cx, cz, 74, 84, 4, 8, gold);
  for (const [px, pz] of [[x0 - 14, z0 - 14], [x1 + 14, z0 - 14], [x1 + 14, z1 + 14], [x0 - 14, z1 + 14]]) S.box(px - 2, 31, pz - 2, px + 2, 36, pz + 2, gold);
  hgMark(x0 - 14, z0 - 14, x1 + 14, z1 + 14, 84);
}
/* ---------- trees ----------
   Three kinds, picked by position (no random numbers, so the city stays the same): tall street
   trees with round crowns, flame trees with wide flat crowns and red flowers, and tiered trees.
   Crowns are lumpy icospheres (TREE_SUB subdivisions); the green picks up the leaf photo
   material, and vertex colours darken the undersides. */
const TREE_SUB = LOWEND ? 0 : 1;
const ICO = (() => {
  const t = (1 + Math.sqrt(5)) / 2;
  let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = Math.hypot(...v); return v.map(c => c / l); });
  let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const levels = [{ V, F }];
  for (let l = 0; l < 2; l++) {
    const V2 = V.slice(), F2 = [], mid = new Map();
    const m = (a, b) => { const k = a < b ? a * 1000 + b : b * 1000 + a; if (!mid.has(k)) { const v = [V[a][0] + V[b][0], V[a][1] + V[b][1], V[a][2] + V[b][2]], n = Math.hypot(...v); mid.set(k, V2.length); V2.push(v.map(c => c / n)); } return mid.get(k); };
    for (const [a, b, c] of F) { const ab = m(a, b), bc = m(b, c), ca = m(c, a); F2.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); }
    V = V2; F = F2; levels.push({ V, F });
  }
  return levels;
})();
// a lumpy crown: radius r, squashed vertically by sy, bumps from the seed
// leaf: the leaf picture round it (LEAF_T in 3x-plants.js), null: a bare lump (fruit, flowers)
// trunks, crowns, lamps, poles go into the chunk's `thin` mesh: between the eye and the player it opens up (uPeek in 3a-gl.js)
function crown(g, cx, cy, cz, r, sy, col, seed, sub, leaf) {
  if (LEAF.on && leaf !== null) { leafCloud(cx, cy, cz, r, sy, col, seed, leaf); r *= 0.74; col = mul3(leafCol(col), 0.4); sub = 0; }
  const L = ICO[sub === undefined ? TREE_SUB : sub], base = g.vc, mk = leaf === null ? 255 : 250;
  g.grow(L.V.length, L.F.length * 3);
  L.V.forEach((v, i) => {
    const d = 1 + ((hash3(seed, i, 7) % 1000) / 1000 - 0.5) * 0.36, sh = 0.62 + 0.38 * (v[1] * 0.5 + 0.5), tint = 0.92 + (hash3(seed, i, 11) % 100) / 600;
    g.v(cx + v[0] * r * d, cy + v[1] * r * sy * d, cz + v[2] * r * d, v, [col[0] * sh * tint, col[1] * sh * tint, col[2] * sh * tint, mk]);
  });
  const I = g.I;
  for (const [a, b, c] of L.F) {
    const A = L.V[a], B = L.V[b], C = L.V[c];
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    const out = (uy * vz - uz * vy) * (A[0] + B[0] + C[0]) + (uz * vx - ux * vz) * (A[1] + B[1] + C[1]) + (ux * vy - uy * vx) * (A[2] + B[2] + C[2]) > 0;
    I[g.ic++] = base + a; if (out) { I[g.ic++] = base + b; I[g.ic++] = base + c; } else { I[g.ic++] = base + c; I[g.ic++] = base + b; }
  }
}
// a tapered round branch from p0 to p1
function tube(g, p0, p1, r0, r1, seg, col) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2], l = Math.hypot(dx, dy, dz) || 1, d = [dx / l, dy / l, dz / l];
  const ref = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]]; const ul = Math.hypot(...u); u = u.map(c => c / ul);
  const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  for (let k = 0; k < seg; k++) {
    const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU, am = (a0 + a1) / 2;
    const P = (p, r, a) => [p[0] + (u[0] * Math.cos(a) + w[0] * Math.sin(a)) * r, p[1] + (u[1] * Math.cos(a) + w[1] * Math.sin(a)) * r, p[2] + (u[2] * Math.cos(a) + w[2] * Math.sin(a)) * r];
    g.quad(P(p0, r0, a0), P(p0, r0, a1), P(p1, r1, a1), P(p1, r1, a0), [u[0] * Math.cos(am) + w[0] * Math.sin(am), u[1] * Math.cos(am) + w[1] * Math.sin(am), u[2] * Math.cos(am) + w[2] * Math.sin(am)], col);
  }
}
const TREE_BARK = ['#5b4330', '#6a5240', '#4d3b2c'], FLOWER = ['#e0472a', '#f05a2a', '#d93a2b'];
function buildTrees() {
  for (const t of trees) {
    const ch = chunkAt(t.x, t.y), S = ch.g.thin, h = t.z * 1.15, hs = hash3(t.x | 0, t.y | 0, 31), kind = hs % 10 < 6 ? 0 : hs % 10 < 8 ? 1 : 2;
    const bark = mat(rgb01(TREE_BARK[hs % 3]), 10), seed = hs >>> 4;
    // A raised root collar and uneven exposed roots on unpaved ground.
    if (LEAF.on && !LOWEND && stWhite(t) > 60 && hs % 3 === 0) {
      for (let k = 0; k < 4; k++) {
        const a = hs % 31 + k * 1.57 + leafRnd(seed, k, 8) * 0.46, l = 4 + leafRnd(seed, k, 9) * 3;
        tube(S, [t.x, 3.6, t.y], [t.x + l * Math.cos(a), 0.05, t.y + l * Math.sin(a)], 1.56, 0.38, 4, bark);
      }
    }
    // every tree its own shade (yellower or bluer green), and a lighter, sunlit cap on each leaf cluster
    const dv = ((hs >>> 8) % 100) / 100 - 0.5, tc = c => { const k = rgb01(c); return [k[0] * (1 + dv * 0.22), k[1] * (1 + dv * 0.06), k[2] * (1 - dv * 0.2)]; };
    const lit = c => { const k = tc(c); return [Math.min(1, k[0] * 1.2 + 0.03), Math.min(1, k[1] * 1.18 + 0.04), Math.min(1, k[2] * 1.08)]; };
    if (kind === 1) {
      // flame tree: short trunk, branches spread wide, flat crown with red flowers
      const top = h * 0.42;
      loft(S, [[0, 2.9, 2.9, t.x, t.y], [2, 2.2, 2.2, t.x, t.y], [top, 1.7, 1.7, t.x, t.y]], 7, bark, false, false);
      t.blobs.forEach((b, i) => {
        const bx = t.x + b.dx * 1.6, bz = t.y + b.dy * 1.6, by = h * 0.66 + (i % 2) * 3;
        tube(S, [t.x, top - 2, t.y], [bx, by - 2, bz], 1.5, 0.7, 5, bark);
        crown(S, bx, by, bz, b.r * 1.15, 0.46, tc(b.c), seed + i, undefined, i % 3 === 2 ? 'feather' : 'bloom');
        if (LEAF.on) return;
        if (!LOWEND) crown(S, bx - b.r * 0.2, by + b.r * 0.36, bz + b.r * 0.15, b.r * 0.62, 0.42, lit(b.c), seed + 70 + i, 0);
        for (let k = 0; k < 2; k++) { const a = (hash3(seed, i, k) % 628) / 100; crown(S, bx + Math.cos(a) * b.r * 0.6, by + b.r * 0.32, bz + Math.sin(a) * b.r * 0.6, b.r * 0.32, 0.6, rgb01(FLOWER[(i + k) % 3]), seed + 50 + i * 3 + k, 0); }
      });
    } else if (kind === 2) {
      // tiered tree: straight trunk, three flat layers of leaves getting smaller toward the top
      loft(S, [[0, 2.6, 2.6, t.x, t.y], [1.5, 1.9, 1.9, t.x, t.y], [h * 0.86, 1.1, 1.1, t.x, t.y]], 7, bark, false, true);
      const c = tc(t.blobs[0].c);
      [[0.46, 1.25], [0.64, 0.95], [0.8, 0.66], [0.92, 0.38]].forEach(([fy, fr], i) => {
        const a = i * 1.3, off = t.r * 0.12;
        crown(S, t.x + Math.cos(a) * off, h * fy, t.y + Math.sin(a) * off, t.r * fr, LEAF.on ? 0.32 : 0.24, c, seed + i, undefined, 'heart');
      });
    } else {
      // street tree: tall trunk forking into branches under a cluster of round crowns
      const top = h * 0.58;
      loft(S, [[0, 2.8, 2.8, t.x, t.y], [1.8, 2.0, 2.0, t.x, t.y], [top, 1.35, 1.35, t.x, t.y]], 7, bark, false, false);
      t.blobs.forEach((b, i) => {
        const bx = t.x + b.dx, bz = t.y + b.dy, by = h * (0.76 + leafRnd(seed, i, 52) * 0.12) + b.r * 0.15;
        tube(S, [t.x, top - 3, t.y], [bx, by - b.r * 0.4, bz], 1.3, 0.6, 5, bark);
        crown(S, bx, by, bz, b.r * 1.05, 0.86, tc(b.c), seed + i, undefined, seed & 1 ? 'broad' : 'heart');
        if (LEAF.on) return;
        if (!LOWEND) crown(S, bx - b.r * 0.25, by + b.r * 0.5, bz + b.r * 0.2, b.r * 0.58, 0.7, lit(b.c), seed + 70 + i, 0);
      });
      crown(S, t.x, h * 0.95 + t.r * 0.2, t.y, t.r * 0.55, 0.8, lit(t.blobs[t.blobs.length - 1].c), seed + 9, undefined, seed & 1 ? 'broad' : 'heart');
    }
    hgMark(t.x - 3, t.y - 3, t.x + 3, t.y + 3, h * 0.5);
  }
  // coconut palms: a curved ringed trunk, drooping fronds with leaflets, a bunch of coconuts
  const ptrunk = rgb01('#8a6a42'), ring = rgb01('#6e5233'), frond = rgb01('#4a8f3c'), frond2 = rgb01('#3a7a30'), nut = rgb01('#5d7a2a');
  for (const p of palms) {
    const ch = chunkAt(p.x, p.y), S = ch.g.thin, h = 70 + (p.r - 16) * 3, ca = Math.cos(p.rot), sa = Math.sin(p.rot), hs = hash3(p.x | 0, p.y | 0, 17);
    const pts = []; for (let k = 0; k <= 6; k++) { const f = k / 6, bend = f * f * h * 0.16; pts.push([p.x + ca * bend, f * h, p.y + sa * bend]); }
    for (let k = 0; k < 6; k++) tube(S, pts[k], pts[k + 1], 2.3 - k * 0.12, 2.18 - k * 0.12, 7, k % 2 ? ptrunk : ring);
    const top = pts[6];
    if (LEAF.on) { const c2 = mul3(leafCol(frond, 1.1), 1).map((v, i) => v * [1.12, 0.82, 0.95][i]), gl2 = ch.g.leaf; for (let k = 0; k < 13; k++) palmFrond(gl2, top, p.rot + k * 2.39996, p.r * (1.5 + (k % 3) * 0.12), k, mul3(c2, 0.85 + (hs + k * 7) % 10 / 30)); }
    else    for (let k = 0; k < 9; k++) {
      const a = p.rot + k * TAU / 9 + (hs % 7) * 0.05, fa = Math.cos(a), fs = Math.sin(a), len = p.r * 1.45, col = k % 2 ? frond : frond2;
      let prev = top;
      for (let j = 1; j <= 4; j++) {
        const f = j / 4, cur = [top[0] + fa * len * f, top[1] + 4 * f - 22 * f * f * (0.8 + (k % 3) * 0.15), top[2] + fs * len * f];
        tube(S, prev, cur, 0.5, 0.4, 3, col);
        // leaflets on both sides, seen from above and below
        const wdt = 5.5 * (1 - f * 0.55), sx = -fs * wdt, sz = fa * wdt, drop = 2.2;
        for (const sd of [-1, 1]) {
          const a1 = prev, b1 = cur, c1 = [cur[0] + sx * sd, cur[1] - drop, cur[2] + sz * sd], d1 = [prev[0] + sx * sd, prev[1] - drop, prev[2] + sz * sd];
          S.quad(a1, b1, c1, d1, [0, 1, 0], col); S.quad(a1, b1, c1, d1, [0, -1, 0], col);
        }
        prev = cur;
      }
    }
    for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.4; crown(S, top[0] + Math.cos(a) * 2.6, top[1] - 3, top[2] + Math.sin(a) * 2.6, 1.7, 1, nut, hs + k, 0, null); }
  }
}
const LAMPHALO = [];
function buildLamps() {
  const pole = [0.5, 0.53, 0.53, 18], head = [0.34, 0.36, 0.38, 18], bulb = rgb01('#ffe6b0');
  for (const Lp of lamps) {
    const ch = chunkAt(Lp.x, Lp.y), S = ch.g.thin;
    if (Lp.big) {
      S.rbox(Lp.x, Lp.y, 0, 4, 4, 0, 150, pole);
      const a = Math.atan2(SPAN / 2 - Lp.y, SPAN / 2 - Lp.x);
      S.rbox(Lp.x, Lp.y, a, 6, 22, 150, 162, head);
      ch.g.glow.rbox(Lp.x + Math.cos(a) * 3.2, Lp.y + Math.sin(a) * 3.2, a, 0.6, 20, 151, 161, bulb);
      LAMPHALO.push({ x: Lp.x + Math.cos(a) * 4, y: 156, z: Lp.y + Math.sin(a) * 4, s: 70 });
      continue;
    }
    // the arm reaches toward the nearest road centreline
    const nx = Math.round(Lp.x / CELL) * CELL, nz = Math.round(Lp.y / CELL) * CELL, dx = nx - Lp.x, dz = nz - Lp.y;
    let a;
    if (Lp.a !== undefined) a = Lp.a;
    else if (Math.abs(Math.abs(dx) - Math.abs(dz)) < 4) a = Math.atan2(dz, dx); else if (Math.abs(dx) < Math.abs(dz)) a = Math.atan2(0, dx || 1); else a = Math.atan2(dz || 1, 0);
    const z0 = Lp.z || 0, hh = 62 + z0, al = 13, ex = Lp.x + Math.cos(a) * al, ez = Lp.y + Math.sin(a) * al;   // Lp.z: on a raised road (1i-elev.js)
    // a tapered galvanised post on a concrete foot, a door for the wires, a bent arm
    S.rbox(Lp.x, Lp.y, a, 4.4, 4.4, z0, z0 + 1, [0.6, 0.59, 0.56, 7]); S.cyl(Lp.x, Lp.y, z0 + 1, z0 + 14, 1.15, 10, pole, pole); S.cyl(Lp.x, Lp.y, z0 + 14, z0 + 38, 0.92, 10, pole, pole); S.cyl(Lp.x, Lp.y, z0 + 38, hh - 3, 0.72, 8, pole, pole);
    S.rbox(Lp.x + Math.cos(a) * 1.1, Lp.y + Math.sin(a) * 1.1, a, 0.3, 1.1, z0 + 5, z0 + 8.4, head);
    plank(S, Lp.x, hh - 3.6, Lp.y, a, 0.62, 5, 1, 1, pole); plank(S, Lp.x + Math.cos(a) * 3.9, hh - 0.8, Lp.y + Math.sin(a) * 3.9, a, 0.08, al - 2, 1, 1, pole);
    S.rbox(ex, ez, a, 8, 4, hh - 1, hh + 1.8, head);
    ch.g.glow.rbox(ex, ez, a, 6, 2.8, hh - 1.6, hh - 0.9, bulb);
    LAMPHALO.push({ x: ex, y: hh - 3, z: ez, s: 26 });
  }
}
const SIGLAMPS = [];
function buildSignals() {
  const dark = [0.1, 0.105, 0.11, 18], post = [0.5, 0.53, 0.53, 18];
  for (const s of signals) {
    const ch = chunkAt(s.x, s.y), S = ch.g.thin, face = s.a + Math.PI, c = Math.cos(face), n = Math.sin(face), px = s.x - c * 1.6, pz = s.y - n * 1.6;
    // a round post behind the lamps, a sheet-metal box with a hood over each lens
    S.rbox(px, pz, face, 4, 4, 0, 0.8, [0.6, 0.59, 0.56, 7]); S.cyl(px, pz, 0.8, 50, 0.85, 10, post, dark);
    for (const y of [32, 45]) S.rbox(px + c * 0.8, pz + n * 0.8, face, 2, 1, y, y + 0.8, post);
    S.rbox(s.x + c * 0.9, s.y + n * 0.9, face, 2.6, 5, 30.6, 46.6, dark);
    for (let k = 0; k < 3; k++) { const y = 43 - k * 4.6; plank(S, s.x + c * 2.1, y + 2.1, s.y + n * 2.1, face, -0.12, 2.6, 4.4, 0.25, dark); for (const q of [-2.1, 2.1]) plank(S, s.x + c * 2.1 - n * q, y + 1.2, s.y + n * 2.1 + c * q, face, -0.1, 1.9, 0.25, 1.9, dark); }
    const fx = s.x + Math.cos(face) * 2.3, fz = s.y + Math.sin(face) * 2.3;
    SIGLAMPS.push({ s, x: fx, z: fz, a: face });
  }
}
