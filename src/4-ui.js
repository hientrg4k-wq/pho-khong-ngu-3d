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
  // a limiter at the end so many bangs at once squash instead of crackling
  let out = c.destination;
  if (c.createDynamicsCompressor) { const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.knee.value = 8; k.ratio.value = 12; k.attack.value = 0.003; k.release.value = 0.2; k.connect(c.destination); out = k; }
  // the muffle on dying: everything goes through a low-pass that closes down (audioMuffle)
  AU.muffle = c.createBiquadFilter(); AU.muffle.type = 'lowpass'; AU.muffle.frequency.value = 20000; AU.muffle.connect(out); out = AU.muffle;
  AU.master = gain(AU.on ? 0.75 : 0, out); AU.vox = gain(0.9, AU.master); AU.duck = gain(1, AU.master); AU.sfx = gain(0.9, AU.duck); AU.mus = gain(0, AU.duck);   // voices have their own way; the rest gets quieter under them (6ze-voice.js)
  AU.voices = 0;
  const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  AU.noise = buf;
  const o1 = c.createOscillator(), o2 = c.createOscillator(), ef = c.createBiquadFilter(), eg = c.createGain();
  o1.type = 'sawtooth'; o2.type = 'square'; ef.type = 'lowpass'; ef.frequency.value = 500; eg.gain.value = 0;
  o1.connect(ef); o2.connect(ef); ef.connect(eg); eg.connect(AU.sfx); o1.start(); o2.start();
  AU.eng = { o1, o2, f: ef, g: eg };
  // tuned exhaust ("pô độ"): a growl under the player's engine, and 3 more for the nearest gang/sports cars
  AU.pipeP = makePipe(c); AU.pipes = [makePipe(c), makePipe(c), makePipe(c)];
  { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = 200; g.gain.value = 0; o.connect(g); g.connect(AU.sfx); o.start(); AU.whine = { o, g }; }   // a motor, a belt, a turbo (6zzh-tiengpo.js)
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
  // echo off the buildings: gunshots and blasts send a little into a dark, short delay
  const ein = c.createGain(), dl = c.createDelay(1), fb = c.createGain(), elp = c.createBiquadFilter(), eout = gain(0.55, AU.sfx);
  ein.gain.value = 1; dl.delayTime.value = 0.14; fb.gain.value = 0.32; elp.type = 'lowpass'; elp.frequency.value = 1800;
  ein.connect(dl); dl.connect(elp); elp.connect(fb); fb.connect(dl); elp.connect(eout);
  AU.echo = ein;
  // action score (its own bus so the radio can duck under it)
  AU.score = gain(0, AU.duck);
  // city ambience: a low traffic rumble and a murmur of voices that swells with the crowd
  const loop = (type, f, q, off) => { const src = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); src.buffer = buf; src.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; src.connect(fl); fl.connect(g); g.connect(AU.sfx); src.start(0, off); return { g, f: fl }; };
  AU.hum = loop('lowpass', 170, 0.7, 0.3);
  AU.crowd = loop('bandpass', 650, 1.4, 1.1);
  // the murmur swells and fades a little: a slow wobble on a gain after the level (so it is silent
  // when nobody is around; it used to be added to the level itself and pulsed even in empty streets)
  const wob = c.createGain(), cl = c.createOscillator(), cg = c.createGain(); wob.gain.value = 1;
  AU.crowd.g.disconnect(); AU.crowd.g.connect(wob); wob.connect(AU.sfx);
  cl.frequency.value = 0.7; cg.gain.value = 0.35; cl.connect(cg); cg.connect(wob.gain); cl.start();
}
// a sound placed in the world: panned left/right from the camera, duller with distance,
// and (for loud bangs) sent into the street echo. Returns the node to play into.
// The chains (filter, panner, echo send) come from a small pool that is reused in turn, so a
// long gunfight does not pile up thousands of audio nodes (that made the sound crackle).
const SPAT = { pool: [], i: 0, N: 16 };
function spat(x, y, echo) {
  const c = AU.ctx; if (!c || x === undefined) return AU.sfx;
  const dx = x - cam.x, dy = y - cam.y, d = Math.hypot(dx, dy), r = R3.right;
  if (!SPAT.pool.length) for (let k = 0; k < SPAT.N; k++) {
    const lp = c.createBiquadFilter(), sp = c.createStereoPanner ? c.createStereoPanner() : null, eg = c.createGain();
    lp.type = 'lowpass'; eg.gain.value = 0;
    if (sp) { lp.connect(sp); sp.connect(AU.sfx); } else lp.connect(AU.sfx);
    if (AU.echo) { lp.connect(eg); eg.connect(AU.echo); }
    SPAT.pool.push({ lp, sp, eg });
  }
  const ch = SPAT.pool[SPAT.i = (SPAT.i + 1) % SPAT.N];
  const C=GAME_CONFIG.world, muffled=d>RW && d<C.soundReach && !hasLOS(cam.x,cam.y,x,y);
  ch.lp.frequency.value = 16000 * Math.pow(0.09, clamp(d / C.soundReach,0,1)) * (muffled?C.soundBarrier:1);
  if (ch.sp) ch.sp.pan.value = (d > 1 ? clamp((dx * r[0] + dy * r[2]) / d, -1, 1) * clamp(d / 140, 0, 1) * 0.85 : 0);
  ch.eg.gain.value = echo ? 0.35 + clamp(d / 900, 0, 1) * 0.5 : 0;
  return ch.lp;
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
// a straight-pipe growl: three oscillators an octave apart, clipped hard, chopped by a wobble at
// the firing rate (the lumpy burble), through a resonant low-pass, then a panner
function makePipe(c) {
  const o1 = c.createOscillator(), o2 = c.createOscillator(), o3 = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), am = c.createGain();
  const ws = c.createWaveShaper(), lp = c.createBiquadFilter(), g = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null;
  o1.type = 'sawtooth'; o2.type = 'square'; o3.type = 'sine'; lfo.type = 'square';
  const cv = new Float32Array(256); for (let i = 0; i < 256; i++) cv[i] = Math.tanh((i / 128 - 1) * 7); ws.curve = cv;
  am.gain.value = 0.65; lg.gain.value = 0.35; lfo.connect(lg); lg.connect(am.gain);
  lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = 3; g.gain.value = 0;
  const og = []; for (const o of [o1, o2, o3]) { const q = c.createGain(); q.gain.value = o === o3 ? 0.5 : 0.25; o.connect(q); q.connect(ws); og.push(q); }
  ws.connect(am); am.connect(lp); lp.connect(g);
  // rasp: the same chopped, clipped sound through a band high up, louder as the revs climb (pipeSet)
  const rb = c.createBiquadFilter(), rg = c.createGain(), ns = c.createBufferSource(), ng = c.createGain();
  rb.type = 'bandpass'; rb.frequency.value = 1800; rb.Q.value = 1.1; rg.gain.value = 0;
  ns.buffer = AU.noise; ns.loop = true; ng.gain.value = 0.18; ns.connect(ng); ng.connect(ws); ns.start();
  am.connect(rb); rb.connect(rg); rg.connect(g);
  if (pan) { g.connect(pan); pan.connect(AU.sfx); } else g.connect(AU.sfx);
  for (const o of [o1, o2, o3, lfo]) o.start();
  return { o1, o2, o3, lfo, lp, g, pan, rb, rg, og, ng, lg, am };
}
// revs of a car from its speed, through the 5 gears (0.28 idle .. 1 at the top of a gear)
function revsOf(v) { return 0.28 + 0.72 * enRevs(v, Math.max(0, v.throttle)); }
// getting into a car: the engine blipped twice, with pops as each blip dies away
function startupRev(v) {
  const E = enOf(v); if (AU.ctx) { AU.blip = E.el ? 0 : AU.ctx.currentTime; enStart(v); }
  // the pops come as the revs fall after each blip (the throttle let go), never while revving up
  if (!E.nopop && !v.boat && !v.dead && POPS.on) { v.pops = []; queuePops(v, 2, true, 0.46); queuePops(v, 3, true, 1.0); }
}
// at most this many short sounds play at once; quiet ones are dropped first when it is busy
const VOICE_MAX = 40;
function voiceOk(gain, dur) {
  if (AU.voices >= VOICE_MAX || (AU.voices > VOICE_MAX * 0.6 && gain < 0.05)) return false;
  AU.voices++; setTimeout(() => { AU.voices--; }, (dur + 0.1) * 1000); return true;
}
function nz(dur, freq, gain, type, q, dest, when) {
  const c = AU.ctx; if (!c || gain <= 0.001 || !voiceOk(gain, dur + ((when || c.currentTime) - c.currentTime))) return;
  const t = when || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = AU.noise; f.type = type || 'lowpass'; f.frequency.value = freq; if (q) f.Q.value = q;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  s.connect(f); f.connect(g); g.connect(dest || AU.sfx); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
}
function tone(freq, dur, gain, type, when, slide, dest) {
  const c = AU.ctx; if (!c || gain <= 0.001 || !voiceOk(gain, dur + ((when || c.currentTime) - c.currentTime))) return;
  const t = when || c.currentTime, o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  o.connect(g); g.connect(dest || AU.sfx); o.start(t); o.stop(t + dur + 0.05);
}
function sfxCrash(impact, x, y) {
  if (impact>=GAME_CONFIG.streetLife.impact) noticeImpact(x,y,GAME_CONFIG.streetLife.impactRadius);
  benCrash(impact,x,y); const v = vol(x, y) * Math.min(1, impact / 400); if (v < 0.01) return; const d = spat(x, y); nz(0.28, 900, 0.5 * v, 0, 0, d); tone(80, 0.18, 0.4 * v, 'sine', 0, 40, d); if (impact > 250) { const t = now0(); for (let k = 0; k < 3; k++) tone(rr(1800, 3200), 0.25, 0.05 * v, 'triangle', t + 0.04 + k * 0.05, 0, d); } }
function sfxJump() { tone(220, 0.12, 0.08, 'sine', 0, 330); nz(0.08, 900, 0.06); }
function sfxThud(x, y) { const v = vol(x, y); if (v < 0.01) return; const d = spat(x, y); nz(0.12, 500, 0.35 * v, 0, 0, d); tone(120, 0.1, 0.25 * v, 'sine', 0, 60, d); }
function sfxExplosion(x, y) { const v = Math.max(0.15, vol(x, y)), d = spat(x, y, true), t = now0(); nz(1.3, 600, 0.8 * v, 0, 0, d); tone(60, 0.8, 0.6 * v, 'sine', 0, 30, d); nz(2.4, 220, 0.35 * v, 'lowpass', 0, d, t + 0.1); for (let k = 0; k < 5; k++) nz(0.08, rr(2000, 4500), 0.08 * v, 'bandpass', 2, d, t + 0.3 + Math.random() * 1.2); }
// a bottle smashing: a sharp crash of glass, then a tinkle of shards
function sfxGlass(x, y) { const v = vol(x, y); if (v < 0.01) return; const d = spat(x, y), t = now0(); nz(0.18, 3800, 0.4 * v, 'highpass', 0, d); nz(0.06, 1200, 0.3 * v, 'bandpass', 2, d); for (let k = 0; k < 4; k++) tone(rr(2800, 5200), rr(0.08, 0.18), 0.04 * v, 'triangle', t + 0.03 + k * rr(0.02, 0.06), 0, d); }
function sfxDoor() { nz(0.08, 1400, 0.2); tone(170, 0.08, 0.15, 'square'); }
function sfxHonk(v) { const vv = vol(v.x, v.y) * 0.5; if (vv < 0.01) return; const f = v.type === 'moto' ? [700, 880] : [370, 466], d = spat(v.x, v.y); tone(f[0], 0.22, 0.05 * vv, 'square', 0, 0, d); tone(f[1], 0.22, 0.05 * vv, 'square', 0, 0, d); }
function sfxWanted() { const t = now0(); tone(880, 0.12, 0.12, 'square', t); tone(660, 0.16, 0.1, 'square', t + 0.12); }
function sfxCash() { const t = now0(); tone(1046, 0.1, 0.12, 'triangle', t); tone(1568, 0.18, 0.12, 'triangle', t + 0.08); }
function sfxPickup() { const t = now0(); [880, 1175, 1568].forEach((f, i) => tone(f, 0.14, 0.12, 'triangle', t + i * 0.07)); }
function sfxSuccess() { const t = now0(); [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 0.13, 'triangle', t + i * 0.09)); }
// hit marker tick (a kill adds a low thunk)
function sfxHitMark(kill) { const t = now0(); tone(kill ? 1500 : 2100, 0.035, 0.1, 'square', t, kill ? 900 : 1700); if (kill) tone(160, 0.12, 0.22, 'sine', t, 70); }
// heartbeat: lub-dub (last: one long, slow one as the player goes down)
function sfxHeart(last) { const t = now0(), k = last ? 1.3 : 1; tone(58, 0.13 * k, 0.4, 'sine', t, 40); tone(52, 0.16 * k, 0.32, 'sine', t + 0.17 * k, 36); }
function sfxFail() { const t = now0(); [392, 330, 247].forEach((f, i) => tone(f, 0.32, 0.12, 'sawtooth', t + i * 0.16)); }
function sfxStart() { const t = now0(); tone(660, 0.12, 0.1, 'square', t); tone(990, 0.2, 0.1, 'square', t + 0.1); }
function sfxBeep(hi) { tone(hi ? 1320 : 660, hi ? 0.35 : 0.18, 0.14, 'square'); }
function sfxSpray() { nz(0.9, 4000, 0.18, 'highpass'); }
function sfxClick() { tone(900, 0.04, 0.05, 'square'); }
// backfire: a deep bang with a sharp crack on top (echoes off the buildings); a pop: one crackle of the crackle
// a racing-pipe crack: a noise burst through a band filter, driven hard into a clipper (that is
// what makes it sharp and raspy instead of a soft "puff"), with an instant attack and a fast decay
function crack(dur, freq, q, gain, drive, dest, when, type) {
  const c = AU.ctx; if (!c || gain <= 0.001 || !voiceOk(gain, dur + ((when || c.currentTime) - c.currentTime))) return;
  if (!AU.clip) { const cv = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = (i / 256 - 1) * 3; cv[i] = Math.max(-0.92, Math.min(0.92, x * 1.4 - 0.25 * x * x * x)); } AU.clip = cv; }
  const t = when || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), pre = c.createGain(), ws = c.createWaveShaper(), g = c.createGain();
  s.buffer = AU.noise; f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q; pre.gain.value = drive; ws.curve = AU.clip;
  g.gain.setValueAtTime(gain, t); g.gain.setValueAtTime(gain, t + dur * 0.12); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  s.connect(f); f.connect(pre); pre.connect(ws); ws.connect(g); g.connect(dest || AU.sfx); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
}
// the big bangs. Each lift-off picks a pattern and each bang a kind (queuePops in 2-game.js):
//  boom   deep blast: low noise slammed into the clipper, a snap on top, a sub drop, a rumbling tail
//  crack  sharp, gun-like: a bright crack with a short body
//  thud   muffled and very low, felt more than heard
//  double a boom with a crack right behind it ("bùm-đoàng")
//  flame  a boom with a long roaring whoosh of fire
// All go into the street echo.
function sfxBackfire(x, y, kind) {
  const v = vol(x, y); if (v < 0.01) return; const d = spat(x, y, true), t = now0();
  const boom = (k, t0) => {
    crack(rr(0.3, 0.38), rr(150, 220), 0.7, 1.0 * k, 14, d, t0, 'lowpass');
    crack(0.05, rr(1000, 1500), 0.9, 0.42 * k, 9, d, t0);
    tone(rr(95, 115), 0.42, 0.95 * k, 'sine', t0, 28, d); tone(rr(55, 65), 0.3, 0.5 * k, 'triangle', t0, 30, d);
    nz(0.55, 360, 0.28 * k, 'lowpass', 0, d, t0 + 0.03);
  };
  switch (kind) {
    case 'crack':
      crack(rr(0.08, 0.11), rr(1600, 2200), 0.8, 1.0 * v, 12, d, t); crack(0.04, rr(3000, 4200), 1, 0.5 * v, 10, d, t);
      tone(rr(140, 170), 0.12, 0.6 * v, 'square', t, 55, d); nz(0.25, 900, 0.2 * v, 'lowpass', 0, d, t + 0.02); break;
    case 'thud':
      crack(rr(0.2, 0.26), rr(90, 130), 0.7, 1.0 * v, 10, d, t, 'lowpass');
      tone(rr(62, 75), 0.38, 1.0 * v, 'sine', t, 24, d); tone(rr(40, 48), 0.3, 0.5 * v, 'sine', t, 22, d); break;
    case 'double': boom(0.95 * v, t); crack(0.07, rr(1500, 2300), 1.1, 0.75 * v, 11, d, t + rr(0.04, 0.07)); break;
    case 'flame':
      boom(0.9 * v, t);
      crack(rr(0.6, 0.8), rr(500, 800), 0.6, 0.4 * v, 5, d, t + 0.05);   // the roar of the fireball
      nz(0.7, rr(1800, 2600), 0.18 * v, 'bandpass', 0.8, d, t + 0.05); break;
    default: boom(v, t);
  }
}
// the small pops: snap (sharp crackle), rapid (tiny fast tick for a burst), gurgle (low, bubbly),
// mid (a half-size bang)
function sfxPop(x, y, kind) {
  const v = vol(x, y); if (v < 0.02) return; const d = spat(x, y), t = now0();
  switch (kind) {
    case 'rapid': crack(rr(0.02, 0.03), rr(2000, 3600), 1.5, 0.48 * v, 9, d, t); tone(rr(120, 170), 0.03, 0.15 * v, 'square', t, 70, d); break;
    case 'gurgle': crack(rr(0.05, 0.08), rr(450, 850), 1.2, 0.5 * v, 7, d, t); tone(rr(65, 85), 0.08, 0.3 * v, 'sine', t, 40, d); break;
    case 'mid': crack(rr(0.1, 0.14), rr(300, 500), 0.8, 0.7 * v, 10, d, t, 'lowpass'); crack(0.04, rr(1400, 2200), 1, 0.35 * v, 9, d, t); tone(rr(85, 100), 0.14, 0.55 * v, 'sine', t, 35, d); break;
    default: crack(rr(0.03, 0.05), rr(1200, 2800), 1.4, 0.56 * v, 9, d, t); tone(rr(90, 140), 0.05, 0.2 * v, 'square', t, 45, d);
  }
}
// a footstep: crisp on hard ground, soft and dull on grass and dirt, a splash when wet
function sfxStep(x, y, soft, wet, run) {
  const v = vol(x, y) * (run ? 1 : 0.7), d = spat(x, y);
  if (soft) nz(0.07, 420, 0.09 * v, 'lowpass', 0, d); else { nz(0.035, rr(1700, 2300), 0.07 * v, 'bandpass', 1.6, d); tone(rr(90, 120), 0.05, 0.05 * v, 'sine', 0, 60, d); }
  if (wet) nz(0.09, 3200, 0.05 * v, 'highpass', 0, d);
}

/* radio: three synthesized stations */
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function nKick(t, g, dest, f0) { const c = AU.ctx, o = c.createOscillator(), a = c.createGain(); o.frequency.setValueAtTime(f0 || 150, t); o.frequency.exponentialRampToValueAtTime((f0 || 150) * 0.28, t + 0.14); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + 0.28); o.connect(a); a.connect(dest || AU.mus); o.start(t); o.stop(t + 0.3); }
function nNoise(t, g, dur, f, type, dest) { nz(dur, f, g, type || 'highpass', 0.8, dest || AU.mus, t); }
function nTone(t, freq, dur, g, type, cutoff, dest) {
  const c = AU.ctx, o = c.createOscillator(), fl = c.createBiquadFilter(), a = c.createGain();
  o.type = type || 'triangle'; o.frequency.value = freq; fl.type = 'lowpass'; fl.frequency.value = cutoff || 2200;
  a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.012); a.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(fl); fl.connect(a); a.connect(dest || AU.mus); o.start(t); o.stop(t + dur + 0.05);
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
/* action score: plays by itself when things get dangerous, louder and busier with the level
   (1: wanted or shots nearby, 2: a gang fight or Zombie Night, 3: many stars or a horde) */
const SCORE = { level: 0, hold: 0, seq: { next: 0, step: 0, bar: 0 }, chords: [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]], bass: [38, 38, 41, 38, 36, 38, 43, 41] };
function actionLevel() {
  if (G.state !== 'play' || !P.active || G.over) return 0;
  let L = 0;
  if (G.stars > 0) L = G.stars >= 4 ? 3 : G.stars >= 2 ? 2 : 1;
  if (G.fightT > G.t) L = Math.max(L, 1);
  if (HORDE.on && HORDE.phase !== 'win') L = 3;
  // only fights the player is part of: a crew after the player, or a brawl right next to them
  for (const c of GANG.crews) if (c.hate > 0 || c.clash || c.war) for (const m of c.members) if (m.state !== 'down' && dist2(m.x, m.y, P.x, P.y) < (c.hate > 0 ? 600 : 300) ** 2) { L = Math.max(L, c.hate > 0 ? 2 : 1); break; }
  if (ZG.on) { let n = 0; for (const z of zombies) if (z.state !== 'dead' && dist2(z.x, z.y, P.x, P.y) < 350 * 350) n++; L = Math.max(L, n > 7 ? 3 : 2); }
  return L;
}
function scoreUpdate() {
  const c = AU.ctx, L = actionLevel(), now = c.currentTime;
  if (L >= SCORE.level) { SCORE.level = L; SCORE.hold = now + 7; } else if (now > SCORE.hold) { SCORE.level = L; SCORE.hold = now + 4; }
  const lv = SCORE.level, want = lv ? 0.16 + lv * 0.05 : 0;
  AU.score.gain.setTargetAtTime(want, now, want ? 0.6 : 1.6);
  if (!lv && AU.score.gain.value < 0.005) { SCORE.seq.next = 0; return; }
  const q = SCORE.seq, sd = 60 / (100 + lv * 12) / 4, D = AU.score;
  if (q.next < now) q.next = now + 0.06;
  while (q.next < now + 0.15) {
    const st = q.step % 16, t = q.next, ch = SCORE.chords[q.bar % 4], root = ch[0] - 12;
    // pulse: a driving bass ostinato in eighths and a ticking hat
    if (st % 2 === 0) nTone(t, mtof(SCORE.bass[(st >> 1)] + (q.bar % 4 === 3 ? -2 : 0)), sd * 1.7, 0.16, 'sawtooth', 380 + lv * 120, D);
    nNoise(t, st % 4 === 2 ? 0.05 : 0.022 * lv, 0.04, 8000, 'highpass', D);
    if (st === 0 || st === 8 || (lv >= 2 && st === 10) || (lv >= 3 && st % 4 === 0)) nKick(t, 0.55, D);
    if (lv >= 2) {
      if (st === 4 || st === 12) nNoise(t, 0.2, 0.15, 1400, 'bandpass', D);
      if (st === 6 || st === 14 || st === 15) nKick(t, 0.32, D, 230);            // low toms
      if (st === 0) for (const m of ch) nTone(t, mtof(m), sd * 15, 0.035, 'sawtooth', 900, D); // dark string pad
    }
    if (lv >= 3 && (st === 0 || st === 3 || st === 6)) for (const m of ch) nTone(t, mtof(m + 12), sd * 1.3, 0.035, 'sawtooth', 2200, D); // stabs
    if (lv === 1 && st === 0 && q.bar % 2 === 0) nTone(t, mtof(root + 24), sd * 14, 0.03, 'triangle', 1400, D);
    q.step++; if (q.step % 16 === 0) q.bar++;
    q.next += sd;
  }
}
/* sounds of the place: traffic rumble, voices of the crowd, birds by day, crickets at night */
const AMB = { natT: 0, stepD: 0, lastT: 0 };
function ambienceUpdate(play, inCar, dt) {
  const c = AU.ctx, t = c.currentTime;
  let nv = 0, np = 0;
  if (play) {
    for (const v of vehicles) if (!v.ghost && v.speed > 20 && dist2(v.x, v.y, cam.x, cam.y) < 600 * 600) nv++;
    for (const p of peds) if (p.state !== 'down' && dist2(p.x, p.y, cam.x, cam.y) < 260 * 260) np++;
  }
  const damp = inCar ? 0.35 : 1;
  AU.hum.g.gain.setTargetAtTime(clamp(nv / 14, 0, 1) * 0.06 * damp, t, 0.8);
  AU.crowd.g.gain.setTargetAtTime(clamp((np - 2) / 10, 0, 1) * 0.035 * damp, t, 0.8);
  AU.crowd.f.frequency.setTargetAtTime(560 + Math.min(np, 20) * 8, t, 1);
  if (!play || inCar || (G.rain || 0) > 0.4) return;
  AMB.natT -= dt;
  if (AMB.natT > 0) return;
  const night = R3.night > 0.45, land = cam.x < 0;
  const a = Math.random() * TAU, d = rr(120, 380), x = cam.x + Math.cos(a) * d, y = cam.y + Math.sin(a) * d, D = spat(x, y), k = land ? 1.6 : 1;
  if (night) {
    // a cricket: three quick chirps
    AMB.natT = rr(0.9, 2.6) / k;
    const f = rr(4200, 4800); for (let i = 0; i < 3; i++) tone(f, 0.025, 0.009 * k, 'sine', t + i * 0.045, 0, D);
  } else {
    // a bird: a few falling or rising whistles
    AMB.natT = rr(1.2, 4.5) / k;
    const n = 2 + Math.floor(Math.random() * 3), f = rr(2600, 3800), up = Math.random() < 0.5;
    for (let i = 0; i < n; i++) tone(f * (1 + i * 0.04), 0.08, 0.02 * k, 'sine', t + i * 0.11, f * (up ? 1.25 : 0.75), D);
  }
}
// the player's own footsteps, one per stride
function stepsUpdate(play, dt) {
  if (!play || P.car || P.downT > 0 || P.z > 0.5) { AMB.stepD = 0; return; }
  const sp = Math.hypot(P.vx, P.vy); if (sp < 5) { AMB.stepD = 0; return; }
  const run = sp > 27;
  AMB.stepD += sp * dt;
  if (AMB.stepD > gaitWay(sp) / 2) { AMB.stepD = 0; sfxStep(P.x, P.y, surfaceAt(P.x, P.y) === SURF.dirt, (G.wet || 0) > 0.3, run); }
}
function musicUpdate() {
  const c = AU.ctx; if (!c) return;
  const st = STATIONS[AU.station];
  // the radio dips under the action score
  const want = (st && G.state === 'play' && P.active && P.car && !G.over) ? (SCORE.level ? 0.12 : 0.34) : 0;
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
  let sk = 0, hornG = 0, boostG = 0;
  if (v && !v.dead) {
    // a 5-speed gearbox: the revs climb in each gear and drop when it shifts up
    const r = clamp(Math.abs(v.vf) / v.d.max, 0, 1.3), moto = v.type === 'moto', thr = Math.max(0, v.throttle);
    let g = 0; while (g < 4 && r >= GEARS[g + 1]) g++;
    const E = enOf(v); let rpm = enRevs(v, thr);
    if (!E.el && thr > 0 && Math.abs(v.vf) < 40) rpm = Math.max(rpm, thr * 0.42);
    if (AU.gear !== g) { if (g > AU.gear && thr > 0 && !E.cvt) AU.shiftT = t + 0.11; AU.gear = g; }
    // the double blip on getting in (startupRev)
    let blip = 0;
    if (AU.blip) { const e = t - AU.blip; if (e > 1.4 || e < 0) AU.blip = 0; else { blip = Math.max(Math.exp(-(((e - 0.3) / 0.13) ** 2)), 0.85 * Math.exp(-(((e - 0.85) / 0.13) ** 2))); rpm = Math.max(rpm, blip * (E.die ? 0.45 : 0.75)); } }
    boostG = v.boost ? 0.09 : 0;
    enPlayer(v, Math.max(thr, blip), rpm, t < AU.shiftT, t);   // the voice of this kind of engine (6zzh-tiengpo.js)
    sk = clamp((v.slip - 70) / 320, 0, 0.15) + (v.hb && v.speed > 100 ? 0.05 : 0);
    if (v.hornOn) hornG = 0.08;
    const hf = moto ? [660, 880] : (v.type === 'bus' || v.type === 'van') ? [260, 330] : [392, 494];
    AU.horn.h1.frequency.setTargetAtTime(hf[0], t, 0.01); AU.horn.h2.frequency.setTargetAtTime(hf[1], t, 0.01);
  }
  if (!v || v.dead) { AU.eng.g.gain.setTargetAtTime(0, t, 0.08); AU.pipeP.g.gain.setTargetAtTime(0, t, 0.07); AU.whine.g.gain.setTargetAtTime(0, t, 0.08); }
  // the nearest vehicles are heard where they are, each with its own engine; tuned ones (gangs, sports cars) from much further
  const near = [];
  if (play) for (const u of vehicles) { if (u.driver !== 'ai' || u.dead || u.wreck || u.sleep || enOf(u).g === 0) continue; const d = dist(u.x, u.y, cam.x, cam.y), R = isTuned(u) ? 650 : enOf(u).die ? 340 : 260; if (d < R) near.push([d / R, u, d]); }
  near.sort((a, b) => a[0] - b[0]);
  for (let k = 0; k < AU.pipes.length; k++) {
    const p = AU.pipes[k], e = near[k];
    if (!e) { p.g.gain.setTargetAtTime(0, t, 0.15); continue; }
    const [far, u, d] = e, thr = Math.max(0, u.throttle), q = enRevs(u, thr);
    enPipe(p, enOf(u), q, thr, (0.018 + thr * 0.045 + q * 0.03) * Math.pow(1 - far, 1.6) * (u.tuned ? 1.4 : isTuned(u) ? 0.85 : 0.6), far, t);
    if (p.pan) { const dx = u.x - cam.x, dy = u.y - cam.y, r = R3.right; p.pan.pan.setTargetAtTime(d > 1 ? clamp((dx * r[0] + dy * r[2]) / d, -1, 1) * clamp(d / 140, 0, 1) * 0.85 : 0, t, 0.05); }
  }
  AU.skid.gain.setTargetAtTime(sk, t, 0.05);
  AU.boost.gain.setTargetAtTime(boostG, t, boostG ? 0.04 : 0.15);
  AU.horn.g.gain.setTargetAtTime(hornG, t, 0.01);
  let sd = 1e9;
  if (play) for (const p of vehicles) if (p.siren && (G.stars > 0 || p.csgt || p.role === 'rescue' && p.amb)) { const d = dist(p.x, p.y, P.x, P.y); if (d < sd) sd = d; }
  AU.siren.gain.setTargetAtTime(play ? clamp(1 - sd / 1000, 0, 1) * 0.055 : 0, t, 0.2);
  const inCar = play && P.car && P.car.type !== 'moto';
  AU.rain.g.gain.setTargetAtTime((CV.in ? 0.15 : 1) * (G.rain || 0) * (inCar ? 0.05 : 0.085), t, 0.4);
  AU.rain.lp.frequency.setTargetAtTime(inCar ? 1300 : 7000, t, 0.2);
  const gust = G.gust || 0;
  AU.wind.g.gain.setTargetAtTime(Math.max(0, gust - 0.12) * (inCar ? 0.05 : 0.11), t, 0.5);
  AU.wind.bp.frequency.setTargetAtTime(260 + gust * 420, t, 0.6);
  if (G.thunderT === -1) { G.thunderT = 0; if (G.state === 'play') sfxThunder(); }
  const fdt = clamp(t - (AMB.lastT || t), 0, 0.1); AMB.lastT = t;
  ambienceUpdate(play, inCar, fdt);
  stepsUpdate(play, fdt);
  scoreUpdate();
  musicUpdate();
}

/* ---------------- DOM helpers ---------------- */
const $ = id => document.getElementById(id);
const EL = { bNap: $('bNap'), bBang: $('bBang'), bDo: $('bDo'), hud: $('hud'), touch: $('touch'), money: $('money'), stars: $('stars'), clock: $('clock'), hp: $('hpFill'), vehBar: $('vehBar'), veh: $('vehFill'), nitroBar: $('nitroBar'), nitro: $('nitroFill'), speed: $('speed'), fps: $('fps'), obj: $('obj'), objText: $('objText'), objSub: $('objSub'), toast: $('toast'), hint: $('hint'), big: $('big'), bigT: $('bigT'), bigS: $('bigS'), flash: $('flash'), fade: $('fade'), act: $('bAct'), arm: $('armFill'), armBar: $('armBar'), weap: $('weap'), weapN: $('weapName'), weapA: $('weapAmmo'), fireL: $('fireL'), bWeap: $('bWeap'), passL: $('passL') };
const STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>';
EL.stars.innerHTML = STAR_SVG.repeat(5);
const starEls = Array.from(EL.stars.querySelectorAll('svg'));
const HUDC = {};
function setText(el, key, val) { if (HUDC[key] !== val) { HUDC[key] = val; el.textContent = val; } }
function setHTML(el, key, val) { if (HUDC[key] !== val) { HUDC[key] = val; el.innerHTML = val; } }
function setHidden(el, key, h) { if (HUDC[key] !== h) { HUDC[key] = h; el.hidden = h; } }
const toastQ = []; let toastT = 0, toastCur = '', toastMenu = false, MENU_ON = false;   // toastMenu: the message on the screen was raised in a menu
/* (người dùng yêu cầu: "hạn chế hết những thông báo linh tinh ảnh hưởng trải nghiệm cả trên máy tính và điện thoại") What is not worth a line on
   the screen: things the player sees or has just done, chatter, other people's business. In a menu everything is said, it answers a button. Kept:
   missions, the police after the player, danger, money and places won or lost, and why a key did nothing. At most two wait their turn, and
   one that has waited TOAST_OLD seconds is out of date and dropped. New messages: only if the player has to know. */
const TOAST_OFF = new RegExp('^(?:' + ['Xe xoay vòng', 'Xe lộn', 'Xe bị lật', 'Xe nằm ngửa', 'Rơi cản', 'Đầu xe hỏng', 'Văng khỏi xe máy', 'Cướp xe', 'Khách:', 'Đã tới điểm đánh dấu', 'Đồng đội đã tìm tới',
  'Hộp cứu thương', 'Áo giáp ·', 'Hộp đạn', 'Thêm ', 'Hết (?!giờ|chỗ|rào|băng|khách|xe)', 'Băng .+ (?:gọi thêm người tới|đang giao tranh|nhận ra anh|gọi tiếp viện|đang tháo chạy|đã tới bãi)', 'Anh vừa cướp xe', 'Cảnh sát đột kích', 'Cảnh sát giao thông đang',
  'Trời sáng: zombie', 'Trời tối rồi', 'Có \\d+ zombie', 'Zombie chúa gầm', 'Sang ngày mới', 'Kẻng báo', '📢', '📺', 'Boong', 'Lòng nhẹ', 'Đàn cá', 'Tiền bảo kê', 'Tiền từ', 'Anh cầm lái', 'Xem đoàn xe', 'Đoàn xe đã rời',
  'Trẻ Trâu (?:giữ được|thắng)', 'Tốp đàn em', 'Băng khác gặp anh', 'Lấy xe ở bãi', 'Xe độ của', 'Lính quân đội đã thôi', 'Bác xe ôm:', 'Uống cà phê', 'Tỉnh hẳn', 'Quán kín chỗ'].join('|') + ')');
const TOAST_OLD = 5;
function toast(msg, dur) {
  if (!MENU_ON && TOAST_OFF.test(msg) || msg === toastCur || toastQ.some(t => t.msg === msg)) return; toastQ.push({ msg, dur: Math.min(dur || 2.4, IN.touch ? 3 : 3.5), menu: MENU_ON, at: G.t });
  if (!MENU_ON) while (toastQ.filter(t => !t.menu).length > 2) toastQ.splice(toastQ.findIndex(t => !t.menu), 1);
}
let bigT = 0;
function bigMsg(t, s, cls, dur) { EL.bigT.textContent = t; EL.bigS.textContent = s || ''; EL.bigT.className = cls || ''; EL.big.hidden = false; bigT = Math.min(dur || 2.6, 3.2); }
/* Basic tips (người dùng yêu cầu: "hạn chế các thông báo cơ bản"): each one is shown only the first n times on this device, then never again.
   tipLeft: may it still be shown; tipUse: it was shown (or the player has just done it) once more. */
const TIPS = (() => { try { return JSON.parse(localStorage.getItem('pkn-tips')) || {}; } catch (e) { return {}; } })();
const tipLeft = (k, n = 1) => !((TIPS[k] || 0) >= n);
function tipUse(k) { TIPS[k] = (TIPS[k] || 0) + 1; try { localStorage.setItem('pkn-tips', JSON.stringify(TIPS)); } catch (e) { /* ignore */ } }
function tipToast(k, text, dur, n) { if (tipLeft(k, n)) { tipUse(k); toast(text, dur); } }
let hintFlashT = 0, hintFlashMsg = '';
function hintFlash(msg) { hintFlashMsg = msg; hintFlashT = 0.6; }
let flashT = 0;
function flashRed() { flashT = 0.35; }
// being hurt: where it came from (red arcs on the screen edge), blood drops on the "lens", a heartbeat
// when health is low. Drawn on the 2D overlay by drawHurt (3d-view.js)
const HURT = { dirs: [], splats: [], beatT: 0 };
function hurtFx(d, from) {
  if (from !== undefined) { HURT.dirs.push({ a: from, t: G.t, k: clamp(d / 14, 0.45, 1) }); if (HURT.dirs.length > 6) HURT.dirs.shift(); }
  const n = d > 12 ? 2 : 1;
  for (let k = 0; k < n; k++) {
    const side = Math.random() < 0.5 ? 0 : 1, ex = Math.random();
    HURT.splats.push({ x: side ? rr(0.02, 0.98) : (Math.random() < 0.5 ? rr(0, 0.18) : rr(0.82, 1)), y: side ? (Math.random() < 0.5 ? rr(0, 0.2) : rr(0.75, 1)) : rr(0.05, 0.95), r: rr(0.05, 0.11) * (0.7 + ex * 0.6), t: G.t, seed: Math.random() * 1000 });
  }
  if (HURT.splats.length > 10) HURT.splats.splice(0, HURT.splats.length - 10);
  camShake(Math.min(4, 1 + d * 0.12));
}
function hurtUpdate(dt) {
  // heartbeat under 30 % health (faster the lower it gets)
  const low = P.active && !G.over && P.hp < PLAYER_HP * 0.3;
  const t = G.t; HURT.dirs = HURT.dirs.filter(d => t - d.t < 1.5 && t >= d.t); HURT.splats = HURT.splats.filter(s => t - s.t < 2.5 && t >= s.t);
  if (low) { HURT.beatT -= dt; if (HURT.beatT <= 0) { HURT.beatT = 0.55 + (P.hp / PLAYER_HP) * 1.6; sfxHeart(false); } } else HURT.beatT = 0;
}
function audioMuffle(on) { if (AU.ctx && AU.muffle) AU.muffle.frequency.setTargetAtTime(on ? 520 : 20000, AU.ctx.currentTime, on ? 0.25 : 0.4); }
function fadeFlash() { EL.fade.classList.add('on'); setTimeout(() => EL.fade.classList.remove('on'), 260); }
function computeHint() {
  if (!P.active || G.over) return ['', false];
  if (hintFlashT > 0) return [hintFlashMsg, false];
  const lh = leoHint(); if (lh) return lh; if (LEO.on) return ['', false];   // 6zzv-leotreo.js
  if (G.bustT > 0.4) return ['CẢNH SÁT ÁP SÁT · CHẠY NGAY!', true];
  if (P.car && P.car.dead && !P.car.wreck && P.car.type !== 'moto') return ['XE SẮP NỔ · XUỐNG XE NGAY!', true];
  if (P.car && P.car.upside) return [(IN.touch ? 'CHẠM XE' : 'NHẤN F') + ' ĐỂ CHUI RA · XE LẬT NGỬA SẮP CHÁY!', true];
  if (G.stars >= 2 && !P.car && cops.some(o => o.state === 'shoot')) return ['CẢNH SÁT NỔ SÚNG · NẤP HOẶC BẮN TRẢ!', true];
  if (ZG.on && !P.car && gunAmmo() === 0 && zombieHelpTarget()) return ['HẾT ĐẠN · THEO MŨI TÊN ĐI NHẶT SÚNG', true];
  const hqH = hqNear();
  if (hqH) return [(IN.touch ? 'CHẠM ĐỘI: ' : 'NHẤN G: ') + (hqMember(hqH) ? (hqH.tt ? 'VÀO LÁN BĂNG ' : 'VÀO TRỤ SỞ BĂNG ') : 'GIA NHẬP BĂNG ') + hqH.def.name.toUpperCase(), false];
  const sbz = storyBaseNear(); if (sbz && !hqH) return [(IN.touch ? 'CHẠM ĐỘI: ' : 'NHẤN G: ') + 'VÀO GARA CĂN CỨ (sơn, sửa, độ, cất xe)', false];
  const bz = bizNear(); if (bz) return [(IN.touch ? 'CHẠM ĐỘI: ' : 'NHẤN G: ') + (bz.own ? 'VÀO ' : 'XEM ') + bz.name + (bz.own && bz.cash >= 1 ? ' · KÉT ' + fmtMoney(bz.cash) : ''), false];
  const shp = shopNear(); if (shp) return [(IN.touch ? 'CHẠM ĐỘI: ' : 'NHẤN G: ') + 'VÀO ' + shp.name + (G.stars > 0 ? ' (đang bị truy nã: không bán)' : ''), false];
  const clh = clHint(); if (clh) return [clh, false];   // 6zk-hangout.js
  const txh = taxiHint(); if (txh) return [txh, false];
  if (P.pass && P.car) return [PASS.stop ? 'ĐÀN EM ĐANG TẤP XE VÀO…' : (!G.waypoint && !G.stars ? (IN.touch ? 'CHẠM BẢN ĐỒ NHỎ ĐỂ CHỌN ĐIỂM ĐẾN · ĐÀN EM SẼ LÁI TỚI' : 'NHẤN M CHỌN ĐIỂM ĐẾN · ĐÀN EM SẼ LÁI TỚI · 2 TỰ LÁI') : (IN.touch ? 'ĐÀN EM ĐANG LÁI · TỰ LÁI ĐỂ CẦM LÁI · XE ĐỂ XUỐNG' : 'ĐÀN EM ĐANG LÁI · 2 TỰ LÁI · F XUỐNG XE')), false];
  if (P.jack) return [P.jack.moto ? 'ĐẨY NGƯỜI LÁI XUỐNG...' : 'LÔI TÀI XẾ RA KHỎI XE...', false];
  if (!P.car && P.downT <= 0) {
    const v = nearestEnterable();
    if (v && (v.driver === 'ai' || v.boat || tipLeft('car', 5))) return [(IN.touch ? 'CHẠM NÚT XE ĐỂ ' : 'NHẤN F ĐỂ ') + (v.driver === 'ai' ? 'CƯỚP XE' : v.boat ? 'LÊN THUYỀN' : 'LÊN XE') + (!v.driver && mates.length && canPass(v) ? (v.type === 'moto' ? (IN.touch ? ' · GHẾ PHỤ: NGỒI SAU, ĐÀN EM LÁI' : ' · T: NGỒI SAU, ĐÀN EM LÁI') : IN.touch ? ' · GHẾ PHỤ: ĐÀN EM LÁI' : ' · T: GHẾ PHỤ, ĐÀN EM LÁI') : ''), false];
    const down = mates.find(m => m.state === 'down' && dist(m.x, m.y, P.x, P.y) < 120);
    if (down) return [dist(down.x, down.y, P.x, P.y) < 40 ? 'ĐANG ĐỠ ' + down.name.toUpperCase() + ' DẬY…' : 'ĐỨNG SÁT ĐỂ ĐỠ ' + down.name.toUpperCase() + ' DẬY', true];
    const rc = Math.hypot(P.vx, P.vy) < 24 && mates.length < MATE_MAX ? recruitCandidate() : null;
    if (rc) return [(IN.touch ? 'CHẠM ĐỘI ĐỂ ' : 'NHẤN G ĐỂ ') + (rc.ally ? 'GỌI LÍNH ĐI CÙNG' : 'RỦ LÀM ĐỒNG ĐỘI'), false];
    if (tipLeft('kho', 3) && nearestArmory(P.x, P.y, 90)) return ['KHO VŨ KHÍ · BƯỚC VÀO ĐỂ NẠP ĐẠN, ĐỒNG ĐỘI TỰ LẤY SÚNG Ở ĐÂY', false];
  }
  return ['', false];
}
function hudUpdate(dt) {
  hurtUpdate(dt);
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) { EL.toast.hidden = true; toastCur = ''; } }
  else if (toastQ.length) { for (let i = toastQ.length - 1; i >= 0; i--) if (!toastQ[i].menu && G.t - toastQ[i].at > TOAST_OLD) toastQ.splice(i, 1); const k = MENU_ON ? toastQ.findIndex(t => t.menu) : 0; if (toastQ[k]) { const t = toastQ.splice(k, 1)[0]; EL.toast.textContent = t.msg; EL.toast.hidden = false; toastT = t.dur; toastCur = t.msg; toastMenu = !!t.menu; } }   // in a menu: only what the menu says
  if (bigT > 0) { bigT -= dt; if (bigT <= 0) EL.big.hidden = true; }
  if (hintFlashT > 0) hintFlashT -= dt;
  if (flashT > 0) { flashT -= dt; EL.flash.style.opacity = flashT > 0 ? '1' : '0'; }
  else if (P.active && P.hp < PLAYER_HP * 0.3 && !G.over) EL.flash.style.opacity = String(0.35 + Math.sin(G.t * 5) * 0.15);
  else if (EL.flash.style.opacity !== '0') EL.flash.style.opacity = '0';
  if (G.state === 'title') return;
  if (G.dispMoney !== G.money) { G.dispMoney += (G.money - G.dispMoney) * Math.min(1, dt * 7); if (Math.abs(G.money - G.dispMoney) < 600) G.dispMoney = G.money; }
  const zm = ZG.on;
  if (BEN_DEMO) {
    const touring = !!(P.car && P.car.benSedan && !P.car.dead);
    if (HUDC.touring !== touring) {
      EL.hud.classList.toggle('quay', touring); HUDC.touring=touring; sizeMini();
    }
    EL.hud.classList.toggle('quiet',touring && !G.stars && !G.mission);
  }
  if (HUDC.zm !== zm) { HUDC.zm = zm; EL.hud.classList.toggle('zm', zm); }
  setText(EL.money, 'money', fmtMoney(Math.round(G.dispMoney / 1000) * 1000));
  if (HUDC.stars !== G.stars) { HUDC.stars = G.stars; starEls.forEach((s, i) => s.classList.toggle('on', i < G.stars)); EL.stars.setAttribute('aria-label', 'Mức truy nã ' + G.stars + ' trên 5'); }
  const search = G.stars > 0 && G.seenT > 1.2; if (HUDC.search !== search) { HUDC.search = search; EL.stars.classList.toggle('search', search); }
  const alt = G.stars > 0 && Math.floor(G.t * 4) % 2 === 0; if (HUDC.alt !== alt) { HUDC.alt = alt; EL.stars.classList.toggle('alt', alt); }
  const hp = (clamp(P.hp, 0, PLAYER_HP) / PLAYER_HP).toFixed(2); if (HUDC.hp !== hp) { HUDC.hp = hp; EL.hp.style.transform = 'scaleX(' + hp + ')'; EL.hp.style.background = P.hp < PLAYER_HP * 0.3 ? '#ff3b52' : ''; }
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
  setText(EL.clock, 'clock', clock + ' · ' + season().name + ' ' + tempNow() + '°C');
  xpTick(); if (G.state === 'play') { dlyTick(dt); htTick(dt); } const m = G.mission; mprogTick();   // the progress bar of the mission (6zr-tiendo.js)
  if (zm) {
    setHidden(EL.obj, 'obj', false);
    if (ZG.breakT > 0) { setHTML(EL.objText, 'objT', 'Đêm Zombie · đợt <b>' + (ZG.wave + 1) + zevGoal() + '</b> sắp tới'); setText(EL.objSub, 'objS', 'CÒN ' + Math.ceil(ZG.breakT) + ' GIÂY · NHẶT ĐẠN, HỒI MÁU'); }
    else { setHTML(EL.objText, 'objT', 'Đợt <b>' + ZG.wave + zevGoal() + '</b> · còn <b>' + ((ZG.alive || 0) + ZG.toSpawn) + '</b> zombie'); setText(EL.objSub, 'objS', 'ĐÃ HẠ ' + ZG.kills + (ZG.turned ? ' · ' + ZG.turned + ' NGƯỜI BỊ BIẾN' : '')); }
  } else if (m) { setHidden(EL.obj, 'obj', false); setHTML(EL.objText, 'objT', m.obj); setText(EL.objSub, 'objS', m.sub || ''); }
  else if (hordeObjective()) { const [o, s2] = hordeObjective(); setHidden(EL.obj, 'obj', false); setHTML(EL.objText, 'objT', o); setText(EL.objSub, 'objS', s2); }
  else if (blastObjective()) { const [o, s2] = blastObjective(); setHidden(EL.obj, 'obj', false); setHTML(EL.objText, 'objT', o); setText(EL.objSub, 'objS', s2); }
  else if (tcObjective()) { const [o, s2] = tcObjective(); setHidden(EL.obj, 'obj', false); setHTML(EL.objText, 'objT', o); setText(EL.objSub, 'objS', s2); }
  else if (dpObjective()) { const [o, s2] = dpObjective(); setHidden(EL.obj, 'obj', false); setHTML(EL.objText, 'objT', o); setText(EL.objSub, 'objS', s2); }
  else if (ddObjective()) { const [o, s2] = ddObjective(); setHidden(EL.obj, 'obj', false); setHTML(EL.objText, 'objT', o); setText(EL.objSub, 'objS', s2); }
  else if (turfObjective()) { const [o, s2] = turfObjective(); setHidden(EL.obj, 'obj', false); setHTML(EL.objText, 'objT', o); setText(EL.objSub, 'objS', s2); }
  else if (ownRaidObjective()) { const [o, s2] = ownRaidObjective(); setHidden(EL.obj, 'obj', false); setHTML(EL.objText, 'objT', o); setText(EL.objSub, 'objS', s2); }
  else if (bizObjective()) { const [o, s2] = bizObjective(); setHidden(EL.obj, 'obj', false); setHTML(EL.objText, 'objT', o); setText(EL.objSub, 'objS', s2); }
  else if (capObjective()) { const [o, s2] = capObjective(); setHidden(EL.obj, 'obj', false); setHTML(EL.objText, 'objT', o); setText(EL.objSub, 'objS', s2); }
  else if (phoneObjective()) { const [o, s2] = phoneObjective(); setHidden(EL.obj, 'obj', false); setHTML(EL.objText, 'objT', o); setText(EL.objSub, 'objS', s2); }
  else if (BRAWL.on) { const [o, s2] = brawlObjective(); setHidden(EL.obj, 'obj', false); setHTML(EL.objText, 'objT', o); setText(EL.objSub, 'objS', s2); }
  else if (G.waypoint) { setHidden(EL.obj, 'obj', false); setHTML(EL.objText, 'objT', G.waypoint.t ? '<b>' + G.waypoint.t + '</b>' : 'Đi tới <b>điểm đánh dấu</b>'); setText(EL.objSub, 'objS', Math.round(dist(P.x, P.y, G.waypoint.x, G.waypoint.y) * 0.1) + ' M'); }
  else setHidden(EL.obj, 'obj', true);
  gonTick(dt);   // the mission boxes fold up after a few seconds (6zr-tiendo.js)
  const [h, warn] = computeHint();
  setText(EL.hint, 'hint', h); setHidden(EL.hint, 'hintH', !h);
  if (HUDC.warn !== warn) { HUDC.warn = warn; EL.hint.classList.toggle('warn', warn); }
  netHud();
  const wv = P.active && !P.car && !G.over; setHidden(EL.weap, 'wv', !wv);
  if (wv) {
    const w = WEAP[P.weapon]; setText(EL.weapN, 'wn', w.short); setText(EL.weapA, 'wa', w.melee ? '' : sungAmmoText(P.weapon));
    const low = !w.melee && sungLow(P.weapon, w); if (HUDC.wlow !== low) { HUDC.wlow = low; EL.weap.classList.toggle('low', low); }
  }
  { const w = WEAP[P.weapon]; setText(EL.fireL, 'fl', w.melee ? w.verb || 'ĐẤM' : 'BẮN'); }
  setHidden(EL.bBang, 'bbang', !(CHE.bang > 0 && P.hp < PLAYER_HP * 0.65)); setHidden(EL.bWeap, 'bw', !hasWeapons()); setHidden(EL.bNap, 'bnap', !(P.weapon === 'phep' || isGun(P.weapon) && SUNG_K[P.weapon].mag && P.ammo[P.weapon] > 0));
  setHidden(EL.bDo, 'bdo', !WEAP[P.weapon].melee);
  const foot = !P.car; if (HUDC.foot !== foot) { HUDC.foot = foot; EL.touch.classList.toggle('foot', foot); }
  const cf = !foot && canCarAttack(); if (HUDC.cf !== cf) { HUDC.cf = cf; EL.touch.classList.toggle('carfire', cf); }
  const tm = !foot && mates.length > 0; if (HUDC.tm !== tm) { HUDC.tm = tm; EL.touch.classList.toggle('team', tm); }
  // riding as a passenger: no pedals or steering pad; the GHẾ PHỤ / NHỜ LÁI / TỰ LÁI button when it can be used
  const rd = !!P.pass; if (HUDC.rd !== rd) { HUDC.rd = rd; EL.touch.classList.toggle('ride', rd); const b = $('bLamp').lastChild; b.textContent = rd ? 'ĐỔI GHẾ' : 'ĐÈN'; }
  if (IN.touch) {
    const cvOn = !!P.cover; if (HUDC.cv !== cvOn) { HUDC.cv = cvOn; $('bCover').classList.toggle('on', cvOn); }
    const po = mates.length > 0 && passOk(); if (HUDC.po !== po) { HUDC.po = po; EL.touch.classList.toggle('passok', po); }
    if (po) setText(EL.passL, 'pl', P.pass ? 'TỰ LÁI' : P.car ? 'NHỜ LÁI' : 'GHẾ PHỤ');
  }
  const pulse = !P.car && !!h && h.indexOf('XE') >= 0 && h.indexOf('CẢNH') < 0; if (HUDC.pulse !== pulse) { HUDC.pulse = pulse; EL.act.classList.toggle('pulse', pulse); }
}

/* ---------------- input ---------------- */
// mouse: down = shooting, aim = right button held, drag = button held without a locked pointer
// (moving turns the camera), pend = left button just pressed, not yet known to be a click or a drag
const IN = { keys: new Set(), codes: new Set(), joy: { on: false, id: null, ox: 0, oy: 0, x: 0, y: 0 }, look: { id: null, x: 0, y: 0 }, brake: false, horn: false, nitro: false, gas: false, rev: false, steerL: false, steerR: false, touch: false, fire: false, mouse: { x: 0, y: 0, t: 0, down: false, aim: false, drag: false, pend: false, tap: false, tapT: 0, lx: 0, ly: 0, sx: 0, sy: 0 } };
// LOCK_OK turns off only when locking fails again and again on a direct click (a page that
// cannot lock the mouse at all); a refused re-lock after closing a menu just waits for the next click
let LOCK_OK = true, LOCK_INTENT = false, LOCK_FAILS = 0, PAUSE_AT = 0;
const SENS = 0.0024;
// A press and release can both arrive between two frames on a busy phone.
// Consume the edge once, and discard it if the player switched weapons.
let fistTapAt = -Infinity;
function rememberPunch() {
  if (G.state === 'play' && !P.car && P.weapon === 'fist') fistTapAt = performance.now();
}
function releaseInputs() { fistTapAt = -Infinity; IN.keys.clear(); IN.codes.clear(); IN.brake = IN.horn = IN.flash = IN.fire = IN.guard = IN.nitro = IN.jump = false; IN.mouse.down = IN.mouse.aim = IN.mouse.drag = IN.mouse.pend = IN.mouse.tap = false; IN.look.id = null; if (document.pointerLockElement) { LOCK_INTENT = false; try { document.exitPointerLock(); } catch (e) { /* ignore */ } } }
function readControls() {
  const k = IN.keys, M = IN.mouse, now = performance.now();
  // left button held still: it was not a drag after all, so keep shooting
  if (M.pend && now - M.t > 220) { M.pend = false; M.down = true; }
  const tappedFist = now - fistTapAt < 250 && !P.car && P.weapon === 'fist';
  fistTapAt = -Infinity;
  const tap = tappedFist || (M.tap && now - M.tapT < 600); M.tap = false;
  const up = k.has('w') || k.has('arrowup'), dn = k.has('s') || k.has('arrowdown'), lf = k.has('a') || k.has('arrowleft'), rt = k.has('d') || k.has('arrowright');
  // on-foot keys (the player's own layout; one key per job, the user chose V, Esc, F, Space, Left Shift
  // over the old second keys C, P, Enter/E, X, Left Alt): Space jump, Left Shift run, Ctrl crouch
  // (a toggle, see keydown), mouse left or Num0 fire, right mouse or Num Del aim, Num + handbrake,
  // Num8/5 lean forward/back, Num4/6 lean (turn the gun while aiming), Q/Num1 and E/Num3 look aside
  const C = IN.codes;
  const c = { thr: (up ? 1 : 0) - (dn ? 1 : 0), steer: (rt ? 1 : 0) - (lf ? 1 : 0), mx: (rt ? 1 : 0) - (lf ? 1 : 0), my: (dn ? 1 : 0) - (up ? 1 : 0), hb: k.has(' ') || C.has('NumpadAdd') || IN.brake, horn: !!P.car && !P.pass && k.has('b') || IN.horn, flash: !!P.car && (k.has('q') || IN.flash), sprint: C.has('ShiftLeft'), boost: C.has('ShiftLeft') || IN.nitro, fire: M.down || IN.fire || tap || C.has('Numpad0'), jump: (k.has(' ') && !P.car) || IN.jump, joy: false, jx: 0, jy: 0, mag: 0,
    lookL: !P.car && (k.has('q') || C.has('Numpad1')), lookR: !P.car && (k.has('e') || C.has('Numpad3')), leanF: C.has('Numpad8'), leanB: C.has('Numpad5'), leanL: C.has('Numpad4'), leanR: C.has('Numpad6') };
  // touch driving: GA / PHANH pedals and the TRÁI / PHẢI pad (eased in playerUpdate like the keys)
  if (IN.gas || IN.rev) c.thr = clamp(c.thr + (IN.gas ? 1 : 0) - (IN.rev ? 1 : 0), -1, 1);
  if (IN.steerL || IN.steerR) { c.steer = clamp(c.steer + (IN.steerR ? 1 : 0) - (IN.steerL ? 1 : 0), -1, 1); c.tsteer = true; }
  if (IN.joy.on) { const dx = IN.joy.x - IN.joy.ox, dy = IN.joy.y - IN.joy.oy; c.joy = true; c.jr = joyR(); c.jx = c.sjx = dx; c.jy = c.sjy = dy; c.mag = Math.min(1, Math.hypot(dx, dy) / c.jr); }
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
  // Esc in full screen: once closes the map / menu, twice quickly leaves full screen (fsEscKey)
  if (e.key === 'Escape' && !e.repeat && fsEscKey(e)) { e.preventDefault(); return; }
  const k = e.key.toLowerCase(), code = e.code || '';
  if ((['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab', 'alt'].includes(k) || code.startsWith('Numpad')) && G.state === 'play') e.preventDefault();
  // numpad keys work by position (Num8 is not "8" nor the up arrow, whatever Num Lock says)
  if (G.state === 'map' && !e.repeat && (code === 'NumpadAdd' || code === 'NumpadSubtract')) { zoomMap(code === 'NumpadAdd' ? 1.5 : 1 / 1.5); return; }
  if (code.startsWith('Numpad') && code !== 'NumpadEnter') { IN.codes.add(code); return; }
  IN.codes.add(code);
  if (CUT.on && G.state === 'play') { if (!e.repeat && (k === ' ' || k === 'enter' || k === 'escape')) { e.preventDefault(); cutEnd(); } return; }   // a film scene: skip it
  if (!e.repeat) {
    if (G.state === 'play' && !G.over) {
      if (k === 'f') tryAction();
      else if (k === 'control') toggleCrouch();
      else if (k === 'tab') vkKeyDown();   // held: the bag (6zzo-vukhi.js)
      else if (k === 'm') openMap();
      else if (k === 'escape') openPause();
      else if (k === 'u') phQuick();   // the phone (6zz2-dienthoai.js)
      else if (k === 'n') dlyQuick();   // the tasks of the day (6zt-hangngay.js)
      else if (k === 'h') htQuick();   // the journey (6zzy-hanhtrinh.js)
      else if (k === 'p') skQuick();   // levels and skills (6zs-capdo.js)
      else if (k === 'r') cycleRadio();
      else if (k === 'i') cheOpen();   // crafting (6zzw-chedo.js)
      else if (k === 'x' && !P.car) cheHeal();
      else if (k === 'y') sungKey();   // reload (6zzq-dasung.js)
      else if (k === '2' && (P.car || P.pass)) passKey();   // in a car: move over, a teammate drives (6m-doors.js)
      else if (k >= '1' && k <= '5') netEmote(+k - 1);
      else if (k === 'j') joinOnlineRace();
      else if (k === 'g') teamAction();
      else if (k === 'b') placeBarricade();
      else if (k === 'k') { if (BRAWL.on && !BRAWL.called) callTroops(); else if (BRAWL.on) toast('Quân đội và công an đã được gọi', 2); }
      else if (k === 'l') gangPhone();   // the big war: its reinforcements; otherwise phone the gang (6u-phone.js)
      else if (k === 't') passKey();
      else if (k === 'o') { setPops(!POPS.on); toast(POPS.on ? 'Pô nổ: BẬT' : 'Pô nổ: TẮT', 1.6); }
      else if (k === 'v') cycleCamera();
      else if (k === 'e' && P.car) lampCycle();
      else if (k === 'c' && P.pass) seatNext();   // another seat (3z2-xethat.js)
      else if ((k === 'z' || k === 'c' || k === 'x') && P.car) lampSignal(k === 'z' ? -1 : k === 'c' ? 1 : 2);
    } else if (G.state === 'map' && (k === 'm' || k === 'escape')) closeMap();
    else if (G.state === 'map' && (k === '+' || k === '=')) zoomMap(1.5);
    else if (G.state === 'map' && (k === '-' || k === '_')) zoomMap(1 / 1.5);
    // the Esc that freed the mouse also opened the menu: that same key press must not close it again
    else if (G.state === 'pause' && k === 'escape' && !$('evScreen').hidden) closeEvents();
    else if (G.state === 'pause' && (k === 'escape' || k === 'u') && !$('phScreen').hidden) closePhone();
    else if (G.state === 'pause' && (k === 'escape' || k === 'n') && !$('dlyScreen').hidden) closeDaily();
    else if (G.state === 'pause' && (k === 'escape' || k === 'h') && !$('htScreen').hidden) closeHt();
    else if (G.state === 'pause' && (k === 'escape' || k === 'p') && !$('skScreen').hidden) closeSkills();
    else if (G.state === 'pause' && k === 'escape' && !$('ownScreen').hidden) closeOwn();
    else if (G.state === 'pause' && k === 'escape' && !$('storyScreen').hidden) closeStory();
    else if (G.state === 'pause' && k === 'escape' && performance.now() - PAUSE_AT > 500) closePause();
    else if (G.state === 'dialog') { if (k === 'f') acceptDialog(); else if (k === 'escape') declineDialog(); }
    else if (G.state === 'garage' && k === 'escape') closeGarage();
    else if (G.state === 'hq' && (k === 'escape' || k === 'g')) closeHQ();
    else if (G.state === 'shop' && (k === 'escape' || k === 'g' || (k === 'i' && CHE.open))) closeShop();
    else if (G.state === 'biz' && (k === 'escape' || k === 'g')) closeBiz();
    else if (k === 'escape' && !$('xfScreen').hidden) closeXfer();
    else if (k === 'escape' && !$('saveScreen').hidden) closeSaves();
    else if (k === 'escape' && !$('info').hidden) closeInfo();
  }
  IN.keys.add(k);
});
window.addEventListener('keyup', e => { if (e.key === 'Tab') vkKeyUp(); IN.keys.delete(e.key.toLowerCase()); IN.codes.delete(e.code || ''); });
window.addEventListener('blur', () => releaseInputs());
// mouse: click the street to steer the camera with the mouse (pointer lock); without a lock, drag to look
function lockFailed(byClick) { LOCK_INTENT = false; if (byClick && ++LOCK_FAILS >= 3) LOCK_OK = false; }
function lockMouse(byClick) {
  if (!LOCK_OK || IN.touch || CAM.locked || !cv.requestPointerLock) return;
  LOCK_INTENT = true;
  try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => lockFailed(byClick)); } catch (err) { lockFailed(byClick); }
}
cv.addEventListener('mousedown', e => {
  if (IN.touch || G.state !== 'play') return;
  e.preventDefault();
  const M = IN.mouse;
  M.lx = M.sx = e.clientX; M.ly = M.sy = e.clientY; M.t = performance.now();
  // the click that takes the mouse for looking around does not shoot
  if (!CAM.locked && LOCK_OK && cv.requestPointerLock) { lockMouse(true); if (e.button === 2) M.aim = true; return; }
  if (e.button === 2) M.aim = true;   // the gun aims at the cursor: holding it up never drags the view
  else if (e.button === 0) {
    if (CAM.locked || M.aim) { M.down = true; rememberPunch(); }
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
  M.x = e.clientX; M.y = e.clientY; M.seen = true;
  if (G.state !== 'play' || IN.touch) return;
  if (CAM.locked || vkZoomed()) camLook(e.movementX * SENS, e.movementY * SENS * 0.8);
  else if (M.drag) {
    if (M.pend) { if (Math.hypot(e.clientX - M.sx, e.clientY - M.sy) <= 6) return; M.pend = false; }
    camLook((e.clientX - M.lx) * 0.006, (e.clientY - M.ly) * 0.005); M.lx = e.clientX; M.ly = e.clientY;
  }
});
document.addEventListener('pointerlockchange', () => {
  const was = CAM.locked; CAM.locked = document.pointerLockElement === cv; if (CAM.locked) { CAM.wantLock = true; LOCK_FAILS = 0; }
  if (!CAM.locked) { IN.mouse.down = IN.mouse.aim = IN.mouse.pend = false; if (was && LOCK_INTENT && G.state === 'play') { openPause(); PAUSE_AT = performance.now(); } }
});
document.addEventListener('pointerlockerror', () => { LOCK_INTENT = false; });
let wheelT = 0;
cv.addEventListener('wheel', e => { if (G.state !== 'play') return; e.preventDefault(); const t = performance.now(), d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX; if (t - wheelT < 160 || Math.abs(d) < 4) return; wheelT = t; cycleWeapon(d > 0 ? 1 : -1); }, { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());
const joyzone = $('joyzone'), joy = $('joy'), knob = $('knob');
// stick radius in CSS px: grows with the phone (about 66 on a 6.9-inch phone held sideways), so the
// thumb has room for fine steering; the ring is drawn to match
function joyR() { return clamp(Math.min(VW, VH) * 0.15, 48, 74); }
function sizeJoy() { const d = Math.round(joyR() * 2 + 18); joy.style.width = joy.style.height = d + 'px'; joy.style.margin = (-d / 2) + 'px 0 0 ' + (-d / 2) + 'px'; }
joyzone.addEventListener('pointerdown', e => {
  if (IN.joy.on) return;
  e.preventDefault(); setTouchMode(); sizeJoy();
  const r = joyzone.getBoundingClientRect();
  IN.joy.on = true; IN.joy.id = e.pointerId; IN.joy.ox = IN.joy.x = e.clientX; IN.joy.oy = IN.joy.y = e.clientY; IN.joy.zl = r.left; IN.joy.zt = r.top;
  try { joyzone.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  joy.style.left = (e.clientX - r.left) + 'px'; joy.style.top = (e.clientY - r.top) + 'px'; joy.classList.add('on');
});
joyzone.addEventListener('pointermove', e => {
  if (!IN.joy.on || e.pointerId !== IN.joy.id) return;
  IN.joy.x = e.clientX; IN.joy.y = e.clientY;
  const R = joyR();
  let dx = IN.joy.x - IN.joy.ox, dy = IN.joy.y - IN.joy.oy; const l = Math.hypot(dx, dy);
  // the stick follows a thumb that slides past its edge, so coming back to centre is always a short move
  if (l > R * 1.3) { const m = R * 1.3 / l; IN.joy.ox = IN.joy.x - dx * m; IN.joy.oy = IN.joy.y - dy * m; dx *= m; dy *= m; joy.style.left = (IN.joy.ox - IN.joy.zl) + 'px'; joy.style.top = (IN.joy.oy - IN.joy.zt) + 'px'; }
  const l2 = Math.hypot(dx, dy);
  if (l2 > R) { dx = dx / l2 * R; dy = dy / l2 * R; }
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
holdBtn($('bGas'), () => { IN.gas = true; }, () => { IN.gas = false; });
holdBtn($('bRev'), () => { IN.rev = true; }, () => { IN.rev = false; });
// steering pad: the side under the thumb steers; sliding across switches side without lifting
const steerPad = $('steer'), sL = $('sLeft'), sR = $('sRight'), ST = { id: null };
function steerAt(x) {
  const r = steerPad.getBoundingClientRect(), right = x > r.left + r.width / 2;
  IN.steerR = right; IN.steerL = !right; sL.classList.toggle('down', !right); sR.classList.toggle('down', right);
}
function steerEnd(e) { if (e.pointerId !== ST.id) return; ST.id = null; IN.steerL = IN.steerR = false; sL.classList.remove('down'); sR.classList.remove('down'); }
steerPad.addEventListener('pointerdown', e => { if (ST.id !== null) return; e.preventDefault(); setTouchMode(); ST.id = e.pointerId; try { steerPad.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } steerAt(e.clientX); });
steerPad.addEventListener('pointermove', e => { if (e.pointerId === ST.id) steerAt(e.clientX); });
steerPad.addEventListener('pointerup', steerEnd); steerPad.addEventListener('pointercancel', steerEnd); steerPad.addEventListener('lostpointercapture', steerEnd);
steerPad.addEventListener('contextmenu', e => e.preventDefault());
holdBtn($('bNitro'), () => { IN.nitro = true; }, () => { IN.nitro = false; });
holdBtn($('bHorn'), () => { IN.horn = true; }, () => { IN.horn = false; });
holdBtn($('bFlash'), () => { IN.flash = true; }, () => { IN.flash = false; });
holdBtn($('bLamp'), () => { if (P.pass) seatNext(); else lampCycle(); });
holdBtn($('bAct'), () => { if (G.state === 'play' && !G.over) tryAction(); });
holdBtn($('bRadio'), () => { cycleRadio(); });
holdBtn($('bTalk'), () => { const m = $('emoteMenu'); showEmoteMenu(m.hidden); });
holdBtn($('bFire'), () => { IN.fire = true; rememberPunch(); }, () => { IN.fire = false; });
$('camBtn').addEventListener('click', () => { cycleCamera(); });
/* ---------------- full screen ---------------- */
// the browser full-screen mode (hides the address bar and the system bars); on phones it also tries to
// lock the screen sideways. Some browsers (Safari on iPhone) and some embedded pages do not allow it.
const FS = { warned: false, kl: false, self: false, escT: -1e9, lostT: -1e9, back: false };
/* Esc and full screen (the player asked: one Esc only closes the map or the menu, two leave full screen).
   - Where the browser lets the page keep the Esc key (Keyboard Lock: Chrome/Edge with the game as the
     whole page), full screen stays on: one press is handled as usual, a second press within FS_ESC2
     seconds calls fsExit (holding Esc also leaves, that is the browser's own way out).
   - Elsewhere (inside the claude.ai frame, Firefox, Safari) the browser itself leaves full screen on
     the first Esc and nothing can stop it. Then the press still does its usual job (closes the map /
     menu: fsLost replays it if the page never got the key), and full screen comes back by itself on the
     next click or key (FS.back). A second Esc within FS_ESC2 seconds means "really leave": no return. */
const FS_ESC2 = 0.8;
function fsEscKey(e) {
  const now = performance.now() / 1000;
  if (e.fsReplay) return false;
  if (fsEl() && FS.kl) {
    // full screen kept: the second quick press leaves it
    if (now - FS.escT < FS_ESC2) { FS.escT = -1e9; fsExit(); toast('Đã thoát toàn màn hình', 1.8); return true; }
    FS.escT = now; return false;
  }
  // full screen just lost to the first Esc: this is the second press, stay out and swallow it
  if (!fsEl() && FS.back && now - FS.lostT > 0.15 && now - FS.lostT < FS_ESC2 + 0.15) {
    FS.back = false; FS.lostT = -1e9; toast('Đã thoát toàn màn hình', 1.8); return true;
  }
  FS.escT = now; return false;
}
// the browser left full screen without the game asking (the Esc key): run the Esc the page may not
// have received, and come back on the next click or key
function fsLost() {
  const now = performance.now() / 1000;
  FS.lostT = now;
  if (IN.touch || G.state === 'title') return;
  FS.back = true;
  setTimeout(() => { if (FS.escT < now - 0.3 && !fsEl()) { const ev = new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape' }); ev.fsReplay = true; FS.escT = performance.now() / 1000; window.dispatchEvent(ev); } }, 150);
}
function fsComeBack(e) {
  if (!FS.back || fsEl() || IN.touch) return;
  if (e.type === 'keydown' && (e.key === 'Escape' || e.repeat)) return;
  const t = e.target; if (t && (t.id === 'pFull' || t.id === 'fsBtn')) { FS.back = false; return; }
  FS.back = false; fsEnter(true);
}
for (const ev of ['mousedown', 'keydown']) window.addEventListener(ev, fsComeBack, true);
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
const fsOk = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
function fsLabel() { const on = !!fsEl(); $('pFull').textContent = 'TOÀN MÀN HÌNH: ' + (on ? 'BẬT' : 'TẮT'); $('fsBtn').setAttribute('aria-pressed', on ? 'true' : 'false'); }
const isIPhone = /iPhone|iPod/.test(navigator.userAgent);   // Safari there lets only films fill the screen, never a page
// opened in Safari at an address of its own: the first line of the title tells the one way to a full screen (inside claude.ai it would not help)
if (isIPhone && window.top === window && !navigator.standalone) document.querySelector('#title .kicker').textContent = 'TOÀN MÀN HÌNH: BẤM CHIA SẺ → THÊM VÀO MÀN HÌNH CHÍNH';
function fsFail() { if (FS.warned) return; FS.warned = true; toast(isIPhone ? 'iPhone không cho trang web chạy toàn màn hình' : 'Trình duyệt này không cho chạy toàn màn hình · hãy xoay ngang máy và ẩn thanh địa chỉ', 4); }
function fsEnter(quiet) {
  const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!rq || !fsOk()) { if (!quiet) fsFail(); return; }
  try {
    const p = rq.call(el, { navigationUI: 'hide' });
    const lock = () => { try { const o = screen.orientation; if (o && o.lock) o.lock('landscape').catch(() => {}); } catch (e) { /* not allowed */ } };
    // keep the Esc key for the game while in full screen (only where the browser allows it)
    const keep = () => { try { const kb = navigator.keyboard; if (kb && kb.lock) kb.lock(['Escape']).then(() => { FS.kl = true; }, () => { FS.kl = false; }); } catch (e) { FS.kl = false; } };
    if (p && p.then) p.then(() => { lock(); keep(); }, () => { if (!quiet) fsFail(); }); else { lock(); keep(); }
  } catch (e) { if (!quiet) fsFail(); }
}
function fsExit() { FS.self = true; FS.back = false; const ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) try { const p = ex.call(document); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ } }
function fsToggle() { if (fsEl()) fsExit(); else fsEnter(false); }
$('fsBtn').hidden = !fsOk();
$('fsBtn').addEventListener('click', fsToggle);
$('pFull').addEventListener('click', () => { sfxClick(); fsToggle(); });
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => {
  fsLabel(); setTimeout(resize, 60);
  if (fsEl()) { FS.self = false; FS.back = false; return; }
  try { if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock(); } catch (e) { /* ignore */ }
  FS.kl = false;
  if (FS.self) FS.self = false; else fsLost();
});
fsLabel();
$('rotOk').addEventListener('click', () => document.body.classList.add('rotok'));
// touch: drag on the right half of the screen to turn the camera
const lookzone = $('lookzone');
lookzone.addEventListener('pointerdown', e => { if (IN.look.id !== null) return; e.preventDefault(); setTouchMode(); IN.look.id = e.pointerId; IN.look.x = e.clientX; IN.look.y = e.clientY; try { lookzone.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } });
lookzone.addEventListener('pointermove', e => { if (e.pointerId !== IN.look.id) return; camLook((e.clientX - IN.look.x) * 0.0085, (e.clientY - IN.look.y) * 0.006); IN.look.x = e.clientX; IN.look.y = e.clientY; });
const endLook = e => { if (e.pointerId === IN.look.id) IN.look.id = null; };
lookzone.addEventListener('pointerup', endLook); lookzone.addEventListener('pointercancel', endLook);
holdBtn($('bNap'), () => { sungKey(); }, () => {});
holdBtn($('bChe'), () => { cheOpen(); }, () => {});
holdBtn($('bBang'), () => { cheHeal(); }, () => {});
holdBtn($('bDo'), () => { IN.guard = true; }, () => { IN.guard = false; });
holdBtn($('bWeap'), () => { vkKeyDown(); }, () => { vkKeyUp(); });
holdBtn($('bTeam'), () => { teamAction(); });
holdBtn($('bPass'), () => { passKey(); });
holdBtn($('bJump'), () => { IN.jump = true; }, () => { IN.jump = false; });
holdBtn($('bCover'), () => { toggleCrouch(); });
$('pTeam').addEventListener('click', () => { const n = mates.length; dismissMates(); $('pTeam').hidden = true; sfxClick(); if (n) toast('Đã giải tán ' + n + ' đồng đội'); });
$('weap').addEventListener('click', () => cycleWeapon(1));
EMOTES.forEach((t, i) => { const b = document.createElement('button'); b.textContent = t; b.addEventListener('pointerdown', e => { e.preventDefault(); netEmote(i); }); $('emoteMenu').append(b); });
$('invBtn').addEventListener('click', () => joinOnlineRace());
$('onPill').addEventListener('click', () => openPause());
$('nickIn').value = NET.nick;
$('nickIn').addEventListener('input', () => { const v = cleanNick($('nickIn').value); if (v) { NET.nick = v; try { localStorage.setItem('pkn-nick', v); } catch (e) { /* ignore */ } } });
$('nickIn').addEventListener('change', () => { $('nickIn').value = NET.nick; });
$('touch').addEventListener('contextmenu', e => e.preventDefault());
/* no zooming of the page on phones: touch-action in head.html does most of it; here what iPhones still do by themselves.
   ZOOM.reset(): already zoomed in (a tap before the page was ready, the keyboard) → the viewport is written anew, which puts it back to 1 */
const ZOOM = { reset() { const m = document.querySelector('meta[name=viewport]'), v = window.visualViewport; if (!m || !v || v.scale < 1.02) return false; const c = m.content; m.content = c + ',minimum-scale=1'; setTimeout(() => { m.content = c; window.scrollTo(0, 0); }, 60); return true; } };
for (const k of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(k, e => { if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName || '')) e.preventDefault(); }, { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });   // two fingers: the map and the sticks work with pointer events, not with this
// the sticks, the pedals, the fighting buttons and the street itself: the finger belongs to the game (they listen to pointerdown, which still comes),
// so the phone never gets to make a double tap out of quick presses
for (const el of [$('touch'), cv]) for (const k of ['touchstart', 'touchend']) el.addEventListener(k, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
// everywhere else (menus, corner buttons): the second of two quick taps is taken away from the phone and handed on as a plain press;
// so is a tap by a second finger while the other thumb holds the stick (phones send no click for that one: the weapon could not be changed while running)
ZOOM.f = new Map(); ZOOM.t1 = -9e9;
document.addEventListener('touchstart', e => { for (const t of e.changedTouches) ZOOM.f.set(t.identifier, [t.clientX, t.clientY, e.timeStamp]); }, { passive: true, capture: true });
document.addEventListener('touchcancel', e => { for (const t of e.changedTouches) ZOOM.f.delete(t.identifier); }, { passive: true, capture: true });
document.addEventListener('touchend', e => {
  const L = [...e.changedTouches].map(t => [t, ZOOM.f.get(t.identifier)]); for (const [t] of L) ZOOM.f.delete(t.identifier);
  if (e.defaultPrevented || !e.cancelable) return;
  for (const [t, s] of L) {
    const el = t.target; if (!s || !el.closest || !el.isConnected || el.closest('input,textarea,select,label') || Math.hypot(t.clientX - s[0], t.clientY - s[1]) > 12 || e.timeStamp - s[2] > 450) continue;
    const quick = e.timeStamp - ZOOM.t1 < 600, two = e.touches.length > 0; ZOOM.t1 = e.timeStamp; if (!quick && !two) continue;
    e.preventDefault(); el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: t.clientX, clientY: t.clientY }));
  }
}, { passive: false });
document.addEventListener('focusout', () => setTimeout(ZOOM.reset, 250)); if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (!/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) ZOOM.reset(); });
function setTouchMode() { IN.touch = true; document.body.classList.add('touch'); }
if (LOWEND) document.body.classList.add('touch');
window.addEventListener('touchstart', () => { if (!document.body.classList.contains('touch') || !IN.touch) { setTouchMode(); if (G.state !== 'title') EL.touch.hidden = false; fillKeys(); } }, { passive: true });

/* ---------------- screens ---------------- */
// a closed menu must not keep the keyboard focus (Space or Enter would press its hidden buttons)
function showScreen(id, on) { const el = $(id); if (!on && el.contains(document.activeElement)) document.activeElement.blur(); el.hidden = !on; menuState(); }
// any menu over the street hides the HUD (body.menuon in head.html); a message of the street that was on the
// screen goes back to the head of the line until the menu closes
const MENUS = Array.from(document.querySelectorAll('.screen')).filter(e => e.id !== 'title' && e.id !== 'nogl');
function menuState() {
  const on = MENUS.some(e => !e.hidden); if (on === MENU_ON) return;
  MENU_ON = on; document.body.classList.toggle('menuon', on);
  if (on && toastT > 0 && !toastMenu) { toastQ.unshift({ msg: toastCur, dur: Math.max(1.4, toastT), at: G.t }); toastT = 0; toastCur = ''; EL.toast.hidden = true; }
}
function fillKeys() {
  const touch = IN.touch || LOWEND;
  const rows = touch
    ? [['CẦN ĐI BỘ', 'Kéo bên trái màn hình để đi'], ['GA · PHANH', 'Trong xe: giữ GA để chạy, giữ PHANH để phanh rồi lùi'], ['TRÁI · PHẢI', 'Trong xe: giữ bên trái/phải của tấm lái góc trái; trượt ngón để đổi hướng'], ['CẤP', 'Chạm ô CẤP ở góc phải để học kỹ năng lái xe, đánh nhau, buôn bán'], ['HÔM NAY', 'Chạm để xem 3 việc hằng ngày'], ['HÀNH TRÌNH', 'Chạm ô dưới bản đồ nhỏ để xem việc nên làm tiếp, phần thưởng, trả nợ'], ['TOÀN MÀN HÌNH', 'Tự bật khi bấm CHƠI; nút ⛶ góc trên hoặc trong menu tạm dừng'], ['VUỐT PHẢI', 'Vuốt nửa phải màn hình để nhìn xung quanh; tâm ngắm giữa màn hình xoay theo'], ['XE', 'Lên xe, xuống xe, cướp xe'], ['ĐỠ', 'Giữ để đỡ đòn khi tay không hoặc cầm đao · giơ đúng lúc dấu ! đỏ thì hất đòn, chạm ĐẤM để quật ngã'], ['GHẾ PHỤ · NHỜ LÁI · TỰ LÁI', 'Khi có đàn em: sang ghế phụ, chọn điểm đến trên bản đồ, xe đi trước dẫn đường, đàn em lái tới đó · TỰ LÁI để cầm lái lại'], ['BẮN · ĐẤM', 'Giữ BẮN và vuốt để chỉnh hướng · chọn mức ngắm súng khi đi bộ trong CÀI ĐẶT'], ['NẠP', 'Nạp đạn (hết băng thì súng tự nạp); cầm pháp thuật thì đổi chiêu · ngắm vào đầu gây sát thương hơn gấp đôi, bắn vào chân làm địch khựng lại'], ['ĐỔI', 'Đổi vũ khí (cả khi trong xe) · giữ lâu để mở túi, chọn theo tên'], ['BẮN (TRONG XE)', 'Có súng thì bắn từ xe, xe máy có đao thì chém; tự nhắm kẻ địch gần nhất'], ['NHẢY', 'Nhảy lên · quay mặt vào tường nhà thì LEO LÊN MÁI (NÚP ở mép mái để leo xuống)'], ['ĐỒ · BĂNG', 'Chế đồ từ những thứ nhặt được · dùng băng gạc để hồi máu'], ['NÚP', 'Đứng sát tường hoặc xe đỗ rồi chạm để núp (nút sáng xanh) · kéo cần sang hai bên để trượt dọc chỗ núp · giữ BẮN để ló ra bắn, thả ra thì núp lại · chạm lần nữa hoặc đi ra xa để thôi'], ['ĐỘI', 'Vào tiệm súng / salon xe / cơ sở làm ăn / gara căn cứ · rủ người đứng cạnh làm đồng đội · không cạnh ai thì ra lệnh đội đứng giữ / đi theo · trong xe: đổi lệnh 2 xe đàn em (hộ tống, bám sau, tấn công)'], ['DRIFT', 'Đang chạy nhanh thì vừa rẽ vừa giữ để trượt ngang ôm cua; giữ ga để duy trì, rẽ ngược để thoát'], ['NITRO', 'Giữ để tăng tốc; drift để nạp lại nhanh'], ['CÒI · ĐÀI', 'Bóp còi, đổi đài radio'], ['ĐÈN · NHÁY', 'ĐÈN: đổi kiểu đèn xe (ngồi ghế phụ thì thành nút ĐỔI GHẾ) · NHÁY: giữ để nháy pha xin đường'], ['BẢN ĐỒ', 'Chạm bản đồ nhỏ để mở'], ['GỌI BĂNG', 'Đã vào băng: menu tạm dừng → GỌI BĂNG, một xe đàn em lái tới đi cùng anh']]
    : [['W A S D', 'Lái xe hoặc đi bộ theo hướng camera'], ['CHUỘT', 'Rê chuột để nhìn xung quanh (chưa khóa chuột thì giữ chuột trái và kéo) · tâm ngắm đi theo chuột'], ['CHUỘT TRÁI · NUM 0', 'Bắn theo tâm ngắm · chọn mức ngắm súng khi đi bộ trong CÀI ĐẶT · trên xe máy có đao thì chém'], ['CHUỘT PHẢI · NUM DEL', 'Giữ để giơ súng ngắm sát vai, nhân vật quay về chỗ chuột chỉ · tay không hoặc cầm đao: ĐỠ ĐÒN, giơ đúng lúc dấu ! đỏ thì hất đòn, đánh ngay để quật ngã'], ['SPACE', 'Nhảy khi đi bộ · quay mặt vào tường nhà thì LEO LÊN MÁI (CTRL ở mép mái để leo xuống)'], ['I · X', 'I: chế đồ từ vải, sắt vụn, cồn, linh kiện nhặt được · X khi đi bộ: dùng băng gạc, hồi nửa cây máu'], ['SHIFT TRÁI', 'Chạy nhanh khi đi bộ · NITRO khi lái xe'], ['P', 'Mở cấp độ và kỹ năng'], ['H', 'Mở HÀNH TRÌNH: việc nên làm tiếp, phần thưởng, trả nợ'], ['N', 'Mở 3 việc hằng ngày'], ['U', 'Mở ĐIỆN THOẠI: danh bạ, tin nhắn, gọi taxi, sổ tay'], ['CTRL', 'Ngồi xuống / đứng dậy (ngồi thì đi chậm, bắn chính xác hơn) · đứng sát tường hoặc xe đỗ thì NÚP: A/D trượt dọc chỗ núp, giữ chuột phải hoặc bắn để ló ra, thả ra thì núp lại; đi ra xa, chạy, nhảy hoặc Ctrl lần nữa để thôi núp'], ['Q · NUM 1 / E · NUM 3', 'Khi đi bộ: giữ để nhìn sang trái / phải'], ['NUM 8 / NUM 5', 'Chúi người về trước / ngả người ra sau'], ['NUM 4 / NUM 6', 'Nghiêng trái / phải · khi đang ngắm thì xoay góc nhìn (và tâm ngắm)'], ['Y', 'Nạp đạn (hết băng thì súng tự nạp); cầm pháp thuật thì đổi chiêu · ngắm vào đầu gây sát thương hơn gấp đôi, bắn vào chân làm địch khựng lại'], ['TAB · CUỘN CHUỘT', 'Đổi vũ khí (cả khi trong xe) · giữ Tab để mở túi, chọn theo tên'], ['SPACE · NUM + (KHI LÁI)', 'Phanh tay. Lái nhanh mà vừa rẽ vừa giữ thì drift; giữ ga để duy trì, bẻ ngược hoặc nhả ga để thoát'], ['G', 'Vào tiệm súng / salon xe / cơ sở làm ăn của băng / gara căn cứ của cốt truyện (đứng trong vòng trước cửa) · rủ người đứng cạnh làm đồng đội (tối đa 5) · gọi lính ở căn cứ đi cùng · không cạnh ai thì ra lệnh đội đứng giữ / đi theo · khi phá hang Núi Xác Sống: ra lệnh tổ lính (đi theo, giữ chỗ, chiếm cửa hang) · khi lái xe: đổi lệnh 2 xe đàn em (hộ tống: 1 xe đi trước, 1 xe chặn hậu · bám sau · tấn công) · ở lán bãi xe Trẻ Trâu: gia nhập băng'], ['V', 'Đổi góc nhìn: gần, xa, trên cao, thứ nhất (nhìn bằng mắt nhân vật, trong xe thì từ ghế lái)'], ['F', 'Lên xe, xuống xe (cửa xe mở, nhân vật bước lên/xuống), cướp xe · có đàn em đứng gần: anh ngồi ghế phụ, 1 đàn em lái hộ · nhận việc khi được giao'], ['2 · T', 'Trong xe: đổi ghế với đàn em (anh tự lái / đàn em lái hộ; đứng cạnh ô tô trống bấm T để vào cửa phụ) · chọn điểm đến trên bản đồ (M): xe đi trước dẫn đường, đàn em lái theo sau tới đó · ngồi ghế phụ vẫn bắn được · bấm 2 lần nữa để tự lái, F để xuống xe'], ['E · Q (KHI LÁI)', 'E: đổi kiểu đèn (tự động, cốt, pha, sương mù, tắt) · Q: giữ để nháy pha xin đường'], ['Z · C · X (KHI LÁI)', 'Xi nhan trái · xi nhan phải · đèn khẩn cấp'], ['C (NGỒI GHẾ PHỤ)', 'Đổi sang ghế khác trong xe'], ['R', 'Đổi đài radio'], ['O', 'Bật / tắt pô nổ (nhả ga thì pô nổ lụp bụp tới khi xe dừng)'], ['B (KHI LÁI)', 'Giữ để bóp còi: người đi đường giật mình tránh ra'], ['B (KHI ĐI BỘ)', 'Dựng rào chắn (Đêm Zombie, nhiệm vụ cốt truyện)'], ['K · L', 'Đại chiến băng đảng: K gọi quân đội dẹp loạn · L gọi tiếp viện cho băng của anh (khi đã vào băng)'], ['L', 'Đã vào băng: gọi điện cho băng (' + fmtMoney(PHONE_COST) + '), một xe đàn em lái tới, đi cùng anh và đánh băng khác đang đuổi anh trong ' + PHONE_STAY / 60 + ' phút (mỗi lần gọi cách nhau ' + PHONE_CD + ' giây)'], ['M', 'Bản đồ, đặt điểm đến · phím + và − hoặc cuộn chuột để phóng to, thu nhỏ'], ['ESC', 'Tạm dừng, đóng bản đồ/menu/gara · đang toàn màn hình: 1 lần đóng bản đồ/menu, 2 lần nhanh thoát toàn màn hình']].concat(NET.room ? [['1 – 5', 'Nói nhanh với người chơi khác (trong xe, phím 2 là đổi ghế)'], ['J', 'Vào cuộc đua bạn bè vừa mở']] : []);
  if (touch && NET.room) rows.push(['NÓI', 'Gửi câu nói nhanh cho người chơi khác']);
  const html = rows.map(r => '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>').join('');
  document.querySelectorAll('[data-keys]').forEach(el => { el.innerHTML = html; });
}
let dialogContact = null;
function openDialog(c) {
  const i = MINFO[c.id]; dialogContact = c;
  $('dWho').textContent = i.who; $('dTitle').textContent = i.title; $('dText').textContent = i.text + (c.id === 'dua' ? ' Đường đua lần này: ' + raceTrackInfo() + '.' : ''); $('dPay').textContent = i.pay;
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
  saveCheckpoint();
  G.state = 'pause'; releaseInputs();
  $('stMoney').textContent = fmtMoney(G.money); $('stJobs').textContent = String(G.done); $('stLixi').textContent = G.lixi.size + '/' + pickups.length;
  evRefresh(); showScreen('evScreen', false); showScreen('storyScreen', false); storyLabel();
  $('pOwn').hidden = !G.own;
  $('pTeam').hidden = !mates.length; if (mates.length) $('pTeam').textContent = 'GIẢI TÁN ĐỒNG ĐỘI (' + mates.length + ')';
  $('pHelpBox').hidden = true; $('pSetBox').hidden = true; $('pSet').setAttribute('aria-expanded', 'false'); $('pSet').textContent = 'CÀI ĐẶT ▾'; updateRadioLabel(); updateGfxLabel(); updateWeatherLabel(); updateSeasonLabel(); updateAssistLabel(); updateGunAimLabel(); updateFitLabel(); updateFpsLabel(); fillPlayerList(); showEmoteMenu(false);
  showScreen('pause', true);
  if (!IN.touch) $('resumeBtn').focus();
}
// back to the game from a menu: take the mouse again; if the browser says no (right after Esc it
// often does), the next click on the street takes it, and the hint says so
function relock() {
  if (!CAM.wantLock || IN.touch || CAM.locked) return;
  lockMouse(false);
  setTimeout(() => { if (G.state === 'play' && !CAM.locked && LOCK_OK && !IN.touch) tipToast('lock', 'Bấm vào màn hình để điều khiển bằng chuột', 2.5, 2); }, 400);
}
function closePause() { if (G.state !== 'pause') return; showScreen('evScreen', false); showScreen('ownScreen', false); showScreen('htScreen', false); showScreen('skScreen', false); showScreen('dlyScreen', false); showScreen('phScreen', false); showScreen('storyScreen', false); showScreen('pause', false); G.state = 'play'; relock(); }
/* ---------- SỰ KIỆN: every event in one screen (pause menu → SỰ KIỆN) ---------- */
// the name of the event that is on now, if any
function eventOn() { return ZG.on ? 'ĐÊM ZOMBIE' : HORDE.on ? 'ZOMBIE TẤN CÔNG' : BRAWL.on ? 'ĐẠI CHIẾN' : BLAST.on ? 'PHÁ HANG' : DBI.on ? 'DUYỆT BINH' : CUU.on ? 'CỨU TRỢ' : DD.on ? 'ĐUA XE ĐÊM' : TC.on ? 'ĐẠI CHIẾN TOÀN THÀNH PHỐ' : DP.on ? 'ĐẠI DỊCH' : SE.on ? SE_NAME[SE.on.kind] : ''; }
function evRefresh() {
  updateZevLabel(); $('pZomEv').disabled = !ZG.on && (!!G.mission || G.stars > 0 || BRAWL.on || HORDE.on);
  updateHordeLabel(); $('pHorde').disabled = !HORDE.on && ZG.on;
  updateBrawlLabel(); $('pBrawl').disabled = !BRAWL.on && !brawlCanStart();
  const sealed = NEST.sealT > 0, bl = $('pBlast');
  bl.textContent = BLAST.on ? 'BỎ NHIỆM VỤ PHÁ HANG' : sealed ? 'HANG ĐANG SẬP · CÒN ' + Math.ceil(NEST.sealT / 60) + ' PHÚT' : 'CHỈ ĐƯỜNG TỚI THÙNG THUỐC NỔ';
  bl.disabled = !BLAST.on && sealed;
  const st = (id, row, on, txt) => { $(id).textContent = on ? txt : ''; $(row).classList.toggle('on', !!on); };
  st('evZomSt', 'evZom', ZG.on, 'ĐANG DIỄN RA · ĐỢT ' + Math.max(1, ZG.wave) + '/' + ZEV_WAVES);
  st('evHordeSt', 'evHorde', HORDE.on, 'ĐANG DIỄN RA · ĐÃ HẠ ' + HORDE.kills + ' ZOMBIE');
  st('evBrawlSt', 'evBrawl', BRAWL.on, BRAWL.called ? 'ĐANG DIỄN RA · QUÂN ĐỘI ĐANG DẸP LOẠN' : 'ĐANG DIỄN RA');
  st('evBlastSt', 'evBlast', BLAST.on || sealed, BLAST.on ? 'ĐANG LÀM · ĐÃ ĐẶT ' + BLAST.pts.filter(p => p.done).length + '/3 KHỐI' : 'HANG ĐÃ SẬP');
  tetRefresh(); evMore();
  const on = eventOn(); $('pEvents').textContent = on ? 'SỰ KIỆN · ĐANG CÓ ' + on : 'SỰ KIỆN';
}
function openEvents() { if (G.state !== 'pause') return; evRefresh(); showScreen('pause', false); showScreen('evScreen', true); $('evScreen').scrollTop = 0; }
function closeEvents() { showScreen('evScreen', false); if (G.state === 'pause') { showScreen('pause', true); if (!IN.touch) $('pEvents').focus(); } }
function openMap() {
  if (G.state !== 'play') return;
  G.state = 'map'; releaseInputs();
  showScreen('mapScreen', true);
  // zoomed in: open on the player
  if (MAPV.z > 1) { const o = P.car || P; mapCenterOn(o.x, o.y); }
  updateZoomLabel(); legendOpen();
  requestAnimationFrame(drawBigMap);
}
function closeMap() { if (G.state !== 'map') return; $('mapHover').hidden = true; showScreen('mapScreen', false); G.state = 'play'; relock(); }
function startGame(fresh) {
  if (!R3.ready) return;
  audioInit();
  // phones and tablets: go full screen on the tap that starts the game (it needs a tap to be allowed)
  if ((IN.touch || LOWEND) && !fsEl()) fsEnter(true);
  if (ZG.on) stopZombieNight();
  if (HORDE.on) hordeEnd(); KING.e = null; blastEnd(); NEST.sealT = 0; BLAST.smokeT = 0;
  G.mode = null; document.body.classList.remove('zmode');
  const s = fresh ? null : loadSave();
  G.money = s ? s.money : ECO.start; G.dispMoney = G.money; G.lixi = new Set(s ? s.lixi : []); G.done = s ? s.done || 0 : 0;
  for (const p of pickups) p.taken = G.lixi.has(p.id);
  G.tut = s && s.tut >= 3 ? 3 : 1;
  G.mission = null; setStars(0); G.heli = null; G.over = null; G.waypoint = null; G.gps = null; G.gpsTarget = null; G.bustT = 0;
  document.getElementById('game').classList.remove('gray');
  P.active = true; P.hp = PLAYER_HP; P.car = null; P.pass = false; P.jack = null; P.board = P.alight = null; P.x = START.x; P.y = START.y; P.a = START.a;
  // Manual slots and automatic saves share the same position format.
  G.savePos = s && validSavePosition(s.pos) ? s.pos : null;
  G.saveT = 0; G.saveAt = performance.now();
  if (G.savePos) { P.x = s.pos.x; P.y = s.pos.y; P.a = Number.isFinite(s.pos.a) ? s.pos.a : 0; }
  P.vx = P.vy = 0; P.downT = 0; P.lastCar = null;
  resetWeapons(); clearCops(); clearAllies(); zombies.length = 0; zombieExtrasClear(); tracers.length = 0; BOTTLES.length = 0; flashes.length = 0;
  nnUndress(); btRestore(s ? s.bt : null); ciRestore(s && s.ci); trRestore(s && s.tr); lhRestore(s && s.lh); cvRestore(s && s.cv); cnRestore(s && s.cn); aerRestore(s && s.aer); ghoRestore(s && s.gho); tnRestore(s && s.tn); gtRestore(s && s.gt); tvnRestore(s && s.tv);   // the player's villas (6zw-bietthu.js)
  garageRestore(s ? s.gar : null);
  hqRestore(s ? s.gang : null);
  skRestore(s ? s.sk : null, G.done);   // level and skills (6zs-capdo.js)
  kqRestore(s ? s.kq : null);   // the training ground (6zv-quandoi.js)
  tagRestore(s ? s.tg : null); tcRestore(s ? s.tc : null); dpRestore(s ? s.dp : null); ruRestore(s ? s.ru : null);   // the big events (6zzb, 6zzc)
  heiRestore(s && s.pv); tinRestore(s && s.bg); phRestore(s ? s.ph : null);   // the phone's messages
  boatRestore(s ? s.bo : null);   // boats, chests (6zz-thuyen.js)
  kmRestore(s ? s.km : null);   // the new districts (6zu-khumoi.js)
  dlyRestore(s ? s.dl : null);   // the tasks of the day (6zt-hangngay.js)
  if (FIT.pick !== 'none') applyFit();
  ktRestore(s && s.kt); bcRestore(s && s.bc); troRestore(s && s.tro); xomRestore(s && s.xom);
  htRestore(s && s.ht, !!s);   // the journey (6zzy-hanhtrinh.js)
  leoRestore(s && s.leo); cheRestore(s && s.che); aoRestore(s && s.ao);   // bought clothes (6zzu-quanao.js)
  nnRestore(s ? s.nn : null);   // the army (6zx-nhapngu.js): after the clothes
  if (s) { weaponRestore(s.weap); matesRestore(s.team); }
  for (let k = ITEMS.length - 1; k >= 0; k--) { if (ITEMS[k].drop) ITEMS.splice(k, 1); else ITEMS[k].t = 0; }
  for (let k = vehicles.length - 1; k >= 0; k--) { const v = vehicles[k]; if (!v.spot && dist(v.x, v.y, P.x, P.y) < 60) removeVehicle(k); }
  for (const c of CONTACTS) c.inside = false;
  cam.x = P.x; cam.y = P.y;
  G.state = 'play';
  showScreen('title', false); showScreen('info', false); showScreen('saveScreen', false); showScreen('evScreen', false); showScreen('pause', false); EL.hud.hidden = false; EL.touch.hidden = !(IN.touch || LOWEND);
  for (const k in HUDC) delete HUDC[k];
  fillKeys();
  CAM.yaw = P.a; CAM.pitch = P.car ? 0.2 : PITCH_FOOT; CAM.userT = 0; CAM.look = 0; CAM.coll = 1;
  if (!IN.touch) tipToast('look', LOCK_OK ? 'Bấm vào màn hình rồi rê chuột để nhìn xung quanh · V đổi góc nhìn' : 'Giữ chuột trái và kéo để nhìn xung quanh · V đổi góc nhìn', 4);
  worldRestore(s && s.city);
  if (fresh || !s) save();
}
function quitToTitle() {
  if (G.mission) endMission(false, '', 0, true);
  if (P.car) exitCar(true);
  saveCheckpoint();
  P.active = false; setStars(0); G.heli = null; G.over = null;
  if (ZG.on) { saveZBest(); stopZombieNight(); }
  updateZevLabel();
  G.mode = null; document.body.classList.remove('zmode'); clearCops(); clearAllies(); resetWeapons(); releaseInputs();
  $('game').classList.remove('gray', 'aim');
  showScreen('pause', false); showScreen('mapScreen', false); EL.hud.hidden = true; EL.touch.hidden = true;
  G.state = 'title'; G.attract = null; showScreen('title', true);
  const s = loadSave(); $('playBtn').textContent = s ? 'CHƠI TIẾP' : 'CHƠI NGAY'; $('newBtn').hidden = !s; $('loadBtn').hidden = !hasSlots();
  showZBest(); benMenu();
}
function showZBest() {
  const b = ZG.best, el = $('zBest');
  el.hidden = !(b.score > 0);
  el.textContent = 'Kỷ lục Đêm Zombie: ' + fmtInt(b.score) + ' điểm · đợt ' + b.wave;
}
$('pSet').addEventListener('click', () => { sfxClick(); const b = $('pSetBox'); b.hidden = !b.hidden; $('pSet').setAttribute('aria-expanded', String(!b.hidden)); $('pSet').textContent = b.hidden ? 'CÀI ĐẶT ▾' : 'CÀI ĐẶT ▴'; });
$('playBtn').addEventListener('click', () => BEN_DEMO ? benVisit('walk') : mdBoot(false));
$('newBtn').addEventListener('click', () => mdBoot(true));
$('pZomEv').addEventListener('click', () => { sfxClick(); if (ZG.on) zevEnd('quit'); else zevStart(); closePause(); });
$('pEvents').addEventListener('click', () => { sfxClick(); openEvents(); });
$('evBack').addEventListener('click', () => { sfxClick(); closeEvents(); });
$('pBlast').addEventListener('click', () => {
  sfxClick();
  if (BLAST.on) blastEnd('quit');
  else if (NEST.sealT > 0) return;
  else { G.waypoint = { x: BLAST_CRATE.x, y: BLAST_CRATE.y }; G.gps = null; toast('Đã đánh dấu thùng thuốc nổ ở trạm gác Núi Xác Sống · đi theo mũi tên', 3.5); }
  closePause();
});
// close the menu first: hordeStart only runs while the game is being played
$('pHorde').addEventListener('click', () => { sfxClick(); const on = HORDE.on; closePause(); if (on) hordeEnd('quit'); else if (!hordeStart()) toast(ZG.on ? 'Đang có Đêm Zombie, chưa bắt đầu được' : 'Chưa bắt đầu được', 2.5); });
$('sndBtn').addEventListener('click', () => { audioInit(); setSound(!AU.on); });
$('pSnd').addEventListener('click', () => { audioInit(); setSound(!AU.on); });
// graphics: TỰ ĐỘNG -> CAO -> VỪA -> THẤP
function updateGfxLabel() {
  $('pGfx').textContent = 'ĐỒ HỌA: ' + (GFX.pick === 'auto' ? 'TỰ ĐỘNG (' + gfx().name + ')' : gfx().name);
  const n = gpuName();
  $('pGpu').textContent = [LOWEND ? 'Di động' : n, CW + ' × ' + CH, CITY_ENV.api ? 'Phản chiếu Three.js · ' + CITY_ENV.api : 'WebGL2'].filter(Boolean).join(' · ');
}
$('pGfx').addEventListener('click', () => {
  const order = LOWEND ? ['auto', 'high', 'ultra', 'mid', 'low'] : ['auto', 'laptop', 'high', 'ultra', 'mid', 'low'];
  GFX.pick = order[(order.indexOf(GFX.pick) + 1) % order.length]; gfxApply();
  try { localStorage.setItem('pkn-gfx', GFX.pick); } catch (e) { /* ignore */ }
  desktopSkipAA = false; desktopSmooth = 0; FPSM.cap = 9; FPSM.capT = 0;
  FX.on = true; QUAL = Math.min(gfx().q0, qualMax()); resize(); perfCD = 2; updateGfxLabel(); sfxClick();
});
// weather: TỰ NHIÊN (changes by itself) -> each kind in WX (2-game.js)
function updateWeatherLabel() { $('pWeather').textContent = 'THỜI TIẾT: ' + (WEATHER.pick === 'auto' ? 'TỰ NHIÊN' : WX[WEATHER.pick].name); }
$('pWeather').addEventListener('click', () => {
  WEATHER.pick = WX_ORDER[(WX_ORDER.indexOf(WEATHER.pick) + 1) % WX_ORDER.length];
  try { localStorage.setItem('pkn-weather', WEATHER.pick); } catch (e) { /* ignore */ }
  updateWeatherLabel(); sfxClick();
});
// season: THEO THÁNG (the real month) -> XUÂN -> HẠ -> THU -> ĐÔNG (6r-seasons.js)
function updateSeasonLabel() { $('pSeason').textContent = 'MÙA: ' + (SEASON.pick === 'auto' ? 'THEO THÁNG (' + season().name + ')' : SEASONS[SEASON.pick].name); }
$('pSeason').addEventListener('click', () => {
  SEASON.pick = SEASON_ORDER[(SEASON_ORDER.indexOf(SEASON.pick) + 1) % SEASON_ORDER.length];
  try { localStorage.setItem('pkn-season', SEASON.pick); } catch (e) { /* ignore */ }
  updateSeasonLabel(); sfxClick();
});
updateSeasonLabel();
// driving aids: CÂN BẰNG -> THỰC TẾ -> DỄ (ASSIST in 1-core.js)
function updateAssistLabel() { $('pAssist').textContent = 'HỖ TRỢ LÁI: ' + assist().name; }
$('pAssist').addEventListener('click', () => {
  DRIVE.pick = ASSIST_ORDER[(ASSIST_ORDER.indexOf(DRIVE.pick) + 1) % ASSIST_ORDER.length];
  try { localStorage.setItem('pkn-assist', DRIVE.pick); } catch (e) { /* ignore */ }
  updateAssistLabel(); sfxClick();
});
const GUN_AIM_NAMES = {off:'TẮT', assist:'HỖ TRỢ', auto:'TỰ ĐỘNG'};
function updateGunAimLabel() {
  $('pGunAim').textContent = 'NGẮM SÚNG · ' + GUN_AIM_NAMES[GUN_AIM.mode];
}
$('pGunAim').addEventListener('click', () => {
  const modes = Object.keys(GUN_AIM_NAMES);
  setGunAim(modes[(modes.indexOf(GUN_AIM.mode)+1) % modes.length]);
  updateGunAimLabel(); sfxClick();
});
updateGunAimLabel();
// outfit: MẶC ĐỊNH -> each outfit from the user's pictures (FITS in 3c-dyn.js); saved as pkn-fit.
// While in a gang the gang's clothes stay on and the outfit waits in G.ownLook.
const FIT = { pick: (() => { try { const k = localStorage.getItem('pkn-fit'); return k && FITS[k] ? k : 'none'; } catch (e) { return 'none'; } })() };
const BASE_LOOK = Object.assign({}, P.look);
function applyFit() {
  const look = FIT.pick === 'none' ? Object.assign({}, BASE_LOOK) : fitLook(FIT.pick);
  if (myGang()) G.ownLook = look; else P.look = look;
}
function updateFitLabel() { $('pFit').textContent = 'TRANG PHỤC: ' + (FIT.pick === 'none' ? 'MẶC ĐỊNH' : FITS[FIT.pick].name.toUpperCase()); }
$('pFit').addEventListener('click', () => {
  const order = ['none'].concat(FIT_KEYS);
  FIT.pick = order[(order.indexOf(FIT.pick) + 1) % order.length]; applyFit();
  try { localStorage.setItem('pkn-fit', FIT.pick); } catch (e) { /* ignore */ }
  if (myGang()) toast('Đang ở trong băng nên vẫn mặc đồ của băng. Rời băng sẽ mặc bộ này.', 3);
  updateFitLabel(); sfxClick();
});
// frame rate: CÂN BẰNG keeps about 60 fps at the sharpest picture; CAO NHẤT aims for the screen's
// own refresh rate (120/144/165 Hz...) by lowering the resolution when it has to, and shows FPS
function updateFpsLabel() { $('pFps').textContent = 'KHUNG HÌNH: ' + (FPSM.pick === 'max' ? 'CAO NHẤT' : 'CÂN BẰNG'); }
$('pFps').addEventListener('click', () => {
  FPSM.pick = FPSM.pick === 'max' ? 'bal' : 'max'; FPSM.cap = 9; FPSM.capT = 0;
  try { localStorage.setItem('pkn-fps', FPSM.pick); } catch (e) { /* ignore */ }
  desktopSmooth = 0;
  QUAL = Math.min(gfx().q0, qualMax()); resize(); perfCD = 2; updateFpsLabel(); sfxClick();
});
// game pace: the whole world runs a little slower than real time (the clock and the sound do not)
const PACE = { pick: 'mid', k: { slow: 0.72, mid: 0.85, fast: 1 }, name: { slow: 'CHẬM', mid: 'VỪA', fast: 'NHANH' }, order: ['slow', 'mid', 'fast'] };
try { const v = localStorage.getItem('pkn-pace'); if (PACE.k[v]) PACE.pick = v; } catch (e) { /* storage unavailable */ }
function paceK() { return PACE.k[PACE.pick]; }
function updatePaceLabel() { $('pPace').textContent = 'NHỊP GAME: ' + PACE.name[PACE.pick]; }
$('pPace').addEventListener('click', () => {
  PACE.pick = PACE.order[(PACE.order.indexOf(PACE.pick) + 1) % 3];
  try { localStorage.setItem('pkn-pace', PACE.pick); } catch (e) { /* ignore */ }
  updatePaceLabel(); sfxClick();
});
updatePaceLabel();
// exhaust pops and backfire on/off (POPS in 2-game.js)
function updatePopsLabel() { $('pPops').textContent = 'PÔ NỔ: ' + (POPS.on ? 'BẬT' : 'TẮT'); $('pPops').setAttribute('aria-pressed', POPS.on ? 'true' : 'false'); }
function setPops(on) {
  POPS.on = !!on;
  try { localStorage.setItem('pkn-pops', POPS.on ? 'on' : 'off'); } catch (e) { /* ignore */ }
  updatePopsLabel();
}
$('pPops').addEventListener('click', () => { setPops(!POPS.on); sfxClick(); toast(POPS.on ? 'Pô nổ: BẬT. Nhả ga là pô nổ lụp bụp tới khi xe dừng hẳn.' : 'Pô nổ: TẮT', 2.2); });
updatePopsLabel();
// NPC voices (VOX in 6ze-voice.js): to → vừa → nhỏ → tắt
function updateVoxLabel() { $('pVox').textContent = 'GIỌNG NÓI: ' + VOX_LV[VOX.lv][1]; }
$('pVox').addEventListener('click', () => {
  voxSetLevel(VOX_LV_ORDER[(VOX_LV_ORDER.indexOf(VOX.lv) + 1) % VOX_LV_ORDER.length]); updateVoxLabel(); sfxClick();
  toast(VOX.on ? 'Giọng nói NPC: ' + VOX_LV[VOX.lv][1] : 'Giọng nói NPC: TẮT (chỉ còn chữ trên đầu)', 2.2);
});
updateVoxLabel();
$('pRadio').addEventListener('click', () => { cycleRadio(); });
$('pZombie').addEventListener('click', () => { setNightZombies(!NZ.enabled); sfxClick(); });
updateNZLabel();
holdBtn($('bBar'), () => { if (G.state === 'play') placeBarricade(); });
$('pInfo').addEventListener('click', () => { sfxClick(); openInfo('pause'); });
$('infoBtn').addEventListener('click', () => { audioInit(); sfxClick(); openInfo('title'); });
$('pHelp').addEventListener('click', () => { const b = $('pHelpBox'); b.hidden = !b.hidden; });
$('pQuit').addEventListener('click', quitToTitle);
$('resumeBtn').addEventListener('click', closePause);
$('pauseBtn').addEventListener('click', () => { openPause(); });
$('mapClose').addEventListener('click', closeMap);
$('dYes').addEventListener('click', acceptDialog);
$('dNo').addEventListener('click', declineDialog);
$('dOnline').addEventListener('click', acceptOnlineRace);
$('mini').addEventListener('click', () => { openMap(); });
// hovering an icon on the big map shows its name
function mapHover(e) {
  const tip = $('mapHover');
  if (G.state !== 'map') { tip.hidden = true; return; }
  const r = bigmap.getBoundingClientRect(), h = mapHitAt((e.clientX - r.left) * BM.dpr, (e.clientY - r.top) * BM.dpr);
  bigmap.style.cursor = h ? 'pointer' : '';
  if (!h) { tip.hidden = true; return; }
  tip.textContent = h.name; tip.hidden = false;
  const w = tip.offsetWidth / 2 + 8, y = r.top + h.py / BM.dpr, th = tip.offsetHeight + 18;   // near the edge of the screen: moved in, at the top under the icon
  tip.style.left = clamp(r.left + h.px / BM.dpr, w, Math.max(w, VW - w)) + 'px'; tip.style.top = (y < th ? y + th + 14 : y) + 'px';
}
$('bigmap').addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mapHover(e); });
$('bigmap').addEventListener('pointerleave', () => { $('mapHover').hidden = true; });
// press, drag to move the map, two fingers to pinch; a press that did not move sets the destination
const MDRAG = { pts: new Map(), moved: false, pinch: 0 };
const mapPx = e => { const r = bigmap.getBoundingClientRect(); return [(e.clientX - r.left) * BM.dpr, (e.clientY - r.top) * BM.dpr]; };
$('bigmap').addEventListener('pointerdown', e => {
  bigmap.setPointerCapture && bigmap.setPointerCapture(e.pointerId);
  MDRAG.pts.set(e.pointerId, mapPx(e)); MDRAG.moved = false;
  if (MDRAG.pts.size === 2) { const [p, q] = [...MDRAG.pts.values()]; MDRAG.pinch = Math.hypot(p[0] - q[0], p[1] - q[1]); MDRAG.moved = true; }
});
$('bigmap').addEventListener('pointermove', e => {
  const old = MDRAG.pts.get(e.pointerId); if (!old) return;
  const cur = mapPx(e);
  if (MDRAG.pts.size === 2) {
    MDRAG.pts.set(e.pointerId, cur);
    const [p, q] = [...MDRAG.pts.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (MDRAG.pinch > 0 && d > 0) zoomMap(d / MDRAG.pinch, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    MDRAG.pinch = d; return;
  }
  if (!MDRAG.moved && Math.hypot(cur[0] - old[0], cur[1] - old[1]) < 8 * BM.dpr) return;
  if (!MDRAG.moved) { MDRAG.moved = true; $('mapHover').hidden = true; }
  MDRAG.pts.set(e.pointerId, cur); panMap(cur[0] - old[0], cur[1] - old[1]);
});
const mapRelease = e => { const had = MDRAG.pts.delete(e.pointerId); if (!MDRAG.pts.size) MDRAG.pinch = 0; return had; };
$('bigmap').addEventListener('pointercancel', mapRelease);
$('bigmap').addEventListener('pointerup', e => {
  if (!mapRelease(e) || MDRAG.moved || MDRAG.pts.size) { if (!MDRAG.pts.size) MDRAG.moved = false; return; }
  // a finger has no hover: touching an icon shows its name instead of setting a destination
  const [px, py] = mapPx(e);
  if (e.pointerType !== 'mouse' && mapHitAt(px, py)) { mapHover(e); return; }
  const wx = (px - BM.ox) / BM.s, wy = (py - BM.oy) / BM.s;
  if (wx < WORLD.x0 || wy < WORLD.y0 || wx > WORLD.x1 || wy > WORLD.y1) return;
  if (G.waypoint && dist(wx, wy, G.waypoint.x, G.waypoint.y) < 40 / BM.s * BM.dpr + 60) G.waypoint = null;
  else G.waypoint = { x: wx, y: wy };
  G.gps = null; G.gpsT = 0; gpsUpdate(0); drawBigMap(); sfxClick();
});
$('bigmap').addEventListener('wheel', e => { e.preventDefault(); const [px, py] = mapPx(e); zoomMap(e.deltaY < 0 ? 1.25 : 0.8, px, py); }, { passive: false });
$('mapZin').addEventListener('click', () => { sfxClick(); zoomMap(1.5); });
$('mapZout').addEventListener('click', () => { sfxClick(); zoomMap(1 / 1.5); });
$('mapZme').addEventListener('click', () => { sfxClick(); if (MAPV.z < 2.5) MAPV.z = 3; const o = P.car || P; mapCenterOn(o.x, o.y); drawBigMap(); updateZoomLabel(); });
$('mapZall').addEventListener('click', () => { sfxClick(); MAPV.z = 1; drawBigMap(); updateZoomLabel(); });
window.addEventListener('resize', resize);
window.addEventListener('pagehide', saveCheckpoint);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (G.state === 'play') openPause(); else saveCheckpoint();
    if (AU.ctx) AU.ctx.suspend();
  }
  else if (AU.ctx) AU.ctx.resume();
});
setSound(AU.on);

/* ---------------- loop ---------------- */
let lastT = 0, nextFrameAt = 0, perfAcc = 0, perfN = 0, perfCD = 0, frozenFrames = 0, booted = false;
let desktopSkipAA = false;
let desktopSmooth = 0;
// Before the picture loses resolution, take away what is hard to see: softness of shadows, small things far off, close-up skin
// and cloth further away. One step a time; a step comes back after some calm seconds, and later each time it proves too much.
const TRIM = { calm: 0, wait: 0, need: 4 };
function adaptTrim(avg, max, slow) {
  const at = GAME_CONFIG.ease.at, up = max ? slow : at[GFX.trim];
  if (GFX.trim < 2 && avg > up) {
    if (TRIM.wait > 0) TRIM.need = Math.min(40, TRIM.need * 2);
    GFX.trim++; TRIM.calm = 0; TRIM.wait = 0;
  } else if (GFX.trim > 0 && avg < (max ? slow * 0.88 : 0.0175)) {
    if (++TRIM.calm >= TRIM.need) { GFX.trim--; TRIM.calm = 0; TRIM.wait = 3; }
  } else TRIM.calm = 0;
  if (TRIM.wait > 0) TRIM.wait--;
}
// On desktop release the multisample buffers before reducing the pixel count.
// Keep manual detail presets legible, even on a GPU that misses the FPS target.
function adaptDesktop(avg, slow, fast, max) {
  if (avg > slow) {
    const floor = GFX.pick === 'auto' ? (avg > 0.05 ? 0.55 : 0.68) :
      GFX.ultra ? 0.92 : GFX.level === 'high' ? 0.84 : 0.75;
    if (!desktopSkipAA && gfx().msaa) desktopSkipAA = true;
    else if (QUAL > floor) {
      if (max) { FPSM.cap = QUAL; FPSM.capT = 30; }
      QUAL = Math.max(floor, QUAL - 0.1); resize();
    } else if (FX.on && (GFX.pick === 'auto' || GFX.level === 'mid')) FX.on = false;
    else return;
    perfCD = 2;
  } else if (avg < fast) {
    // Wait for three uninterrupted smooth windows before restoring an effect.
    // Restore native resolution first, then effects, MSAA and supersampling.
    desktopSmooth++;
    const native = Math.min(1, qualMax());
    if (QUAL >= native && (!FX.on || desktopSkipAA)) {
      if (desktopSmooth < 3 || avg > 0.0175) return;
      if (!FX.on) FX.on = true;
      else desktopSkipAA = false;
      desktopSmooth = 0; perfCD = 3;
    } else {
      const next = Math.min(QUAL < native ? native : qualMax(), QUAL + 0.1);
      if (next > QUAL && next < FPSM.cap - 0.01) { QUAL = next; resize(); perfCD = 3; desktopSmooth = 0; }
    }
  }
}
// frame-rate mode; best = the shortest frame time seen (the screen's refresh), cap = a resolution
// that was too slow, not tried again for a while (so it does not see-saw)
const FPSM = { pick: 'bal', best: 1 / 60, fps: 0, cap: 9, capT: 0, n: 0, acc: 0 };
try { if (localStorage.getItem('pkn-fps') === 'max') FPSM.pick = 'max'; } catch (e) { /* storage unavailable */ }
function frameDue(now, running) {
  if (!running || FPSM.pick !== 'bal') { nextFrameAt = 0; return true; }
  if (nextFrameAt && now + 0.5 < nextFrameAt) return false;
  if (!nextFrameAt) nextFrameAt = now;
  nextFrameAt += 1000 / 60;
  if (nextFrameAt <= now) nextFrameAt = now + 1000 / 60;
  return true;
}
function loop(now) {
  requestAnimationFrame(loop);
  const running = G.state === 'play' || G.state === 'title';
  if (!frameDue(now, running)) return;
  let rdt = lastT ? (now - lastT) / 1000 : 0.016; lastT = now;
  if (!(rdt > 0)) rdt = 0.016; rdt = Math.min(rdt, 0.1);
  if (running) {
    frozenFrames = 0;
    try { update(Math.min(0.05, rdt) * (G.over ? 0.35 : 1) * (G.state === 'play' ? paceK() * sungSlow(rdt) : 1), rdt); updateCamera(rdt); } catch (e) { frameErr(e, 'update'); }
  } else if (AO.open) { frozenFrames = 0; try { updateCamera(rdt); } catch (e) { frameErr(e, 'update'); } } else frozenFrames++;
  if (frozenFrames < 3 && !GPU_LOST.on) { try { render(); if (G.state !== 'title' && P.active) drawMini(); } catch (e) { frameErr(e, 'render'); } }
  try { hudUpdate(rdt); audioUpdate(); } catch (e) { frameErr(e, 'hud'); }
  if (running) {
    perfAcc += rdt; perfN++;
    FPSM.acc += rdt; FPSM.n++;
    if (FPSM.acc >= 0.5) { FPSM.fps = Math.round(FPSM.n / FPSM.acc); FPSM.acc = 0; FPSM.n = 0; }
    if (perfN >= 90) {
      const avg = perfAcc / perfN; perfAcc = 0; perfN = 0;
      FPSM.best = Math.max(1 / 360, Math.min(FPSM.best * 1.01, avg));
      if (FPSM.capT > 0) FPSM.capT -= avg * 90; else FPSM.cap = 9;
      const max = FPSM.pick === 'max', slow = max ? FPSM.best * 1.2 : 0.028, fast = max ? FPSM.best * 1.06 : 0.0175;
      if (avg >= fast) desktopSmooth = 0;
      adaptTrim(avg, max, slow);
      if (perfCD > 0) perfCD--;
      else if (!LOWEND && GFX.level !== 'low') adaptDesktop(avg, slow, fast, max);
      else if (LOWEND && GFX.pick === 'auto' && avg > 0.037 && QUAL <= 0.56 && GFX.level !== 'low') {
        GFX.auto = 'low'; gfxApply(); QUAL = 0.55; resize(); perfCD = 4;
      } else if (PHONE_HI && GFX.pick === 'auto' && avg < 0.018 && GFX.level === 'low' && QUAL >= 0.6) {
        GFX.auto = 'mid'; gfxApply(); QUAL = 0.63; FX.on = true; resize(); perfCD = 5;
      } else if (PHONE_HI && GFX.pick === 'auto' && avg < 0.018 && QUAL >= 0.72 && !FX.on) {
        FX.on = true; perfCD = 4;
      }
      else if (avg > slow && QUAL < (LOWEND ? 0.64 : 0.9) && FX.on && GFX.level !== 'high') { FX.on = false; perfCD = 2; }   // too slow: first the costly effects go (3a2-hieuung.js)
      else if (avg > slow && QUAL > 0.5) { if (max) { FPSM.cap = QUAL; FPSM.capT = 30; } QUAL = Math.max(0.5, QUAL - (LOWEND ? 0.08 : 0.15)); resize(); perfCD = 2; }
      else if (avg < fast && QUAL < qualMax() && QUAL + 0.1 < FPSM.cap - 0.01) { QUAL = Math.min(qualMax(), QUAL + 0.1); resize(); perfCD = 3; }
    }
  }
}
// (người dùng báo: chơi trên laptop thì game bị đứng màn hình) a fault inside one frame no longer
// stops every frame after it: it is reported (the first ones in the console, ERRS for the info
// screen) and the game goes on. A laptop card that runs out of memory loses the WebGL context: the
// game is saved where the player stands, the graphics go one level down, the page reloads and
// the game carries on from there by itself (pkn-resume).
const ERRS = { n: 0, last: '', t: -99 };
function frameErr(e, where) {
  ERRS.n++; ERRS.last = where + ': ' + ((e && e.message) || e);
  if (ERRS.n <= 3) console.error('[pkn] ' + ERRS.last + '\n' + String((e && e.stack) || '').split('\n').slice(1, 4).join('\n'));
  const now = performance.now() / 1000;
  if (now - ERRS.t > 12) { ERRS.t = now; try { toast('Có lỗi nhỏ, game vẫn chạy tiếp', 2); } catch (e2) { /* the HUD itself */ } }
}
const GPU_LOST = { on: false };
function gpuLost(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  if (GPU_LOST.on) return; GPU_LOST.on = true;
  const saved = saveCheckpoint();
  try {
    if (saved && G.state==='play') gameProgress.setItem('pkn-resume', JSON.stringify({t:Date.now()}));
    localStorage.setItem('pkn-gfx', GFX.level === 'high' ? 'mid' : 'low');
  } catch (e) { /* storage unavailable */ }
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;background:rgba(8,10,16,.88);color:#fff;font:600 17px system-ui,sans-serif;text-align:center;padding:24px';
  d.textContent = BEN_DEMO ? 'Đang tải lại Bến 07 với đồ họa nhẹ hơn…' : saved
    ? 'Đã lưu tiến trình. Đang tải lại với đồ họa nhẹ hơn…'
    : 'Đang khôi phục đồ họa ở mức nhẹ hơn…';
  document.body.appendChild(d);
  setTimeout(() => { try { location.reload(); } catch (e) { /* stays on the message */ } }, GAME_CONFIG.autoSave.reloadDelay*1000);
}
cv.addEventListener('webglcontextlost', gpuLost, false);
cv.addEventListener('webglcontextrestored', () => { try { location.reload(); } catch (e) { /* ignore */ } }, false);
// after a reload for a lost card: back into the game where the player stood (two minutes at most)
function resumeData(data) {
  let r = null;
  try { r = JSON.parse(gameProgress.getItem('pkn-resume') || 'null'); gameProgress.removeItem('pkn-resume'); } catch (e) { r = null; }
  if (!r || !(Date.now() - r.t < GAME_CONFIG.autoSave.resumeWindow*1000) || (data && data.inGame) || !loadSave()) return data;
  GPU_LOST.resumed = true;
  return Object.assign({}, data, { inGame: true, px: undefined, py: undefined });
}
function boot(data) {
  if (booted) return; booted = true;
  data = BEN_DEMO ? null : resumeData(data);
  resize(); buildMap(); fillKeys();
  if (!initRenderer()) { $('nogl').hidden = false; $('title').hidden = true; return; }
  const s = loadSave();
  if (s) { $('playBtn').textContent = 'CHƠI TIẾP'; $('newBtn').hidden = false; }
  $('loadBtn').hidden = !hasSlots(); if (!BEN_DEMO) xfBoot();
  showZBest(); benMenu();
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
    if (GPU_LOST.resumed) toast('Game đã tự tải lại, đồ họa hạ xuống mức ' + gfx().name, 4);
  }
}
try {
  const hot = window.claude && window.claude.hot;
  if (hot && typeof hot.snapshot === 'function') hot.snapshot(() => ({ inGame: G.state !== 'title' && P.active && !ZG.on, px: P.x, py: P.y }));
  // let the page paint the loading line before the city is built
  BOOT.p(1);
  const later = d => requestAnimationFrame(() => setTimeout(() => { boot(d); document.body.classList.remove('booting'); BOOT.more(); }, 20));
  if (hot && typeof hot.ready === 'function') hot.ready(later); else later((hot && hot.data) || {});
} catch (e) { boot({}); document.body.classList.remove('booting'); BOOT.more(); }
