/* =========================================================
   Audio, input, HUD, screens, main loop
   ========================================================= */
const GEARS = [0, 0.17, 0.35, 0.55, 0.77, 1.4];
const AU = { gear: 0, shiftT: 0, boost: null, ctx: null, on: true, master: null, sfx: null, mus: null, eng: null, skid: null, siren: null, horn: null, noise: null, station: 1, seq: { next: 0, step: 0, bar: 0 }, musLevel: -1 };
try { if (localStorage.getItem('pkn-sound') === '0') AU.on = false; const st = localStorage.getItem('pkn-radio'); if (st !== null) AU.station = clamp(parseInt(st, 10) || 0, 0, 3); } catch (e) { /* storage unavailable */ }
function audioInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  let c; try { c = new AC(); } catch (e) { return; }
  AU.ctx = c;
  const gain = (v, dest) => { const n = c.createGain(); n.gain.value = v; n.connect(dest); return n; };
  AU.master = gain(AU.on ? 0.75 : 0, c.destination); AU.sfx = gain(0.9, AU.master); AU.mus = gain(0, AU.master);
  const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  AU.noise = buf;
  const o1 = c.createOscillator(), o2 = c.createOscillator(), ef = c.createBiquadFilter(), eg = c.createGain();
  o1.type = 'sawtooth'; o2.type = 'square'; ef.type = 'lowpass'; ef.frequency.value = 500; eg.gain.value = 0;
  o1.connect(ef); o2.connect(ef); ef.connect(eg); eg.connect(AU.sfx); o1.start(); o2.start();
  AU.eng = { o1, o2, f: ef, g: eg };
  const ns = c.createBufferSource(), bp = c.createBiquadFilter(), sg = c.createGain();
  ns.buffer = buf; ns.loop = true; bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 2.5; sg.gain.value = 0;
  ns.connect(bp); bp.connect(sg); sg.connect(AU.sfx); ns.start();
  AU.skid = sg;
  // nitro: a low rushing roar
  const nb = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain();
  nb.buffer = buf; nb.loop = true; nf.type = 'bandpass'; nf.frequency.value = 420; nf.Q.value = 0.9; ng.gain.value = 0;
  nb.connect(nf); nf.connect(ng); ng.connect(AU.sfx); nb.start();
  AU.boost = ng;
  const so = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), sgn = c.createGain();
  so.type = 'triangle'; so.frequency.value = 760; lfo.frequency.value = 0.5; lg.gain.value = 260; sgn.gain.value = 0;
  lfo.connect(lg); lg.connect(so.frequency); so.connect(sgn); sgn.connect(AU.sfx); so.start(); lfo.start();
  AU.siren = sgn;
  const h1 = c.createOscillator(), h2 = c.createOscillator(), hf = c.createBiquadFilter(), hg = c.createGain();
  h1.type = 'square'; h2.type = 'square'; h1.frequency.value = 392; h2.frequency.value = 494; hf.type = 'lowpass'; hf.frequency.value = 1500; hg.gain.value = 0;
  h1.connect(hf); h2.connect(hf); hf.connect(hg); hg.connect(AU.sfx); h1.start(); h2.start();
  AU.horn = { g: hg, h1, h2 };
  // rain: a soft hiss of drops plus a low patter; inside a car it is muffled (drumming on the roof)
  const rs = c.createBufferSource(), rh = c.createBiquadFilter(), rlp = c.createBiquadFilter(), rg = c.createGain();
  rs.buffer = buf; rs.loop = true; rh.type = 'highpass'; rh.frequency.value = 700; rlp.type = 'lowpass'; rlp.frequency.value = 7000; rg.gain.value = 0;
  rs.connect(rh); rh.connect(rlp); rlp.connect(rg); rg.connect(AU.sfx); rs.start(0, 0.7);
  AU.rain = { g: rg, lp: rlp };
  // wind: low rushing noise whose pitch rises with the gusts
  const ws = c.createBufferSource(), wbp = c.createBiquadFilter(), wg = c.createGain();
  ws.buffer = buf; ws.loop = true; wbp.type = 'bandpass'; wbp.frequency.value = 380; wbp.Q.value = 0.8; wg.gain.value = 0;
  ws.connect(wbp); wbp.connect(wg); wg.connect(AU.sfx); ws.start(0, 1.9);
  AU.wind = { g: wg, bp: wbp };
}
function sfxThunder() { const t = now0(), k = 0.6 + Math.random() * 0.4; nz(2.6, 160, 0.55 * k, 'lowpass', 0, null, t); nz(0.5, 900, 0.25 * k, 'lowpass', 0, null, t); tone(48, 2.2, 0.35 * k, 'sine', t, 32); }
function setSound(on) {
  AU.on = on;
  try { localStorage.setItem('pkn-sound', on ? '1' : '0'); } catch (e) { /* ignore */ }
  if (AU.ctx) AU.master.gain.setTargetAtTime(on ? 0.75 : 0, AU.ctx.currentTime, 0.05);
  const label = 'ÂM THANH: ' + (on ? 'BẬT' : 'TẮT');
  for (const id of ['sndBtn', 'pSnd']) { const b = document.getElementById(id); b.textContent = label; b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
}
const now0 = () => (AU.ctx ? AU.ctx.currentTime : 0);
function vol(x, y) { return x === undefined ? 1 : clamp(1 - dist(x, y, cam.x, cam.y) / 900, 0, 1); }
function nz(dur, freq, gain, type, q, dest, when) {
  const c = AU.ctx; if (!c || gain <= 0.001) return;
  const t = when || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = AU.noise; f.type = type || 'lowpass'; f.frequency.value = freq; if (q) f.Q.value = q;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  s.connect(f); f.connect(g); g.connect(dest || AU.sfx); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
}
function tone(freq, dur, gain, type, when, slide, dest) {
  const c = AU.ctx; if (!c || gain <= 0.001) return;
  const t = when || c.currentTime, o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  o.connect(g); g.connect(dest || AU.sfx); o.start(t); o.stop(t + dur + 0.05);
}
function sfxCrash(impact, x, y) { const v = vol(x, y) * Math.min(1, impact / 400); nz(0.28, 900, 0.5 * v); tone(80, 0.18, 0.4 * v, 'sine', 0, 40); }
function sfxJump() { tone(220, 0.12, 0.08, 'sine', 0, 330); nz(0.08, 900, 0.06); }
function sfxThud(x, y) { const v = vol(x, y); nz(0.12, 500, 0.35 * v); tone(120, 0.1, 0.25 * v, 'sine', 0, 60); }
function sfxExplosion(x, y) { const v = vol(x, y); nz(1.3, 600, 0.8 * v); tone(60, 0.8, 0.6 * v, 'sine', 0, 30); }
function sfxDoor() { nz(0.08, 1400, 0.2); tone(170, 0.08, 0.15, 'square'); }
function sfxHonk(v) { const vv = vol(v.x, v.y) * 0.5, f = v.type === 'moto' ? [700, 880] : [370, 466]; tone(f[0], 0.22, 0.05 * vv, 'square'); tone(f[1], 0.22, 0.05 * vv, 'square'); }
function sfxWanted() { const t = now0(); tone(880, 0.12, 0.12, 'square', t); tone(660, 0.16, 0.1, 'square', t + 0.12); }
function sfxCash() { const t = now0(); tone(1046, 0.1, 0.12, 'triangle', t); tone(1568, 0.18, 0.12, 'triangle', t + 0.08); }
function sfxPickup() { const t = now0(); [880, 1175, 1568].forEach((f, i) => tone(f, 0.14, 0.12, 'triangle', t + i * 0.07)); }
function sfxSuccess() { const t = now0(); [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 0.13, 'triangle', t + i * 0.09)); }
function sfxFail() { const t = now0(); [392, 330, 247].forEach((f, i) => tone(f, 0.32, 0.12, 'sawtooth', t + i * 0.16)); }
function sfxStart() { const t = now0(); tone(660, 0.12, 0.1, 'square', t); tone(990, 0.2, 0.1, 'square', t + 0.1); }
function sfxBeep(hi) { tone(hi ? 1320 : 660, hi ? 0.35 : 0.18, 0.14, 'square'); }
function sfxSpray() { nz(0.9, 4000, 0.18, 'highpass'); }
function sfxClick() { tone(900, 0.04, 0.05, 'square'); }

/* radio: three synthesized stations */
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function nKick(t, g) { const c = AU.ctx, o = c.createOscillator(), a = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + 0.28); o.connect(a); a.connect(AU.mus); o.start(t); o.stop(t + 0.3); }
function nNoise(t, g, dur, f, type) { nz(dur, f, g, type || 'highpass', 0.8, AU.mus, t); }
function nTone(t, freq, dur, g, type, cutoff) {
  const c = AU.ctx, o = c.createOscillator(), fl = c.createBiquadFilter(), a = c.createGain();
  o.type = type || 'triangle'; o.frequency.value = freq; fl.type = 'lowpass'; fl.frequency.value = cutoff || 2200;
  a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.012); a.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(fl); fl.connect(a); a.connect(AU.mus); o.start(t); o.stop(t + dur + 0.05);
}
const STATIONS = [
  null,
  {
    name: 'Lofi Sông Đêm', bpm: 76, swing: 0.14, chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]],
    step(s, bar, t, sd) {
      const ch = this.chords[bar % 4];
      if (s === 0 || s === 7 || s === 10) nKick(t, 0.5);
      if (s === 4 || s === 12) nNoise(t, 0.2, 0.16, 1800, 'bandpass');
      if (s % 2 === 0) nNoise(t, s % 4 === 2 ? 0.06 : 0.035, 0.05, 7000);
      if (s === 0) for (const m of ch) nTone(t, mtof(m), sd * 15, 0.04, 'triangle', 1200);
      if (s === 0 || s === 8) nTone(t, mtof(ch[0] - 12), sd * 6, 0.15, 'sine', 400);
      if ((s === 3 || s === 6 || s === 11 || s === 14) && Math.random() < 0.45) nTone(t, mtof(pick([72, 74, 76, 79, 81, 84])), sd * 3, 0.045, 'sine', 3000);
    },
  },
  {
    name: 'Sàn Nhảy 126', bpm: 126, swing: 0, chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
    step(s, bar, t, sd) {
      const ch = this.chords[bar % 4];
      if (s % 4 === 0) nKick(t, 0.7);
      if (s === 4 || s === 12) nNoise(t, 0.24, 0.14, 1500, 'bandpass');
      if (s % 4 === 2) { nNoise(t, 0.09, 0.09, 8000); nTone(t, mtof(ch[0] - 24), sd * 1.8, 0.18, 'sawtooth', 500); }
      if (s === 0 || s === 3 || s === 6 || s === 10) for (const m of ch) nTone(t, mtof(m + 12), sd * 1.2, 0.03, 'sawtooth', 2600);
      nTone(t, mtof(ch[s % 3] + 24), sd * 0.8, 0.016, 'square', 3200);
    },
  },
  {
    name: 'Bolero Khuya', bpm: 64, swing: 0, chords: [[57, 60, 64], [50, 53, 57], [52, 56, 59, 62], [57, 60, 64]],
    mel: [[76, 0, 74, 72, 71, 0, 72, 0], [74, 0, 72, 69, 65, 0, 69, 0], [71, 0, 72, 74, 76, 0, 74, 0], [72, 71, 69, 0, 69, 0, 0, 0]],
    step(s, bar, t, sd) {
      const ch = this.chords[bar % 4];
      if (s === 0 || s === 8) nTone(t, mtof(ch[0] - 24), sd * 3, 0.2, 'triangle', 600);
      if (s === 6 || s === 14) nTone(t, mtof(ch[0] - 17), sd * 2, 0.14, 'triangle', 600);
      if ([0, 2, 3, 4, 6, 8, 10, 11, 12, 14].includes(s)) nTone(t, mtof(ch[(s >> 1) % ch.length]), sd * 2.4, 0.05, 'sawtooth', 1500);
      if ([0, 3, 6, 10, 12].includes(s)) nNoise(t, 0.07, 0.06, 3500, 'bandpass');
      if (s % 2 === 0) { const note = this.mel[bar % 4][s >> 1]; if (note) nTone(t, mtof(note), sd * 3.6, 0.065, 'triangle', 2400); }
    },
  },
];
function musicUpdate() {
  const c = AU.ctx; if (!c) return;
  const st = STATIONS[AU.station];
  const want = (st && G.state === 'play' && P.active && P.car && !G.over) ? 0.34 : 0;
  if (want !== AU.musLevel) { AU.musLevel = want; AU.mus.gain.setTargetAtTime(want, c.currentTime, 0.35); }
  if (!st || want === 0) { AU.seq.next = 0; return; }
  const sd = 60 / st.bpm / 4;
  if (AU.seq.next < c.currentTime) AU.seq.next = c.currentTime + 0.06;
  while (AU.seq.next < c.currentTime + 0.15) {
    const s = AU.seq.step % 16, sw = (s % 2 === 1) ? st.swing * sd : 0;
    st.step(s, AU.seq.bar, AU.seq.next + sw, sd);
    AU.seq.step++; if (AU.seq.step % 16 === 0) AU.seq.bar++;
    AU.seq.next += sd;
  }
}
function radioName() { return AU.station ? STATIONS[AU.station].name : 'Tắt'; }
function updateRadioLabel() { document.getElementById('pRadio').textContent = 'ĐÀI: ' + radioName().toUpperCase(); }
function cycleRadio() {
  AU.station = (AU.station + 1) % STATIONS.length; AU.seq.step = 0; AU.seq.bar = 0; AU.seq.next = 0;
  try { localStorage.setItem('pkn-radio', String(AU.station)); } catch (e) { /* ignore */ }
  toast(AU.station ? 'Đài: ' + STATIONS[AU.station].name : 'Đã tắt đài', 1.6);
  updateRadioLabel();
}
function audioUpdate() {
  const c = AU.ctx; if (!c) return;
  const t = c.currentTime, play = G.state === 'play' && P.active && !G.over, v = play ? P.car : null;
  let eg = 0, ef = 50, sk = 0, hornG = 0, boostG = 0;
  if (v && !v.dead) {
    // a 5-speed gearbox: the revs climb in each gear and drop when it shifts up
    const r = clamp(Math.abs(v.vf) / v.d.max, 0, 1.3), moto = v.type === 'moto', thr = Math.max(0, v.throttle);
    let g = 0; while (g < 4 && r >= GEARS[g + 1]) g++;
    let rpm = 0.28 + 0.72 * clamp((r - GEARS[g]) / (GEARS[g + 1] - GEARS[g]), 0, 1);
    if (thr > 0 && Math.abs(v.vf) < 40) rpm = Math.max(rpm, 0.3 + thr * 0.45);
    if (AU.gear !== g) { if (g > AU.gear && thr > 0) AU.shiftT = t + 0.11; AU.gear = g; }
    ef = (moto ? 78 : 46) * (1 + rpm * 1.9) + (v.boost ? 14 : 0);
    eg = (0.045 + thr * 0.04 + rpm * 0.025) * (t < AU.shiftT ? 0.45 : 1) + (v.boost ? 0.03 : 0);
    boostG = v.boost ? 0.09 : 0;
    sk = clamp((v.slip - 70) / 320, 0, 0.15) + (v.hb && v.speed > 100 ? 0.05 : 0);
    if (v.hornOn) hornG = 0.08;
    const hf = moto ? [660, 880] : (v.type === 'bus' || v.type === 'van') ? [260, 330] : [392, 494];
    AU.horn.h1.frequency.setTargetAtTime(hf[0], t, 0.01); AU.horn.h2.frequency.setTargetAtTime(hf[1], t, 0.01);
  }
  AU.eng.o1.frequency.setTargetAtTime(ef, t, 0.05); AU.eng.o2.frequency.setTargetAtTime(ef * 0.5, t, 0.05);
  AU.eng.f.frequency.setTargetAtTime(260 + ef * 4, t, 0.06); AU.eng.g.gain.setTargetAtTime(eg, t, 0.08);
  AU.skid.gain.setTargetAtTime(sk, t, 0.05);
  AU.boost.gain.setTargetAtTime(boostG, t, boostG ? 0.04 : 0.15);
  AU.horn.g.gain.setTargetAtTime(hornG, t, 0.01);
  let sd = 1e9;
  if (play && G.stars > 0) for (const p of vehicles) if (p.siren) { const d = dist(p.x, p.y, P.x, P.y); if (d < sd) sd = d; }
  AU.siren.gain.setTargetAtTime(play ? clamp(1 - sd / 1000, 0, 1) * 0.055 : 0, t, 0.2);
  const inCar = play && P.car && P.car.type !== 'moto';
  AU.rain.g.gain.setTargetAtTime((G.rain || 0) * (inCar ? 0.05 : 0.085), t, 0.4);
  AU.rain.lp.frequency.setTargetAtTime(inCar ? 1300 : 7000, t, 0.2);
  const gust = G.gust || 0;
  AU.wind.g.gain.setTargetAtTime(Math.max(0, gust - 0.12) * (inCar ? 0.05 : 0.11), t, 0.5);
  AU.wind.bp.frequency.setTargetAtTime(260 + gust * 420, t, 0.6);
  if (G.thunderT === -1) { G.thunderT = 0; if (G.state === 'play') sfxThunder(); }
  musicUpdate();
}

/* ---------------- DOM helpers ---------------- */
const $ = id => document.getElementById(id);
const EL = { hud: $('hud'), touch: $('touch'), money: $('money'), stars: $('stars'), clock: $('clock'), hp: $('hpFill'), vehBar: $('vehBar'), veh: $('vehFill'), nitroBar: $('nitroBar'), nitro: $('nitroFill'), speed: $('speed'), fps: $('fps'), obj: $('obj'), objText: $('objText'), objSub: $('objSub'), toast: $('toast'), hint: $('hint'), big: $('big'), bigT: $('bigT'), bigS: $('bigS'), flash: $('flash'), fade: $('fade'), act: $('bAct'), arm: $('armFill'), armBar: $('armBar'), weap: $('weap'), weapN: $('weapName'), weapA: $('weapAmmo'), fireL: $('fireL'), bWeap: $('bWeap') };
const STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>';
EL.stars.innerHTML = STAR_SVG.repeat(5);
const starEls = Array.from(EL.stars.querySelectorAll('svg'));
const HUDC = {};
function setText(el, key, val) { if (HUDC[key] !== val) { HUDC[key] = val; el.textContent = val; } }
function setHTML(el, key, val) { if (HUDC[key] !== val) { HUDC[key] = val; el.innerHTML = val; } }
function setHidden(el, key, h) { if (HUDC[key] !== h) { HUDC[key] = h; el.hidden = h; } }
const toastQ = []; let toastT = 0, toastCur = '';
function toast(msg, dur) { if (msg === toastCur || toastQ.some(t => t.msg === msg)) return; toastQ.push({ msg, dur: dur || 2.6 }); }
let bigT = 0;
function bigMsg(t, s, cls, dur) { EL.bigT.textContent = t; EL.bigS.textContent = s || ''; EL.bigT.className = cls || ''; EL.big.hidden = false; bigT = dur || 2.6; }
let hintFlashT = 0, hintFlashMsg = '';
function hintFlash(msg) { hintFlashMsg = msg; hintFlashT = 0.6; }
let flashT = 0;
function flashRed() { flashT = 0.35; }
function fadeFlash() { EL.fade.classList.add('on'); setTimeout(() => EL.fade.classList.remove('on'), 260); }
function computeHint() {
  if (!P.active || G.over) return ['', false];
  if (hintFlashT > 0) return [hintFlashMsg, false];
  if (G.bustT > 0.4) return ['CẢNH SÁT ÁP SÁT · CHẠY NGAY!', true];
  if (P.car && P.car.dead && !P.car.wreck && P.car.type !== 'moto') return ['XE SẮP NỔ · XUỐNG XE NGAY!', true];
  if (P.car && P.car.upside) return [(IN.touch ? 'CHẠM XE' : 'NHẤN E') + ' ĐỂ CHUI RA · XE LẬT NGỬA SẮP CHÁY!', true];
  if (G.stars >= 2 && !P.car && cops.some(o => o.state === 'shoot')) return ['CẢNH SÁT NỔ SÚNG · NẤP HOẶC BẮN TRẢ!', true];
  if (G.mode === 'zombie' && !P.car && gunAmmo() === 0 && zombieHelpTarget()) return ['HẾT ĐẠN · THEO MŨI TÊN ĐI NHẶT SÚNG', true];
  if (!P.car && P.downT <= 0) {
    const v = nearestEnterable();
    if (v) return [(IN.touch ? 'CHẠM NÚT XE ĐỂ ' : 'NHẤN E ĐỂ ') + (v.driver === 'ai' ? 'CƯỚP XE' : 'LÊN XE'), false];
    if (G.tut === 1) return ['LẠI GẦN MỘT CHIẾC XE ĐỂ LÊN XE', false];
    const down = mates.find(m => m.state === 'down' && dist(m.x, m.y, P.x, P.y) < 120);
    if (down) return [dist(down.x, down.y, P.x, P.y) < 40 ? 'ĐANG ĐỠ ' + down.name.toUpperCase() + ' DẬY…' : 'ĐỨNG SÁT ĐỂ ĐỠ ' + down.name.toUpperCase() + ' DẬY', true];
    const rc = Math.hypot(P.vx, P.vy) < 40 && mates.length < MATE_MAX ? recruitCandidate() : null;
    if (rc) return [(IN.touch ? 'CHẠM ĐỘI ĐỂ ' : 'NHẤN G ĐỂ ') + (rc.ally ? 'GỌI LÍNH ĐI CÙNG' : 'RỦ LÀM ĐỒNG ĐỘI'), false];
    if (nearestArmory(P.x, P.y, 90)) return ['KHO VŨ KHÍ · BƯỚC VÀO ĐỂ NẠP ĐẠN, ĐỒNG ĐỘI TỰ LẤY SÚNG Ở ĐÂY', false];
  }
  return ['', false];
}
function hudUpdate(dt) {
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) { EL.toast.hidden = true; toastCur = ''; } }
  else if (toastQ.length) { const t = toastQ.shift(); EL.toast.textContent = t.msg; EL.toast.hidden = false; toastT = t.dur; toastCur = t.msg; }
  if (bigT > 0) { bigT -= dt; if (bigT <= 0) EL.big.hidden = true; }
  if (hintFlashT > 0) hintFlashT -= dt;
  if (flashT > 0) { flashT -= dt; EL.flash.style.opacity = flashT > 0 ? '1' : '0'; }
  else if (P.active && P.hp < 30 && !G.over) EL.flash.style.opacity = String(0.35 + Math.sin(G.t * 5) * 0.15);
  else if (EL.flash.style.opacity !== '0') EL.flash.style.opacity = '0';
  if (G.state === 'title') return;
  if (G.dispMoney !== G.money) { G.dispMoney += (G.money - G.dispMoney) * Math.min(1, dt * 7); if (Math.abs(G.money - G.dispMoney) < 600) G.dispMoney = G.money; }
  const zm = G.mode === 'zombie';
  if (HUDC.zm !== zm) { HUDC.zm = zm; EL.hud.classList.toggle('zm', zm); }
  setText(EL.money, 'money', zm ? fmtInt(ZG.score) + ' ĐIỂM' : fmtMoney(Math.round(G.dispMoney / 1000) * 1000));
  if (HUDC.stars !== G.stars) { HUDC.stars = G.stars; starEls.forEach((s, i) => s.classList.toggle('on', i < G.stars)); EL.stars.setAttribute('aria-label', 'Mức truy nã ' + G.stars + ' trên 5'); }
  const search = G.stars > 0 && G.seenT > 1.2; if (HUDC.search !== search) { HUDC.search = search; EL.stars.classList.toggle('search', search); }
  const alt = G.stars > 0 && Math.floor(G.t * 4) % 2 === 0; if (HUDC.alt !== alt) { HUDC.alt = alt; EL.stars.classList.toggle('alt', alt); }
  const hp = (clamp(P.hp, 0, 100) / 100).toFixed(2); if (HUDC.hp !== hp) { HUDC.hp = hp; EL.hp.style.transform = 'scaleX(' + hp + ')'; EL.hp.style.background = P.hp < 30 ? '#ff3b52' : ''; }
  setHidden(EL.vehBar, 'vb', !P.car);
  setHidden(EL.armBar, 'ab', !(P.armor > 0));
  if (P.armor > 0) { const av = (P.armor / 100).toFixed(2); if (HUDC.av !== av) { HUDC.av = av; EL.arm.style.transform = 'scaleX(' + av + ')'; } }
  if (P.car) { const vh = (P.car.hp / P.car.maxHp).toFixed(2); if (HUDC.vh !== vh) { HUDC.vh = vh; EL.veh.style.transform = 'scaleX(' + vh + ')'; EL.veh.style.background = P.car.hp < P.car.maxHp * 0.3 ? '#ff9f43' : ''; } }
  const ds = P.car && P.car.dst && P.car.dst.s === 'drift' ? P.car.dst : null;
  setText(EL.speed, 'spd', P.car ? Math.round(P.car.speed * 0.36) + ' KM/H' + (P.car.boost ? '  NITRO' : '') + (ds ? '  DRIFT ' + Math.round(ds.pts) : '') : '');
  setHidden(EL.fps, 'fpsh', FPSM.pick !== 'max');
  if (FPSM.pick === 'max') setText(EL.fps, 'fpsv', FPSM.fps + ' FPS · ' + Math.round(QUAL * 100) + '%');
  setHidden(EL.nitroBar, 'nb', !P.car);
  if (P.car) { const nv = P.nitro.toFixed(2); if (HUDC.nv !== nv) { HUDC.nv = nv; EL.nitro.style.transform = 'scaleX(' + nv + ')'; } }
  const hm = Math.floor(G.clock), clock = String(Math.floor(hm / 60)).padStart(2, '0') + ':' + String(hm % 60).padStart(2, '0');
  setText(EL.clock, 'clock', clock);
  const m = G.mission;
  if (zm) {
    setHidden(EL.obj, 'obj', false);
    if (ZG.breakT > 0) { setHTML(EL.objText, 'objT', 'Đợt <b>' + (ZG.wave + 1) + '</b> sắp tới'); setText(EL.objSub, 'objS', 'CÒN ' + Math.ceil(ZG.breakT) + ' GIÂY · NHẶT ĐẠN, HỒI MÁU'); }
    else { setHTML(EL.objText, 'objT', 'Đợt <b>' + ZG.wave + '</b> · còn <b>' + ((ZG.alive || 0) + ZG.toSpawn) + '</b> zombie'); setText(EL.objSub, 'objS', 'ĐÃ HẠ ' + ZG.kills + (ZG.turned ? ' · ' + ZG.turned + ' NGƯỜI BỊ BIẾN' : '')); }
  } else if (m) { setHidden(EL.obj, 'obj', false); setHTML(EL.objText, 'objT', m.obj); setText(EL.objSub, 'objS', m.sub || ''); }
  else if (G.waypoint) { setHidden(EL.obj, 'obj', false); setHTML(EL.objText, 'objT', 'Đi tới <b>điểm đánh dấu</b>'); setText(EL.objSub, 'objS', Math.round(dist(P.x, P.y, G.waypoint.x, G.waypoint.y) * 0.1) + ' M'); }
  else setHidden(EL.obj, 'obj', true);
  const [h, warn] = computeHint();
  setText(EL.hint, 'hint', h); setHidden(EL.hint, 'hintH', !h);
  if (HUDC.warn !== warn) { HUDC.warn = warn; EL.hint.classList.toggle('warn', warn); }
  netHud();
  const wv = P.active && !P.car && !G.over; setHidden(EL.weap, 'wv', !wv);
  if (wv) {
    const w = WEAP[P.weapon]; setText(EL.weapN, 'wn', w.short); setText(EL.weapA, 'wa', w.melee ? '' : String(P.ammo[P.weapon]));
    const low = !w.melee && P.ammo[P.weapon] <= Math.ceil(w.pick * 0.25); if (HUDC.wlow !== low) { HUDC.wlow = low; EL.weap.classList.toggle('low', low); }
  }
  { const w = WEAP[P.weapon]; setText(EL.fireL, 'fl', w.melee ? w.verb || 'ĐẤM' : 'BẮN'); }
  setHidden(EL.bWeap, 'bw', !hasWeapons());
  const foot = !P.car; if (HUDC.foot !== foot) { HUDC.foot = foot; EL.touch.classList.toggle('foot', foot); }
  const pulse = !P.car && !!h && h.indexOf('XE') >= 0 && h.indexOf('CẢNH') < 0; if (HUDC.pulse !== pulse) { HUDC.pulse = pulse; EL.act.classList.toggle('pulse', pulse); }
}

/* ---------------- input ---------------- */
// mouse: down = shooting, aim = right button held, drag = button held without a locked pointer
// (moving turns the camera), pend = left button just pressed, not yet known to be a click or a drag
const IN = { keys: new Set(), joy: { on: false, id: null, ox: 0, oy: 0, x: 0, y: 0 }, look: { id: null, x: 0, y: 0 }, brake: false, horn: false, nitro: false, touch: false, fire: false, mouse: { x: 0, y: 0, t: 0, down: false, aim: false, drag: false, pend: false, tap: false, tapT: 0, lx: 0, ly: 0, sx: 0, sy: 0 } };
let LOCK_OK = true, LOCK_INTENT = false;
const SENS = 0.0024;
function releaseInputs() { IN.keys.clear(); IN.brake = IN.horn = IN.fire = IN.nitro = IN.jump = false; IN.mouse.down = IN.mouse.aim = IN.mouse.drag = IN.mouse.pend = IN.mouse.tap = false; IN.look.id = null; if (document.pointerLockElement) { LOCK_INTENT = false; try { document.exitPointerLock(); } catch (e) { /* ignore */ } } }
function readControls() {
  const k = IN.keys, M = IN.mouse, now = performance.now();
  // left button held still: it was not a drag after all, so keep shooting
  if (M.pend && now - M.t > 220) { M.pend = false; M.down = true; }
  const tap = M.tap && now - M.tapT < 600; M.tap = false;
  const up = k.has('w') || k.has('arrowup'), dn = k.has('s') || k.has('arrowdown'), lf = k.has('a') || k.has('arrowleft'), rt = k.has('d') || k.has('arrowright');
  const c = { thr: (up ? 1 : 0) - (dn ? 1 : 0), steer: (rt ? 1 : 0) - (lf ? 1 : 0), mx: (rt ? 1 : 0) - (lf ? 1 : 0), my: (dn ? 1 : 0) - (up ? 1 : 0), hb: k.has(' ') || IN.brake, horn: k.has('h') || IN.horn, sprint: k.has('shift'), boost: k.has('shift') || IN.nitro, fire: (k.has(' ') && !P.car) || M.down || IN.fire || tap, jump: k.has('x') || IN.jump, joy: false, jx: 0, jy: 0, mag: 0 };
  if (IN.joy.on) { const dx = IN.joy.x - IN.joy.ox, dy = IN.joy.y - IN.joy.oy; c.joy = true; c.jx = c.sjx = dx; c.jy = c.sjy = dy; c.mag = Math.min(1, Math.hypot(dx, dy) / 56); }
  // on foot, movement follows the camera: forward is where the camera looks
  if (!P.car) {
    const cy = Math.cos(CAM.yaw), sy = Math.sin(CAM.yaw);
    if (c.joy) { const f = -c.sjy, r = c.sjx; c.jx = f * cy - r * sy; c.jy = f * sy + r * cy; }
    else { const f = (up ? 1 : 0) - (dn ? 1 : 0), r = (rt ? 1 : 0) - (lf ? 1 : 0); c.mx = f * cy - r * sy; c.my = f * sy + r * cy; }
  }
  return c;
}
window.addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) && G.state === 'play') e.preventDefault();
  if (!e.repeat) {
    if (G.state === 'play' && !G.over) {
      if (k === 'e' || k === 'f') tryAction();
      else if (k === 'm') openMap();
      else if (k === 'p' || k === 'escape') openPause();
      else if (k === 'r') cycleRadio();
      else if (k >= '1' && k <= '5') netEmote(+k - 1);
      else if (k === 'j') joinOnlineRace();
      else if (k === 'q') cycleWeapon(1);
      else if (k === 'g') teamAction();
      else if (k === 'v' || k === 'c') cycleCamera();
    } else if (G.state === 'map' && (k === 'm' || k === 'escape')) closeMap();
    else if (G.state === 'pause' && (k === 'p' || k === 'escape')) closePause();
    else if (G.state === 'dialog') { if (k === 'e') acceptDialog(); else if (k === 'escape') declineDialog(); }
    else if (G.state === 'zover' && k === 'escape') quitToTitle();
  }
  IN.keys.add(k);
});
window.addEventListener('keyup', e => IN.keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => releaseInputs());
// mouse: click the street to steer the camera with the mouse (pointer lock); without a lock, drag to look
function lockMouse() { if (!LOCK_OK || IN.touch || CAM.locked || !cv.requestPointerLock) return; LOCK_INTENT = true; try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => { LOCK_OK = false; LOCK_INTENT = false; }); } catch (err) { LOCK_OK = false; LOCK_INTENT = false; } }
cv.addEventListener('mousedown', e => {
  if (IN.touch || G.state !== 'play') return;
  e.preventDefault();
  const M = IN.mouse;
  M.lx = M.sx = e.clientX; M.ly = M.sy = e.clientY; M.t = performance.now();
  // the click that takes the mouse for looking around does not shoot
  if (!CAM.locked && LOCK_OK && cv.requestPointerLock) { lockMouse(); if (e.button === 2) M.aim = true; return; }
  if (e.button === 2) { M.aim = true; M.drag = !CAM.locked; }
  else if (e.button === 0) {
    if (CAM.locked || M.aim) M.down = true;
    else { M.pend = true; M.drag = true; } // no locked pointer: a click shoots, a drag only looks around
  }
});
window.addEventListener('mouseup', e => {
  const M = IN.mouse;
  if (e.button === 0) { if (M.pend && G.state === 'play') { M.tap = true; M.tapT = performance.now(); } M.pend = false; M.down = false; }
  else if (e.button === 2) M.aim = false;
  if (!M.down && !M.aim && !M.pend) M.drag = false;
});
window.addEventListener('mousemove', e => {
  const M = IN.mouse;
  M.x = e.clientX; M.y = e.clientY;
  if (G.state !== 'play' || IN.touch) return;
  if (CAM.locked) camLook(e.movementX * SENS, e.movementY * SENS * 0.8);
  else if (M.drag) {
    if (M.pend) { if (Math.hypot(e.clientX - M.sx, e.clientY - M.sy) <= 6) return; M.pend = false; }
    camLook((e.clientX - M.lx) * 0.006, (e.clientY - M.ly) * 0.005); M.lx = e.clientX; M.ly = e.clientY;
  }
});
document.addEventListener('pointerlockchange', () => {
  const was = CAM.locked; CAM.locked = document.pointerLockElement === cv; if (CAM.locked) CAM.wantLock = true;
  if (!CAM.locked) { IN.mouse.down = IN.mouse.aim = IN.mouse.pend = false; if (was && LOCK_INTENT && G.state === 'play') openPause(); }
});
document.addEventListener('pointerlockerror', () => { LOCK_OK = false; LOCK_INTENT = false; });
let wheelT = 0;
cv.addEventListener('wheel', e => { if (G.state !== 'play') return; e.preventDefault(); const t = performance.now(); if (t - wheelT < 160 || Math.abs(e.deltaY) < 4) return; wheelT = t; cycleWeapon(e.deltaY > 0 ? 1 : -1); }, { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());
const joyzone = $('joyzone'), joy = $('joy'), knob = $('knob');
joyzone.addEventListener('pointerdown', e => {
  if (IN.joy.on) return;
  e.preventDefault(); setTouchMode();
  const r = joyzone.getBoundingClientRect();
  IN.joy.on = true; IN.joy.id = e.pointerId; IN.joy.ox = IN.joy.x = e.clientX; IN.joy.oy = IN.joy.y = e.clientY;
  try { joyzone.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  joy.style.left = (e.clientX - r.left) + 'px'; joy.style.top = (e.clientY - r.top) + 'px'; joy.classList.add('on');
});
joyzone.addEventListener('pointermove', e => {
  if (!IN.joy.on || e.pointerId !== IN.joy.id) return;
  IN.joy.x = e.clientX; IN.joy.y = e.clientY;
  let dx = IN.joy.x - IN.joy.ox, dy = IN.joy.y - IN.joy.oy; const l = Math.hypot(dx, dy);
  if (l > 56) { dx = dx / l * 56; dy = dy / l * 56; }
  knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
});
function endJoy(e) { if (e.pointerId !== IN.joy.id) return; IN.joy.on = false; IN.joy.id = null; knob.style.transform = ''; joy.classList.remove('on'); joy.style.left = ''; joy.style.top = ''; }
joyzone.addEventListener('pointerup', endJoy); joyzone.addEventListener('pointercancel', endJoy);
function holdBtn(el, on, off) {
  el.addEventListener('pointerdown', e => { e.preventDefault(); setTouchMode(); el.classList.add('down'); try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } on(); });
  const up = () => { el.classList.remove('down'); if (off) off(); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
}
holdBtn($('bBrake'), () => { IN.brake = true; }, () => { IN.brake = false; });
holdBtn($('bNitro'), () => { IN.nitro = true; }, () => { IN.nitro = false; });
holdBtn($('bHorn'), () => { IN.horn = true; }, () => { IN.horn = false; });
holdBtn($('bAct'), () => { if (G.state === 'play' && !G.over) tryAction(); });
holdBtn($('bRadio'), () => { cycleRadio(); });
holdBtn($('bTalk'), () => { const m = $('emoteMenu'); showEmoteMenu(m.hidden); });
holdBtn($('bFire'), () => { IN.fire = true; }, () => { IN.fire = false; });
$('camBtn').addEventListener('click', () => { cycleCamera(); });
// touch: drag on the right half of the screen to turn the camera
const lookzone = $('lookzone');
lookzone.addEventListener('pointerdown', e => { if (IN.look.id !== null) return; e.preventDefault(); setTouchMode(); IN.look.id = e.pointerId; IN.look.x = e.clientX; IN.look.y = e.clientY; try { lookzone.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } });
lookzone.addEventListener('pointermove', e => { if (e.pointerId !== IN.look.id) return; camLook((e.clientX - IN.look.x) * 0.0085, (e.clientY - IN.look.y) * 0.006); IN.look.x = e.clientX; IN.look.y = e.clientY; });
const endLook = e => { if (e.pointerId === IN.look.id) IN.look.id = null; };
lookzone.addEventListener('pointerup', endLook); lookzone.addEventListener('pointercancel', endLook);
holdBtn($('bWeap'), () => { cycleWeapon(1); });
holdBtn($('bTeam'), () => { teamAction(); });
holdBtn($('bJump'), () => { IN.jump = true; }, () => { IN.jump = false; });
$('pTeam').addEventListener('click', () => { const n = mates.length; dismissMates(); $('pTeam').hidden = true; sfxClick(); if (n) toast('Đã giải tán ' + n + ' đồng đội'); });
$('weap').addEventListener('click', () => cycleWeapon(1));
EMOTES.forEach((t, i) => { const b = document.createElement('button'); b.textContent = t; b.addEventListener('pointerdown', e => { e.preventDefault(); netEmote(i); }); $('emoteMenu').append(b); });
$('invBtn').addEventListener('click', () => joinOnlineRace());
$('onPill').addEventListener('click', () => openPause());
$('nickIn').value = NET.nick;
$('nickIn').addEventListener('input', () => { const v = cleanNick($('nickIn').value); if (v) { NET.nick = v; try { localStorage.setItem('pkn-nick', v); } catch (e) { /* ignore */ } } });
$('nickIn').addEventListener('change', () => { $('nickIn').value = NET.nick; });
$('touch').addEventListener('contextmenu', e => e.preventDefault());
function setTouchMode() { IN.touch = true; document.body.classList.add('touch'); }
if (LOWEND) document.body.classList.add('touch');
window.addEventListener('touchstart', () => { if (!document.body.classList.contains('touch') || !IN.touch) { setTouchMode(); if (G.state !== 'title') EL.touch.hidden = false; fillKeys(); } }, { passive: true });

/* ---------------- screens ---------------- */
function showScreen(id, on) { $(id).hidden = !on; }
function fillKeys() {
  const touch = IN.touch || LOWEND;
  const rows = touch
    ? [['CẦN LÁI', 'Kéo bên trái màn hình: đẩy lên để chạy, nghiêng để rẽ'], ['VUỐT PHẢI', 'Vuốt nửa phải màn hình để nhìn xung quanh, hướng bắn không đổi'], ['XE', 'Lên xe, xuống xe, cướp xe'], ['BẮN · ĐẤM', 'Bắn theo hướng nhân vật, tự ngắm mục tiêu gần nhất; vừa giữ vừa vuốt để xoay hướng bắn'], ['ĐỔI', 'Đổi vũ khí'], ['NHẢY', 'Nhảy lên, né xe và zombie'], ['ĐỘI', 'Rủ người đứng cạnh làm đồng đội · không cạnh ai thì ra lệnh đội đứng giữ / đi theo'], ['DRIFT', 'Đang chạy nhanh thì vừa rẽ vừa giữ để trượt ngang ôm cua; giữ ga để duy trì, rẽ ngược để thoát'], ['NITRO', 'Giữ để tăng tốc; drift để nạp lại nhanh'], ['CÒI · ĐÀI', 'Bóp còi, đổi đài radio'], ['BẢN ĐỒ', 'Chạm bản đồ nhỏ để mở']]
    : [['W A S D', 'Lái xe hoặc đi bộ theo hướng camera'], ['CHUỘT', 'Rê chuột (hoặc giữ chuột trái và kéo) để nhìn xung quanh, hướng bắn không đổi'], ['CHUỘT TRÁI · SPACE', 'Bắn hoặc đấm theo hướng nhân vật (Space là phanh tay khi lái)'], ['SPACE + RẼ', 'Khi lái nhanh: drift (trượt ngang). Giữ ga để duy trì, bẻ vào trong để cua gắt, bẻ ngược hoặc nhả ga để thoát · chạm phanh S khi đang rẽ cũng vào drift'], ['CHUỘT PHẢI', 'Giữ để ngắm sát vai, rê chuột để xoay nhân vật'], ['Q · CUỘN CHUỘT', 'Đổi vũ khí'], ['G', 'Rủ người đứng cạnh làm đồng đội (tối đa 4) · gọi lính ở căn cứ đi cùng · không cạnh ai thì ra lệnh đội đứng giữ / đi theo'], ['X', 'Nhảy (lúc ở trên cao né được xe tông và zombie cắn)'], ['V', 'Đổi góc nhìn: gần, xa, trên cao, thứ nhất (nhìn bằng mắt nhân vật, trong xe thì từ ghế lái)'], ['E', 'Lên xe, xuống xe, cướp xe'], ['SHIFT', 'Chạy nhanh khi đi bộ · NITRO khi lái xe (drift để nạp lại nhanh)'], ['H · R', 'Bóp còi · đổi đài radio'], ['M', 'Bản đồ, đặt điểm đến'], ['P', 'Tạm dừng']].concat(NET.room ? [['1 – 5', 'Nói nhanh với người chơi khác'], ['J', 'Vào cuộc đua bạn bè vừa mở']] : []);
  if (touch && NET.room) rows.push(['NÓI', 'Gửi câu nói nhanh cho người chơi khác']);
  const html = rows.map(r => '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>').join('');
  document.querySelectorAll('[data-keys]').forEach(el => { el.innerHTML = html; });
}
let dialogContact = null;
function openDialog(c) {
  const i = MINFO[c.id]; dialogContact = c;
  $('dWho').textContent = i.who; $('dTitle').textContent = i.title; $('dText').textContent = i.text; $('dPay').textContent = i.pay;
  const friends = c.id === 'dua' && NET.room && playersInWorld() > 0;
  $('dOnline').hidden = !friends; $('dYes').textContent = friends ? 'ĐUA VỚI MÁY' : 'NHẬN VIỆC';
  if (friends) $('dPay').textContent = i.pay + ' · Bạn bè: nhất 300.000₫';
  G.state = 'dialog'; releaseInputs(); showScreen('dialog', true);
  if (!IN.touch) $('dYes').focus();
}
function acceptDialog() { if (G.state !== 'dialog') return; showScreen('dialog', false); G.state = 'play'; sfxClick(); startMission(dialogContact); relock(); }
function acceptOnlineRace() { if (G.state !== 'dialog') return; showScreen('dialog', false); G.state = 'play'; sfxClick(); openOnlineRace(dialogContact); }
function declineDialog() { if (G.state !== 'dialog') return; showScreen('dialog', false); G.state = 'play'; sfxClick(); relock(); }
function openPause() {
  if (G.state !== 'play') return;
  G.state = 'pause'; releaseInputs();
  const zm = G.mode === 'zombie';
  $('stMoney').textContent = zm ? fmtInt(ZG.score) : fmtMoney(G.money); $('stJobs').textContent = String(zm ? ZG.kills : G.done); $('stLixi').textContent = zm ? String(Math.max(1, ZG.wave)) : G.lixi.size + '/' + pickups.length;
  $('stMoneyL').textContent = zm ? 'Điểm' : 'Tiền'; $('stJobsL').textContent = zm ? 'Zombie đã hạ' : 'Việc đã xong'; $('stLixiL').textContent = zm ? 'Đợt' : 'Lì xì';
  $('pTeam').hidden = !mates.length; if (mates.length) $('pTeam').textContent = 'GIẢI TÁN ĐỒNG ĐỘI (' + mates.length + ')';
  $('pHelpBox').hidden = true; updateRadioLabel(); updateGfxLabel(); updateWeatherLabel(); updateAssistLabel(); updateFpsLabel(); fillPlayerList(); showEmoteMenu(false);
  showScreen('pause', true);
  if (!IN.touch) $('resumeBtn').focus();
}
function relock() { if (CAM.wantLock && !IN.touch) lockMouse(); }
function closePause() { if (G.state !== 'pause') return; showScreen('pause', false); G.state = 'play'; relock(); }
function openMap() {
  if (G.state !== 'play') return;
  G.state = 'map'; releaseInputs();
  showScreen('mapScreen', true);
  requestAnimationFrame(drawBigMap);
}
function closeMap() { if (G.state !== 'map') return; showScreen('mapScreen', false); G.state = 'play'; relock(); }
function startGame(fresh, mode) {
  if (!R3.ready) return;
  audioInit();
  const zm = mode === 'zombie';
  if (ZG.on) stopZombieNight();
  G.mode = zm ? 'zombie' : null; document.body.classList.toggle('zmode', zm);
  const s = fresh ? null : loadSave();
  G.money = s ? s.money : 200000; G.dispMoney = G.money; G.lixi = new Set(s ? s.lixi : []); G.done = s ? s.done || 0 : 0;
  for (const p of pickups) p.taken = G.lixi.has(p.id);
  G.tut = zm ? 3 : s && s.tut >= 3 ? 3 : 1;
  G.mission = null; setStars(0); G.heli = null; G.over = null; G.waypoint = null; G.gps = null; G.gpsTarget = null; G.bustT = 0;
  document.getElementById('game').classList.remove('gray');
  P.active = true; P.hp = 100; P.car = null; P.x = START.x; P.y = START.y; P.a = START.a; P.vx = P.vy = 0; P.downT = 0; P.lastCar = null;
  resetWeapons(); clearCops(); clearAllies(); zombies.length = 0; tracers.length = 0; flashes.length = 0;
  if (s && !zm) { weaponRestore(s.weap); matesRestore(s.team); if (mates.length) toast('Đồng đội của anh đã có mặt: ' + mates.map(m => m.name).join(', ')); }
  for (let k = ITEMS.length - 1; k >= 0; k--) { if (ITEMS[k].drop) ITEMS.splice(k, 1); else ITEMS[k].t = 0; }
  for (let k = vehicles.length - 1; k >= 0; k--) { const v = vehicles[k]; if (!v.spot && dist(v.x, v.y, P.x, P.y) < 60) removeVehicle(k); }
  for (const c of CONTACTS) c.inside = false;
  cam.x = P.x; cam.y = P.y;
  G.state = 'play';
  showScreen('title', false); showScreen('zover', false); EL.hud.hidden = false; EL.touch.hidden = !(IN.touch || LOWEND);
  for (const k in HUDC) delete HUDC[k];
  fillKeys();
  CAM.yaw = START.a; CAM.pitch = 0.2; CAM.userT = 0; CAM.look = 0; CAM.coll = 1;
  if (!IN.touch) toast(LOCK_OK ? 'Bấm vào màn hình rồi rê chuột để nhìn xung quanh · V đổi góc nhìn' : 'Giữ chuột trái và kéo để nhìn xung quanh · V đổi góc nhìn', 4.5);
  if (zm) { startZombieNight(); return; }
  if (fresh || !s) save();
  if (G.tut === 1) toast('Phố đêm đang chờ. Kiếm một chiếc xe trước đã!', 3);
}
function quitToTitle() {
  if (G.mission) endMission(false, '', 0, true);
  if (P.car) exitCar(true);
  P.active = false; setStars(0); G.heli = null; G.over = null;
  save();
  if (ZG.on) { saveZBest(); stopZombieNight(); }
  G.mode = null; document.body.classList.remove('zmode'); clearCops(); clearAllies(); resetWeapons(); releaseInputs();
  $('game').classList.remove('gray', 'aim');
  showScreen('pause', false); showScreen('mapScreen', false); showScreen('zover', false); EL.hud.hidden = true; EL.touch.hidden = true;
  G.state = 'title'; G.attract = null; showScreen('title', true);
  const s = loadSave(); $('playBtn').textContent = s ? 'CHƠI TIẾP' : 'CHƠI NGAY'; $('newBtn').hidden = !s;
  showZBest();
}
function openZOver() {
  G.state = 'zover'; releaseInputs(); showEmoteMenu(false);
  $('zoTitle').textContent = 'Gục ở đợt ' + Math.max(1, ZG.wave);
  $('zoScore').textContent = fmtInt(ZG.score); $('zoKills').textContent = String(ZG.kills); $('zoTurned').textContent = String(ZG.turned);
  const b = ZG.best, el = $('zoBest');
  el.textContent = ZG.newBest ? 'Kỷ lục mới của bạn!' : 'Kỷ lục của bạn: ' + fmtInt(b.score) + ' điểm, tới đợt ' + b.wave;
  el.classList.toggle('new', !!ZG.newBest);
  showScreen('zover', true);
  if (!IN.touch) $('zoAgain').focus();
}
function showZBest() {
  const b = ZG.best, el = $('zBest');
  el.hidden = !(b.score > 0);
  el.textContent = 'Kỷ lục Đêm Zombie: ' + fmtInt(b.score) + ' điểm · đợt ' + b.wave;
}
$('playBtn').addEventListener('click', () => startGame(false));
$('newBtn').addEventListener('click', () => startGame(true));
$('zomBtn').addEventListener('click', () => startGame(false, 'zombie'));
$('zoAgain').addEventListener('click', () => startGame(false, 'zombie'));
$('zoQuit').addEventListener('click', quitToTitle);
$('sndBtn').addEventListener('click', () => { audioInit(); setSound(!AU.on); });
$('pSnd').addEventListener('click', () => { audioInit(); setSound(!AU.on); });
// graphics: TỰ ĐỘNG -> CAO -> VỪA -> THẤP
function updateGfxLabel() {
  $('pGfx').textContent = 'ĐỒ HỌA: ' + (GFX.pick === 'auto' ? 'TỰ ĐỘNG (' + gfx().name + ')' : gfx().name);
  const n = gpuName(); $('pGpu').textContent = n ? 'Card đồ họa đang dùng: ' + n : '';
}
$('pGfx').addEventListener('click', () => {
  const order = ['auto', 'high', 'mid', 'low'];
  GFX.pick = order[(order.indexOf(GFX.pick) + 1) % order.length]; gfxApply();
  try { localStorage.setItem('pkn-gfx', GFX.pick); } catch (e) { /* ignore */ }
  QUAL = Math.min(gfx().q0, qualMax()); resize(); perfCD = 2; updateGfxLabel(); sfxClick();
});
// weather: TỰ NHIÊN (changes by itself) -> each kind in WX (2-game.js)
function updateWeatherLabel() { $('pWeather').textContent = 'THỜI TIẾT: ' + (WEATHER.pick === 'auto' ? 'TỰ NHIÊN' : WX[WEATHER.pick].name); }
$('pWeather').addEventListener('click', () => {
  WEATHER.pick = WX_ORDER[(WX_ORDER.indexOf(WEATHER.pick) + 1) % WX_ORDER.length];
  try { localStorage.setItem('pkn-weather', WEATHER.pick); } catch (e) { /* ignore */ }
  updateWeatherLabel(); sfxClick();
});
// driving aids: CÂN BẰNG -> THỰC TẾ -> DỄ (ASSIST in 1-core.js)
function updateAssistLabel() { $('pAssist').textContent = 'HỖ TRỢ LÁI: ' + assist().name; }
$('pAssist').addEventListener('click', () => {
  DRIVE.pick = ASSIST_ORDER[(ASSIST_ORDER.indexOf(DRIVE.pick) + 1) % ASSIST_ORDER.length];
  try { localStorage.setItem('pkn-assist', DRIVE.pick); } catch (e) { /* ignore */ }
  updateAssistLabel(); sfxClick();
});
// frame rate: CÂN BẰNG keeps about 60 fps at the sharpest picture; CAO NHẤT aims for the screen's
// own refresh rate (120/144/165 Hz...) by lowering the resolution when it has to, and shows FPS
function updateFpsLabel() { $('pFps').textContent = 'KHUNG HÌNH: ' + (FPSM.pick === 'max' ? 'CAO NHẤT' : 'CÂN BẰNG'); }
$('pFps').addEventListener('click', () => {
  FPSM.pick = FPSM.pick === 'max' ? 'bal' : 'max'; FPSM.cap = 9; FPSM.capT = 0;
  try { localStorage.setItem('pkn-fps', FPSM.pick); } catch (e) { /* ignore */ }
  QUAL = Math.min(gfx().q0, qualMax()); resize(); perfCD = 2; updateFpsLabel(); sfxClick();
});
$('pRadio').addEventListener('click', () => { cycleRadio(); });
$('pHelp').addEventListener('click', () => { const b = $('pHelpBox'); b.hidden = !b.hidden; });
$('pQuit').addEventListener('click', quitToTitle);
$('resumeBtn').addEventListener('click', closePause);
$('pauseBtn').addEventListener('click', () => { openPause(); });
$('mapClose').addEventListener('click', closeMap);
$('dYes').addEventListener('click', acceptDialog);
$('dNo').addEventListener('click', declineDialog);
$('dOnline').addEventListener('click', acceptOnlineRace);
$('mini').addEventListener('click', () => { openMap(); });
$('bigmap').addEventListener('pointerdown', e => {
  const r = bigmap.getBoundingClientRect(), px = (e.clientX - r.left) * BM.dpr, py = (e.clientY - r.top) * BM.dpr;
  const wx = (px - BM.ox) / BM.s, wy = (py - BM.oy) / BM.s;
  if (wx < WORLD.x0 || wy < WORLD.y0 || wx > WORLD.x1 || wy > WORLD.y1) return;
  if (G.waypoint && dist(wx, wy, G.waypoint.x, G.waypoint.y) < 220) G.waypoint = null;
  else G.waypoint = { x: wx, y: wy };
  G.gps = null; G.gpsT = 0; gpsUpdate(0); drawBigMap(); sfxClick();
});
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (G.state === 'play') openPause(); if (AU.ctx) AU.ctx.suspend(); }
  else if (AU.ctx) AU.ctx.resume();
});
setSound(AU.on);

/* ---------------- loop ---------------- */
let lastT = 0, perfAcc = 0, perfN = 0, perfCD = 0, frozenFrames = 0, booted = false;
// frame-rate mode; best = the shortest frame time seen (the screen's refresh), cap = a resolution
// that was too slow, not tried again for a while (so it does not see-saw)
const FPSM = { pick: 'bal', best: 1 / 60, fps: 0, cap: 9, capT: 0, n: 0, acc: 0 };
try { if (localStorage.getItem('pkn-fps') === 'max') FPSM.pick = 'max'; } catch (e) { /* storage unavailable */ }
function loop(now) {
  requestAnimationFrame(loop);
  let rdt = lastT ? (now - lastT) / 1000 : 0.016; lastT = now;
  if (!(rdt > 0)) rdt = 0.016; rdt = Math.min(rdt, 0.1);
  const running = G.state === 'play' || G.state === 'title';
  if (running) {
    frozenFrames = 0;
    update(Math.min(0.05, rdt) * (G.over ? 0.35 : 1), rdt);
    updateCamera(rdt);
  } else frozenFrames++;
  if (frozenFrames < 3) { render(); if (G.state !== 'title' && P.active) drawMini(); }
  hudUpdate(rdt);
  audioUpdate();
  if (running) {
    perfAcc += rdt; perfN++;
    FPSM.acc += rdt; FPSM.n++;
    if (FPSM.acc >= 0.5) { FPSM.fps = Math.round(FPSM.n / FPSM.acc); FPSM.acc = 0; FPSM.n = 0; }
    if (perfN >= 90) {
      const avg = perfAcc / perfN; perfAcc = 0; perfN = 0;
      FPSM.best = Math.max(1 / 360, Math.min(FPSM.best * 1.01, avg));
      if (FPSM.capT > 0) FPSM.capT -= avg * 90; else FPSM.cap = 9;
      const max = FPSM.pick === 'max', slow = max ? FPSM.best * 1.2 : 0.028, fast = max ? FPSM.best * 1.06 : 0.0175;
      if (perfCD > 0) perfCD--;
      else if (avg > slow && QUAL > 0.5) { if (max) { FPSM.cap = QUAL; FPSM.capT = 30; } QUAL = Math.max(0.5, QUAL - 0.15); resize(); perfCD = 2; }
      else if (avg < fast && QUAL < qualMax() && QUAL + 0.1 < FPSM.cap - 0.01) { QUAL = Math.min(qualMax(), QUAL + 0.1); resize(); perfCD = 3; }
    }
  }
}
function boot(data) {
  if (booted) return; booted = true;
  resize(); buildMap(); fillKeys();
  if (!initRenderer()) { $('nogl').hidden = false; $('title').hidden = true; return; }
  const s = loadSave();
  if (s) { $('playBtn').textContent = 'CHƠI TIẾP'; $('newBtn').hidden = false; }
  showZBest();
  cam.x = START.x + 260; cam.y = START.y - 420;
  for (let k = 0; k < 70; k++) spawnerTick(true);
  G.attractT = 0; attractUpdate(0);
  if (G.attract) { cam.x = G.attract.x; cam.y = G.attract.y; }
  if (document.fonts && document.fonts.load) document.fonts.load('12px Bungee').then(() => { if (R3.ready) paintSigns(); }).catch(() => {});
  requestAnimationFrame(loop);
  netInit();
  if (data && data.inGame) {
    startGame(false);
    if (typeof data.px === 'number' && typeof data.py === 'number' && !solidAt(data.px, data.py)) { P.x = data.px; P.y = data.py; cam.x = P.x; cam.y = P.y; }
  }
}
try {
  const hot = window.claude && window.claude.hot;
  if (hot && typeof hot.snapshot === 'function') hot.snapshot(() => ({ inGame: G.state !== 'title' && P.active && G.mode !== 'zombie', px: P.x, py: P.y }));
  // let the page paint the loading line before the city is built
  const later = d => requestAnimationFrame(() => setTimeout(() => { boot(d); document.body.classList.remove('booting'); }, 20));
  if (hot && typeof hot.ready === 'function') hot.ready(later); else later((hot && hot.data) || {});
} catch (e) { boot({}); document.body.classList.remove('booting'); }
