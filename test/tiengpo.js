// The sound of each kind of engine (6zzh-tiengpo.js), rendered offline and measured
const { openGame, checker } = require('./lib.js');
(async () => {
  const c = checker('tiengpo'), g = await openGame({ width: 400, height: 300 });
  const r = await g.page.evaluate(async () => {
    const o = { models: [], s: {} };
    for (const t in VMODELS) for (const m of VMODELS[t]) if (!EN_OF[m] && !EN_TYPE[m] && !EN_TYPE[t]) o.models.push(m);
    for (const q of CAR_SHOP) if (!enOf({ type: q.type, model: q.model })) o.models.push(q.model);
    const N = AU.noise, X = AU.sfx, SR = 22050, D = 0.9;
    const run = async (E, q, th) => {
      const oc = new OfflineAudioContext(1, SR * D, SR); const nb = oc.createBuffer(1, SR, SR), d = nb.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741824 - 1; }
      AU.noise = nb; AU.sfx = oc.destination; const p = makePipe(oc); enPipe(p, E, q, th, 0.03 + th * 0.062 + q * 0.034, 0, 0);
      const x = (await oc.startRendering()).getChannelData(0).slice(SR * 0.4); let e = 0, pk = 0, zc = 0, dv = 0; for (let i = 1; i < x.length; i++) { e += x[i] * x[i]; pk = Math.max(pk, Math.abs(x[i])); dv += (x[i] - x[i - 1]) ** 2; }
      return [Math.sqrt(e / x.length), pk, e > 0 ? Math.sqrt(dv / e) * SR / 6.283 : 0];   // loudness, peak, brightness in Hz
    };
    for (const k in EN_P) o.s[k] = [await run(EN_P[k], 0.02, 0), await run(EN_P[k], 0.9, 1)]; AU.noise = N; AU.sfx = X;
    const V = (m, t, k, th) => enRevs({ model: m, type: t, vf: k * 100, d: { max: 100 }, throttle: th }, th); o.cvt = [V('moto_ga', 'moto', 0.15, 1), V('moto_ga', 'moto', 0.5, 1)]; o.gears = [0.05, 0.14, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map(k => V('moto_ct', 'moto', k, 1));
    o.hz = { cub: enHz(EN_P.so, 0), four: enHz(EN_P.pkl, 1), v12: enHz(EN_P.v12, 1), bus: enHz(EN_P.buyt, 0) };
    // the pops: none from an electric scooter or a lorry
    const pop = (t, m) => { const v = makeVehicle(t, 200, 9900, 0, { model: m }); v.pops = []; queuePops(v, 3, true); const n = v.pops.length; vehicles.splice(vehicles.indexOf(v), 1); return n; }; o.pop = [pop('moto', 'moto_ct'), pop('moto', 'moto_di'), pop('van', 'truck_lc')];
    return o;
  });
  const S = r.s, on = Object.keys(S).filter(k => S[k][1][0] > 0);
  c.check('every model has its engine', r.models.length === 0, r.models);
  c.check('silent: the electric scooter and the cyclo', ['dien', 'dap'].every(k => S[k][1][0] < 1e-4) && on.length >= 24, on.length);
  c.check('no sound clips', on.every(k => S[k][1][1] < 0.45), on.map(k => k + ':' + S[k][1][1].toFixed(2)).join(' '));
  c.check('louder and brighter with the throttle', on.every(k => S[k][1][0] > S[k][0][0] * 1.3 && S[k][1][2] > S[k][0][2]), on.filter(k => !(S[k][1][0] > S[k][0][0] * 1.3 && S[k][1][2] > S[k][0][2])).map(k => [k, S[k]]));
  c.check('characters: a V12 far brighter than a scooter, a lorry duller than a sports bike', S.v12[1][2] > S.ga[1][2] * 1.8 && S.tai[1][2] < S.pkl[1][2] * 0.7, [S.v12[1], S.ga[1], S.tai[1], S.pkl[1]]);
  c.check('explosions a second as in life', Math.abs(r.hz.cub - 12.5) < 1 && Math.abs(r.hz.four - 433) < 5 && r.hz.v12 > 800 && r.hz.bus < 30, r.hz);
  c.check('a scooter keeps its revs, a geared bike climbs and drops', Math.abs(r.cvt[1] - r.cvt[0]) < 0.12 && r.gears.some((v, i) => i && v < r.gears[i - 1] - 0.05), [r.cvt, r.gears]);
  c.check('no pops from electric and diesel', r.pop[0] > 0 && !r.pop[1] && !r.pop[2], r.pop);
  await g.browser.close(); c.done(g.errors);
})();
