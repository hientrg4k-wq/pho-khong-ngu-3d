// Seasons (weather odds, temperature, clothes, damp spring streets) and the day's rhythm (rush hours, empty nights)
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('life');
  const g = await openGame({ width: 960, height: 540 });
  const r = await g.page.evaluate(() => {
    const step = n => { for (let i = 0; i < n; i++) { update(1 / 60, 1 / 60); updateCamera(1 / 60); } };
    const res = {};
    const setH = h => { G.clockLock = h * 60; G.clock = h * 60; };
    res.months = [1, 3, 6, 9, 11, 12].map(seasonOfMonth).join(',');
    // the weather each season brings: many days, every 3-hour slot
    const tally = k => { SEASON.lock = k; const n = {}; for (let d = 0; d < 300; d++) for (let s = 0; s < 8; s++) { const w = seasonWeather(s * 3 + 1, 20000 + d, s); n[w] = (n[w] || 0) + 1; } return n; };
    const W = { xuan: tally('xuan'), ha: tally('ha'), thu: tally('thu'), dong: tally('dong') };
    res.W = W;
    // temperature: cold winter, hot summer afternoon, cooler at dawn
    setH(14); SEASON.lock = 'dong'; G.rain = G.wind = G.fog = 0; res.tDong = tempNow(); SEASON.lock = 'ha'; res.tHa = tempNow();
    setH(5); res.tHaDawn = tempNow();
    // clothes: jackets and hoodies in winter, none in summer
    const warm = k => { SEASON.lock = k; let n = 0; for (let i = 0; i < 600; i++) { const l = seasonLook(); if (l.fit && WARM_FITS.includes(l.fit)) n++; } return n; };
    res.warmDong = warm('dong'); res.warmHa = warm('ha');
    // spring with the natural weather: the damp keeps the streets wet
    SEASON.lock = 'xuan'; WEATHER.lock = null; WEATHER.pick = 'auto'; G.clockLock = 12 * 60; G.wet = 0; step(30); res.wetXuan = +G.wet.toFixed(2);
    // winter's north-east wind on top of the weather's own
    SEASON.lock = 'dong'; G.wind = 0; step(60 * 25); res.windDong = +G.wind.toFixed(2); res.kindDong = WEATHER.kind;
    WEATHER.lock = 'clear'; G.rain = G.wet = G.cloud = G.fog = G.wind = 0;
    // the HUD shows the season and the temperature next to the clock
    SEASON.lock = 'thu'; hudUpdate(1 / 60); res.clock = document.getElementById('clock').textContent;
    // the menu button
    const lbl0 = document.getElementById('pSeason').textContent; document.getElementById('pSeason').click(); res.btn = lbl0 !== document.getElementById('pSeason').textContent;
    SEASON.pick = 'auto'; try { localStorage.removeItem('pkn-season'); } catch (e) { /* ignore */ }
    // the day's rhythm: how many cars the spawner keeps on the road at 8 in the morning and at 3 at night
    SCHED.lock = false;
    const fill = h => {
      setH(h);
      for (let k = vehicles.length - 1; k >= 0; k--) if (vehicles[k].role === 'traffic') removeVehicle(k);
      for (let i = 0; i < 400; i++) spawnerTick(false);
      return vehicles.filter(v => v.role === 'traffic').length;
    };
    res.carsRush = fill(8); res.carsNoon = fill(14); res.carsNight = fill(3);
    // more bikes in a rush
    const bikes = h => { setH(h); let n = 0; for (let i = 0; i < 3000; i++) if (randTrafficType() === 'moto') n++; return n / 3000; };
    res.motoRush = +bikes(8).toFixed(2); res.motoNoon = +bikes(14).toFixed(2);
    res.pedK = [(setH(14), schedK('peds')), (setH(3), schedK('peds'))];
    SCHED.lock = true; G.clockLock = 12 * 60;
    return res;
  });
  const W = r.W, share = (n, k) => (n[k] || 0) / 2400;
  c.check('mùa theo tháng thật: tháng 1 đông, 3 xuân, 6 hạ, 9 thu, 11–12 đông', r.months === 'dong,xuan,ha,thu,dong,dong', r.months);
  c.check('xuân hay mưa phùn và sương mù, hạ có giông, đông không giông, thu trời trong nhất',
    share(W.xuan, 'drizzle') > 0.25 && share(W.xuan, 'fog') > 0.05 && share(W.ha, 'storm') > 0.03 && !W.dong.storm && share(W.thu, 'clear') > share(W.dong, 'clear'), W);
  c.check('nhiệt độ: đông lạnh, trưa hè nóng, sáng sớm mát hơn', r.tDong < 20 && r.tHa > 32 && r.tHaDawn < r.tHa - 5, { dong: r.tDong, ha: r.tHa, dawn: r.tHaDawn });
  c.check('mùa đông người mặc áo khoác, mùa hè thì không', r.warmDong > 150 && r.warmHa === 0, { dong: r.warmDong, ha: r.warmHa });
  c.check('mùa xuân nồm ẩm: đường luôn ướt', r.wetXuan >= 0.3, r.wetXuan);
  c.check('mùa đông có gió mùa đông bắc', r.windDong > 0.25, { wind: r.windDong, kind: r.kindDong });
  c.check('đồng hồ hiện mùa và nhiệt độ', /THU \\d+°C/.test(r.clock) || /THU -?\d+°C/.test(r.clock), r.clock);
  c.check('nút MÙA trong menu đổi được', r.btn);
  c.check('giờ cao điểm đông xe, nửa đêm vắng xe', r.carsRush > r.carsNoon && r.carsNight < r.carsNoon * 0.5, { rush: r.carsRush, noon: r.carsNoon, night: r.carsNight });
  c.check('giờ cao điểm nhiều xe máy hơn', r.motoRush > r.motoNoon + 0.1, { rush: r.motoRush, noon: r.motoNoon });
  c.check('ban ngày đông người, nửa đêm vắng người', r.pedK[0] > r.pedK[1] * 2, r.pedK);
  c.done(g.errors);
  await g.browser.close();
})();
