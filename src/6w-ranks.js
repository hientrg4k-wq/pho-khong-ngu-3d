/* =========================================================================================
   6w-ranks.js · Băng đảng phần năm: CẤP BẬC TRONG BĂNG
   Uy tín (G.rep) comes from the boss's jobs (6v-bossjobs.js), taking a zone, holding a zone and
   taking down a rival gang's boss (repGain). The rank (RANKS, by uy tín) gives perks: cheaper
   HQ services and calls (rankDisc), two cars when phoning the gang (rankCars), a shorter wait
   between calls (rankCdK), tougher đàn em (rankHpK), more pay for jobs (rankPayK) and for the
   zones (rankZoneK). Leaving the gang loses all the uy tín (leaveGang → repReset).
   ========================================================================================= */

/* ---------- cấp bậc trong băng ---------- */
const RANKS = [
  { name: 'Đàn em', rep: 0, perk: 'Mới vào băng' },
  { name: 'Tay chân', rep: 30, perk: 'Dịch vụ ở trụ sở và gọi băng rẻ hơn 15%' },
  { name: 'Đàn anh', rep: 80, perk: 'Gọi băng có 2 xe đàn em tới · việc đại ca thưởng thêm 20%' },
  { name: 'Cánh tay phải', rep: 160, perk: 'Đàn em trâu hơn (máu +40%) · gọi băng chỉ phải chờ một nửa' },
  { name: 'Phó đại ca', rep: 300, perk: 'Tiền bảo kê các khu của anh gấp đôi · việc đại ca thưởng thêm 50%' },
];
// the rank for an amount of uy tín, and the player's own (-1: not in a gang)
function rankOf(rep) { let r = 0; for (let k = 0; k < RANKS.length; k++) if (rep >= RANKS[k].rep) r = k; return r; }
function rank() { return myGang() ? rankOf(G.rep || 0) : -1; }
const rankName = () => rank() >= 0 ? RANKS[rank()].name : '';
// the perks
const rankDisc = () => rank() >= 1 ? 0.85 : 1;
const rankCost = c => Math.round(c * rankDisc() / 1000) * 1000;
const rankCars = () => rank() >= 2 ? 2 : 1;
const rankCdK = () => rank() >= 3 ? 0.5 : 1;
const rankHpK = () => rank() >= 3 ? 1.4 : 1;
const rankPayK = () => rank() >= 4 ? 1.5 : rank() >= 2 ? 1.2 : 1;
const rankZoneK = () => rank() >= 4 ? 2 : 1;
// uy tín earned (only inside a gang); a new rank is announced
function repGain(n, why) {
  if (!myGang() || !(n > 0)) return false;
  const was = rank();
  G.rep = (G.rep || 0) + n; G.repGot = (G.repGot || 0) + n;
  if (why) floatText(P.x, P.y - 30, '+' + n + ' uy tín', '#ffd34d');
  const now = rank();
  if (now > was) {
    G.rankUps = (G.rankUps || 0) + 1;
    bigMsg('LÊN CẤP: ' + RANKS[now].name.toUpperCase(), 'Băng ' + myGang().name + ' · ' + RANKS[now].perk, 'good', 4.5);
    if (typeof sfxSuccess === 'function') sfxSuccess();
    // the đàn em with the player get tougher too
    rankToughen();
    return true;
  }
  return false;
}
// leaving the gang: the uy tín is gone
function repReset() { G.rep = 0; }
// the next rank and how far off it is (for the HQ screen)
function rankLine() {
  const r = rank(); if (r < 0) return '';
  const nx = RANKS[r + 1];
  return 'Cấp bậc: ' + RANKS[r].name + ' · uy tín ' + (G.rep || 0) + (nx ? '/' + nx.rep + ' (cấp sau: ' + nx.name + ')' : ' (cấp cao nhất)') + '. ';
}
// đàn em (the player's gang mates) get the rank's toughness: max hp from their base
function rankToughen() {
  const k = rankHpK();
  for (const m of mates) if (m.gang >= 0) { m.hp0 = m.hp0 || m.max; const nm = Math.round(m.hp0 * k); if (nm > m.max) { m.hp += nm - m.max; m.max = nm; } }
}
// a gangster of the player's own gang says hello by rank
function rankHi() {
  const r = rank();
  return r >= 4 ? pick(['Chào phó đại ca!', 'Phó đại ca cần gì cứ bảo!']) : r >= 3 ? pick(['Chào anh, cánh tay phải của đại ca!', 'Anh cần gì không?']) : r >= 2 ? pick(['Chào đàn anh!', 'Anh đi đâu đấy?']) : 'hqHi';
}
