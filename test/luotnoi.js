// Lượt nói khi đông người: không nói chồng lên nhau, người gần được nghe trước, truyện nói thì cả phố nhỏ lại,
// một câu không bị nhai lại, hỏi xong mới đáp, người gục thì thôi nói.
// Run: npm run build && node test/luotnoi.js
const { openGame, checker } = require('./lib');
(async () => {
  const c = checker('luotnoi');
  const g = await openGame({ width: 800, height: 480 });
  const r = await g.page.evaluate(async () => {
    const res = {}; if (!AU.ctx) audioInit(); AU.on = true; voxSetLevel('to');
    // đồng hồ tiếng chạy theo bước của bài kiểm tra
    let T = 100; Object.defineProperty(AU.ctx, 'currentTime', { get: () => T, configurable: true });
    const real = voxPlay; let ask = [];
    window.voxPlay = voxPlay = (key, x, y, o) => { const len = real(key, x, y, o); ask.push({ t: T, key, d: x === undefined ? 0 : dist(x, y, cam.x, cam.y), len, full: (VOX_DATA[key] || [0])[0], lop: (o && o.lop) || 'pho' }); return len; };
    // cách cũ trên đúng những lời xin nói ấy: tối đa 5 người, cùng một câu chỉ chặn 1,5 giây
    const old = L => { const live = [], last = {}, o = []; for (const q of L) { for (let i = live.length - 1; i >= 0; i--) if (live[i] <= q.t) live.splice(i, 1); if (q.d > 300 || live.length >= 5 || (last[q.key] || -9) > q.t - 1.5) continue; last[q.key] = q.t; live.push(q.t + q.full); o.push([q.t, q.t + q.full]); } return o; };
    const over = (S, a, b, n) => { let k = 0, m = 0, mx = 0; for (let t = a; t < b; t += 0.05) { const u = S.filter(s => s[0] <= t && s[1] > t).length; mx = Math.max(mx, u); m++; if (u >= n) k++; } return { max: mx, part: +(k / m).toFixed(2) }; };
    const run = (sec, f) => { ask = []; voxHush(); VOX.busy = 0; const a = T; let mx = 0, loud = 0; for (let i = 0; i < sec * 60; i++) { T += 1 / 60; f(i); voxLive(); const L = VOX.live.filter(q => !q.cut && q.end > T); mx = Math.max(mx, L.length); loud = Math.max(loud, L.filter(q => q.k * q.a > 0.6 && q.lop !== 'dau').length); }
      const said = ask.filter(q => q.len > 0); return { mx, loud, ask: ask.length, said, neu: over(said.map(q => [q.t, q.t + q.len]), a, T, 2), cu: over(old(ask), a, T, 2) }; };
    // 1. ba mươi người qua đường đứng quanh, ai cũng muốn nói
    const mk = (n, r0, r1, o) => Array.from({ length: n }, (_, i) => { const d = r0 + (r1 - r0) * i / n, a = i * 2.4; return Object.assign({ x: cam.x + Math.cos(a) * d, y: cam.y + Math.sin(a) * d, look: makeLook(), sayCD: Math.random() * 4, sayT: 0, state: 'walk' }, o && o()); });
    const talk = (L, keys) => () => { for (const p of L) if ((p.sayCD -= 1 / 60) <= 0) pedSay(p, pick(keys)); };
    const cr = mk(30, 25, 240), A = run(30, talk(cr, ['chatA', 'hello', 'troi', 'rain', 'phone'].filter(k => PSAY[k])));
    const md = L => L.reduce((s, q) => s + q.d, 0) / Math.max(1, L.length); res.crowd = { mx: A.mx, ask: A.ask, said: A.said.length, neu: A.neu, cu: A.cu, dAsk: md(ask), dSaid: md(A.said) };
    { const last = {}; let rep = 0; for (const q of A.said) { const t = q.key.slice(2); if (last[t] > q.t - 10) rep++; last[t] = q.t; } res.crowd.rep = rep; }
    // 2. hai băng đánh nhau: hai mươi tư đứa quát, có kêu đau
    const gang = mk(24, 20, 200, () => ({ kind: 'gang', crew: { def: {} } })); const B = run(30, i => { for (const e of gang) if ((e.sayCD -= 1 / 60) <= 0) say(e, 'gangWar', true); if (i % 40 === 0) voxHurt(pick(gang), 'down'); if (i % 90 === 0) pedSay(cr[0], 'scared', true); });
    res.fight = { mx: B.mx, loud: B.loud, ask: B.ask, said: B.said.length, neu: B.neu, cu: B.cu, pho: B.said.filter(q => q.lop === 'pho').length, pain: B.said.filter(q => q.lop === 'dau').length };
    // 3. truyện đang nói: cả phố im, nhạc và xe nhỏ lại rồi to lại
    voxHush(); T += 5; const sk = Object.keys(VOX_DATA).find(k => k.startsWith('S:Chú Sáu|') && VOX_DATA[k][0] > 2), [who, text] = sk.slice(2).split('|');
    pedSay(cr[0], 'hello', 1); const amb = VOX.live[0]; const len = voxStory(who, text); T += 0.3; voxLive(); res.story = { len, dim: amb ? amb.k : -1, mute: 0, duck: AU.duck !== undefined };
    for (const p of cr) { p.sayCD = 0; if (pedSay(p, 'chatA')) res.story.mute++; } for (const e of gang) if (say(e, 'gangWar', true)) res.story.mute++; res.story.live = VOX.live.filter(q => q.lop !== 'truyen' && !q.cut && q !== amb).length;
    T += len + 1; voxLive(); cr[1].sayCD = 0; res.story.after = pedSay(cr[1], 'chatA');
    // 4. một người không tự nói đè lên mình; trúng đòn thì bỏ câu đang nói mà kêu; gục thì im
    voxHush(); T += 20; const e = { x: cam.x + 15, y: cam.y, look: { rpn: 'nathan' }, kind: 'gang', crew: { def: {} }, state: 'idle' }; res.self = [voxEnt(e, 'Dám vào đây à?', 'G'), voxEnt(e, 'Xử nó!', 'G')]; const q0 = VOX.live[0];
    e.vHurtT = -9; res.cry = [voxHurt(e, 'down'), !!q0.cut]; voxHush(); T += 20; voxEnt(e, 'Dám vào đây à?', 'G'); const q1 = VOX.live[0]; e.state = 'down'; T += 0.1; voxLive(); res.fell = !!q1.cut; voxHush(); T += 20; voxEnt(e, 'Cứu với!', 'M'); T += 0.1; voxLive(); res.lying = !!VOX.live[0] && !VOX.live[0].cut;   // đang nằm mà kêu cứu thì vẫn nghe
    // 5. hai người tán chuyện: đợi nói xong mới đáp
    voxHush(); T += 20; const [a, b] = mk(2, 18, 22); peds.length = 0; Object.assign(a, { pers: 'calm', role: 'ped', idleT: 0, holdT: 0, panicT: 0, emoT: 0, actT: 0, act: null }); Object.assign(b, { pers: 'calm', role: 'ped', idleT: 9, holdT: 0, panicT: 0, emoT: 0, actT: 0, act: null, x: a.x + 20, y: a.y }); peds.push(a, b);
    G.rain = 0; const R0 = Math.random; let k = 0; ask = []; for (; k < 400 && !b.later; k++) { a.idleT = 0; a.act = null; a.holdT = 0; Math.random = () => 0.31 + (k % 28) / 100; pedMind(a, 1 / 60); } Math.random = R0;
    const q2 = ask.find(q => q.len); res.chat = { len: q2 ? q2.len : 0, wait: b.later ? b.later.t : 0 }; if (b.later) { T += b.later.t; b.later.t = 0; ask = []; pedMind(b, 1 / 60); res.chat.reply = ask.length && ask[0].len > 0; }
    // 6. câu chọn ra ít lặp
    const L = PSAY.scared, seen = []; for (let i = 0; i < L.length; i++) seen.push(voxPick(L)); res.fresh = new Set(seen).size / L.length;
    return res;
  });
  console.log(JSON.stringify(r));
  const C = r.crowd, F = r.fight;
  c.check('ba mươi người trên phố: mỗi lúc chỉ một người nói', C.mx === 1 && C.neu.max === 1 && C.said >= 8, JSON.stringify(C));
  c.check('cách cũ chồng nhiều người lên nhau (để so)', C.cu.max >= 3 && C.cu.part > C.neu.part + 0.3, JSON.stringify([C.cu, C.neu]));
  c.check('người gần được nghe trước', C.dSaid < C.dAsk, C.dSaid.toFixed(0) + ' / ' + C.dAsk.toFixed(0));
  c.check('không nhai lại một câu', C.rep === 0, 'lặp ' + C.rep);
  c.check('đánh nhau: nhiều nhất một tiếng quát to, có kêu đau, người qua đường im', F.loud <= 1 && F.mx <= 3 && F.neu.part < F.cu.part / 2 && F.said >= 10 && F.pain >= 5 && F.pho === 0, JSON.stringify(F));
  c.check('truyện nói thì cả phố im và nhỏ lại', r.story.len > 0 && r.story.mute === 0 && r.story.live === 0 && r.story.dim === 0.3 && r.story.duck, JSON.stringify(r.story));
  c.check('truyện nói xong thì phố nói tiếp', r.story.after > 0);
  c.check('một người không tự nói đè lên mình', r.self[0] > 0 && r.self[1] === 0, r.self.join());
  c.check('trúng đòn thì kêu, bỏ câu đang nói; gục thì im', r.cry[0] > 0 && r.cry[1] && r.fell && r.lying, JSON.stringify([r.cry, r.fell, r.lying]));
  c.check('hỏi xong mới đáp', r.chat.len > 0 && r.chat.wait > r.chat.len && r.chat.reply, JSON.stringify(r.chat));
  c.check('chọn câu ít lặp', r.fresh > 0.7, r.fresh);
  await g.browser.close(); c.done(g.errors);
})();
