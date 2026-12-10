/* =========================================================
   3D renderer, part 4: camera, lighting, frame, overlay
   ========================================================= */
// cam.x/cam.y is the focus point on the map (game logic uses it for spawning and sound)
const cam = { x: SPAN / 2, y: SPAN / 2, z: 1, sx: 0, sy: 0, shake: 0 };
const CAM = { yaw: -Math.PI / 2, pitch: 0.2, dist: 90, mode: 0, userT: 99, look: 0, lookP: 0, fovY: 1.05, coll: 1, eye: [0, 60, 0], tgt: [0, 0, 0], locked: false, dragging: false, side: 0, th: 14 };
const view = { x0: 0, y0: 0, x1: 0, y1: 0, S: 1, ox: 0, oy: 0 };
function camShake(a) { if (!REDUCED_MOTION) cam.shake = Math.max(cam.shake, a); }
function computeView() { }
let OVDPR = 1;
function resize() {
  VW = Math.max(1, window.innerWidth); VH = Math.max(1, window.innerHeight);
  DPR = Math.min(2, Math.min(2, window.devicePixelRatio || 1) * QUAL);
  CW = Math.max(1, Math.round(VW * DPR)); CH = Math.max(1, Math.round(VH * DPR));
  cv.width = CW; cv.height = CH;
  OVDPR = Math.min(2, window.devicePixelRatio || 1);
  ovl.width = Math.round(VW * OVDPR); ovl.height = Math.round(VH * OVDPR);
  sizeMini();
  if (G.state === 'map') drawBigMap();
}
// is a map point (plus margin m) inside the camera view and the fog?
function inView(x, y, m) {
  const M = R3.vp, Y = 6;
  const dx = x - R3.eye[0], dz = y - R3.eye[2], d2 = dx * dx + dz * dz;
  if (d2 > (R3.fog[1] + m) * (R3.fog[1] + m)) return false;
  const cw = M[3] * x + M[7] * Y + M[11] * y + M[15];
  if (cw < 1) return d2 < (m + 30) * (m + 30);
  const cx = M[0] * x + M[4] * Y + M[8] * y + M[12], cy = M[1] * x + M[5] * Y + M[9] * y + M[13];
  const kx = (m + 12) / (cw * R3.tanX), ky = (m + 40) / (cw * R3.tanY);
  return Math.abs(cx / cw) < 1 + kx && cy / cw < 1 + ky && cy / cw > -1 - ky;
}
const rectInView = (x0, y0, x1, y1, m) => inView((x0 + x1) / 2, (y0 + y1) / 2, m + Math.hypot(x1 - x0, y1 - y0) / 2);

/* ---------- camera ---------- */
const CAM_MODES = ['GẦN', 'XA', 'TRÊN CAO'];
function cycleCamera() { CAM.mode = (CAM.mode + 1) % 3; toast('Góc nhìn: ' + CAM_MODES[CAM.mode].toLowerCase()); }
// looking around only moves the camera; while a gun is held up it turns the character with it
function camLook(dx, dy) {
  CAM.yaw += dx; CAM.pitch = clamp(CAM.pitch + dy, -0.12, 1.25); CAM.userT = 0;
  if (G.state !== 'play') return;
  if (P.car) CAM.look = wrapAng(CAM.look + dx);
  else if (gunAiming()) P.aimYaw = wrapAng(P.aimYaw + dx);
}
function updateCamera(dt) {
  const title = G.state === 'title' || !P.active;
  let tx = cam.x, ty = cam.y, th = 14, want = null, L = 44, speed = 0, foot = false;
  CAM.userT += dt;
  if (title) { const a = G.attract; if (a) { tx = a.x; ty = a.y; L = a.d.L; speed = a.speed; want = a.a + 0.55 + Math.sin(G.t * 0.06) * 0.7; } }
  else if (P.car) { const v = P.car; tx = v.x; ty = v.y; L = v.d.L; speed = v.speed; want = v.a; }
  else { tx = P.x; ty = P.y; foot = true; th = 15; }
  cam.x = tx; cam.y = ty;
  const lock = CAM.locked || IN.mouse.drag;
  if (want !== null) {
    // vehicles: the camera swings in behind; a manual look-around springs back after a moment
    if (CAM.userT > 1.3) { CAM.look *= Math.exp(-dt * 2.5); CAM.pitch += ((CAM.mode === 2 ? 1.05 : CAM.mode === 1 ? 0.42 : 0.2) - CAM.pitch) * (1 - Math.exp(-dt * 1.5)); }
    const goal = want + (title ? 0 : CAM.look);
    CAM.yaw += wrapAng(goal - CAM.yaw) * (1 - Math.exp(-dt * (title ? 0.8 : 3.2)));
  } else if (foot) {
    CAM.look = 0;
    const sp = Math.hypot(P.vx, P.vy);
    // gun up: the camera swings in behind the character and stays there
    if (gunAiming()) CAM.yaw += wrapAng(P.aimYaw - CAM.yaw) * (1 - Math.exp(-dt * 12));
    else if (!lock && CAM.userT > 1 && sp > 30) {
      // drift back behind the character as it walks away from the camera; walking toward the
      // camera or sideways never spins it around
      const d = wrapAng(Math.atan2(P.vy, P.vx) - CAM.yaw);
      CAM.yaw += d * Math.max(0, Math.cos(d)) * (1 - Math.exp(-dt * (IN.touch ? 1.6 : 1)));
    }
  }
  CAM.yaw = wrapAng(CAM.yaw);
  const aimCam = foot && CAM.mode === 0 && gunAiming();
  let dist = title ? 70 + L * 1.2 : want !== null ? 46 + L * 0.85 + Math.min(speed, 500) * 0.035 : (aimCam ? 32 : 54);
  let pitch = title ? 0.3 : CAM.pitch;
  if (VH > VW * 1.05 && !title) dist *= 1.22;
  if (CAM.mode === 1) { dist *= 1.75; pitch = Math.max(pitch, 0.42); }
  if (CAM.mode === 2) { dist = 290; pitch = Math.max(pitch, 1.0); }
  CAM.dist += (dist - CAM.dist) * (1 - Math.exp(-dt * 4));
  const cp = Math.cos(pitch), spn = Math.sin(pitch), cy2 = Math.cos(CAM.yaw), sy2 = Math.sin(CAM.yaw);
  const f = [cy2 * cp, -spn, sy2 * cp];
  let gx = tx, gz = ty;
  if (want !== null && !title) { const la = Math.min(speed * 0.04, 22); gx += Math.cos(want) * la; gz += Math.sin(want) * la; }
  // over-the-shoulder while aiming: the player steps to the left of the crosshair
  const kS = 1 - Math.exp(-dt * 9);
  CAM.side += ((aimCam ? 9 : 0) - CAM.side) * kS;
  CAM.th += ((aimCam ? 17 : th) - CAM.th) * kS; th = CAM.th;
  gx += -sy2 * CAM.side; gz += cy2 * CAM.side;
  const tgt = [gx, th, gz];
  let eye = [gx - f[0] * CAM.dist, th - f[1] * CAM.dist, gz - f[2] * CAM.dist];
  // keep buildings from blocking the view: pull the camera in front of them
  let free = 1;
  for (let s = 0.08; s <= 1; s += 0.06) {
    const x = gx + (eye[0] - gx) * s, y = th + (eye[1] - th) * s, z = gz + (eye[2] - gz) * s;
    if (heightAt(x, z) > y - 3) { free = Math.max(0.12, s - 0.08); break; }
  }
  CAM.coll = free < CAM.coll ? free : CAM.coll + (free - CAM.coll) * (1 - Math.exp(-dt * 2.5));
  eye = [gx + (eye[0] - gx) * CAM.coll, th + (eye[1] - th) * CAM.coll, gz + (eye[2] - gz) * CAM.coll];
  if (eye[1] < 3) eye[1] = 3;
  if (cam.shake > 0.05) { eye[0] += rr(-1, 1) * cam.shake * 0.25; eye[1] += rr(-1, 1) * cam.shake * 0.2; eye[2] += rr(-1, 1) * cam.shake * 0.25; cam.shake = Math.max(0, cam.shake - dt * 30); }
  CAM.eye = eye; CAM.tgt = tgt;
  const portrait = VH > VW * 1.05;
  const baseF = (portrait ? 70 : 58) * Math.PI / 180;
  const boostF = !title && P.car && P.car.boost ? 0.14 : 0;
  CAM.fovY += (baseF + (want !== null && !title ? Math.min(speed, 600) / 600 * 0.16 : 0) + boostF - CAM.fovY) * (1 - Math.exp(-dt * (boostF ? 5 : 3)));
}
function setupMatrices() {
  const asp = CW / CH;
  R3.aspect = asp; R3.fovY = CAM.fovY; R3.tanY = Math.tan(CAM.fovY / 2); R3.tanX = R3.tanY * asp;
  M4.persp(R3.proj, CAM.fovY, asp, 2.5, R3.fog[1] + 200);
  M4.look(R3.view, CAM.eye, CAM.tgt, [0, 1, 0]);
  M4.mul(R3.vp, R3.proj, R3.view);
  const v = R3.view;
  R3.right = [v[0], v[4], v[8]]; R3.up = [v[1], v[5], v[9]]; R3.fwd = [-v[2], -v[6], -v[10]];
  R3.eye = CAM.eye.slice();
  frustumFromVP();
}

/* ---------- time of day ---------- */
function dayInfo() {
  const h = (G.clock / 60) % 24, NIGHT = [6, 10, 30], DUSK = [56, 26, 64], DAWN = [64, 46, 84];
  if (G.mode === 'zombie' && G.state !== 'title') return { dark: 0.74, amb: [12, 30, 16], h, zm: true };
  if (h >= 7 && h < 17) return { dark: 0, amb: NIGHT, h };
  if (h >= 17 && h < 19) return { dark: (h - 17) / 2 * 0.45, amb: DUSK, h, dusk: (h - 17) / 2 };
  if (h >= 19 && h < 20) return { dark: 0.45 + (h - 19) * 0.25, amb: mixRgb(DUSK, NIGHT, h - 19), h, dusk: 1 - (h - 19) };
  if (h >= 20 || h < 5) return { dark: 0.7, amb: NIGHT, h };
  if (h < 6) return { dark: 0.7 - (h - 5) * 0.25, amb: mixRgb(NIGHT, DAWN, h - 5), h, dusk: h - 5 };
  return { dark: 0.45 * (7 - h), amb: DAWN, h, dusk: 7 - h };
}
function updateLighting() {
  const di = dayInfo(), k = clamp(di.dark / 0.7, 0, 1), du = di.dusk ? clamp(di.dusk, 0, 1) * (1 - Math.abs(2 * k - 1)) : 0;
  R3.dark = di.dark; R3.night = k;
  if (di.zm) {
    R3.zen = [0.008, 0.02, 0.01]; R3.hor = [0.05, 0.1, 0.06]; R3.fogCol = [0.045, 0.085, 0.05]; R3.sky = [0.1, 0.17, 0.11]; R3.gnd = [0.035, 0.055, 0.035];
    R3.sunCol = [0.1, 0.17, 0.11]; R3.sunDir = [-0.42, 0.72, -0.5]; R3.fog = [140, 780]; R3.stars = 0.25; R3.glow = [0.02, 0.06, 0.02]; R3.emiK = 0.95;
    return;
  }
  const dayZen = [0.33, 0.6, 0.9], dayHor = [0.76, 0.85, 0.93], nZen = [0.012, 0.02, 0.055], nHor = [0.075, 0.09, 0.17], duskHor = [0.98, 0.56, 0.36], duskZen = [0.32, 0.22, 0.45];
  R3.zen = mix3(mix3(dayZen, nZen, k), duskZen, du * 0.7);
  R3.hor = mix3(mix3(dayHor, nHor, k), duskHor, du * 0.75);
  R3.fogCol = mix3(R3.hor, R3.zen, 0.12);
  R3.sky = mix3(mix3([0.6, 0.64, 0.72], [0.15, 0.17, 0.27], k), [0.62, 0.45, 0.48], du * 0.5);
  R3.gnd = mix3([0.42, 0.4, 0.36], [0.06, 0.06, 0.08], k);
  R3.sunCol = mix3(mix3([0.64, 0.6, 0.52], [0.11, 0.13, 0.21], k), [0.8, 0.42, 0.24], du * 0.6);
  R3.sunDir = k < 0.55 ? [0.45, 0.75 - du * 0.45, 0.35] : [-0.4, 0.72, -0.45];
  { const s = R3.sunDir, l = Math.hypot(s[0], s[1], s[2]); R3.sunDir = [s[0] / l, s[1] / l, s[2] / l]; }
  const vk = gfx().view; R3.fog = [lerp(700, 420, k) * vk, lerp(2500, 1650, k) * vk];
  R3.stars = clamp((k - 0.6) / 0.4, 0, 1);
  R3.glow = mix3([0, 0, 0], [0.09, 0.07, 0.1], k);
  R3.emiK = smoothstep(0.15, 0.6, k) * 1.1;
}
function smoothstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function gatherLights() {
  const L = [], fx = cam.x, fy = cam.y, night = R3.night;
  for (const v of vehicles) {
    if (v.dead && !v.wreck && dist2(v.x, v.y, fx, fy) < 700 * 700) L.push({ x: v.x, y: 16, z: v.y, r: 190, c: mul3([1, 0.55, 0.22], 1.1 * (0.75 + Math.random() * 0.25)), p: 3 });
  }
  for (const p of parts) if (p.k === 'ring' && p.life > p.max * 0.5 && dist2(p.x, p.y, fx, fy) < 900 * 900) L.push({ x: p.x, y: 20, z: p.y, r: 380, c: mul3([1, 0.75, 0.45], 2.4 * (p.life / p.max)), p: 5 });
  for (const f of flashes) if (dist2(f.x, f.y, fx, fy) < 500 * 500) { L.push({ x: f.x, y: 14, z: f.y, r: 130, c: [1.3, 1.0, 0.6], p: 4 }); break; }
  let sir = null, sd = 450 * 450;
  for (const v of vehicles) if (v.siren) { const d = dist2(v.x, v.y, fx, fy); if (d < sd) { sd = d; sir = v; } }
  if (sir) { const ph = Math.floor(G.t * 7 + sir.flash) % 2; L.push({ x: sir.x, y: 22, z: sir.y, r: 150, c: mul3(ph ? [1, 0.15, 0.2] : [0.25, 0.4, 1], 0.6 + night * 0.9), p: 2 }); }
  L.sort((a, b) => b.p - a.p);
  R3.lights = L.slice(0, 4);
  R3.spot = null;
  if (G.state !== 'title' && P.active && night > 0.3) {
    if (P.car && !P.car.dead && P.car.type !== 'moto') { const v = P.car, c = Math.cos(v.a), s = Math.sin(v.a); R3.spot = { x: v.x + c * (v.d.L / 2), y: 8, z: v.y + s * (v.d.L / 2), dx: c * 0.985, dy: -0.17, dz: s * 0.985, cos: 0.8, r: 520, c: mul3([1, 0.94, 0.8], 1.6 * night) }; }
    else if (!P.car && G.mode === 'zombie' && P.downT <= 0) { const a = P.aiming ? P.aim : P.a, c = Math.cos(a), s = Math.sin(a); R3.spot = { x: P.x + c * 4, y: 15, z: P.y + s * 4, dx: c * 0.99, dy: -0.14, dz: s * 0.99, cos: 0.86, r: 340, c: [1.6, 1.6, 1.45] }; }
  }
}

/* ---------- the frame ---------- */
const VIS = [];
function render() {
  if (!GL_OK || !R3.ready) return;
  R3.dt = clamp(G.t - (R3.lastT === undefined ? G.t : R3.lastT), 0, 0.1); R3.lastT = G.t;
  R3.frame++; R3.calls = 0; R3.tris = 0; R3.time = performance.now() / 1000;
  updateLighting(); setupMatrices(); gatherLights();
  QB.decN.count = QB.decA.count = QB.billN.count = QB.billA.count = QB.beam.count = 0; R3.heliDraw = false;
  drawWorldDynamic(); updateSignalLamps();
  gl.viewport(0, 0, CW, CH);
  gl.clearColor(R3.fogCol[0], R3.fogCol[1], R3.fogCol[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  // static city, nearest chunks first
  useProg(P_LIT);
  VIS.length = 0;
  for (const c of CH3.list) if (boxVisible(c.min, c.max)) { c.d = dist2((c.min[0] + c.max[0]) / 2, (c.min[2] + c.max[2]) / 2, R3.eye[0], R3.eye[2]); VIS.push(c); }
  VIS.sort((a, b) => a.d - b.d);
  const night = R3.night, glowK = 0.85 + night * 0.9, signK = 0.78 + night * 0.55;
  // tall things first (front to back), then the ground: ground hidden behind buildings is
  // rejected by the depth test before it is shaded, instead of being painted and then covered
  for (const c of VIS) {
    const m = c.m;
    drawLit(m.solid);
    if (m.house) drawLit(m.house, { tex: 1, map: TEX.house, emi: TEX.houseE, emiK: R3.emiK });
    if (m.tower) drawLit(m.tower, { tex: 1, map: TEX.tower, emi: TEX.towerE, emiK: R3.emiK * 1.1 });
    if (m.glow) drawLit(m.glow, { unlit: glowK });
  }
  for (const c of VIS) drawLit(c.m.ground);
  for (const c of VIS) if (c.m.sign) drawLit(c.m.sign, { tex: 2, map: TEX.signs, unlit: signK });
  drawLit(CH3.glob.land);
  drawLit(CH3.glob.water, { water: true });
  // moving things
  for (const k in VM) { const m = VM[k]; if (m.paint) { drawInst(m.paint); drawInst(m.trim); drawInst(m.lf); drawInst(m.lr); } else drawInst(m); }
  for (const k in PM) { if (k === 'gun' || k === 'blade') { for (const g in PM[k]) drawInst(PM[k][g]); } else drawInst(PM[k]); }
  for (const k in IM) if (IM[k] && IM[k].count !== undefined && k !== 'cyl') drawInst(IM[k]);
  drawInst(QB.sig);
  if (R3.heliDraw) { drawLit(IM.heli, { model: R3.heliM }); drawLit(IM.rotor, { model: R3.rotM }); }
  // sky last among the solid things: it sits at the far depth, so only the pixels nothing
  // else covered get shaded (drawing it first shaded the whole screen every frame)
  gl.depthMask(false); gl.disable(gl.CULL_FACE);
  const ps = useProg(P_SKY);
  gl.uniform3fv(ps.u.uFwd, R3.fwd); gl.uniform3fv(ps.u.uRight, R3.right); gl.uniform3fv(ps.u.uUpV, R3.up); gl.uniform2f(ps.u.uTan, R3.tanX, R3.tanY);
  gl.uniform3fv(ps.u.uZen, R3.zen); gl.uniform3fv(ps.u.uHor, R3.hor); gl.uniform3fv(ps.u.uGlow, R3.glow); gl.uniform1f(ps.u.uStars, R3.stars);
  gl.bindVertexArray(SKYVAO); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.depthMask(true); gl.enable(gl.CULL_FACE);
  useProg(P_LIT);
  // see-through layers
  drawQuads(P_DECAL, QB.decN, TEX.atlas, false);
  if (night > 0.02) { cullStatic(QB.pools, true); drawQuads(P_DECAL, QB.pools, TEX.atlas, true, [night, night, night, 1]); }
  drawQuads(P_DECAL, QB.decA, TEX.atlas, true);
  if (IM.cyl.count) { useProg(P_LIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); drawInst(IM.cyl, { unlit: 1 }); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); }
  drawQuads(P_BILL, QB.billN, TEX.atlas, false);
  if (night > 0.05) { cullStatic(QB.halo, false); drawQuads(P_BILL, QB.halo, TEX.atlas, true, [night, night, night, 1]); }
  drawQuads(P_BILL, QB.billA, TEX.atlas, true);
  drawQuads(P_BEAM, QB.beam, TEX.atlas, true);
  gl.bindVertexArray(null);
  drawOverlay();
}

/* ---------- 2D overlay: labels, floating text, crosshair, arrows ---------- */
const _pp = {};
const NAMEFONT = "'Be Vietnam Pro', system-ui, sans-serif";
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function tagPill(text, x, y, col, bubble) {
  const c = octx;
  c.font = (bubble ? '600 ' : '700 ') + '12.5px ' + NAMEFONT;
  const w = c.measureText(text).width + 14, h = 20;
  c.fillStyle = bubble ? 'rgba(250,247,240,0.96)' : 'rgba(10,12,24,0.82)';
  rrect(c, x - w / 2, y - h / 2, w, h, h / 2); c.fill();
  if (bubble) { c.beginPath(); c.moveTo(x - 5, y + h / 2 - 1); c.lineTo(x, y + h / 2 + 6); c.lineTo(x + 5, y + h / 2 - 1); c.closePath(); c.fill(); }
  c.strokeStyle = col; c.lineWidth = 1.5; rrect(c, x - w / 2, y - h / 2, w, h, h / 2); c.stroke();
  c.fillStyle = bubble ? '#1b1a22' : '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, x, y + 0.5);
}
function drawOverlay() {
  const c = octx;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, ovl.width, ovl.height);
  c.setTransform(OVDPR, 0, 0, OVDPR, 0, 0);
  if (G.state === 'title') return;
  // floating money / score texts
  c.font = '15px ' + SIGNFONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(0,0,0,0.85)';
  for (const f of floaters) { const p = project(f.x, 22 + (1.8 - f.life) * 14, f.y, _pp); if (!p) continue; c.globalAlpha = Math.min(1, f.life); c.strokeText(f.text, p.x, p.y); c.fillStyle = f.color; c.fillText(f.text, p.x, p.y); }
  c.globalAlpha = 1;
  // tank zombie health bars
  for (const z of zombies) { if (z.kind !== 'tank' || z.state === 'dead' || z.hp >= z.max || !inView(z.x, z.y, 10)) continue; const p = project(z.x, 36, z.y, _pp); if (!p) continue; const w = 34; c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(p.x - w / 2, p.y, w, 5); c.fillStyle = '#9be36b'; c.fillRect(p.x - w / 2, p.y, w * z.hp / z.max, 5); }
  drawAllyTags(c);
  // other players' name tags and chat bubbles
  if (NET.room) {
    for (const r of NET.remotes.values()) {
      if ((r.mode !== 'c' && r.mode !== 'f') || !inView(r.x, r.y, 40)) continue;
      const p = project(r.x, r.mode === 'c' ? 34 : 27, r.y, _pp); if (!p || p.w > 1400) continue;
      tagPill(r.nick + (r.stars ? '  ' + '★'.repeat(r.stars) : ''), p.x, p.y - 12, r.col, false);
      if (r.emT > 0 && r.em) tagPill(r.em, p.x, p.y - 40, r.col, true);
    }
    if (NET.myEmT > 0 && NET.myEm && P.active) { const p = project(P.x, P.car ? 30 : 26, P.y, _pp); if (p) tagPill(NET.myEm, p.x, p.y - 34, PCOLS[NET.col], true); }
  }
  if (G.state !== 'play' || !P.active) return;
  if (P.car && !P.car.dead && !REDUCED_MOTION) speedLines(c, P.car);
  // crosshair: where the gun in the character's hands would hit (it turns with the character)
  if (!P.car && !WEAP[P.weapon].melee && !G.over && P.downT <= 0) {
    const L = P.lock && P.lock.state !== 'dead' && P.lock.state !== 'down' ? P.lock : null;
    const p = project(P.aimX, P.aimH, P.aimY, _pp);
    if (p) {
      const col = L ? '#ff4b5c' : 'rgba(255,240,210,0.95)', r = L ? 9 : 7;
      c.globalAlpha = P.aiming || L ? 1 : 0.6;
      c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 3.5; ret(c, p.x, p.y, r); c.strokeStyle = col; c.lineWidth = 1.8; ret(c, p.x, p.y, r);
      c.globalAlpha = 1;
    }
  }
  if (G.gpsTarget) {
    const t = G.gpsTarget, m = G.mission;
    edgeArrow(t.x, t.y, m ? (m.id === 'truy' && m.stage === 'chase' ? '#ff3b52' : '#ffb23e') : '#ff6ad5', Math.round(dist(P.x, P.y, t.x, t.y) * 0.1) + ' m');
  }
}
// streaks rushing past the screen edges at high speed (stronger with nitro)
function speedLines(c, v) {
  const s = Math.min(1, clamp((v.speed / v.d.max - 0.62) / 0.45, 0, 1) + (v.boost ? 0.55 : 0));
  if (s < 0.03) return;
  const cx = VW / 2, cy = VH * 0.46, D = Math.hypot(VW, VH) / 2, h = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  c.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const ph = (G.t * (1.4 + h(i + 7) * 0.8) + h(i + 3)) % 1, ang = h(i) * TAU, r0 = D * (0.42 + ph * 0.62), len = D * (0.06 + 0.16 * s) * (0.5 + ph);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    c.globalAlpha = s * 0.32 * Math.sin(ph * Math.PI);
    c.strokeStyle = v.boost ? '#bfe2ff' : '#ffffff'; c.lineWidth = 1 + h(i + 11) * 1.6;
    c.beginPath(); c.moveTo(cx + ca * r0, cy + sa * r0); c.lineTo(cx + ca * (r0 + len), cy + sa * (r0 + len)); c.stroke();
  }
  c.globalAlpha = 1; c.lineCap = 'butt';
}
function ret(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.moveTo(x - r - 6, y); c.lineTo(x - r + 2, y); c.moveTo(x + r - 2, y); c.lineTo(x + r + 6, y); c.moveTo(x, y - r - 6); c.lineTo(x, y - r + 2); c.moveTo(x, y + r - 2); c.lineTo(x, y + r + 6); c.stroke(); }
function edgeArrow(x, y, col, label) {
  const c = octx, m = 40, p = project(x, 10, y, _pp);
  if (p && p.x > m && p.x < VW - m && p.y > m && p.y < VH - m) return;
  // direction relative to the camera's heading: ahead = up, behind = down
  const dx = x - R3.eye[0], dz = y - R3.eye[2], rx = dx * R3.right[0] + dz * R3.right[2];
  const fw = Math.hypot(R3.fwd[0], R3.fwd[2]) || 1, fz = (dx * R3.fwd[0] + dz * R3.fwd[2]) / fw;
  const ang = Math.atan2(-fz, rx), ca = Math.cos(ang), sa = Math.sin(ang);
  const cx = VW / 2, cy = VH / 2, hw = VW / 2 - m, hh = VH / 2 - m - 30, t = Math.min(Math.abs(hw / (ca || 1e-6)), Math.abs(hh / (sa || 1e-6)));
  const ex = cx + ca * t, ey = cy + sa * t;
  c.save(); c.translate(ex, ey); c.rotate(ang);
  c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,0.75)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(15, 0); c.lineTo(-8, -11); c.lineTo(-3, 0); c.lineTo(-8, 11); c.closePath(); c.fill(); c.stroke();
  c.restore();
  if (label) { c.font = '11px ' + SIGNFONT; c.textAlign = 'center'; c.textBaseline = 'middle'; const lx = ex - ca * 26, ly = ey - sa * 26; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.strokeText(label, lx, ly); c.fillStyle = '#fff'; c.fillText(label, lx, ly); }
}

/* ---------- start-up ---------- */
function initRenderer() {
  if (!GL_OK) return false;
  try {
    glInit();
    const hw = makeWindowTex(false), tw = makeWindowTex(true);
    TEX.house = glTex(hw.base, true, true, true); TEX.houseE = glTex(hw.emi, true, true, true);
    TEX.tower = glTex(tw.base, true, true, true); TEX.towerE = glTex(tw.emi, true, true, true);
    TEX.atlas = glTex(makeAtlas(), false, true);
    const t0 = performance.now();
    buildCity(); R3.cityMs = Math.round(performance.now() - t0); paintSigns();
    buildVehicleModels(); buildPeopleModels(); buildItemModels(); buildBatches();
    R3.initMs = Math.round(performance.now() - t0);
    R3.ready = true;
    return true;
  } catch (e) { console.error(e); R3.error = e; return false; }
}
/* ---------- maps (2D canvases) ---------- */
// the map canvas is a square covering the whole world (city + mainland) plus some sea
const MAPS = 0.12, MX0 = WORLD.x0 - 300, MW = Math.max(WORLD.x1, WORLD.y1) + 1300 - MX0;
