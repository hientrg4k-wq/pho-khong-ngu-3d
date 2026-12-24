/* =====================================================================
   3u4-camnha.js: THE CAMERA INDOORS (người dùng yêu cầu: "khi đứng trong phòng kéo cam sát người như đi ngoài đường";
   "lỗi tủ đồ": the wardrobe camera stood outside the wall and showed only bricks).
   In GẦN and XA the camera follows close behind the player inside every house (HOMES.list: homes, stores, café, villa,
   gang bases, the rented room), with the ceiling drawn; TRÊN CAO keeps the old look down into the open house.
   nhaCam(): the close view is on. nhaFree(H, from, to): how far (0..1) a camera may go from `from` toward `to` before a
   wall, the ceiling or the floor. nhaPitch(): with a wall right behind, look from higher up instead of from inside the
   head. CAM.hide: too close to the head, the player is not drawn. The wardrobe (aoCam) uses nhaFace/nhaFree too.
   In the street (ngoai...): the camera stops in front of walls, but never closer to the head than NG.min ("sát tường không chui
   vào đầu, lá cây không che kín màn hình").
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
// out in the street: is there a wall, a hillside or the edge of a roof at (x, z), at the height y? By the walls themselves (the height
// grid is 8 units coarse: next to a house it says "house" already). Trunks and posts do not count: they open up (camPeek)
function ngoaiWall(x, z, y) {
  if (LEO.on) return leoFloor(x, z) > y; const h = heightAt(x, z); if (h <= y) return false;
  return !!solidAt(x, z) || groundZ(x, z) > y || x < LAND.x1 && peakH(x, z) > y || y > h - 6.5 && !circAt(x, z, 9);
}
// how far (0..1) from a toward b before that. NG.s: where exactly the wall begins (1: none); NG.min: the camera stays this far from the head
const NG = { s: 1, min: 22 };
function ngoaiFree(a, b, D) {
  const n = Math.max(8, Math.ceil(D / 2.2)), at = s => ngoaiWall(a[0] + (b[0] - a[0]) * s, a[2] + (b[2] - a[2]) * s, a[1] + (b[1] - a[1]) * s - 1.5); NG.s = 1;
  for (let k = 1; k <= n; k++) if (at(k / n)) { let lo = (k - 1) / n, hi = k / n; for (let i = 0; i < 4; i++) { const m = (lo + hi) / 2; if (at(m)) hi = m; else lo = m; } NG.s = lo; return Math.max(0.03, lo - 1.4 / D); }
  return 1;
}
// on foot with a low wall or a fence behind: from a little higher, over it
function ngoaiPitch(x, th, y, yaw, pitch, D) {
  let best = pitch, bv = -1e9;
  for (let p = pitch; p < Math.min(1.1, pitch + 0.5) || p === pitch; p += 0.12) {
    const cp = Math.cos(p), f = ngoaiFree([x, th, y], [x - Math.cos(yaw) * cp * D, th + Math.sin(p) * D, y - Math.sin(yaw) * cp * D], D) * D, v = Math.min(f, 24) - (p - pitch) * 14;
    if (v > bv + 0.01) { bv = v; best = p; } if (f >= 24) break;
  }
  return best;
}
// leaves, trunks, posts, flags and awnings between the eye and the player open up (uPeek in FS_LIT, 3a-gl.js): v = a point on the player and
// how wide, 0 = off. peekAt: the way to the player passes this part of the city, its `thin` mesh is drawn with the program that can leave out
const PEEK = { v: new Float32Array(4), off: new Float32Array(4) };
function camPeek(x, y, z, w) { PEEK.v[0] = x; PEEK.v[1] = y; PEEK.v[2] = z; PEEK.v[3] = w; }
function peekAt(c) { const v = PEEK.v, e = R3.eye, m = 34; return Math.min(e[0], v[0]) - m < c.max[0] && Math.max(e[0], v[0]) + m > c.min[0] && Math.min(e[2], v[2]) - m < c.max[2] && Math.max(e[2], v[2]) + m > c.min[2]; }
// the direction with the most room in front of the player, close to `a` if that is good enough
function nhaFace(a) {
  const H = HOMES.inside; if (!H) return a; let best = a, bv = -1;
  for (let k = 0; k < 16; k++) { const q = a + (k & 1 ? -1 : 1) * ((k + 1) >> 1) * TAU / 16, h = (P.ez || 0) + 11, f = nhaFree(H, [P.x, h, P.y], [P.x + Math.cos(q) * 34, h, P.y + Math.sin(q) * 34]) * 34 - Math.abs(wrapAng(q - a)) * 1.5; if (f > bv) { bv = f; best = q; } }
  return best;
}
