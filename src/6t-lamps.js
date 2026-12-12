/* ---------- headlights (người dùng yêu cầu: đèn xe xịn hơn, chiếu sáng mặt đường và tường ban đêm) ----------
   gatherSpots (called by gatherLights in 3d-view.js every frame) picks up to 4 spot lights for FS_LIT:
   the player's car has two lamps (one on a bike, one on touch devices), then the NPC cars nearest the
   camera whose beams fall into view. The shader lights whatever the beam hits, road and walls, with a
   low-beam cut. Every car with its lights on also paints the cone on the road (drawVehicles3 in 3c-dyn.js),
   fainter when a real spot already lights it (v._spotF), plus a bright patch in front of each lamp,
   faint light shafts in fog, rain or night haze, a red glow behind a braking car and white when reversing. */
const LAMPS = { npc: 0, player: 0 };   // spots given this frame (tests)
const LAMP_NPC_R = 520;                // NPC cars further from the camera than this get only the decal
const BEAM_SEG = [[2, 40, 4, 0.5], [36, 95, 9, 0.3], [90, 170, 15, 0.15]];   // shaft pieces: from, to, width, alpha
// how much light the front lamps give: none when smashed, flickering when the front is hurt
function lampK(v) {
  const Dz = v.dmgZ; if (!Dz) return 1;
  return Dz[0] > 0.7 ? 0 : Dz[0] > 0.45 ? (Math.sin(G.t * 37 + v.id) > 0.2 ? 1 : 0.1) : 1;
}
function lampsOn(v) { return !!v.driver && !v.dead && !v.wreck && !v.flip && !v.upside && !v.ghost; }
function pushLamp(S, v, off, r, cosw, k, tilt) {
  const c = Math.cos(v.a), s = Math.sin(v.a), f = v.d.L / 2 + 1.5, h = Math.sqrt(1 - tilt * tilt);
  S.push({ x: v.x + c * f - s * off, y: v.type === 'moto' ? 9 : 7, z: v.y + s * f + c * off, dx: c * h, dy: tilt, dz: s * h, cos: cosw, r, c: [k, k * 0.95, k * 0.84] });
}
function gatherSpots(night) {
  const S = R3.spots = []; LAMPS.npc = 0; LAMPS.player = 0;
  if (G.state === 'title') return;
  // the torch in Đêm Zombie (on foot)
  if (P.active && !P.car && ZG.on && P.downT <= 0 && night > 0.3) {
    const a = P.aiming ? P.aim : P.a, c = Math.cos(a), s = Math.sin(a);
    S.push({ x: P.x + c * 4, y: 15, z: P.y + s * 4, dx: c * 0.99, dy: -0.14, dz: s * 0.99, cos: 0.86, r: 340, c: [1.6, 1.6, 1.45] });
  }
  const nk = smoothstep(0.12, 0.45, night);
  if (nk <= 0) return;
  const pv = P.active && P.car && lampsOn(P.car) ? P.car : null;
  if (pv) {
    const k = lampK(pv) * nk;
    if (k > 0) {
      if (pv.type === 'moto' || LOWEND) pushLamp(S, pv, 0, 560, 0.8, 1.75 * k, -0.15);
      else { const w = pv.d.W * 0.32; pushLamp(S, pv, -w, 580, 0.8, 1.1 * k, -0.15); pushLamp(S, pv, w, 580, 0.8, 1.1 * k, -0.15); }
      pv._spotF = R3.frame; LAMPS.player = 1;
    }
  }
  if (LOWEND) return;   // one spot is enough for a phone's GPU
  const cand = [];
  for (const v of vehicles) {
    if (v === pv || !lampsOn(v)) continue;
    const d = dist2(v.x, v.y, cam.x, cam.y); if (d > LAMP_NPC_R * LAMP_NPC_R) continue;
    const c = Math.cos(v.a), s = Math.sin(v.a);
    if (!inView(v.x + c * 120, v.y + s * 120, 140) && !inView(v.x, v.y, 60)) continue;
    cand.push([d, v]);
  }
  cand.sort((a, b) => a[0] - b[0]);
  for (const e of cand) {
    if (S.length >= 4) break;
    const v = e[1], moto = v.type === 'moto', fade = clamp((LAMP_NPC_R - Math.sqrt(e[0])) / 120, 0, 1), k = lampK(v) * nk * fade;
    if (k <= 0.02) continue;
    pushLamp(S, v, 0, moto ? 300 : 420, moto ? 0.86 : 0.8, (moto ? 0.9 : 1.3) * k, -0.16);
    v._spotF = R3.frame; LAMPS.npc++;
  }
}
// what each car with its lights on paints around itself at night (called from drawVehicles3)
function lampFx3(v, L, moto, night, aq, braking) {
  const c = Math.cos(v.a), s = Math.sin(v.a), hw = moto ? 0 : v.d.W * 0.32, f = L / 2 - 1;
  const near = dist2(v.x, v.y, cam.x, cam.y) < 450 * 450;
  const haze = near ? clamp(0.12 + (G.fog || 0) * 1.5 + (G.rain || 0) * 0.9, 0, 1) * night : 0;
  for (const o of hw ? [-hw, hw] : [0]) {
    const x = v.x + c * f - s * o, y = v.y + s * f + c * o;
    qPush(aq, x + c * 14, 0.66, y + s * 14, 0, 34, 34, ...atCell(AT.soft), 1, 0.95, 0.85, 0.3 * night);
    if (haze > 0.02) for (const g of BEAM_SEG) {
      // a shaft pointing at the camera would show as a blob: fade it out (seen from behind it looks right)
      const mx = x + c * (g[0] + g[1]) / 2, my = y + s * (g[0] + g[1]) / 2, ex = mx - R3.eye[0], ey = 6 - R3.eye[1], ez = my - R3.eye[2], el = Math.hypot(ex, ey, ez) || 1;
      const side = 1 - smoothstep(0.55, 0.85, -(ex * c + ez * s) / el);
      if (side > 0.01) qPush(QB.beam, x + c * g[0], 6.5 - g[0] * 0.03, y + s * g[0], g[2], x + c * g[1], 6.5 - g[1] * 0.03, y + s * g[1], AT.beam, 1, 0.95, 0.82, g[3] * haze * side);
    }
  }
  const bx = v.x - c * (L / 2 + 14), by = v.y - s * (L / 2 + 14);
  if (braking) qPush(aq, bx, 0.62, by, v.a, 46, v.d.W * 1.4, ...atCell(AT.soft), 1, 0.12, 0.08, 0.45 * night);
  else if ((v.vf || 0) < -5 && !moto) qPush(aq, bx, 0.62, by, v.a, 40, v.d.W * 1.2, ...atCell(AT.soft), 0.9, 0.9, 0.85, 0.35 * night);
}
