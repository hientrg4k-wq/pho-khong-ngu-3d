/* =========================================================
   3D renderer, part 4: camera, lighting, frame, overlay
   ========================================================= */
// cam.x/cam.y is the focus point on the map (game logic uses it for spawning and sound)
const cam = { x: SPAN / 2, y: SPAN / 2, z: 1, sx: 0, sy: 0, shake: 0 };
const PITCH_FOOT = 0.1;   // how far down the camera looks when walking
const CAM = { yaw: -Math.PI / 2, pitch: 0.2, dist: 90, mode: 0, userT: 99, look: 0, lookP: 0, fovY: 1.05, coll: 1, eye: [0, 60, 0], tgt: [0, 0, 0], locked: false, dragging: false, side: 0, th: 14 };
const view = { x0: 0, y0: 0, x1: 0, y1: 0, S: 1, ox: 0, oy: 0 };
function camShake(a) { if (!REDUCED_MOTION) cam.shake = Math.max(cam.shake, a); }
function computeView() { }
let OVDPR = 1;
function resize() {
  VW = Math.max(1, window.innerWidth); VH = Math.max(1, window.innerHeight);
  DPR = Math.min(2, Math.min(2, window.devicePixelRatio || 1) * QUAL);
  // Keep DOM and HUD at native CSS resolution, cap only the expensive 3-D layer.
  if (GFX.laptop) DPR = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(gfx().pixels / (VW * VH))) * QUAL;
  if (LOWEND) DPR = Math.min(DPR, Math.sqrt(gfx().pixels / (VW * VH)));
  CW = Math.max(1, Math.round(VW * DPR)); CH = Math.max(1, Math.round(VH * DPR));
  if (cv.width !== CW) cv.width = CW; if (cv.height !== CH) cv.height = CH;
  OVDPR = Math.min(2, window.devicePixelRatio || 1);
  if (ovl.width !== Math.round(VW * OVDPR)) ovl.width = Math.round(VW * OVDPR);
  if (ovl.height !== Math.round(VH * OVDPR)) ovl.height = Math.round(VH * OVDPR);
  sizeMini();
  if (G.state === 'map') drawBigMap();
}
// is a map point (plus margin m) inside the camera view and the fog?
// (on a raised road, 1i-elev.js, at the road's height too: up on the mountain pass the ground level is far below the picture)
function inView(x, y, m) {
  if (inViewAt(x, y, m, 6) || (MIR.dyn && mirSees(x, y, m, Math.max(6, P.ez || 0)))) return true;   // or seen in a mirror (3u2-guong.js)
  const h = Math.max(ELEV_SURF ? elevTop(x, y) : 0, groundZ(x, y)); if (h < 6) return false;
  return inViewAt(x, y, m, h + 6) || (P.ez > 6 && inViewAt(x, y, m, P.ez + 6));
}
function inViewAt(x, y, m, Y) {
  const M = R3.vp;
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
const CAM_MODES = ['GẦN', 'XA', 'TRÊN CAO', 'THỨ NHẤT'];
function cycleCamera() {
  if (P.car) P.car.benOrbit = null;
  CAM.mode = (CAM.mode + 1) % CAM_MODES.length;
  if (CAM.mode === 3) { CAM.pitch = 0.08; CAM.look = 0; if (P.active && !P.car) CAM.yaw = P.a; }
  else if (CAM.mode === 0) CAM.pitch = P.car ? 0.2 : PITCH_FOOT;
  toast('Góc nhìn: ' + CAM_MODES[CAM.mode].toLowerCase());
}
// first person: through the character's eyes on foot, from the driver's seat in a vehicle
// (knocked down or in a car lying on its roof the camera steps back out for the moment)
// fpDraw: the eye really is in the player's head this frame (a mirror, the billiard table or a film may have the camera instead)
function fpDraw() { return CAM.fpOk && fpView(); }
function fpView() { return (CAM.mode === 3 || vkZoomed()) && !CUT.on && G.state !== 'title' && P.active && P.downT <= 0 && !(P.car && (P.car.upside || P.car.dead)); }
// where the eyes sit in each vehicle (model space: x forward, y up, z right; the driver sits on the left)
// the passenger seat (a teammate driving, 6m-doors.js) is the driver's seat mirrored to the right
function fpSeat(v) {
  if (P.pass && v === P.car && v.type === 'moto') { const MR = motoRide(v); return [MR.px + 0.5, 17.6 + MR.py, 0]; }   // on the back of the bike
  if (P.pass && v === P.car) { const e = xeEye(v, PASS.seat || 1); if (e) return e; }   // any seat (3z2-xethat.js)
  const s = fpSeat0(v); if (P.pass && v === P.car) s[2] = -s[2]; return s;
}
function fpSeat0(v) {
  const d = v.d, hl = d.L / 2, hw = d.W / 2, t = v.type;
  if (t === 'moto') { const MR = motoRide(v); return [MR.x + 0.5 + MR.lean * 6, 17.6 + MR.y - MR.lean * 2, 0]; }
  const xe = xeEye(v, 0); if (xe) return xe;
  if (/^truck/.test(v.model)) return [hl - 8.5, 18.8, -hw * 0.42];
  if (t === 'van') return [hl - 16.5, 18.5, -hw * 0.38];
  if (t === 'bus') return [hl - 8, 24, -hw * 0.4];
  const sport = t === 'sport';
  return [sport ? d.L * 0.04 - 1 : d.L * 0.12, sport ? 10.8 : v.model === 'suv' ? 15.2 : v.model === 'suv_lx' || v.model === 'pickup' ? 15.6 : 12.7, -hw * 0.35];
}
// looking around only moves the camera (the gun aims at the mouse point, computeAim)
function camLook(dx, dy) {
  const fp = fpView();
  if (vkZoomed()) { dx *= 0.22; dy *= 0.22; }
  if (BI.on) { dx *= 0.35; dy *= 0.5; }   // aiming at billiards (6zy-noithat.js)
  sungLook(dy); CAM.yaw += dx; CAM.pitch = clamp(CAM.pitch + dy, camUp(), fp ? 1.35 : 1.25); CAM.userT = 0;
  if (G.state !== 'play') return;
  if (P.car) {
    if (P.car.benOrbit && (dx || dy)) P.car.benOrbit = null;
    CAM.look = wrapAng(CAM.look + dx);
  }
}
// A damped chase mount. Steering inertia follows measured lateral acceleration,
// while road chatter follows distance travelled, even when the game slows down.
const chaseMount = { car: null, pace: 0, lean: 0, pitch: 0, lift: 0, shift: 0 };
function chaseMotion(v, dt) {
  const m = chaseMount;
  if (m.car !== v) { m.car = v; m.pace = m.lean = m.pitch = m.lift = m.shift = 0; }
  if (!v) return null;
  const speed = Math.max(0, v.vf || 0), amount = smoothstep(48, 390, speed) * (1 - smoothstep(0.13, 0.75, Math.abs(CAM.look)));
  const k = 1 - Math.exp(-dt * 5.4), sus = v.sus;
  m.pace += (amount - m.pace) * k;
  m.lean += (amount * clamp((v.ay || 0) / 185, -1, 1) - m.lean) * k;
  m.pitch += (amount * clamp((sus && sus.p || 0) * 0.24, -0.015, 0.015) - m.pitch) * k;
  const track = sus ? sus.odo : 0, texture = (v._air ? 0 : m.pace) * (v.boost ? 1.16 : 0.85);
  m.lift = texture * (Math.sin(track * 0.062) * 0.063 + Math.sin(track * 0.109) * 0.037 + clamp(sus && sus.y || 0, -0.8, 0.8) * 0.43);
  m.shift = texture * (Math.sin(track * 0.046) * 0.049 + Math.sin(track * 0.083) * 0.022);
  return m;
}
// The car stays under player control throughout the waterfront introduction.
// Keep the view on the open side of the street. A drag takes over from the
// exact current angle, driving immediately hands the view back to the chase.
function benOrbitStart(v) {
  const q=GAME_CONFIG.quay;
  benReflectionLoad();
  v.benOrbit = { t:0 };
  CAM.look = q.yaw; CAM.pitch = q.pitch;
  CAM.yaw = wrapAng(v.a + CAM.look); CAM.dist = q.distance; CAM.th = q.targetHeight;
  CAM.side = CAM.gl = CAM.up = CAM.pf = 0;
  CAM.fovY = (VH>VW ? 70 : q.fov)*Math.PI/180;
}
function benOrbitTick(v,dt) {
  const orbit = v.benOrbit, q=GAME_CONFIG.quay;
  if (!orbit) return;
  if (CAM.mode!==0 || v.dead || v.speed>q.stopSpeed || Math.abs(v.throttle)>q.throttle || Math.abs(v.steer)>q.steering || v.hb) {
    v.benOrbit=null;
    CAM.userT=2;
    if (REDUCED_MOTION) { CAM.look=0; CAM.yaw=v.a; CAM.pitch=0.2; }
    return;
  }
  if (!REDUCED_MOTION && G.state==='play') orbit.t += dt;
  const k = smoothstep(q.orbitDelay,q.orbitEnd,orbit.t);
  CAM.look = q.yaw-q.sweep*k;
  CAM.pitch = q.pitch-q.dip*Math.sin(k*Math.PI)+q.lift*k;
  CAM.yaw = wrapAng(v.a+CAM.look);
  CAM.userT = 0;
}
function updateCamera(dt) {
  const title = G.state === 'title' || !P.active;
  let tx = cam.x, ty = cam.y, th = 14, want = null, L = 44, speed = 0, foot = false;
  CAM.userT += dt;
  if (title) { const a = G.attract; if (a) { tx = a.x; ty = a.y; L = a.d.L; speed = a.speed; want = a.a + 0.55 + Math.sin(G.t * 0.06) * 0.7; } }
  else if (P.car) { const v = P.car; tx = v.x; ty = v.y; L = v.d.L; speed = v.speed; want = v.a; }
  else { tx = P.x; ty = P.y; foot = true; th = 15; }
  const gan = foot && CAM.mode === 0 && !AER.fly && !MGM.on && !TR.dark;   // on foot, close: a lower, nearer camera with a longer lens, so people look tall (người dùng: "nhìn hơi lùn")
  cam.x = tx; cam.y = ty;
  CAM.near = 2.5; CAM.up3 = null; CAM.hide = CAM.fpOk = false; PEEK.v[3] = 0; sungCam(dt);
  if (TNP.open && TNP.open.kind === 'phap') { tnCam(dt); return; }   // the library of spells (6zzz9-tutien.js)
  if (AO.open) { aoCam(dt); return; }   // before the mirror (6zzu-quanao.js)
  if (CUT.on && !title) { cutCam(dt); return; }   // a film scene (6zz3-story5.js)
  if (BI.on && !title) { biCam(dt); return; }
  if (G.over === 'wasted' && !title) { CAM.yaw += dt * 0.55; CAM.userT = 0; }
  // looking aside (Q / E): the view turns about 80 degrees while the key is held; walking still
  // follows CAM.yaw, so W keeps going the same way
  CAM.gl = (CAM.gl || 0) + (((title || P.car || gunAiming()) ? 0 : (CAM.glance || 0) * 1.4) - (CAM.gl || 0)) * (1 - Math.exp(-dt * 8));
  if (!title && fpView()) { CAM.fpOk = true; fpCamera(dt); return; }
  const lock = CAM.locked || IN.mouse.drag;
  const mount = chaseMotion(!REDUCED_MOTION && !title && CAM.mode < 2 && P.car && !P.car.dead && !P.car.flip && !P.car.upside ? P.car : null, dt);
  const quay = !title && P.car && P.car.benSedan && CAM.mode===0;
  if (quay && P.car.benOrbit) benOrbitTick(P.car,dt);
  if (want !== null) {
    // vehicles: the camera swings in behind; a manual look-around springs back after a moment
    if (CAM.userT > 1.3 && !(quay && speed < GAME_CONFIG.quay.stopSpeed && Math.abs(P.car.throttle)<GAME_CONFIG.quay.throttle)) { CAM.look *= Math.exp(-dt * 2.5); CAM.pitch += ((CAM.mode === 2 ? 1.05 : CAM.mode === 1 ? 0.42 : 0.2) - CAM.pitch) * (1 - Math.exp(-dt * 1.5)); }
    const goal = want + (title ? 0 : CAM.look); CAM.pf = 1;
    CAM.yaw += wrapAng(goal - CAM.yaw) * (1 - Math.exp(-dt * (title ? 0.8 : 3.2)));
  } else if (foot) {
    if (CAM.userT < 0.1) CAM.pf = 0; else if (CAM.pf && gan) { CAM.pitch += (PITCH_FOOT - CAM.pitch) * (1 - Math.exp(-dt * 2)); if (Math.abs(CAM.pitch - PITCH_FOOT) < 0.005) CAM.pf = 0; }   // out of a car: back to the height of the eyes
    CAM.look = 0;
    const sp = Math.hypot(P.vx, P.vy);
    // gun up: the camera stays put (the character turns toward the mouse point instead)
    if (!gunAiming() && !lock && CAM.userT > 1 && sp > 9) {
      // drift back behind the character as it walks away from the camera; walking toward the
      // camera or sideways never spins it around
      const d = wrapAng(Math.atan2(P.vy, P.vx) - CAM.yaw);
      CAM.yaw += d * Math.max(0, Math.cos(d)) * (1 - Math.exp(-dt * (IN.touch ? 1.6 : 1)));
    }
  }
  CAM.yaw = wrapAng(CAM.yaw);
  const aimCam = foot && CAM.mode === 0 && gunAiming();
  let dist = title ? 70 + L * 1.2 : want !== null ? 46 + L * 0.85 + Math.min(speed, 500) * 0.035 : (aimCam ? 32 : gan ? 44 + Math.min(Math.hypot(P.vx, P.vy), 72) * 0.07 : 54);
  if (quay) {
    // The standard chase boom crosses a line of utility poles on the opposite
    // pavement. Keep a parked car's orbit inside the carriageway.
    const k=smoothstep(0,GAME_CONFIG.quay.cruiseSpeed,speed);
    if (VW>=VH) dist=lerp(GAME_CONFIG.quay.distance,dist,k);
    th=lerp(GAME_CONFIG.quay.targetHeight,th,k);
  }
  let pitch = title ? 0.3 : CAM.pitch, lookUp = 0;
  if (mount && CAM.mode === 0) pitch -= 0.053 * mount.pace + mount.pitch;
  if (pitch < -0.12) { lookUp = pitch + 0.12; pitch = -0.12; }   // looking up at the sky: the camera stays low behind the player, only the view tips back
  if (VH > VW * 1.05 && !title) dist *= 1.22;
  if (CAM.mode === 1) { dist *= 1.75; pitch = Math.max(pitch, 0.42); }
  if (foot && homeCamOn()) { const k = homeCamK(); dist = k[0] * 1.25; pitch = Math.max(pitch, k[1]); }   // TRÊN CAO inside a house: look down into the rooms
  else if (CAM.mode === 2) { dist = 290; pitch = Math.max(pitch, 1.0); }
  if (!title && CAM.mode !== 2) pitch -= camSlope(CAM.yaw + (CAM.gl || 0), dt);   // on a slope the camera looks along it
  const nha = foot && nhaCam() ? HOMES.inside : null;   // indoors: close behind, inside the walls (3u4-camnha.js)
  if (nha) { dist = aimCam ? 22 : CAM.mode === 1 ? 46 : 31; CAM.near = 1; }
  if (AER.fly && !title && CAM.mode !== 2) dist *= AER.cam;   // flying (6zzn-bautroi.js)
  if (MGM.on && MGM.on.bus) dist *= 3.6;   // on the ghost bus (6zzp-chuyenma.js)
  CAM.dist += (dist - CAM.dist) * (1 - Math.exp(-dt * 4));
  if (nha) { const p = nhaPitch(nha, tx, 15 + (P.ez || 0), ty, CAM.yaw + (CAM.gl || 0), pitch, dist); CAM.np = (CAM.np || 0) + (p - pitch - (CAM.np || 0)) * (1 - Math.exp(-dt * 7)); pitch += CAM.np; }
  else if (foot && !title && !CV.k && CAM.mode < 2 && !TR.dark && !AER.fly && !CUT.on) { const p = ngoaiPitch(tx, 15 + (P.ez || 0) + (LEO.on ? P.z : 0), ty, CAM.yaw + (CAM.gl || 0), pitch, CAM.dist); CAM.np = (CAM.np || 0) + (p - pitch - (CAM.np || 0)) * (1 - Math.exp(-dt * 7)); pitch += CAM.np; } else CAM.np = 0;
  const vyaw = CAM.yaw + (CAM.gl || 0), cp = Math.cos(pitch), spn = Math.sin(pitch), cy2 = Math.cos(vyaw), sy2 = Math.sin(vyaw);
  const f = [cy2 * cp, -spn, sy2 * cp];
  let gx = tx, gz = ty, lk = 0;   // lk: the look-ahead point climbs with the road
  if (want !== null && !title) { const la = Math.min(speed * 0.04, 22); gx += Math.cos(want) * la; gz += Math.sin(want) * la; if (P.car) lk = la * ((P.car._tx || 0) * Math.cos(want) + (P.car._ty || 0) * Math.sin(want)); }
  // over-the-shoulder while aiming: the player steps to the left of the crosshair
  const kS = 1 - Math.exp(-dt * 9);
  CAM.side += ((aimCam ? nha ? 5 : 9 : 0) - CAM.side) * kS;
  CAM.th += ((aimCam ? 17 : th) - CAM.th) * kS; th = CAM.th;
  const tz = title ? 0 : P.car ? P.car.ez || 0 : (P.ez || 0) + (LEO.on ? P.z : 0); th += tz + lk;   // tầng đường (1i-elev.js)
  gx += -sy2 * CAM.side; gz += cy2 * CAM.side;
  const tgt = [gx, th, gz];
  let eye = [gx - f[0] * CAM.dist, th - f[1] * CAM.dist, gz - f[2] * CAM.dist];
  // up on a hill the ground behind may rise into the view: the camera goes over it (1j-hill.js)
  let up = 0;
  if (HILL.open) for (let s = 0.2; s <= 1.01; s += 0.1) { const g = groundZ(gx + (eye[0] - gx) * s, gz + (eye[2] - gz) * s); if (g > 0) up = Math.max(up, (g + 5 - th) / s + th - eye[1]); }
  CAM.up = (CAM.up || 0) + (Math.min(up, CAM.dist * 0.9) - (CAM.up || 0)) * (1 - Math.exp(-dt * (up > (CAM.up || 0) ? 9 : 2.5)));
  if (CAM.up > 0.05) eye[1] += CAM.up;
  // keep buildings from blocking the view: pull the camera in front of them
  // (on foot in the street never nearer than NG.min, so never in the head: a wall closer than that is cut away by the near plane)
  let free = 1; const D3 = Math.hypot(eye[0] - gx, eye[1] - th, eye[2] - gz) || 1; NG.s = 1;
  if (CV.k) free = cvCam(tgt, eye); else if (nha) free = nhaFree(nha, tgt, eye);
  else if (foot && !title && !TR.dark) free = Math.max(ngoaiFree(tgt, eye, D3), Math.min(1, NG.min / D3));
  else if (!(HOMES.inside && HOMES.inside.base) && !TR.dark) for (let s = 0.08; s <= 1; s += 0.06) {
    const x = gx + (eye[0] - gx) * s, y = th + (eye[1] - th) * s, z = gz + (eye[2] - gz) * s;
    if ((LEO.on ? leoFloor(x, z) : heightAt(x, z)) > y - 3) { free = Math.max(0.12, s - 0.08); break; }
  }
  CAM.coll = free < CAM.coll ? free : CAM.coll + (free - CAM.coll) * (1 - Math.exp(-dt * 2.5));
  if (NG.s < CAM.coll) CAM.near = clamp((CAM.coll - NG.s) * D3 + 0.4, 2.5, Math.max(2.5, CAM.coll * D3 - 5));
  eye = [gx + (eye[0] - gx) * CAM.coll, th + (eye[1] - th) * CAM.coll, gz + (eye[2] - gz) * CAM.coll];
  if (eye[1] < 3 + (CV.k ? 8 : 0)) eye[1] = 3 + (CV.k ? 8 : 0);
  if (nha || foot && !title) CAM.hide = Math.hypot(eye[0] - P.x, eye[1] - 15.5 - (P.ez || 0), eye[2] - P.y) < 6.5;
  if (!nha && !CV.k) camPeek(tx, tz + 10, ty, foot ? aimCam ? 10 : 7 : clamp(L * 0.3, 10, 22));
  sungEye(eye, f, 1.6);
  if (mount && mount.pace > 0.001) {
    // Keep the centre of the road in view. Fade the mount out at walls and on turns of the free camera.
    const k = smoothstep(0.45, 0.95, CAM.coll) * (CAM.mode === 1 ? 0.5 : 1);
    const roll = mount.lean * 0.021 * k;
    CAM.up3 = [-sy2 * roll, 1, cy2 * roll];
    eye[0] -= sy2 * mount.shift * k; eye[2] += cy2 * mount.shift * k; eye[1] += mount.lift * k;
  }
  if (cam.shake > 0.05) { eye[0] += rr(-1, 1) * cam.shake * 0.25; eye[1] += rr(-1, 1) * cam.shake * 0.2; eye[2] += rr(-1, 1) * cam.shake * 0.25; cam.shake = Math.max(0, cam.shake - dt * 30); }
  CAM.eye = eye; CAM.tgt = tgt;
  if (lookUp < -0.001) { const q = tgt.map((v, i) => v - eye[i]), l = Math.hypot(...q) || 1, e = Math.asin(clamp(q[1] / l, -1, 1)) - lookUp, h = Math.hypot(q[0], q[2]) || 1, c = Math.cos(e); CAM.tgt = [eye[0] + q[0] / h * c * l, eye[1] + Math.sin(e) * l, eye[2] + q[2] / h * c * l]; }
  const portrait = VH > VW * 1.05;
  const baseF = (portrait ? gan ? 64 : 70 : gan ? 53 : quay ? lerp(GAME_CONFIG.quay.fov,56,smoothstep(0,GAME_CONFIG.quay.cruiseSpeed,speed)) : 58) * Math.PI / 180;
  const boostF = !title && P.car && P.car.boost ? 0.14 : 0;
  CAM.fovY += (vkFov(baseF) + (want !== null && !title ? Math.min(speed, 600) / 600 * 0.16 : 0) + boostF - CAM.fovY) * (1 - Math.exp(-dt * (boostF ? 5 : vkZoomed() || SUNG.ads || CAM.fovY < 0.8 ? 12 : 3)));
}
const _FPm = new Float32Array(12), UP3 = [0, 1, 0];
// fpCamera(dt): 3u3-mat.js
function setupMatrices() {
  const asp = CW / CH;
  R3.aspect = asp; R3.fovY = CAM.fovY; R3.tanY = Math.tan(CAM.fovY / 2); R3.tanX = R3.tanY * asp;
  M4.persp(R3.proj, CAM.fovY, asp, CAM.near || 2.5, R3.fog[1] + 200);
  M4.look(R3.view, CAM.eye, CAM.tgt, CAM.up3 || UP3);
  M4.mul(R3.vp, R3.proj, R3.view);
  const v = R3.view;
  R3.right = [v[0], v[4], v[8]]; R3.up = [v[1], v[5], v[9]]; R3.fwd = [-v[2], -v[6], -v[10]];
  R3.eye = CAM.eye.slice();
  frustumFromVP();
}

/* ---------- time of day ---------- */
function dayInfo() {
  const h = (G.clock / 60) % 24, NIGHT = [6, 10, 30], DUSK = [56, 26, 64], DAWN = [64, 46, 84];
  if (ZG.on && G.state !== 'title') return { dark: 0.74, amb: [12, 30, 16], h, zm: true };
  if (h >= 7 && h < 17) return { dark: 0, amb: NIGHT, h };
  if (h >= 17 && h < 19) return { dark: (h - 17) / 2 * 0.45, amb: DUSK, h, dusk: (h - 17) / 2 };
  if (h >= 19 && h < 20) return { dark: 0.45 + (h - 19) * 0.25, amb: mixRgb(DUSK, NIGHT, h - 19), h, dusk: 1 - (h - 19) };
  if (h >= 20 || h < 5) return { dark: 0.7, amb: NIGHT, h };
  if (h < 6) return { dark: 0.7 - (h - 5) * 0.25, amb: mixRgb(NIGHT, DAWN, h - 5), h, dusk: h - 5 };
  return { dark: 0.45 * (7 - h), amb: DAWN, h, dusk: 7 - h };
}
// Bến ven kênh. The lower half of this local map stores indirect daylight
// and occlusion. The upper half stores the pools of lamplight and a mask.
// Four world units per texel. Static geometry, no extra camera or render pass.
const BEN_IR = { tex:null, weight:0, light:0, sunset:0, photo:null, loading:false, reflection:0 };
// Four 90° images rendered by tools/ben-reflection.js. The main view and
// the cockpit mirrors share the existing city sampler. No extra render pass.
function benReflectionLoad() {
  const b=BEN_IR;
  if (b.photo || b.loading || GFX.level==='low') return;
  b.loading=true;
  const im=new Image();
  im.onload=()=>{
    if (!gl.isContextLost()) {
      gl.activeTexture(gl.TEXTURE0);
      b.photo=glTex(im,false,true,true);
    }
    b.loading=false;
  };
  im.onerror=()=>{ b.loading=false; };
  im.src='data:image/webp;base64,__BEN_REFLECTION_WEBP__';
}
function benBakeIrradiance(walls, canopy, street, signs, lamps, weight) {
  const W=256, H=160, half=W*H*4, field=new Float32Array(half*2);
  function stamp(x0,y0,x1,y1,r,c,power,shadow) {
    const l=Math.max(0,Math.floor((x0-r-2160)*0.25)), t=Math.max(0,Math.floor((y0-r-3400)*0.25));
    const b=Math.min(H,Math.ceil((y1+r-3400)*0.25)), end=Math.min(W,Math.ceil((x1+r-2160)*0.25));
    for(let j=t;j<b;j++) for(let i=l;i<end;i++) {
      const x=2162+i*4, y=3402+j*4, dx=Math.max(x0-x,0,x-x1), dy=Math.max(y0-y,0,y-y1);
      const f=Math.max(0,1-Math.sqrt(dx*dx+dy*dy)/r), a=f*f*power;
      const k=(j*W+i)*4+(shadow ? 0 : half);
      field[k]+=a*c[0]; field[k+1]+=a*c[1]; field[k+2]+=a*c[2];
      if(shadow) field[k+3]+=f*f*(0.44+0.56*f*f)*shadow;
    }
  }
  for(const b of walls) {
    if(b.x1<2080||b.x0>3264||b.y1<3320||b.y0>4120) continue;
    const c=typeof b.wall==='string'?rgb01(b.wall):[0.61,0.59,0.52];
    stamp(b.x0,b.y0,b.x1,b.y1,Math.min(76,23+b.z*0.45),c,0.78,0.88);
  }
  for(const a of canopy) {
    if(a.x<2120||a.x>3224||a.y<3360||a.y>4080) continue;
    stamp(a.x,a.y,a.x,a.y,Math.min(40,(a.r||14)*1.65),[0.32,0.50,0.16],0.54,0.54);
  }
  // SIGNGLOW comes from the actual shop signs, including any custom facades.
  for(const p of street) if(p.y<80) stamp(p.x,p.z,p.x,p.z,81,[1,0.68,0.39],0.42,0);
  for(const p of signs) stamp(p.x,p.z,p.x,p.z,Math.min(88,p.s+28),p.c,0.63,0);
  for(const p of lamps) {
    const gain=0.93/(1+Math.pow(p.h/p.r,2));
    stamp(p.x,p.y,p.x,p.y,p.r,p.c,gain,0);
  }
  const pixels=new Uint8Array(half*2);
  for(let k=0;k<field.length;k++) pixels[k]=Math.min(255,field[k]*255+0.5);
  for(let j=0;j<H;j++) for(let i=0;i<W;i++) pixels[half+4*(j*W+i)+3]=Math.round(weight(2162+i*4,3402+j*4)*255);
  return pixels;
}
function benLightingState() {
  const B=BEN_IR, eye=CAM.eye;
  const outdoors=!(TV.zm || CV.in || HOMES.inside || G.state==='title' || GFX.level==='low');
  R3.streetAir=outdoors ? (1-R3.night)*(1-TV.dusk)*(1-TV.ec)*(1-R3.rain)*(1-(G.fog||0)) : 0;
  R3.streetRain=outdoors && !REDUCED_MOTION ? rainOutside() : 0;
  B.weight=outdoors ? benWeight(eye[0],eye[2]) : 0;
  B.reflection=0;
  if (!(B.weight>0)) { B.weight=B.light=B.sunset=0; return; }
  B.light=Math.max(smoothstep(0.12,0.88,R3.night),R3.rain*0.35);
  B.sunset=TV.dusk*(1-R3.cloud*0.83)*(1-TV.ec)*(1-(G.fog||0)*0.8);
  const q=GAME_CONFIG.quay;
  const near=(1-smoothstep(92,189,dist(eye[0],eye[2],q.x,q.y))) * (1-B.light)*(1-B.sunset)*(1-R3.rain);
  if (near>0 && P.car && !B.photo) benReflectionLoad();
  if (B.photo) B.reflection=near;
  if (!B.tex) {
    const data=benBakeIrradiance(buildings,trees,LAMPHALO,SIGNGLOW,benLamps,benWeight);
    gl.activeTexture(gl.TEXTURE4); B.tex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,B.tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,256,320,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
    gl.activeTexture(gl.TEXTURE0);
  }
}
function updateLighting() {
  const di = cvLight(dayInfo()), k = clamp(di.dark / 0.7, 0, 1), du = di.dusk ? clamp(di.dusk * 1.7, 0, 1) * Math.sqrt(1 - Math.abs(2 * k - 1)) : 0;
  R3.dark = di.dark; R3.night = k; tvSun(di); R3.inn = HOMES.inside && nhaCam() && !CUT.on ? Math.min(1, (R3.inn || 0) + (R3.dt || 0.016) * 3) : Math.max(0, (R3.inn || 0) - (R3.dt || 0.016) * 4);
  if (di.zm) {
    R3.zen = [0.008, 0.02, 0.01]; R3.hor = [0.05, 0.1, 0.06]; R3.fogCol = [0.045, 0.085, 0.05]; R3.sky = [0.16, 0.24, 0.17]; R3.gnd = [0.07, 0.1, 0.07];
    R3.sunCol = [0.17, 0.27, 0.18]; R3.sunDir = [-0.42, 0.72, -0.5]; R3.fog = [140, 780]; R3.stars = 0.35; R3.cloud = 0.3; R3.rain = 0; R3.glow = [0.02, 0.06, 0.02]; R3.emiK = 0.95; tvHor();
    return;
  }
  const dayZen = [0.22, 0.475, 0.765], dayHor = [0.78, 0.87, 0.95], nZen = [0.015, 0.026, 0.071], nHor = [0.078, 0.106, 0.19], duskHor = [1.02, 0.636, 0.39], duskZen = [0.16, 0.272, 0.50];
  R3.zen = mix3(mix3(dayZen, nZen, k), duskZen, du * 0.7);
  R3.hor = mix3(mix3(dayHor, nHor, k), duskHor, du * 0.75);
  R3.fogCol = mix3(R3.hor, R3.zen, 0.12);
  R3.sky = mix3(mix3([0.61, 0.705, 0.845], [0.265, 0.295, 0.42], k), [0.61, 0.5, 0.555], du * 0.5);
  R3.gnd = mix3([0.50, 0.465, 0.425], [0.125, 0.12, 0.13], k);
  const gold = Math.max(du * 0.65, smoothstep(0.41, 0.08, TV.sun[1]) * smoothstep(-0.05, 0.08, TV.sun[1]) * 0.8);
  R3.sunCol = mix3(mix3([1.0, 0.918, 0.815], [0.16, 0.19, 0.29], k), [1.16, 0.67, 0.32], gold);
  // the sun goes from east to west over the day (in small steps, so the shadows do not crawl), the moon follows its own way at night (3a3-troi.js)
  { const t = clamp((Math.round(di.h * 60) / 60 - 5.6) / 13.2, 0, 1) * Math.PI; R3.sunDir = k < 0.55 ? [Math.cos(t) * 0.95, Math.max(0.17, Math.sin(t) * 0.86), 0.42] : tvMoonDir(); }
  { const s = R3.sunDir, l = Math.hypot(s[0], s[1], s[2]); R3.sunDir = [s[0] / l, s[1] / l, s[2] / l]; }
  const vk = gfx().view; R3.fog = [lerp(700, 420, k) * vk, lerp(2500, 1650, k) * vk];
  R3.stars = clamp((k - 0.6) / 0.4, 0, 1);
  R3.glow = mix3([0, 0, 0], [0.09, 0.07, 0.1], k);
  R3.emiK = smoothstep(0.15, 0.6, k) * 1.1;
  tvLight(); weatherLighting(); tvHor(); lightBalance();
}
// rain: lower, greyer sky, closer fog, dimmer sun; lightning lights everything up for a moment
function weatherLighting() {
  if (SEASON_ON) seasonLight();
  const r = G.rain || 0, cl = Math.max(G.cloud || 0, r * 0.85), fg = G.fog || 0, fl = Math.max((G.flash || 0) * (TV.bolts.length ? 0.4 : 1), TV.fl * 0.8), n = R3.night;
  R3.wet = G.wet || 0; R3.rain = r; R3.cloud = cl;
  if (cl > 0.001) {
    // clouds: a grey sky, a weak sun, softer light
    const grey = mul3(mix3([0.345, 0.398, 0.48], [0.145, 0.202, 0.285], smoothstep(0.32, 1, r)), 1 - n * 0.78);
    R3.zen = mix3(R3.zen, grey, cl * 0.7); R3.hor = mix3(R3.hor, grey, cl * 0.55); R3.fogCol = mix3(R3.fogCol, mix3(R3.hor, R3.zen, 0.2), cl * 0.6);
    R3.sunCol = mul3(R3.sunCol, 1 - cl * 0.62); R3.sky = mul3(R3.sky, 1 - cl * 0.12 * (1 - n));
    R3.stars *= 1 - cl;
  }
  if (r > 0.001) {
    R3.fog = [R3.fog[0] * (1 - r * 0.45), R3.fog[1] * (1 - r * 0.35)];
    R3.sky = mix3(R3.sky, mul3([0.515, 0.612, 0.73], 1 - n * 0.5), r * 0.65);
    R3.gnd = mul3(R3.gnd, 1 - r * 0.14);
    R3.emiK = Math.max(R3.emiK, r * r * 0.36);
  }
  if (fg > 0.001) {
    // fog: the view closes in and everything far fades into a pale (or, at night, dark blue) haze
    const mist = mul3(mix3([0.74, 0.76, 0.78], [0.1, 0.11, 0.15], n), 1 - r * 0.38);
    R3.fogCol = mix3(R3.fogCol, mist, fg * 0.85); R3.hor = mix3(R3.hor, mist, fg * 0.9); R3.zen = mix3(R3.zen, mist, fg * 0.6);
    R3.fog = [R3.fog[0] * (1 - fg * 0.95), R3.fog[1] * (1 - fg * 0.84)];
    R3.sunCol = mul3(R3.sunCol, 1 - fg * 0.35); R3.stars *= 1 - fg;
  }
  zdSky(); aerFog(); ghoFog();
  if (fl > 0) {
    const f = fl * fl, add = [0.55 * f, 0.6 * f, 0.75 * f];
    R3.sky = [R3.sky[0] + add[0], R3.sky[1] + add[1], R3.sky[2] + add[2]]; R3.zen = mix3(R3.zen, [0.55, 0.6, 0.8], f * 0.7); R3.hor = mix3(R3.hor, [0.7, 0.74, 0.9], f * 0.7);
    R3.fogCol = mix3(R3.fogCol, [0.5, 0.54, 0.66], f * 0.6); R3.gnd = [R3.gnd[0] + add[0] * 0.5, R3.gnd[1] + add[1] * 0.5, R3.gnd[2] + add[2] * 0.5];
  }
}
/* ---------- the sun's shadow map ----------
   An orthographic view from the sun over a square around the camera's view point; buildings,
   trees, lamps, cars and people near it are drawn into a depth texture that the lit shader reads.
   Off on THẤP and at night (the moon is too weak to cast shadows). */
// does the box of a district fall into the square of the shadow map?
function shadowBox(c) {
  const v = SHADOW.vp, X = (c.min[0] + c.max[0]) / 2, Y = (c.min[1] + c.max[1]) / 2, Z = (c.min[2] + c.max[2]) / 2, a = c.max[0] - X, b = c.max[1] - Y, d = c.max[2] - Z;
  for (let i = 0; i < 2; i++) if (Math.abs(v[i] * X + v[4 + i] * Y + v[8 + i] * Z + v[12 + i]) > 1 + Math.abs(v[i]) * a + Math.abs(v[4 + i]) * b + Math.abs(v[8 + i]) * d) return false;
  return true;
}
function shadowPass() {
  const S = gfx().shadow;
  SHADOW.k = 0;
  if (!S) { if (SHADOW.size !== 1) shadowSize(1); return; }
  const k = (1 - smoothstep(0.35, 0.7, R3.night)) * (1 - Math.max((R3.rain || 0) * 0.75, (R3.cloud || 0) * 0.8, (G.fog || 0) * 0.6));
  if (k <= 0.02) return;
  shadowSize(S);
  const E = gfx().shadowR, f = R3.fwd, fl = Math.hypot(f[0], f[2]) || 1;
  const cx = R3.eye[0] + f[0] / fl * E * 0.55, cz = R3.eye[2] + f[2] / fl * E * 0.55, s = R3.sunDir;
  M4.look(SHADOW.view, [cx + s[0] * 1600, s[1] * 1600, cz + s[2] * 1600], [cx, 0, cz], [0, 1, 0]);
  M4.ortho(SHADOW.proj, -E, E, -E, E, 50, 3400);
  M4.mul(SHADOW.vp, SHADOW.proj, SHADOW.view);
  // snap to whole shadow-map texels so the shadows do not shimmer as the camera moves
  const vp = SHADOW.vp, half = S / 2, ox = vp[12] * half, oy = vp[13] * half;
  vp[12] += (Math.round(ox) - ox) / half; vp[13] += (Math.round(oy) - oy) / half;
  gl.bindFramebuffer(gl.FRAMEBUFFER, SHADOW.fbo); gl.viewport(0, 0, S, S); gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3);
  gl.useProgram(P_DEPTH.p); R3.prog = P_DEPTH; P_DEPTH.frame = -1;
  gl.uniformMatrix4fv(P_DEPTH.u.uVP, false, vp); gl.uniformMatrix4fv(P_DEPTH.u.uModel, false, R3.ident);
  const reach = E * 1.45 + 400, lf = [];
  for (const c of CH3.list) {
    const mx = (c.min[0] + c.max[0]) / 2, mz = (c.min[2] + c.max[2]) / 2;
    if (Math.abs(mx - cx) > reach || Math.abs(mz - cz) > reach || !shadowBox(c) || !cityReady(c)) continue;
    cityDetail(c); depthMesh(c.m.solid); depthMesh(c.m.thin); depthMesh(c.m.house); depthMesh(c.m.tower); if (c.m.leaf) lf.push(c);
  }
  khDepth(cx, cz, E * 1.45 + 60); prDepth(cx, cz, E * 1.1); ntDepth();   // houses, street things, rooms
  for (const key in VM) { const m = VM[key]; if (m.paint) { depthInst(m.paint); depthInst(m.trim); if (m.wheel) depthInst(m.wheel); } else depthInst(m); } xeDepth();
  for (const key in PM) { if (key === 'gun' || key === 'blade' || key === 'face' || key === 'seg' || key === 'sf') { for (const g in PM[key]) depthInst(PM[key][g]); } else depthInst(PM[key]); }
  for (const key in IM) if (IM[key] && IM[key].count !== undefined && key !== 'cyl') depthInst(IM[key]);
  rpDepth(vp);
  leavesDepth(vp, lf);
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  SHADOW.k = k;
}
/* ---------- rain and wet-road reflections ---------- */
// In northern mountains a share of the precipitation falls as snow.
function rainOutside() {
  return CV.in || (HOMES.inside && nhaCam()) ? 0 : (R3.rain || 0)*(1-(NFX.snow || 0));
}
function drawRain() {
  if (CV.in || (HOMES.inside && nhaCam())) return;
  drawSnow();
  const r = rainOutside(), lv = gfx();
  if (r < 0.02 || !P_RAIN) return;
  const p = useProg(P_RAIN), u = p.u, lit = 0.34 + (1 - R3.night) * 0.3 + (G.flash || 0) * 0.6;
  gl.uniformMatrix4fv(u.uVP, false, R3.vp); gl.uniform3fv(u.uCam, R3.eye); gl.uniform1f(u.uTime, G.t);
  const gw = G.gust || 0, car = P.active && !CUT.on && P.car;
  const dx = 40 + gw * 300 - (car ? car.vx : 0), dz = 22 + gw * 130 - (car ? car.vy : 0);
  gl.uniform2f(u.uWind, dx, dz); gl.uniform1f(u.uLen, (2.2 + 3.4 * r) * Math.min(1.5, Math.hypot(dx, dz, 340) / 340));
  gl.uniform3f(u.uCol, lit * 0.8 + R3.fogCol[0] * 0.3, lit * 0.86 + R3.fogCol[1] * 0.3, lit + R3.fogCol[2] * 0.3);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
  gl.bindVertexArray(SKYVAO);
  gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uBox, 240); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, Math.round(lv.rain * r));
  if (lv.ripples && R3.eye[1] < 260) { gl.uniform1i(u.uMode, 1); gl.uniform1f(u.uBox, 300); gl.uniform3f(u.uCol, lit * 0.7, lit * 0.75, lit * 0.85); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, Math.round(lv.ripples * r)); }
  gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
  R3.calls += 2;
}
// snowfall round the camera in the north's snow mountains (NFX.snow, 3j-north.js): always some, more in bad weather
function drawSnow() {
  const k = NFX.snow || 0, lv = gfx();
  if (k < 0.02 || !P_RAIN) return;
  const p = useProg(P_RAIN), u = p.u, lit = 0.55 + (1 - R3.night) * 0.4, gw = G.gust || 0;
  gl.uniformMatrix4fv(u.uVP, false, R3.vp); gl.uniform3fv(u.uCam, R3.eye); gl.uniform1f(u.uTime, G.t); gl.uniform2f(u.uWind, 40 + gw * 300, 22 + gw * 130); gl.uniform1f(u.uLen, 0.7);
  gl.uniform3f(u.uCol, lit, lit, lit * 1.04);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
  gl.bindVertexArray(SKYVAO);
  gl.uniform1i(u.uMode, 2); gl.uniform1f(u.uBox, 220); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, Math.round(lv.rain * k * (0.45 + 0.55 * Math.max(R3.rain || 0, G.cloud || 0))));
  gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
  R3.calls++;
}
// Spray flies off the rear tyres, following the actual track of the car in a slide.
// Reuse the scene billboards, never put cosmetic particles in the game simulation.
function wetSpray() {
  const w = R3.wet || 0;
  if (!gfx().wetRefl || w < 0.16 || CV.in || NFX.snow > 0.5 || HOMES.inside && nhaCam()) return;
  const smoke = atCell(AT.smoke), lit = 0.91 - R3.night * 0.55;
  for (const v of vehicles) {
    if (!v.driver || v.dead || v.flip || v._air || v.speed < 65 || !sphereVisible(v.x, v.ez || 0, v.y, 75)) continue;
    const d = dist2(v.x, v.y, R3.eye[0], R3.eye[2]);
    if (d > 380 * 380) continue;
    const k = smoothstep(60, 310, v.speed) * w * (1 - smoothstep(180 * 180, 380 * 380, d));
    const c = Math.cos(v.a), s = Math.sin(v.a), rear = v.d.L * (v.vf < 0 ? 0.32 : -0.32);
    const hw = v.type === 'moto' ? 0 : v.d.W * 0.39, count = v === P.car || d < 150 * 150 ? (GFX.ultra ? 7 : 5) : 2;
    for (let side = -1; side <= (hw ? 1 : -1); side += 2) for (let i = 0; i < count; i++) {
      const phase = (i + (G.t * 6 + (v.id || 0) * 0.17 + side * 0.24 + 1) % 1) / count;
      const t = phase * 0.115, off = side * (hw + t * 27), h = 0.65 + k * phase * (10 - 5 * phase);
      const x = v.x + c * rear - s * off - v.vx * t, y = v.y + s * rear + c * off - v.vy * t;
      qPush(QB.billN, x, slopeZ(v, x, y) + h, y, 4 + phase * 16, smoke[0], smoke[1], side * phase * 2, 1.25,
        lit, lit * 1.04, lit * 1.12, Math.sin(phase * Math.PI) * k * 0.25 * Math.min(1, 5 / count));
    }
  }
}
// The reflection of a light on a horizontal surface lies on the ray to its
// virtual image under the road. Rough asphalt spreads this highlight along the ray.
function wetReflections() {
  const q = QB.wet; q.count = 0;
  const w = R3.wet || 0; if (w < 0.05 || !gfx().wetRefl || CV.in || HOMES.inside && nhaCam()) return;
  const ex = R3.eye[0], ez = R3.eye[2], k = w * R3.night, soft = atCell(AT.soft);
  const streak = (x, z, h, wd, c, a, v) => {
    if (a < 0.02) return;
    const dx = ex - x, dz = ez - z, d = Math.hypot(dx, dz) || 1;
    const y = R3.eye[1] - (v ? slopeZ(v, ex, ez) : 0);
    if (y <= 0 || d < 5 || d > 820) return;
    const t = h / (y + h), mx = x + dx * t, mz = z + dz * t, my = 0.49 + (v ? slopeZ(v, mx, mz) : 0);
    const len = Math.min(v ? 85 : 180, d * 0.82, (v ? 18 : 40) + d * 0.24);
    if (!sphereVisible(mx, my, mz, len)) return;
    const alpha = a * smoothstep(0.3, 1.55, d / (y + h)) * (1 - smoothstep(350, 820, d));
    if (alpha < 0.01) return;
    const ang = Math.atan2(dz, dx);
    qPush(q, mx, my, mz, ang, len, wd, soft[0], soft[1], c[0], c[1], c[2], alpha * 0.64);
    if (d < 340 && GFX.level === 'high') qPush(q, mx, my, mz, ang, len * 0.55, wd * 0.35, soft[0], soft[1], c[0], c[1], c[2], alpha * 0.42);
  };
  if (k > 0.05) {
    for (const h of LAMPHALO) if (dist2(h.x, h.z, ex, ez) < 800 * 800) streak(h.x, h.z, h.y, 12, [1, 0.78, 0.48], 0.36 * k);
    if (GFX.level === 'high') for (const h of SIGNGLOW) if (dist2(h.x, h.z, ex, ez) < 440 * 440) streak(h.x, h.z, h.y, clamp(h.s * 0.35, 10, 38), h.c, 0.25 * k);
  }
  for (const v of vehicles) {
    if (!v.driver || v.dead || v.flip || v._air || dist2(v.x, v.y, ex, ez) > 600 * 600) continue;
    const c = Math.cos(v.a), s = Math.sin(v.a), hl = v.d.L / 2, hw = v.type === 'moto' ? 0 : v.d.W * 0.32;
    const face = ((ex - v.x) * c + (ez - v.y) * s) / (Math.hypot(ex - v.x, ez - v.y) || 1);
    const lm = lampMode(v, R3.night), head = lampK(v) * lm.k * (lm.hi ? 0.7 : 0.44) * w * smoothstep(-0.16, 0.6, face);
    const brake = v.throttle < -0.2 && v.vf > 5;
    const tail = v.dmgZ && v.dmgZ[1] > 0.7 ? 0 : smoothstep(-0.2, 0.5, -face) * (brake ? 0.68 * w : 0.29 * k);
    QT.x = v._tx || 0; QT.y = v._ty || 0;
    for (let side = -1; side <= (hw ? 1 : -1); side += 2) {
      const x = v.x - s * hw * side, z = v.y + c * hw * side;
      if (head > 0.02) streak(x + c * hl, z + s * hl, 6.6, 8, lampCol(v), head, v);
      if (tail > 0.02) streak(x - c * hl, z - s * hl, 6.4, 7, [1, 0.085, 0.045], tail, v);
    }
  }
  QT.x = QT.y = 0;
  q.dirty = true;
}
function smoothstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function gatherLights() {
  const L = [], fx = cam.x, fy = cam.y, night = R3.night;
  for (const v of vehicles) {
    if (v.dead && !v.wreck && dist2(v.x, v.y, fx, fy) < 700 * 700) L.push({ x: v.x, y: 16, z: v.y, r: 190, c: mul3([1, 0.55, 0.22], 1.15 * fireFlicker(v.id)), p: 3 });
    else if (v.wreck && v.burnT > 0 && dist2(v.x, v.y, fx, fy) < 700 * 700) { const k = Math.min(1, v.burnT / 7); L.push({ x: v.x, y: 14, z: v.y, r: 90 + 130 * k, c: mul3([1, 0.5, 0.18], (0.6 + R3.night * 0.7) * k * fireFlicker(v.id)), p: 3 }); }
  }
  for (const p of parts) if (p.k === 'ring' && p.life > p.max * 0.5 && dist2(p.x, p.y, fx, fy) < 900 * 900) L.push({ x: p.x, y: 20, z: p.y, r: 380, c: mul3([1, 0.75, 0.45], 2.4 * (p.life / p.max)), p: 5 });
  for (const f of flashes) if (dist2(f.x, f.y, fx, fy) < 500 * 500) { L.push({ x: f.x, y: 14, z: f.y, r: 130, c: [1.3, 1.0, 0.6], p: 4 }); break; }
  let sir = null, sd = 450 * 450;
  for (const v of vehicles) if (v.siren) { const d = dist2(v.x, v.y, fx, fy); if (d < sd) { sd = d; sir = v; } }
  if (sir) { const ph = Math.floor(G.t * 7 + sir.flash) % 2; L.push({ x: sir.x, y: 22, z: sir.y, r: 150, c: mul3(ph ? [1, 0.15, 0.2] : [0.25, 0.4, 1], 0.6 + night * 0.9), p: 2 }); }
  chvTick(); chvLights(L);   // 3z5-chieu.js
  pcLights(L);   // the bar streets (6zze-phochoi.js)
  // the street lamps nearest to the player light people, cars and walls as well as the road (they fade in and out with the distance, so nothing pops)
  if (night > 0.12 && LAMPMAP.k <= 0) {   // (LAMPMAP, 3a7-den.js, does it for all lamps)
    let a = null, b = null, da = 170 * 170, db = da; for (const h of LAMPHALO) { const d = dist2(h.x, h.z, fx, fy); if (d < da) { b = a; db = da; a = h; da = d; } else if (d < db) { b = h; db = d; } }
    const g = groundZ(fx, fy); for (const [h, d] of [[a, da], [b, db]]) if (h && Math.abs(h.y - g) < 190) { const big = h.s > 40; L.push({ x: h.x, y: h.y - 2, z: h.z, r: big ? 330 : 150, c: mul3([1, 0.76, 0.46], (big ? 1.5 : 1.35) * night * smoothstep(170, 95, Math.sqrt(d))), p: h === a ? 0.6 : 0.5 }); }
  }
  L.sort((a, b) => b.p - a.p);
  R3.lights = L.slice(0, 4);
  gatherSpots(night);   // headlights lighting the road and the walls (6t-lamps.js)
}


/* ---------- post-processing (see POST in 3a-gl.js) ---------- */
function postBegin() {
  const lv = gfx();
  // The adaptive mobile preset can step down while a full HDR chain is resident.
  if (LOWEND && !lv.post && POST.tex) postFree();
  POST.active = !!lv.post && GL_OK && postSize(CW, CH, LOWEND || desktopSkipAA ? 0 : lv.msaa || 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, POST.active ? (POST.ms ? POST.fboMS : POST.tex.f) : null);
}
function postPass(P, dst, src, tx, ty) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.w, dst.h);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, src.t);
  gl.uniform2f(P.u.uTx, tx, ty); gl.drawArrays(gl.TRIANGLES, 0, 3); R3.calls++;
}
function postEnd() {
  if (!POST.active) return;
  const w = POST.w, h = POST.h, night = R3.night, rain = R3.rain || 0; fxShade();
  if (POST.ms) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, POST.fboMS); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, POST.tex.f);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
  }
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(false);
  gl.bindVertexArray(SKYVAO);
  // bloom: bright part down the chain, then back up, each level adding onto the bigger one
  const L = POST.lv;
  gl.useProgram(P_DOWN.p); R3.prog = P_DOWN; gl.uniform1i(P_DOWN.u.uSrc, 3);
  gl.uniform1f(P_DOWN.u.uThr, POST.hdr ? 0.95 - night * 0.3 : 0.9 - night * 0.28);
  postPass(P_DOWN, L[0], POST.tex, 1 / w, 1 / h);
  gl.uniform1f(P_DOWN.u.uThr, 0);
  for (let i = 1; i < L.length; i++) postPass(P_DOWN, L[i], L[i - 1], 1 / L[i - 1].w, 1 / L[i - 1].h);
  gl.useProgram(P_UP.p); R3.prog = P_UP; gl.uniform1i(P_UP.u.uSrc, 3);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  for (let i = L.length - 1; i > 0; i--) postPass(P_UP, L[i - 1], L[i], 1 / L[i].w, 1 / L[i].h);
  gl.disable(gl.BLEND);
  // to the screen
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, CW, CH);
  const F = P_FINAL; gl.useProgram(F.p); R3.prog = F;
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, POST.tex.t);
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, L[0].t);
  gl.uniform1i(F.u.uScene, 3); gl.uniform1i(F.u.uBloom, 4);
  gl.uniform1f(F.u.uBloomK, (0.08 + night * 0.24) * (1 + rain * 0.4));
  gl.activeTexture(gl.TEXTURE7); if (FX.shaded) gl.bindTexture(gl.TEXTURE_2D, FX.ao.t); gl.uniform1i(F.u.uAo, 7); { const s = R3.sunCol, c = R3.hor; gl.uniform4f(F.u.uAoK, (s[0] + c[0]) * 0.26, (s[1] + c[1]) * 0.25, (s[2] + c[2]) * 0.2, FX.shaded ? 0.7 : 0); }
  // Depth is resolved above on both paths, including phones without MSAA.
  const wet = R3.wet || 0, rays = FX.shaded && wet > 0.08 && !HOMES.inside && !CV.in
    ? (LOWEND ? (GFX.ultra ? 12 : 8) : GFX.ultra ? 24 : GFX.level === 'high' ? 16 : 9) : 0;
  gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, rays ? FX.depth.t : R3.white);
  gl.uniform1i(F.u.uZ, 8); gl.uniform1i(F.u.uRays, rays); gl.uniform1f(F.u.uWetness, wet);
  gl.uniform4f(F.u.uStreet,R3.proj[10],R3.proj[14],R3.tanX,R3.tanY);
  gl.uniform3fv(F.u.uEye,R3.eye); gl.uniform3fv(F.u.uForward,R3.fwd);
  gl.uniform3fv(F.u.uRight,R3.right); gl.uniform3fv(F.u.uUp,R3.up);
  gl.uniform1f(F.u.uExpo, 1.0 + night * 0.2 + (TV.dusk || 0) * (1 - night) * 0.2 + ciExpo(night));
  gl.uniform4f(F.u.uGrade, 0.105 - rain * 0.045, 0.977 - rain * 0.086 + night * 0.103, 1, 0);
  { const p = gfx().grade || GAME_CONFIG.grade; gl.uniform4f(F.u.uPost, Math.min(1, p.aa + (POST.ms ? 0 : 0.2)), p.vib * (1 - night * 0.75), p.split * (1 - night * 0.7), p.calm); }
  const day = [1.014, 1.0, 0.988], nt = [0.93, 0.98, 1.08], k = Math.min(1, night * 1.2);
  gl.uniform3f(F.u.uTint, day[0] + (nt[0] - day[0]) * k, day[1] + (nt[1] - day[1]) * k, day[2] + (nt[2] - day[2]) * k);
  gl.uniform1f(F.u.uVig, 0.205 + night * 0.155);
  gl.uniform1f(F.u.uSeed, R3.frame % 64);
  gl.uniform2f(F.u.uPx, 1 / w, 1 / h); gl.uniform1f(F.u.uSharp, gfx().sharp || 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3); R3.calls++;
  gl.activeTexture(gl.TEXTURE0);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthMask(true);
  gl.bindVertexArray(null);
}

/* ---------- the frame ---------- */
const VIS = [];
// glossy materials (only with post-processing on: VỪA / CAO)
const GLOSS = { k: 0, paint: { gloss: 0 }, trim: { gloss: 0 } };
// static city meshes that get the photo materials (DET in 3a-gl.js)
const DETO = { det: true }, THINO = { det: true, cut: true }, HOUSEO = { tex: 1, map: null, emi: null, emiK: 0, det: true };
// Resize just the colour map when the profile changes. Emission stays at
// 1K on desktop. Reuse the same GL object so batches cannot hold a stale map.
function facadeRefresh() {
  if (TEX.houseSize === facadeSize()) return;
  const hw = makeWindowTex(false);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  try { glUpdateTex(TEX.house, hw.base, true); }
  finally { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
  TEX.houseSize = hw.base.width;
}
function render() {
  if (!GL_OK || !R3.ready) return;
  R3.dt = clamp(G.t - (R3.lastT === undefined ? G.t : R3.lastT), 0, 0.1); R3.lastT = G.t;
  R3.frame++; R3.calls = 0; R3.tris = 0; R3.time = performance.now() / 1000;
  tvTick(R3.dt); updateLighting(); benLightingState(); setupMatrices(); lampMapTick(); cityEnvTick(); panoTick(); cityFlow(); cityTrim(); tvDome(); mirBegin(); gnBegin(); gatherLights();
  facadeRefresh();
  if (gfx().hd && DET.hd !== 2 && R3.frame % 30 === 0) detSharp();
  QB.decN.count = QB.decA.count = QB.billN.count = QB.billA.count = QB.beam.count = 0; R3.heliDraw = false;
  MIR.dyn = MIR.cur !== null; drawWorldDynamic(); MIR.dyn = false; updateSignalLamps();
  wetSpray();
  shadowPass();
  GLOSS.k = R3.ao = POST.active ? 1 : 0; DET.k = DET.ready && gfx().detail ? 1 : 0; GLOSS.paint.gloss = 0.55 * GLOSS.k; GLOSS.trim.gloss = 0.3 * GLOSS.k;
  if (MIR.cur !== null) mirRender();   // one car mirror a turn (3u2-guong.js), or the looking glass of a room (3u5-guongnha.js)
  postBegin();
  gl.viewport(0, 0, CW, CH);
  drawScene(0);
  postEnd(); cityAhead();
  drawOverlay();
}
// the whole scene into the buffer in use. mir: 0 = the main picture, 1 = the inside mirror, 2 and 3 = the wing mirrors, 0.5 = a looking glass in a room (what costs much and shows little is left out)
function drawScene(mir) {
  gl.clearColor(R3.fogCol[0], R3.fogCol[1], R3.fogCol[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  // static city, nearest chunks first
  const pk = mir ? PEEK.off : PEEK.v; useProg(P_LITA); gl.uniform4fv(P_LITA.u.uPeek, pk);   // the view of the player opens up in the main picture only (3u4-camnha.js)
  useProg(P_LIT);
  VIS.length = 0;
  for (const c of CH3.list) if (boxVisible(c.min, c.max) && cityReady(c)) { cityDetail(c); c.d = dist2((c.min[0] + c.max[0]) / 2, (c.min[2] + c.max[2]) / 2, R3.eye[0], R3.eye[2]); VIS.push(c); }
  VIS.sort((a, b) => a.d - b.d);
  const night = R3.night, glowK = 0.85 + night * 0.9, signK = 0.78 + night * 0.55;
  // tall things first (front to back), then the ground: ground hidden behind buildings is
  // rejected by the depth test before it is shaded, instead of being painted and then covered
  for (const c of VIS) {
    const m = c.m;
    drawLit(m.solid, DETO); if (m.thin) drawLit(m.thin, pk[3] && peekAt(c) ? THINO : DETO);
    if (m.house) { HOUSEO.emiK = R3.emiK; drawLit(m.house, HOUSEO); }
    if (m.tower) drawLit(m.tower, { tex: 1, map: TEX.tower, emi: TEX.towerE, emiK: R3.emiK * 1.1, gloss: GLOSS.k * 0.45 });
    if (m.glow) drawLit(m.glow, { unlit: glowK });
    if (m.nglow && night > 0.05) drawLit(m.nglow, { unlit: night * 1.6 });   // lit windows of the kit buildings (3n-kitmesh.js)
  }
  khDraw(); prDraw(); ntDraw(mir);   // houses (3n-kitmesh.js), street things (3y-props.js), rooms (3y3-noithat.js)
  leavesDraw(mir);   // 3x-plants.js
  for (const c of VIS) drawLit(c.m.ground, DETO);
  for (const c of VIS) if (c.m.sign) drawLit(c.m.sign, { tex: 2, map: TEX.signs, unlit: signK });
  if (TNS.m && R3.eye[0] > 8600) drawLit(TNS.m, { tex: 2, map: TNS.tex, unlit: signK });   // names in the immortals' land (3z6-tutien.js)
  if (TTG.m) drawLit(TTG.m, { tex: 2, map: TTG.tex });   // painted walls (3y5-baixe.js)
  drawLit(CH3.glob.land, DETO);
  const oldSea = mir || !FX.ok || !gfx().post; if (oldSea) drawLit(CH3.glob.water, { water: true });
  // moving things
  for (const k in VM) { const m = VM[k]; if (m.paint) { drawInst(m.paint, GLOSS.paint); drawInst(m.trim, GLOSS.trim); if (m.wheel) drawInst(m.wheel, GLOSS.trim); drawInst(m.lf); drawInst(m.lr); if (m.doors) for (const d of m.doors) { drawInst(d.P, GLOSS.paint); drawInst(d.T, GLOSS.trim); drawInst(d.hole); } if (m.dz) { for (const q of m.dz) drawInst(q, GLOSS.trim); drawInst(m.crack); } } else drawInst(m); }
  xeRender();   // real-looking vehicles (3z2-xethat.js)
  rpDraw(); useProg(P_LIT);   // people (3w-people.js)
  if (!mir) { ckDraw(); mirDraw(); } else if (mir > 1) xeOwnDraw(true);   // cockpit around the driver (3u-cockpit.js), its mirrors; a wing mirror shows the car's own side
  for (const k in PM) { if (k === 'bk') { for (const g in PM.bk) { if (g === 'face') { for (const f in PM.bk.face) drawInst(PM.bk.face[f]); } else drawInst(PM.bk[g]); } } else if (k === 'gun' || k === 'blade' || k === 'face' || k === 'seg' || k === 'sf') { for (const g in PM[k]) drawInst(PM[k][g]); } else drawInst(PM[k]); }
  for (const k in IM) if (IM[k] && IM[k].count !== undefined && k !== 'cyl') drawInst(IM[k]);
  drawInst(QB.sig);
  if (R3.heliDraw) { drawLit(IM.heli, { model: R3.heliM }); drawLit(IM.rotor, { model: R3.rotM }); } prHelis();
  // sky last among the solid things: it sits at the far depth, so only the pixels nothing
  // else covered get shaded (drawing it first shaded the whole screen every frame)
  if (TV.ok) { tvDraw(mir); lampBind(); }   // 3a3-troi.js
  else {
    gl.depthMask(false); gl.disable(gl.CULL_FACE); const u = useProg(P_SKY).u;
    gl.uniform3fv(u.uFwd, R3.fwd); gl.uniform3fv(u.uRight, R3.right); gl.uniform3fv(u.uUpV, R3.up); gl.uniform2f(u.uTan, R3.tanX, R3.tanY); gl.uniform3fv(u.uZen, R3.zen); gl.uniform3fv(u.uHor, R3.hor); gl.uniform3fv(u.uGlow, R3.glow);
    gl.uniform3fv(u.uSunD, R3.sunDir); gl.uniform3fv(u.uSunC, R3.sunCol); gl.uniform1f(u.uNight, R3.night); gl.bindVertexArray(SKYVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); gl.enable(gl.CULL_FACE);
  }
  if (!oldSea) fxWater(CH3.glob.water);   // 3a2-hieuung.js
  useProg(P_LIT);
  // see-through glass (every car and the van): what is inside shows through, lightly tinted
  let anyGlass = xeGlassAny(); for (const k in VM) if (VM[k].glass && VM[k].glass.count) anyGlass = true;
  if (anyGlass) {
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.uniform1f(P_LIT.u.uAlpha, 0.3);
    for (const k in VM) if (VM[k].glass) drawInst(VM[k].glass, { gloss: 0.6 });
    xeGlass();
    gl.uniform1f(P_LIT.u.uAlpha, 0); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  // see-through layers
  drawQuads(P_DECAL, QB.decN, TEX.atlas, false);
  honWalls();   // painted tags and bullet holes on walls (6zz5-phohon.js)
  if (night > 0.02) { cullStatic(QB.pools, true); const pool = night * (LAMPMAP.k > 0 ? 1 - gfx().lamps.pool : 1); drawQuads(P_DECAL, QB.pools, TEX.atlas, true, [pool, pool, pool, 1]); }
  drawQuads(P_DECAL, QB.decA, TEX.atlas, true);
  if (!mir) wetReflections(); drawQuads(P_DECAL, QB.wet, TEX.atlas, true);
  if (IM.cyl.count) { useProg(P_LIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); drawInst(IM.cyl, { unlit: 1 }); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); }
  drawQuads(P_BILL, QB.billN, TEX.atlas, false);
  if (night > 0.05) { cullStatic(QB.halo, false); drawQuads(P_BILL, QB.halo, TEX.atlas, true, [night, night, night, 1]); }
  drawQuads(P_BILL, QB.billA, TEX.atlas, true);
  drawQuads(P_BEAM, QB.beam, TEX.atlas, true);
  if (!mir) { chvDraw(); drawRain(); }   // spells and effects (3z5-chieu.js)
  gl.bindVertexArray(null);
}

/* ---------- 2D overlay: labels, floating text, crosshair, arrows ---------- */
const _pp = {};
const NAMEFONT = "'Be Vietnam Pro', system-ui, sans-serif";
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// in a house the names and words of what is outside do not show through the walls (the place comes from project())
function tagOut() { const H = HOMES.inside; if (!H || !nhaCam() || G.state !== 'play') return false; const b = H.b; return _pp.wx < b.x0 - 2 || _pp.wx > b.x1 + 2 || _pp.wz < b.y0 - 2 || _pp.wz > b.y1 + 2; }
/* names, places and speech bubbles over the street: tagPill() only notes them down, tagFlush() (end of drawOverlay) finds them a place:
   speech and near ones first, a step up or down when the place is taken, left out when there is none. The HUD keeps its room (tagHud) */
const TAGQ = { L: [], hud: [], t: -9, dy: new Map(), put: [] };
/* Names of gangs, places and shops (người dùng yêu cầu: "chỉ hiện khi đứng gần và không có vật cản chắn"): tagAlpha says how much of a
   name shows, 0..1: only near the player (TAG_R units, 10 = 1 m; half as far again from a car) and with nothing between: no wall between it
   and the player, no roof between it and the camera. It fades in and out. tagAt does it all for a name over the spot (x, y), h up. */
const TAG_R = 300, TAGV = new WeakMap();
function tagClear(x, y, h) {
  if (!hasLOS(P.x, P.y, x, y)) return false; const e = R3.eye, z = h + elevLow(x, y), L = Math.hypot(x - e[0], y - e[2]), n = Math.ceil(L / 12);
  for (let i = 1; i < n; i++) { const t = i / n; if (L * (1 - t) < 30) break; if (heightAt(e[0] + (x - e[0]) * t, e[2] + (y - e[2]) * t) > e[1] + (z - e[1]) * t + 1) return false; } return true;
}
function tagAlpha(key, x, y, h, far = TAG_R) {
  let V = TAGV.get(key); const now = G.t; if (!V || now < V.l || now - V.l > 0.6) TAGV.set(key, V = { a: 0, l: now, t: -1, ok: false }); const r = far * (P.car ? 1.5 : 1);
  if (now >= V.t) { V.t = now + 0.2; V.ok = dist2(x, y, P.x, P.y) < r * r && tagClear(x, y, h); }
  V.a = clamp(V.a + (V.ok ? 5 : -5) * (now - V.l), 0, 1); V.l = now; return V.a;
}
function tagAt(key, x, y, h, text, col, far, up = 0) {
  const a = tagAlpha(key, x, y, h, far); if (a < 0.03 || !inView(x, y, 40)) return null; const p = project(x, h, y, _pp); if (!p || tagOut()) return null;
  const g = octx.globalAlpha; octx.globalAlpha = g * a; tagPill(text, p.x, p.y - up, col, false); octx.globalAlpha = g; p.a = a; return p;
}
function tagPill(text, x, y, col, bubble) {
  if (CUT.on || tagOut() || x < -60 || x > VW + 60 || y < -40 || y > VH + 40) return;
  TAGQ.L.push({ text, x, y, col, bubble, al: octx.globalAlpha, w: bubble ? _pp.w * 0.4 : _pp.w });
}
function tagHud() {   // where the parts of the HUD are, looked up four times a second
  const now = performance.now() / 1000; if (now - TAGQ.t < 0.25 && now >= TAGQ.t) return TAGQ.hud; TAGQ.t = now; const H = TAGQ.hud = [], root = $('hud'); if (!root || root.hidden) return H;
  const walk = e => { for (const k of e.children) { if (k.hidden || k.tagName === 'CANVAS' && k.width > VW) continue; const r = k.getBoundingClientRect(); if (r.width > VW * 0.55 && r.height > VH * 0.3 || !r.width || !r.height) { if (k.children.length) walk(k); continue; } H.push([r.left - 4, r.top - 3, r.right + 4, r.bottom + 3]); } }; walk(root);
  for (const id of ['toast', 'mprog', 'htBox']) { const t = $(id); if (t && !t.hidden) { const r = t.getBoundingClientRect(); if (r.width) H.push([r.left - 4, r.top - 3, r.right + 4, r.bottom + 3]); } }   // on a phone the mission boxes stand outside their column
  return H;
}
function tagFlush(c) {
  const L = TAGQ.L, hud = L.length ? tagHud() : [], put = TAGQ.put = []; if (!L.length) { TAGQ.dy.clear(); return; } L.sort((a, b) => a.w - b.w); const seen = new Map();
  for (const q of L) {
    c.font = (q.bubble ? '600 ' : '700 ') + '12.5px ' + NAMEFONT; const hw = c.measureText(q.text).width / 2 + 8, x = clamp(q.x, Math.min(hw + 2, VW / 2), Math.max(VW - hw - 2, VW / 2)), free = d => { const y = q.y + d; return y > 10 && y < VH - 10 && ![...hud, ...put].some(r => x + hw > r[0] && x - hw < r[2] && y + (q.bubble ? 17 : 11) > r[1] && y - 11 < r[3]); };
    const k = q.text + (q.bubble ? '·' : ''), was = TAGQ.dy.get(k), d = (was === undefined ? [] : [was]).concat([0, -22, 22, -44, 44, -66]).find(free); if (d === undefined) continue;   // where it was before first: names do not hop about
    seen.set(k, d); put.push([x - hw, q.y + d - 10, x + hw, q.y + d + (q.bubble ? 16 : 10), q.text]); c.globalAlpha = q.al; tagDrawPill(c, q.text, x, q.y + d, q.col, q.bubble);
  }
  c.globalAlpha = 1; TAGQ.dy = seen; L.length = 0;
}
function tagDrawPill(c, text, x, y, col, bubble) {
  c.font = (bubble ? '600 ' : '700 ') + '12.5px ' + NAMEFONT;
  const w = c.measureText(text).width + 14, h = 20;
  c.fillStyle = bubble ? 'rgba(250,247,240,0.96)' : 'rgba(10,12,24,0.82)';
  rrect(c, x - w / 2, y - h / 2, w, h, h / 2); c.fill();
  if (bubble) { c.beginPath(); c.moveTo(x - 5, y + h / 2 - 1); c.lineTo(x, y + h / 2 + 6); c.lineTo(x + 5, y + h / 2 - 1); c.closePath(); c.fill(); }
  c.strokeStyle = col; c.lineWidth = 1.5; rrect(c, x - w / 2, y - h / 2, w, h, h / 2); c.stroke();
  c.fillStyle = bubble ? '#1b1a22' : '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, x, y + 0.5);
}
function drawOverlay() { TAGQ.L.length = 0; overlayParts(); if (G.state !== 'title') tagFlush(octx); }
function overlayParts() {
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
  if (G.state !== 'play' || !P.active) { aimCursor(false); return; }
  drawHurt(c);
  if (P.car && !P.car.dead && !REDUCED_MOTION) speedLines(c, P.car);
  mtOverlay(c); if (P.car && !P.car.dead && !P.car.benSedan) drawSpeedo(c, P.car);
  drawDrunk(c); drawKara(c); drawMg(c); ghoHud(c); tnTags();   // 6zk-hangout.js   // round gauge with a needle (3u-cockpit.js)
  // crosshair: on the mouse cursor (the centre with a locked pointer); red over someone to shoot.
  // A wall between the gun and that point: a small dot where the shot would stop.
  const gunHeld = !P.car && !WEAP[P.weapon].melee && !G.over && P.downT <= 0;
  aimCursor(gunHeld && !IN.touch && !CAM.locked);
  if (vkScope(c)) drawHitMark(c, AIMPT.sx, AIMPT.sy); else if (gunHeld) {
    const L = P.lock && P.lock.state !== 'dead' && P.lock.state !== 'down' ? P.lock : null;
    const sx = AIMPT.sx, sy = AIMPT.sy;
    const col = L ? '#ff4b5c' : 'rgba(255,240,210,0.95)';
    c.globalAlpha = P.aiming || L ? 1 : 0.7;
    c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 3.5; sungCross(c, sx, sy, L); c.strokeStyle = col; c.lineWidth = 1.8; sungCross(c, sx, sy, L); sungRing(c, sx, sy);
    // Keep the original crosshair at the player's input. Small side marks
    // identify the selected enemy without covering the centre or the hit marker.
    const target = GUN_AIM.target;
    if (target && target.state !== 'dead' && target.state !== 'down') {
      const q = project(target.x, 11, target.y, _pp);
      if (q && q.x > 0 && q.x < VW && q.y > 0 && q.y < VH) {
        const r = clamp(VH*0.019,8,13);
        c.save(); c.globalAlpha = 1; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
        for (let i=-1; i<=1; i+=2) {
          const x = q.x+i*r;
          c.moveTo(x+i*r*0.32,q.y-r*0.48); c.lineTo(x,q.y); c.lineTo(x+i*r*0.32,q.y+r*0.48);
        }
        c.strokeStyle = 'rgba(0,0,0,0.75)'; c.lineWidth = 3.8; c.stroke();
        c.strokeStyle = '#69ffe0'; c.lineWidth = 1.8; c.stroke(); c.restore();
      }
    }
    const p = !L && !target && dist(P.aimX, P.aimY, AIMPT.x, AIMPT.y) > 25 ? project(P.aimX, P.aimH, P.aimY, _pp) : null;
    if (p && Math.hypot(p.x - sx, p.y - sy) > 14) { c.fillStyle = 'rgba(0,0,0,0.6)'; c.beginPath(); c.arc(p.x, p.y, 3.6, 0, TAU); c.fill(); c.fillStyle = '#ffb23e'; c.beginPath(); c.arc(p.x, p.y, 2.2, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    drawHitMark(c, sx, sy);
  } else if (!G.over) drawHitMark(c, VW / 2, VH * 0.5);
  voHud(c);
  if (G.gpsTarget) {
    const t = G.gpsTarget, m = G.mission;
    edgeArrow(t.x, t.y, m ? (m.id === 'truy' && m.stage === 'chase' ? '#ff3b52' : '#ffb23e') : '#ff6ad5', Math.round(dist(P.x, P.y, t.x, t.y) * 0.1) + ' m');
  }
}
// the system arrow gives way to the drawn crosshair while a gun is held without a locked pointer
let AIM_CUR = false;
function aimCursor(on) { if (on === AIM_CUR) return; AIM_CUR = on; cv.style.cursor = on ? 'none' : ''; }
// the player's hit landed: four short slashes around the crosshair, red and bigger on a kill
function drawHitMark(c, x, y) {
  const m = G.hitMk; if (!m) return; const age = G.t - m.t, life = m.kill ? 0.42 : 0.22; if (age > life || age < 0) return;
  const k = 1 - age / life, s = (m.kill ? 9 : 6) + age * 30, L = m.kill ? 9 : 6;
  c.lineCap = 'round';
  for (const pass of [0, 1]) {
    c.strokeStyle = pass ? (m.head ? 'rgba(255,205,70,' + k + ')' : m.kill ? 'rgba(255,60,70,' + k + ')' : 'rgba(255,255,255,' + k + ')') : 'rgba(0,0,0,' + 0.6 * k + ')';
    c.lineWidth = pass ? (m.kill ? 2.6 : 2) : 4.5;
    c.beginPath();
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { c.moveTo(x + sx * s, y + sy * s); c.lineTo(x + sx * (s + L), y + sy * (s + L)); }
    c.stroke();
  }
}
// being hurt and dying, drawn over the scene: a dark red edge that pulses with the heartbeat at low
// health (and closes in while dying), red arcs on the screen edge toward whoever hit you, and drops of
// blood on the "lens" that run down and fade
function drawHurt(c) {
  const t = G.t, W = VW, H = VH, cx = W / 2, cy = H / 2, dying = G.over === 'wasted';
  const hp = P.hp / PLAYER_HP, beat = Math.max(0, Math.sin(t * (4 + (1 - hp) * 5)));
  let vig = clamp((0.35 - hp) / 0.35, 0, 1) * (0.5 + 0.25 * beat) + (P.hurtT > 0 ? P.hurtT * 0.6 : 0);
  if (dying) vig = Math.max(vig, Math.min(1, (t - (G.deathT || t)) * 1.5) * 0.95);
  if (vig > 0.01) {
    const g = c.createRadialGradient(cx, cy, Math.min(W, H) * (dying ? 0.18 : 0.32), cx, cy, Math.hypot(W, H) * 0.56);
    g.addColorStop(0, 'rgba(80,0,6,0)'); g.addColorStop(0.6, 'rgba(90,0,8,' + (0.35 * vig).toFixed(3) + ')'); g.addColorStop(1, 'rgba(60,0,4,' + Math.min(0.92, 0.85 * vig).toFixed(3) + ')');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  // where the hits came from
  const r = R3.right, cyw = Math.cos(CAM.yaw), syw = Math.sin(CAM.yaw), R = Math.min(W, H) * 0.34;
  c.lineCap = 'round';
  for (const d of HURT.dirs) {
    const age = t - d.t; if (age > 1.4 || age < 0) continue;
    const ca = Math.cos(d.a), sa = Math.sin(d.a), th = Math.atan2(ca * r[0] + sa * r[2], ca * cyw + sa * syw) - Math.PI / 2, al = (1 - age / 1.4) * d.k;
    c.strokeStyle = 'rgba(120,0,0,' + (0.55 * al).toFixed(3) + ')'; c.lineWidth = 16; c.beginPath(); c.arc(cx, cy, R, th - 0.34, th + 0.34); c.stroke();
    c.strokeStyle = 'rgba(255,50,45,' + (0.95 * al).toFixed(3) + ')'; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, R + 1, th - 0.3, th + 0.3); c.stroke();
    // a small arrowhead pointing out toward the attacker
    const ax = cx + Math.cos(th) * (R + 14), ay = cy + Math.sin(th) * (R + 14), nx = Math.cos(th), ny = Math.sin(th);
    c.fillStyle = 'rgba(255,60,50,' + (0.95 * al).toFixed(3) + ')'; c.beginPath();
    c.moveTo(ax + nx * 10, ay + ny * 10); c.lineTo(ax - ny * 8, ay + nx * 8); c.lineTo(ax + ny * 8, ay - nx * 8); c.closePath(); c.fill();
  }
  // blood on the lens: a blob of overlapping drops, a darker rim, and a run that slides down
  const S = Math.min(W, H);
  for (const s of HURT.splats) {
    const age = t - s.t; if (age > 2.4 || age < 0) continue;
    const al = Math.min(1, age / 0.06) * clamp((2.4 - age) / 1.4, 0, 1), x = s.x * W, y = s.y * H, rad = s.r * S;
    const h = i => { const v = Math.sin(s.seed + i * 12.9898) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < 7; i++) {
      const a = h(i) * 6.283, d = i ? rad * (0.35 + h(i + 9) * 0.7) : 0, rr2 = rad * (i ? 0.22 + h(i + 3) * 0.3 : 0.55), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      const g = c.createRadialGradient(px, py, 0, px, py, rr2);
      g.addColorStop(0, 'rgba(110,0,6,' + (0.5 * al).toFixed(3) + ')'); g.addColorStop(0.75, 'rgba(140,4,10,' + (0.62 * al).toFixed(3) + ')'); g.addColorStop(1, 'rgba(60,0,2,0)');
      c.fillStyle = g; c.beginPath(); c.arc(px, py, rr2, 0, 6.283); c.fill();
    }
    // the run
    const run = Math.min(1, age / 1.6) * rad * (0.8 + h(20) * 1.2), rw = rad * 0.12;
    c.fillStyle = 'rgba(120,2,8,' + (0.5 * al).toFixed(3) + ')'; c.beginPath(); c.ellipse(x + rad * 0.15, y + rad * 0.3 + run / 2, rw, run / 2 + rw, 0, 0, 6.283); c.fill();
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
    TEX.houseSize = hw.base.width;
    TEX.house = glTex(hw.base, true, true, true); TEX.houseE = glTex(hw.emi, true, true, true); HOUSEO.map = TEX.house; HOUSEO.emi = TEX.houseE;
    TEX.tower = glTex(tw.base, true, true, true); TEX.towerE = glTex(tw.emi, true, true, true);
    TEX.atlas = glTex(makeAtlas(), false, true);
    const t0 = performance.now();
    buildCity(); R3.cityMs = Math.round(performance.now() - t0); paintSigns(); khInit(); prInit(); ntInit();
    buildVehicleModels(); buildPeopleModels(); buildItemModels(); buildBatches();
    R3.initMs = Math.round(performance.now() - t0);
    R3.ready = true;
    return true;
  } catch (e) { console.error(e); R3.error = e; return false; }
}
/* ---------- maps (2D canvases) ---------- */
// the map canvas is a square covering the whole world (city + mainland) plus some sea
const MAPS = LOWEND ? GAME_CONFIG.mobile.mapScale : 0.12, MX0 = Math.min(WORLD.x0, WORLD.y0) - 300, MW = Math.max(WORLD.x1, WORLD.y1) + 1300 - MX0;
