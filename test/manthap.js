// A phone held sideways inside the bars of a web page (741 x 316): no button, box or line of words may lie on another
const { openGame, checker } = require('./lib.js');
(async () => {
  const { browser, page: p, errors } = await openGame({ width: 741, height: 316 }), c = checker('manthap');
  const look = async (w, h, car) => {
    await p.setViewportSize({ width: w, height: h });
    return p.evaluate(async car => {
      setTouchMode(); resize(); toastQ.length = 0;
      if (car && !P.car) { const v = makeVehicle('sedan', P.x + 20, P.y, 0, { role: 'player' }); enterCar(v); } else if (!car && P.car) exitCar(true);
      P.weapon = 'rifle'; P.ammo.rifle = 240; P.armor = 50; G.stars = 0;
      if (!G.mission) { STORY.noLead = true; storyStart(2); }
      for (let i = 0; i < 4; i++) { update(1 / 30, 1 / 30); hudUpdate(1 / 30); }
      const say = (id, t) => { const e = $(id); e.hidden = false; e.textContent = t; };
      $('obj').hidden = false; $('objText').innerHTML = 'Chạy thoát <b>hai xe đen</b>'; $('objSub').textContent = 'MỐC 0/5 · XE ĐEN CÁCH 32 M';
      say('toast', 'Chạm nút ĐẤM để đấm · giữ nút ĐỠ để đỡ, đỡ đúng lúc thì phản đòn'); say('hint', 'CHẠM XE ĐỂ LÊN TAXI'); say('subs', 'Đạt Lùn: Gọi thêm người! Cho hai xe tới đây, đừng để nó thoát!');
      for (const id of ['bDo', 'bBang', 'bNap', 'bWeap']) if (!car) $(id).hidden = false;
      const R = [], add = (n, e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (e.closest('[hidden]') || s.display === 'none' || s.visibility === 'hidden' || r.width < 3 || r.height < 3) return; R.push([n, r.left, r.top, r.right, r.bottom, s.borderRadius === '50%']); };
      for (const id of ['mini', 'mprog', 'htBox', 'obj', 'toast', 'hint', 'subs', 'money', 'dly', 'lv', 'stars', 'weap', 'clock', 'phBtn', 'camBtn', 'pauseBtn', 'steer']) add(id, $(id));
      for (const e of document.querySelectorAll('#btns .tb')) add(e.id, e);
      if (car) { const s = clamp(Math.min(VW, VH) * 0.15, 46, 64), y = VH - s * 0.82 - 10; R.push(['speedo', VW / 2 - s, y - s, VW / 2 + s, y + s * 0.8, true]); }
      const bad = [], out = R.filter(r => r[1] < -1 || r[2] < -1 || r[3] > VW + 1 || r[4] > VH + 1).map(r => r[0]);
      for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], b = R[j]; let x = Math.min(a[3], b[3]) - Math.max(a[1], b[1]), y = Math.min(a[4], b[4]) - Math.max(a[2], b[2]); if (x < 2 || y < 2) continue;
        if (a[5] && b[5]) { const d = Math.hypot((a[1] + a[3] - b[1] - b[3]) / 2, (a[2] + a[4] - b[2] - b[4]) / 2), k = (a[3] - a[1] + b[3] - b[1]) / 2; if (d > k - 3) continue; }
        bad.push(a[0] + '/' + b[0] + ' ' + Math.round(x) + 'x' + Math.round(y)); }
      return { n: R.length, bad, out };
    }, car);
  };
  for (const [w, h] of [[741, 316], [667, 300], [852, 393]]) for (const car of [false, true]) {
    const r = await look(w, h, car); c.check(w + 'x' + h + (car ? ' lái xe' : ' đi bộ') + ': không gì đè lên nhau, không gì ra ngoài màn hình', r.n > 14 && !r.bad.length && !r.out.length, r);
  }
  // the film: thin bars, the words above the picture's edge and clear of the skip button
  await p.setViewportSize({ width: 741, height: 316 });
  const f = await p.evaluate(() => { resize(); cutPlay([{ e0: [P.x, P.y, 60], e1: [P.x, P.y, 60], t0: [P.x + 50, P.y, 10], t1: [P.x + 50, P.y, 10], d: 9 }], () => {}); $('subs').hidden = false; $('subs').textContent = 'Minh: Phố này không bao giờ ngủ. Tôi cũng vậy, vì nợ.'; for (const a of document.getAnimations()) a.finish(); const r = e => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map(Math.round); }; const o = { bar: r(CUT.el.children[0]), subs: r($('subs')), skip: r(CUT.el.querySelector('button')) }; cutEnd(); return o; });
  c.check('phim: dải đen mỏng, phụ đề một dòng, không chạm nút BỎ QUA', f.bar[3] <= 28 && f.subs[3] <= 316 && f.subs[3] - f.subs[1] < 26 && f.subs[2] <= f.skip[0], f);
  c.done(errors); await browser.close();
})();
