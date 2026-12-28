/* =====================================================================
   3z5-chieu.js: spells and other effects of the Eteru VFX library (3z4-chieudata.js, Apache 2.0) drawn into the picture of the game.
   The library makes Three.js objects; a Three.js renderer on the game's own WebGL context draws them into the buffer in use, over the
   finished city and with its depth, so houses hide them and the bloom of the game works on them. 1 metre there = 10 units here.
   chvPlay(id, x, y, o) starts effect number `id` (1..5064) and returns its record (null while the library is not there yet: it is then
   kept in CHV.wait and starts by itself). o: h height, a turn, s size, t0 where in the take to begin, dur seconds to show, loop,
   rate speed, follow (thing with x, y), light 0..1 how much it lights the street, k how important it is (1 the player's own).
   The simulation never depends on this file: damage and pushes are in 6zzz9-phapthuat.js.
   ===================================================================== */
const CHV = { L: [], pool: new Map(), wait: [], ok: false, bad: false, asked: false, r: null, scene: null, cam: null, n: 0, made: 0, t: 0, off: false, warmQ: [], warming: null };
const chvMax = () => LOWEND ? 3 : GFX.level === 'low' ? 4 : GFX.level === 'high' ? 14 : 8;
const chvReady = () => CHV.ok || typeof ETERU !== 'undefined';
function chvAsk() { if (CHV.asked || typeof ETERU !== 'undefined') return; CHV.asked = true; BOOT.more('chieudata'); }
function chvInit() {
  if (CHV.ok || CHV.bad || typeof ETERU === 'undefined' || !GL_OK) return CHV.ok;
  try {
    const T = ETERU.T, K = chvKeep(); CHV.T = T;
    const r = CHV.r = new T.WebGLRenderer({ canvas: cv, context: gl, antialias: false, alpha: false });
    r.autoClear = false; r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace; r.shadowMap.enabled = false; r.info.autoReset = false;
    CHV.scene = new T.Scene(); CHV.scene.matrixAutoUpdate = false; CHV.cam = new T.PerspectiveCamera(); CHV.cam.matrixAutoUpdate = false; CHV.cam.matrixWorldAutoUpdate = false;
    CHV.amb = new T.HemisphereLight(0xffffff, 0x556070, 1.6); CHV.sun = new T.DirectionalLight(0xffffff, 1.8); CHV.scene.add(CHV.amb, CHV.sun);
    CHV.rt = new T.WebGLRenderTarget(4, 4, { depthBuffer: true, type: T.HalfFloatType }); CHV.ok = true; K();
  } catch (e) { CHV.bad = true; CHV.err = String(e && e.stack || e); }
  return CHV.ok;
}
/* ---------- the state of the graphics card: Three.js remembers its own, the game counts on its own ---------- */
const CHV_TX = [];
function chvKeep() {
  const fb = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), rf = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), vp = gl.getParameter(gl.VIEWPORT), B = [[gl.TEXTURE_BINDING_2D, gl.TEXTURE_2D], [gl.TEXTURE_BINDING_2D_ARRAY, gl.TEXTURE_2D_ARRAY], [gl.TEXTURE_BINDING_3D, gl.TEXTURE_3D]];
  for (let u = 0; u < 16; u++) { gl.activeTexture(gl.TEXTURE0 + u); CHV_TX[u] = B.map(b => gl.getParameter(b[0])); }
  return () => {
    for (let u = 15; u >= 0; u--) { gl.activeTexture(gl.TEXTURE0 + u); B.forEach((b, i) => gl.bindTexture(b[1], CHV_TX[u][i])); gl.bindSampler(u, null); }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rf); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb); gl.viewport(vp[0], vp[1], vp[2], vp[3]); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.useProgram(null); R3.prog = null; gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.disable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
  };
}
/* ---------- one effect ---------- */
// how it looks: 'cinematic' is the full version; phones get the light one
function chvMake(id) {
  const e = ETERU.byId.get(id); if (!e) return null;
  const c = { ...ETERU.stateFor(e), style: 'cinematic', wind: 1.2, lod: LOWEND || GFX.level === 'low' ? 2 : GFX.level === 'high' ? 0 : 1, quality: LOWEND ? 'eco' : 'auto', scale: 1, height: 0, shake: 0 }, fx = ETERU.createVFX(c), g = new CHV.T.Group();
  g.add(fx.group); g.visible = false; CHV.scene.add(g); CHV.made++; const m = { id, e, c, fx, g, dur: fx.duration, ready: false, used: CHV.t };
  // the shaders are built by the graphics driver on the side (some take many seconds): the effect shows when they are done, the game never waits
  const r = CHV.r, done = () => { m.ready = true; m.ms = performance.now() - t0; }, t0 = performance.now(); r.resetState(); if (POST.active) { chvInto(POST.ms ? POST.fboMS : POST.tex.f, POST.w, POST.h); } else r.setRenderTarget(null);
  g.updateMatrixWorld(true); r.compileAsync(g, CHV.cam, CHV.scene).then(done, done); r.resetState();
  return m;
}
function chvInto(fb, w, h) { const t = CHV.rt; if (t.width !== w || t.height !== h) t.setSize(w, h); CHV.r.setRenderTargetFramebuffer(t, fb); CHV.r.setRenderTarget(t); }
// get effects ready before they are needed (the spells carried, those of a place one comes near): one after another
function chvWarm(ids) { for (const id of ids) if (!CHV.warmQ.includes(id) && !(CHV.pool.get(id) || []).length && !CHV.L.some(q => q.id === id)) CHV.warmQ.push(id); chvAsk(); }
function chvPlay(id, x, y, o = {}) {
  if (CHV.off || CHV.bad) return null; const rec = { id, x, y, h: 0, a: 0, s: 1, rate: 1, light: 1, k: 0, t: o.t0 || 0, end: false, ...o };
  if (!CHV.ok) { chvAsk(); if (!rec.now) { rec.at = G.t; CHV.wait.push(rec); if (CHV.wait.length > 6) CHV.wait.shift(); } return rec; }
  return chvStart(rec);
}
function chvStart(q) {
  // too many at once: the oldest of the less important ones makes room
  while (CHV.L.length >= chvMax()) { let w = -1; for (let i = 0; i < CHV.L.length; i++) if (CHV.L[i].k <= q.k && (w < 0 || CHV.L[i].k < CHV.L[w].k)) w = i; if (w < 0) { q.end = true; return q; } chvFree(w); }
  const P = CHV.pool.get(q.id); q.m = P && P.length ? P.pop() : null;
  if (!q.m) { const K = chvKeep(); try { q.m = chvMake(q.id); } catch (e) { CHV.err = String(e && e.stack || e); q.m = null; } K(); if (!q.m) { q.end = true; return q; } }
  q.dur = q.dur || q.m.dur; q.m.g.visible = true; CHV.L.push(q); CHV.n++; chvPose(q); if (!q.m.ready) { q.m.g.visible = false; q.w0 = performance.now(); } return q;
}
function chvFree(i) { const q = CHV.L[i]; CHV.L.splice(i, 1); q.end = true; if (q.m) { q.m.g.visible = false; let P = CHV.pool.get(q.id); if (!P) CHV.pool.set(q.id, P = []); P.push(q.m); q.m.used = CHV.t; q.m = null; } }
function chvStop(q) { const i = CHV.L.indexOf(q); if (i >= 0) chvFree(i); else if (q) { q.end = true; const w = CHV.wait.indexOf(q); if (w >= 0) CHV.wait.splice(w, 1); } }
function chvPose(q) {
  const g = q.m.g, f = q.follow, s = 10 * q.s; if (f) { q.x = f.x + (q.dx || 0); q.y = f.y + (q.dy || 0); if (q.turn) q.a = f.a; }
  g.position.set(q.x, q.h + (q.g0 === undefined ? q.g0 = groundZ(q.x, q.y) : q.follow ? groundZ(q.x, q.y) : q.g0), q.y); g.rotation.y = -q.a + (q.ry || 0); if (q.rx) g.rotation.x = q.rx; else g.rotation.x = 0; g.scale.setScalar(s);
}
/* ---------- every frame: before the picture (time, places) and in it ---------- */
function chvTick() {
  if (CHV.off) return; let dt = R3.dt; if (TNP.pv) { const n = performance.now(); if (G.state === 'shop') dt = clamp((n - (CHV.rt0 || n)) / 1000, 0, 0.1); CHV.rt0 = n; } CHV.t += dt;   // the library of spells: the game's clock stands still, the spell goes on
  if (CHV.wait.length && !CHV.ok && typeof ETERU !== 'undefined') chvInit();
  if (CHV.ok) { while (CHV.wait.length) { const q = CHV.wait.shift(); if (G.t - q.at < 8 || q.loop) chvStart(q); } }
  for (let i = CHV.L.length - 1; i >= 0; i--) {
    const q = CHV.L[i]; if (!q.m.ready) { if (!q.loop && performance.now() - q.w0 > (q.k ? 9000 : 4000)) chvFree(i); continue; }   // (too late to make sense)
    q.t += dt * q.rate; if (!q.loop && q.t >= q.dur || q.until && G.t > q.until || q.follow && q.follow.gone) { chvFree(i); continue; }
    chvPose(q); const D = dist(q.x, q.y, cam.x, cam.y); q.m.g.visible = D < R3.fog[1] + 260 * q.s;
    if (q.m.g.visible) try { q.m.fx.update(q.loop ? q.t : Math.min(q.t, q.dur - 0.001), ETERU.windAt(q.m.c, q.t)); } catch (e) { CHV.err = String(e && e.stack || e); chvFree(i); }
  }
  if (CHV.warmQ.length && CHV.ok && (!CHV.warming || CHV.warming.ready)) { const id = CHV.warmQ.shift(), K = chvKeep(); try { const m = CHV.warming = chvMake(id); if (m) { m.keep = true; let P = CHV.pool.get(id); if (!P) CHV.pool.set(id, P = []); P.push(m); } } catch (e) { CHV.err = String(e && e.stack || e); } K(); }
  if (CHV.warmQ.length && !CHV.ok && typeof ETERU !== 'undefined') chvInit();
  // what has not been used for a while gives its memory back
  if (R3.frame % 90 === 0 && CHV.ok) for (const [id, P] of CHV.pool) for (let i = P.length - 1; i >= 0; i--) if (P[i].ready && CHV.t - P[i].used > (P[i].keep ? 600 : LOWEND ? 12 : 60)) { const K = chvKeep(), m = P[i]; P.splice(i, 1); try { CHV.scene.remove(m.g); m.fx.dispose(); } catch (e) { } K(); if (!P.length) CHV.pool.delete(id); break; }
}
// their light on the street and the houses, as lamps of the game (gatherLights in 3d-view.js)
function chvLights(L) {
  let n = 0; for (const q of CHV.L) {
    if (!q.light || !q.m || !q.m.g.visible || n > 2) continue; if (dist2(q.x, q.y, cam.x, cam.y) > 900 * 900) continue;
    let u = null; const nd = q.m.fx.group.getObjectByName(q.m.c.kind); if (nd) u = nd.userData.light; const f = q.loop ? 1 : clamp(Math.min(q.t / 0.25, (q.dur - q.t) / 0.5), 0, 1), c = chvCol(u && u.color || q.m.c.colors[1]), I = clamp((u && Number.isFinite(u.intensity) ? u.intensity : 5) / 9, 0, 2.2) * f * q.light; if (I < 0.03) continue;
    L.push({ x: q.x, y: q.m.g.position.y + 24 * q.s, z: q.y, r: 210 * Math.min(2.2, q.s) + 70, c: mul3(c, I * (0.55 + R3.night * 0.9)), p: 3 + q.k }); n++;
  }
}
const CHV_C = new Map();
function chvCol(h) { if (h && h.isColor) return [h.r, h.g, h.b]; const k = String(h); let c = CHV_C.get(k); if (!c) { const v = parseInt(k.replace('#', ''), 16) || 0xffaa55; c = [v >> 16 & 255, v >> 8 & 255, v & 255].map(q => (q / 255) ** 1.6); const m = Math.max(...c, 0.2); c = c.map(q => q / m); CHV_C.set(k, c); } return c; }
function chvDraw() {
  if (CHV.off || !CHV.ok || !CHV.L.some(q => q.m && q.m.g.visible)) return;
  const fb = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), K = chvKeep(), r = CHV.r, c = CHV.cam, w = POST.active ? POST.w : CW, h = POST.active ? POST.h : CH;
  try {
    r.resetState(); c.projectionMatrix.fromArray(R3.proj); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.matrixWorldInverse.fromArray(R3.view); c.matrixWorld.copy(c.matrixWorldInverse).invert(); c.near = CAM.near || 2.5; c.far = R3.fog[1] + 200;
    CHV.sun.position.set(R3.sunDir[0], R3.sunDir[1], R3.sunDir[2]); CHV.sun.intensity = 0.5 + 2 * (1 - R3.night); CHV.amb.intensity = 0.7 + 1.3 * (1 - R3.night);
    if (fb) chvInto(fb, w, h); else { r.setRenderTarget(null); r.setViewport(0, 0, w / r.getPixelRatio(), h / r.getPixelRatio()); }
    r.render(CHV.scene, c); R3.calls += r.info.render.calls; CHV.calls = r.info.render.calls; CHV.tris = r.info.render.triangles; r.info.reset(); r.resetState();
  } catch (e) { CHV.err = String(e && e.stack || e); CHV.fail = (CHV.fail || 0) + 1; if (CHV.fail > 5) CHV.bad = CHV.off = true; }
  K();
}
