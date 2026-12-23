/* =====================================================================
   3u4-camnha.js: THE CAMERA INDOORS (người dùng yêu cầu: "khi đứng trong phòng kéo cam sát người như đi ngoài đường";
   "lỗi tủ đồ": the wardrobe camera stood outside the wall and showed only bricks).
   In GẦN and XA the camera follows close behind the player inside every house (HOMES.list: homes, stores, café, villa,
   gang bases, the rented room), with the ceiling drawn; TRÊN CAO keeps the old look down into the open house.
   nhaCam(): the close view is on. nhaFree(H, from, to): how far (0..1) a camera may go from `from` toward `to` before a
   wall, the ceiling or the floor. nhaPitch(): with a wall right behind, look from higher up instead of from inside the
   head. CAM.hide: too close to the head, the player is not drawn. The wardrobe (aoCam) uses nhaFace/nhaFree too.
   ===================================================================== */
const nhaCam = () => !!HOMES.inside && CAM.mode !== 2 && !P.car && !CUT.on;
const nhaTop = H => ((P.ez || 0) > 15 && !H.base ? P.ez : 0) + (H.base ? 34 : H.top || HOME_H - 1.2);
// a wall (not a bed or a table: the camera looks over those) at this place
function nhaWall(H, x, y) {
  const b = H.b, m = 2.2; if (x < b.x0 + m || x > b.x1 - m || y < b.y0 + m || y > b.y1 - m) return true;
  if (H.tro && (H.x - x) * H.nx + (H.y - y) * H.ny > TRO.w - 1.4) return true;
  const L = sgrid[gIdx(x) + gIdx(y) * SGN];
  for (const o of L) if (!o.hill && !o.ob && (Math.min(o.x1 - o.x0, o.y1 - o.y0) <= 2.4 || o.x1 - o.x0 > 60 && o.y1 - o.y0 > 60) && x > o.x0 - 1.2 && x < o.x1 + 1.2 && y > o.y0 - 1.2 && y < o.y1 + 1.2) return true;
  return false;
}
function nhaFree(H, a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.ceil(L / 0.8)), top = nhaTop(H), z = P.ez || 0;
  for (let k = 1; k <= n; k++) { const s = k / n, y = a[1] + (b[1] - a[1]) * s; if (y > top || y < z + 2 || nhaWall(H, a[0] + (b[0] - a[0]) * s, a[2] + (b[2] - a[2]) * s) || ntIn(H, a[0] + (b[0] - a[0]) * s, y, a[2] + (b[2] - a[2]) * s)) return Math.max(0.02, (k - 1) / n); }
  return 1;
}
// the pitch to look from: the wanted one, or higher when the wall behind is near
function nhaPitch(H, x, th, y, yaw, pitch, D) {
  let best = pitch, bv = -1;
  for (let p = pitch; p < 1.15 || p === pitch; p += 0.16) {
    const cp = Math.cos(p), f = nhaFree(H, [x, th, y], [x - Math.cos(yaw) * cp * D, th + Math.sin(p) * D, y - Math.sin(yaw) * cp * D]) * D, v = Math.min(f, 17) - (p - pitch) * 11;
    if (v > bv + 0.01) { bv = v; best = p; } if (f >= 17) break;
  }
  return best;
}
// out in the street: how far (0..1) from a toward b before a house, a wall or the ground
function ngoaiFree(a, b, D) {
  const n = Math.max(8, Math.ceil(D / 2.2));
  for (let k = 1; k <= n; k++) { const s = k / n, x = a[0] + (b[0] - a[0]) * s, y = a[1] + (b[1] - a[1]) * s, z = a[2] + (b[2] - a[2]) * s; if ((LEO.on ? leoFloor(x, z) : heightAt(x, z)) > y - 1.5) return Math.max(0.03, (k - 1.6) / n); }
  return 1;
}
// on foot with a wall behind: from a little higher, over the shoulder; `least`: the room that is enough
function ngoaiPitch(x, th, y, yaw, pitch, D) {
  let best = pitch, bv = -1;
  for (let p = pitch; p < 1.1 || p === pitch; p += 0.15) {
    const cp = Math.cos(p), f = ngoaiFree([x, th, y], [x - Math.cos(yaw) * cp * D, th + Math.sin(p) * D, y - Math.sin(yaw) * cp * D], D) * D, v = Math.min(f, 24) - (p - pitch) * 5;
    if (v > bv + 0.01) { bv = v; best = p; } if (f >= 24) break;
  }
  return best;
}
// the direction with the most room in front of the player, close to `a` if that is good enough
function nhaFace(a) {
  const H = HOMES.inside; if (!H) return a; let best = a, bv = -1;
  for (let k = 0; k < 16; k++) { const q = a + (k & 1 ? -1 : 1) * ((k + 1) >> 1) * TAU / 16, h = (P.ez || 0) + 11, f = nhaFree(H, [P.x, h, P.y], [P.x + Math.cos(q) * 34, h, P.y + Math.sin(q) * 34]) * 34 - Math.abs(wrapAng(q - a)) * 1.5; if (f > bv) { bv = f; best = q; } }
  return best;
}
