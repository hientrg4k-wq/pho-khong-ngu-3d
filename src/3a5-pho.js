/* ---------- Chi tiết gần và phản chiếu môi trường ----------
   Only create the second renderer when explicitly needed. On mobile auto the
   main pass uses the current sky and short screen-space reflection rays. */
const CITY_ENV = { api: '', probe: null, tex: null, busy: false, failed: false, stamp: -10, cells: null, x: Infinity, z: Infinity };
function cityEnvWanted() {
  return GFX.ultra || (!LOWEND && GFX.level === 'high' && GFX.pick === 'high');
}
async function cityEnvOpen() {
  const e = CITY_ENV;
  e.busy = true;
  let url;
  try {
    // Keep one module instance across preset switches and device recovery.
    if (!e.kit) {
      const packed = Uint8Array.from(atob(CITY_PROBE_DATA), ch => ch.charCodeAt(0));
      const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
      url = URL.createObjectURL(new Blob([await new Response(stream).arrayBuffer()], { type: 'text/javascript' }));
      e.kit = await import(url);
    }
    const p = await e.kit.createProbe(LOWEND ? 64 : 128, e.forceGL);
    if (!cityEnvWanted()) { p.close(); return; }
    e.probe = p; e.api = p.api; e.error = undefined; e.stamp = -10;
  } catch (err) { e.failed = true; e.error = String(err); }
  finally { if (url) URL.revokeObjectURL(url); e.busy = false; }
}
function cityEnvClose() {
  const e = CITY_ENV;
  if (e.tex) gl.deleteTexture(e.tex);
  e.tex = null; e.cells = null; e.api = ''; e.x = Infinity;
  const p = e.probe; e.probe = null;
  if (p) p.close();
}
function cityBlocks(e, x, z) {
  if (!e.cells) {
    e.cells = new Map();
    const add = o => {
      const key = Math.floor(o.x / 512) * 65536 + Math.floor(o.z / 512);
      if (!e.cells.has(key)) e.cells.set(key, []);
      e.cells.get(key).push(o);
    };
    for (const b of buildings) add({x:(b.x0+b.x1)/2,z:(b.y0+b.y1)/2,w:b.x1-b.x0,d:b.y1-b.y0,
      h:b.z*(b.kind==='tower'?TSCALE:HSCALE),color:b.wall||'#888888',sign:b.sign && b.sign.color});
    for (const t of trees) add({tree:true,x:t.x,z:t.y,h:t.z*0.9,r:Math.max(6,t.r||t.z*0.37)});
  }
  const out = [], i = Math.floor(x/512), j = Math.floor(z/512);
  for (let a=i-3;a<=i+3;a++) for (let b=j-3;b<=j+3;b++) {
    const chunk = e.cells.get(a*65536+b); if (!chunk) continue;
    for (const o of chunk) {
      const d = dist2(x,z,o.x,o.z);
      if (d > (o.tree ? 450*450 : 1400*1400)) continue;
      if (!o.tree && Math.abs(o.x-x)<o.w/2 && Math.abs(o.z-z)<o.d/2) continue;
      o.range=d; out.push(o);
    }
  }
  return out.sort((a,b)=>a.range-b.range);
}
function cityEnvTick() {
  const e = CITY_ENV;
  if (!cityEnvWanted()) { if (e.probe) cityEnvClose(); return; }
  if (e.failed || e.busy || document.hidden || !FX.on) return;
  if (e.probe && e.probe.lost) {
    e.forceGL = e.api === 'WebGPU';
    e.failed = !e.forceGL;
    cityEnvClose();
    return;
  }
  if (!e.probe) {
    if (typeof DecompressionStream === 'undefined') { e.failed=true; return; }
    if (typeof CITY_PROBE_DATA === 'undefined') { if (typeof BOOT !== 'undefined') BOOT.more('probedata'); return; }
    cityEnvOpen(); return;
  }
  const x=R3.eye[0], z=R3.eye[2], n=R3.night;
  if (R3.time-e.stamp < (LOWEND?1.1:0.45) || (dist2(x,z,e.x,e.z)<48*48 && Math.abs(n-e.n)<0.07)) return;
  e.stamp=R3.time;
  try {
    const img=e.probe.draw(x,Math.max(12,Math.min(R3.eye[1],32)),z,n,cityBlocks(e,x,z));
    gl.activeTexture(gl.TEXTURE15);
    if (!e.tex) {
      e.tex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,e.tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    }
    gl.bindTexture(gl.TEXTURE_2D,e.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.generateMipmap(gl.TEXTURE_2D);
    e.x=x; e.z=z; e.n=n;
  } catch (err) { e.forceGL=e.api==='WebGPU'; e.failed=!e.forceGL; e.error=String(err); cityEnvClose(); }
  finally { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false); gl.activeTexture(gl.TEXTURE0); }
}

// Keep compact CPU arrays for distant districts. Upload on visibility, including
// mirrors and shadow casters. Release GPU buffers once well outside the fog.
// The collision grid and path finding are independent of the cache.
const CITY_CACHE = { live:new Set(), uploads:0, evicted:0, bytes:0 };
function cityPack(g) {
  const n=g.vc, small=n<65536, bands=cityBands(g);
  return {P:g.P.slice(0,n*3),N:g.N.slice(0,n*4),C:g.C.slice(0,n*4),U:g.U && g.U.slice(0,n*2),
    I:small?new Uint16Array(bands.I):bands.I,far:bands.far,vc:n,ic:g.ic,uv:g.uv,min:g.min,max:g.max};
}
// Big triangles first, then small, then tiny. A distant district draws only the front of the list:
// what is left out would cover less than a pixel there, so nothing seems to vanish and no second mesh is needed.
function cityBands(g) {
  const [a1,a2]=GAME_CONFIG.city.area, p=g.P, n=g.ic, B=[[],[],[]];
  for (let t=0;t<n;t+=3) {
    const a=g.I[t]*3,b=g.I[t+1]*3,c=g.I[t+2]*3;
    const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,s=Math.sqrt(x*x+y*y+z*z)/2;
    B[s>=a2?0:s>=a1?1:2].push(g.I[t],g.I[t+1],g.I[t+2]);
  }
  const I=new Uint32Array(n); let k=0; for (const l of B) { I.set(l,k); k+=l.length; }
  return {I,far:[B[0].length+B[1].length,B[0].length]};
}
function cityUse(c) {
  if (!c.packed) return;
  c.seen=R3.frame;
  if (CITY_CACHE.live.has(c)) return;
  c.gpuBytes=0;
  for (const k in c.packed) {
    const g=c.packed[k];
    c.m[k]=glMesh(g); c.m[k].far=g.far; c.m[k].all=g.ic;
    c.gpuBytes+=g.P.byteLength+g.N.byteLength+g.C.byteLength+g.I.byteLength+(g.uv?g.U.byteLength:0);
  }
  CITY_CACHE.bytes+=c.gpuBytes;
  CITY_CACHE.live.add(c); CITY_CACHE.uploads++;
}
// Distance from the camera to the nearest side of a district.
function cityFrom(c) {
  const x=R3.eye[0],z=R3.eye[2];
  return Math.hypot(Math.max(c.min[0]-x,0,x-c.max[0]),Math.max(c.min[2]-z,0,z-c.max[2]));
}
function cityCfg() { return gfx().city || (LOWEND ? GAME_CONFIG.city.phone : GAME_CONFIG.city.pc); }
// Sending a district to the card takes time, and a quick turn used to send a dozen in one frame. Close ones still go at
// once; further ones share `frame` MiB a frame and appear a moment later. After a jump of the camera everything goes at once.
const CITY_FLOW = { frame:-1, left:0, x:Infinity, z:Infinity, jump:0, late:0, ahead:0, i:0 };
function cityReady(c) {
  if (!c.packed || CITY_CACHE.live.has(c)) { cityUse(c); return true; }
  const F=CITY_FLOW;
  if (R3.frame>F.jump && cityFrom(c)>cityCfg().near) {
    if (F.left<=0) { F.late++; return false; }
  }
  cityUse(c); F.left-=c.gpuBytes; return true;
}
function cityFlow() {
  const F=CITY_FLOW, cfg=cityCfg(), x=R3.eye[0], z=R3.eye[2];
  if (dist2(x,z,F.x,F.z)>cfg.jump*cfg.jump) F.jump=R3.frame+2;
  F.x=x; F.z=z; F.left=cfg.frame*1048576; F.late=0;
}
// After the picture is drawn: use what is left of the allowance for districts all round, so that they are there when the camera turns.
function cityAhead() {
  const F=CITY_FLOW, cfg=cityCfg(), L=CH3.list, room=cfg.mib*1048576*0.9;
  if (F.late || F.left<cfg.frame*524288 || R3.frame%2) return;
  for (let k=0;k<48;k++) {
    const c=L[F.i=(F.i+1)%L.length];
    if (!c.packed || CITY_CACHE.live.has(c) || cityFrom(c)>Math.min(cfg.ahead,R3.fog[1])) continue;
    if (CITY_CACHE.bytes+cityBytes(c)>room) continue;
    cityUse(c); F.ahead++; return;
  }
}
const cityBytes=c=>{ if (!c.size) { c.size=0; for (const k in c.packed) { const g=c.packed[k]; c.size+=g.P.byteLength+g.N.byteLength+g.C.byteLength+g.I.byteLength+(g.uv?g.U.byteLength:0); } } return c.size; };
// How much of each mesh this distance needs (0 all, 1 without tiny, 2 without small triangles).
function cityDetail(c) {
  const [d1,d2]=cityCfg().lod, d=cityFrom(c)/eased('far'), l=d>d2?2:d>d1?1:0;
  for (const k in c.m) { const m=c.m[k]; if (!m || !m.far) continue; m.n=l?m.far[l-1]:m.all; m.tris=m.n/3; }
}
function cityTrim() {
  const cfg=GAME_CONFIG.mobile;
  if (R3.frame % (LOWEND ? cfg.trimFrames : 30)) return;
  // Prefer cold chunks. The limit is soft so fast camera turns cannot evict visible geometry.
  const budget=cityCfg().mib*1048576;
  const candidates=CITY_CACHE.bytes>budget
    ? [...CITY_CACHE.live].sort((a,b)=>a.seen-b.seen) : CITY_CACHE.live;
  const x=R3.eye[0], z=R3.eye[2], r=R3.fog[1]+650;
  for (const c of candidates) {
    const age=R3.frame-c.seen;
    const cold=age>=120 && (x<c.min[0]-r || x>c.max[0]+r || z<c.min[2]-r || z>c.max[2]+r);
    if (!cold && (CITY_CACHE.bytes<=budget || age<cfg.holdFrames)) continue;
    for (const k in c.packed) {
      const m=c.m[k]; gl.deleteVertexArray(m.vao); for (const b of m.bufs) gl.deleteBuffer(b); delete c.m[k];
    }
    CITY_CACHE.bytes-=c.gpuBytes;
    CITY_CACHE.live.delete(c); CITY_CACHE.evicted++;
  }
}
