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
  const n=g.vc, small=n<65536;
  return {P:g.P.slice(0,n*3),N:g.N.slice(0,n*4),C:g.C.slice(0,n*4),U:g.U && g.U.slice(0,n*2),
    I:small?new Uint16Array(g.I.subarray(0,g.ic)):g.I.slice(0,g.ic),vc:n,ic:g.ic,uv:g.uv,min:g.min,max:g.max};
}
function cityUse(c) {
  if (!c.packed) return;
  c.seen=R3.frame;
  if (CITY_CACHE.live.has(c)) return;
  c.gpuBytes=0;
  for (const k in c.packed) {
    const g=c.packed[k];
    c.m[k]=glMesh(g);
    c.gpuBytes+=g.P.byteLength+g.N.byteLength+g.C.byteLength+g.I.byteLength+(g.uv?g.U.byteLength:0);
  }
  CITY_CACHE.bytes+=c.gpuBytes;
  CITY_CACHE.live.add(c); CITY_CACHE.uploads++;
}
function cityTrim() {
  const cfg=GAME_CONFIG.mobile;
  if (R3.frame % (LOWEND ? cfg.trimFrames : 30)) return;
  // Prefer cold chunks. The limit is soft so fast camera turns cannot evict visible geometry.
  const budget=LOWEND ? cfg.cityMiB*1024*1024 : Infinity;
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
