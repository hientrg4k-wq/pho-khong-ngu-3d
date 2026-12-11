// Passers-by with feelings: a gunshot frightens them (the timid cower), a gun pointed at them
// makes them raise their hands then run, a car racing at them startles then angers them, a
// knock-down leaves them angry or sad, witnesses phone for help, and they stop to chat.
// Run: npm run build && node test/mood.js
const { openGame, checker } = require('./lib');

(async () => {
  const c = checker('mood');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const res = {};
    const tick = (p, n) => { for (let i = 0; i < n; i++) { pedUpdate(p, 1 / 60); pedMind(p, 1 / 60); } };
    const fresh = (pers, dx) => { const p = spawnPedFree(P.x + dx, P.y); p.state = 'walk'; p.reg = regionAtPoint(P.x, P.y) || p.reg; p.pers = pers; p.emo = 'calm'; p.emoT = 0; p.act = null; p.holdT = 0; p.sayCD = 0; p.panicT = 0; return p; };
    const keep = Math.random;
    // the six faces exist
    res.faces = Object.keys(PM.face || {}).sort().join(',');
    // gunshot: everyone scared and running; a timid one cowers first
    peds.length = 0;
    const a = fresh('brave', 60), b = fresh('timid', -60);
    Math.random = () => 0.1; panicAround(P.x, P.y, 300); Math.random = keep;
    res.shot = { a: a.emo + '/' + a.state, b: b.emo + '/' + b.act, said: b.say };
    const bx = b.x, by = b.y; tick(b, 30); res.cowerStill = dist(b.x, b.y, bx, by) < 1 && b.act === 'cower';
    tick(b, 120); res.cowerRun = dist(b.x, b.y, bx, by) > 20;
    // a gun pointed at a ped: hands up, standing still, facing the player; then running away
    peds.length = 0;
    const h = fresh('calm', 120); h.state = 'walk';
    P.car = null; P.weapon = 'pistol'; P.aiming = true; P.downT = 0; P.aim = Math.atan2(h.y - P.y, h.x - P.x); h.chk = 0;
    pedPanicCheck(1 / 60);
    const hx = h.x, hy = h.y; tick(h, 30);
    res.hands = { act: h.act, emo: h.emo, said: h.say, still: dist(h.x, h.y, hx, hy) < 1 };
    res.handsSay = PSAY.hands.includes(h.say);
    P.aiming = false; tick(h, 150); res.handsRun = h.state === 'run' || dist(h.x, h.y, hx, hy) > 20;
    // a fast car heading at a grumpy ped: a start, then anger with a shaken fist
    peds.length = 0;
    const q = fresh('grumpy', 0); q.x = P.x + 300; q.y = P.y; q.chk = 0;
    const v = makeVehicle('sedan', q.x - 90, q.y, 0, { role: 'parked' }); v.sleep = false; v.vx = 260; v.vy = 0; v.speed = 260;
    pedPanicCheck(1 / 60); res.startle = q.emo;
    v.x = 1e6; tick(q, 60); res.nearMiss = { emo: q.emo, act: q.act, said: q.say };
    removeVehicle(vehicles.indexOf(v));
    // knocked down, then up again: the brave are angry, the timid sad; a brave witness phones for help
    peds.length = 0;
    const k1 = fresh('brave', 40), k2 = fresh('timid', 200), w = fresh('brave', 90);
    knockPed(k1, null, 1, 0, 60); knockPed(k2, null, 1, 0, 60);
    res.witness0 = w.emo;
    tick(w, 60); res.witness = { emo: w.emo, act: w.act, said: w.say };
    for (let i = 0; i < 60 * 6; i++) { pedUpdate(k1, 1 / 60); pedMind(k1, 1 / 60); pedUpdate(k2, 1 / 60); pedMind(k2, 1 / 60); if (k1.state !== 'down' && k2.state !== 'down') break; }
    res.getUp = { brave: k1.emo, timid: k2.emo };
    // two people meet on the pavement and stop for a chat
    peds.length = 0;
    const c1 = fresh('calm', 0), c2 = fresh('calm', 0); c1.x = P.x + 500; c1.y = P.y; c2.x = c1.x + 20; c2.y = c1.y; c1.idleT = 0; c2.idleT = 30;
    c1.reg = c2.reg = regionAtPoint(c1.x, c1.y) || c1.reg;
    Math.random = () => 0.45; pedMind(c1, 1 / 60); Math.random = keep;
    res.chat = { a: c1.act, b: c2.act, hold: c1.holdT > 0 && c2.holdT > 0, saidA: c1.say };
    for (let i = 0; i < 120; i++) { pedMind(c1, 1 / 60); pedMind(c2, 1 / 60); }
    res.chatB = c2.say;
    // bubbles and faces draw without errors, nothing NaN
    update(1 / 60, 1 / 60); render(); res.gl = gl.getError();
    res.bad = peds.filter(p => !Number.isFinite(p.x) || !Number.isFinite(p.y)).length;
    return res;
  });
  c.check('6 nét mặt (bình thường, vui, buồn, giận, sợ, ngạc nhiên) + mặt zombie', r.faces === 'angry,calm,happy,sad,scared,surprised,zombie', r.faces);
  c.check('nghe súng: người gan chạy, người nhát ngồi thụp ôm đầu', r.shot.a === 'scared/run' && r.shot.b === 'scared/cower', r.shot);
  c.check('ngồi thụp một lúc rồi mới chạy', r.cowerStill && r.cowerRun);
  c.check('bị chĩa súng: giơ tay, đứng im, xin đừng bắn', r.hands.act === 'hands' && r.hands.emo === 'scared' && r.hands.still && r.handsSay, r.hands);
  c.check('hạ súng xuống thì bỏ chạy', r.handsRun);
  c.check('xe lao tới: giật mình rồi tức giận, giơ nắm đấm', r.startle === 'surprised' && r.nearMiss.emo === 'angry' && r.nearMiss.act === 'fist', r.nearMiss);
  c.check('thấy người bị tông: giật mình rồi gọi điện cầu cứu', r.witness0 === 'surprised' && r.witness.act === 'phone' && PSAY_phone(r.witness.said), r.witness);
  c.check('bị tông xong đứng dậy: người gan tức giận, người nhát buồn', r.getUp.brave === 'angry' && r.getUp.timid === 'sad', r.getUp);
  c.check('hai người gặp nhau dừng lại nói chuyện', r.chat.a === 'talk' && r.chat.b === 'talk' && r.chat.hold && !!r.chat.saidA && !!r.chatB, { ...r.chat, b2: r.chatB });
  c.check('không có vị trí NaN, WebGL không lỗi', r.bad === 0 && r.gl === 0, { bad: r.bad, gl: r.gl });
  c.done(g.errors);
  await g.browser.close();
  function PSAY_phone(s) { return ['Alô, công an hả?', 'Có tai nạn ở đây!', 'Alô, cấp cứu ơi!'].includes(s); }
})();
