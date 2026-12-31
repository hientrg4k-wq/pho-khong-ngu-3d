// node test/vo-dongtac.js — deterministic combat and skeletal motion without a build or WebGL.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// The game shares one script scope. Select only the simulation, rig and IK code
// so the real update and animation functions can run without loading the city.
const read = name => fs.readFileSync(path.join(__dirname, '..', 'src', name + '.js'), 'utf8');
function section(file, first, next) {
  const text = read(file), start = text.indexOf(first), end = text.indexOf(next, start + first.length);
  assert.ok(start >= 0 && end > start, 'Missing source section in ' + file + ' from ' + first + ' to ' + next);
  return text.slice(start, end);
}
const sources = [
  section('1-core', 'const TAU =', 'function mulberry32'),
  read('3k-rig'),
  section('3a-gl', 'function m34mul', 'function glTex'),
  section('3c-dyn', 'const GUN_Y =', 'function muzzleAt'),
  section('3l-body', 'function b64Arr', 'const RIG_SLIM0'),
  section('3l-body', 'const smooth01 =', 'function rigState'),
  section('3w2-gait', 'const gaitRun =', 'function gaitWay'),
  section('3w2-gait', 'const GB =', 'const GAIT_S ='),
  section('3w-people', 'const _ik =', 'const RP_SIT_ACTS'),
  section('0-config', 'const GAME_CONFIG =', 'const PLAYER_HP ='),
  section('0-config', 'const WEAP =', 'const GUN_K'),
  section('6-combat', 'const GUNS =', 'function gunAmmo'),
  section('6-combat', 'function combatUpdate', 'function zoneOf'),
  section('6zzq-dasung', 'const SUNG =', 'const SUNG_N ='),
  section('6zzq-dasung', 'function sungMag', 'function sungSpr'),
  section('6zzo2-dangvukhi', 'Object.assign(VK_GRIP', 'function vkPoleDraw'),
  read('6zzs-vothuat')
];
const noop = () => {};
const world = { wall: false };
const fixture = {
  assert, world, REDUCED_MOTION:false, GUN_AIM:{target:null}, CHIBI_HK: 1, VK_GRIP: {}, FP_SRC: null, MELEE_NOW: false,
  P: { fireCD: 0, weapon: 'fist', x: 0, y: 0, vx: 0, vy: 0, a: 0, aim: 0, active: true, look: {}, ammo: {} },
  G: { t: 1 }, IN: { codes: new Set(), mouse: {}, guard: false }, CLP: {}, NET: {},
  FIGHTPHYS: { on: false }, ZK: { walker: { r: 6 } },
  zombies: [], gangers: [], raiders: [], peds: [], cops: [],
  computeAim: () => 0, skK: () => 1, gymK: () => 1, leoHigh: () => false,
  solidAt: () => world.wall, hurtZombie: (z, dmg) => { z.hp -= dmg; },
  sfxSwing: noop, sfxHitMark: noop, camShake: noop, floatText: noop, nz: noop, tone: noop, vol: () => 0
};

function checks() {
  const moves = [];
  function tick(fire, frames = 1) {
    for (let i = 0; i < frames; i++) {
      const prev = VO.mv;
      G.t += 1 / 60;
      combatUpdate(1 / 60, { fire });
      if (VO.mv && VO.mv !== prev) moves.push(VO.mv.k);
    }
  }
  tick(true, 60);
  assert.deepEqual(moves, ['jab', 'cross', 'hook', 'kick'], 'Holding attack keeps the original chain');
  tick(false, 90);
  tick(true); tick(false, 10); tick(true); tick(false, 40);
  assert.deepEqual(moves.slice(4), ['jab', 'cross'], 'One buffered tap produces one follow-up');

  for (const input of ['touch', 'mouse', 'keyboard']) {
    tick(false, 70);
    IN.touch = IN.guard = input === 'touch';
    IN.mouse.aim = input === 'mouse';
    if (input === 'keyboard') IN.codes.add('NumpadDecimal');
    tick(true);
    assert.equal(VO.mv.k, 'upper', input + ' guard + attack');
    assert.ok(VO.st < 100, 'Uppercut spends stamina');
    IN.touch = IN.guard = IN.mouse.aim = false; IN.codes.clear();
  }
  tick(false, 70);
  const enemy = { kind: 'walker', x: 16, y: 0, hp: 500, look: {} };
  zombies.push(enemy); P.vx = 60;
  tick(true); assert.equal(VO.mv.k, 'knee');
  tick(false, 11); assert.equal(enemy.hp, 500, 'No damage before contact');
  tick(false, 3); assert.ok(enemy.hp < 500, 'Knee connects');
  const hp = enemy.hp;
  tick(false, 70); assert.equal(enemy.hp, hp, 'One hit per strike');
  world.wall = true; tick(true); tick(false, 70); world.wall = false;
  assert.equal(enemy.hp, hp, 'Wall blocks the knee');
  P.vx = 0; IN.guard = true; tick(false);
  assert.equal(voTake(15, 0, enemy), -1, 'Timed guard parries the blow');
  tick(true); assert.equal(VO.mv.k, 'throw', 'Counter takes priority over uppercut');
  IN.guard = false; tick(false, 90);
  tick(true); tick(false, 10); tick(true); P.weapon = 'sword'; tick(false, 12);
  P.weapon = 'fist'; tick(false);
  assert.equal(VO.mv, null, 'Weapon switch clears the buffered action');
  VO.g = 0.8; P.weapon = 'pistol';
  assert.equal(voMine(), undefined, 'Changing weapon releases guard immediately');
  VO.g = 0; P.weapon = 'fist';
  console.log('PASS · Liên hoàn, đỡ và phản đòn, móc lên, lên gối, đổi vũ khí');

  RQ = b64Arr(RIG.q, Int16Array); RTR = b64Arr(RIG.t, Int16Array);
  let frames = 0;
  function finite(label, p) {
    assert.ok(_rgBuf.every(Number.isFinite), label + ' at phase ' + p);
    frames++;
  }
  function punch(m, k, p) {
    rigPose(m ? 'Jog_Fwd_Loop' : 'Idle_Loop', p);
    voPose({ m }, { k, p, g: 0.6, contact: 1 }, {});
    finite(k, p);
  }
  for (const m of [0, 1]) for (const k of Object.keys(VO_MV)) {
    for (let i = 0; i <= 40; i++) punch(m, k, i / 40);
  }
  for (let i = 0; i <= 40; i++) {
    const p = i / 40;
    rigPose('Sword_Attack', p); voBlade({ swing: 1 - p }, false); finite('sword', p);
    rigPose('Jog_Fwd_Loop', p); voBlade({ swing: 1 - p }, true); finite('pole', p);
    rigPose('Idle_Loop', p); voImpact(P, 1, 0, 0.8, i % 2); G.t += p * 0.4;
    voRecoil(P.look, {}); finite('recoil', p);
  }
  function point(bone) {
    const g = RG[RB[bone]];
    return [g[3], g[7], g[11]];
  }
  function rise(k, bone, start) {
    punch(0, k, start); const y = point(bone)[1];
    punch(0, k, VO_HIT); return point(bone)[1] - y;
  }
  assert.ok(rise('upper', 'hand.R', 0.2) > 0.2, 'Rear hand rises through the uppercut');
  assert.ok(rise('knee', 'shin.R', 0) > 0.2, 'Knee lifts away from idle stance');
  console.log('PASS · ' + frames + ' khung xương cận chiến và phản ứng va chạm');

  // Same neutral aim and closed-palm offset used to attach the gun in rigModels.
  const gunStart = frames, hand = RB['hand.R'];
  rigPose('Pistol_Aim_Neutral', 0);
  const palm = m34pt(rigOut(new Float32Array(12), hand), [-0.33, 0.95, 0.06]);
  RIGC.gun = {};
  for (const gun of ['pistol', 'shotgun', 'rifle', 'smg']) {
    const [x, y] = VK_GRIP[gun];
    RIGC.gun[gun] = rigAttach(hand, [palm[0] - x * GUN_S, palm[1] - y * GUN_S, palm[2]], GUN_S);
  }
  const gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  const st = { drawAt: G.t, m: 0, v: 0 };
  for (let i = 0; i <= 40; i++) {
    const p = i / 40;
    G.t = st.drawAt + p * 0.4;
    rigPose('Pistol_Aim_Neutral', 0);
    vkSidearm(st, { gun: 'pistol', kb: 0.6 }, 1 - p);
    finite('draw and brace', p);
  }
  assert.ok(gap(point('hand.L'), point('hand.R')) < 0.14, 'Support hand braces the pistol');
  const shell = [];
  for (let i = 0; i <= 40; i++) {
    const p = i / 40;
    rigPose('Pistol_Aim_Neutral', 0);
    SUNG.re = { one: true, t: p, T: 1 };
    vkShell({ gun: 'shotgun', re: sungRe() });
    shell.push(point('hand.L')); finite('shell', p);
  }
  assert.ok(gap(shell[0], shell[15]) > 0.12, 'Reload reaches toward the belt');
  assert.ok(gap(shell[0], shell[40]) < 0.002, 'Consecutive shell cycles join smoothly');

  P.weapon = SUNG.actK = 'shotgun'; P.ammo.shotgun = 12; SUNG.mag.shotgun = 4;
  SUNG.re = null; SUNG.shotT = G.t;
  const rest = VK_FORE.shotgun.slice(), travel = [], grip = [];
  for (let i = 0; i <= 40; i++) {
    const p = i / 40;
    G.t = SUNG.shotT + WEAP.shotgun.rate * p;
    const o = { gun: 'shotgun', pump: sungPump() };
    travel.push(o.pump);
    assert.equal(vkSupport(o)[0], rest[0] - o.pump, 'Hand target tracks the sliding grip');
    rigPose('Pistol_Aim_Neutral', 0); vkGunHands(st, o, 0);
    grip.push(point('hand.L')); finite('pump', p);
  }
  assert.ok(!travel[0] && travel[17] > 1 && !travel[40], 'Grip pulls back then returns');
  assert.ok(gap(grip[0], grip[17]) > 0.025, 'Wrist follows the sliding grip');
  assert.deepEqual(VK_FORE.shotgun, rest, 'Base grip stays unchanged');
  assert.equal(SUNG.mag.shotgun, 4, 'Animation does not consume ammo');
  G.t = SUNG.shotT + WEAP.shotgun.rate * 0.44;
  SUNG.re = { one: true }; assert.equal(sungPump(), 0, 'Reload suppresses pump');
  SUNG.re = null; SUNG.mag.shotgun = 0; assert.equal(sungPump(), 0, 'Empty gun suppresses pump');
  SUNG.mag.shotgun = 4; P.weapon = 'pistol'; assert.equal(sungPump(), 0, 'Switch cancels pump');
  console.log('PASS · ' + (frames - gunStart) + ' khung rút súng, tì hai tay, nạp đạn và kéo ốp trượt');

  const heldStart = frames;
  // Reconstruct palm centres in body metres, independently of the gun IK.
  const palmCentre = side => {
    const M = rigOut(new Float32Array(12), RB['hand.' + side], 0);
    const q = m34pt(M, [side === 'R' ? -0.33 : 0.33, 0.95, 0.06]);
    return [-q[2]/RIG.scale, q[1]/RIG.scale, q[0]/RIG.scale];
  };
  const poses = [];
  for (const gun of ['shotgun', 'rifle', 'smg']) {
    const state = { drawAt:G.t, m:0, v:0 };
    const hold = (lo,kb) => {
      rigPose('Pistol_Aim_Neutral', 0);
      const o = {gun,kb};
      vkGunHands(state,o,lo);
      finite(gun,lo);
      const right = palmCentre('R'), left = palmCentre('L');
      assert.ok(gap(right,vkGunPt(gun,VK_GRIP[gun]))<0.001, gun+' stays in the trigger hand');
      const error = gap(left,vkGunPt(gun,vkSupport(o)));
      assert.ok(error<0.02, gun+' support palm gap '+error+' at '+lo);
      return right;
    };
    const draw = hold(1,0);
    for (let i=1;i<=40;i++) {
      const p=i/40;
      G.t=state.drawAt+p*GAME_CONFIG.hold.draw;
      hold(1-p,0);
    }
    const aim=hold(0,0), kick=hold(0,1);
    assert.ok(kick[2]<aim[2]-0.005,gun+' recoils toward the shoulder');
    for(let i=1;i<=20;i++) hold(0,1-i/20);
    assert.ok(gap(hold(0,0),aim)<0.001,gun+' returns to its sight line');
    poses.push({gun,draw,aim,kick});
    state.m=1; state.v=55;
    for(let i=0;i<24;i++) {state.gp=TAU*i/24; hold(1,0);}
  }
  for (const [i,a] of poses.entries()) for (const b of poses.slice(i+1)) {
    for(const key of ['draw','aim','kick']) {
      assert.ok(gap(a[key],b[key])>0.001,a.gun+' and '+b.gun+' differ at '+key);
    }
  }
  for(const blade of ['sword','machete','axe']) {
    const state={m:0,v:0};
    const carry=ready=>{
      rigPose('Sword_Idle',0);
      vkCarryBlade(state,{blade,rdy:ready},1/60);
      finite(blade,ready);
      return point('hand.R');
    };
    const idle=carry(false);
    for(let i=0;i<40;i++) carry(true);
    const guard=carry(true);
    assert.ok(guard[1]>idle[1]+0.06,blade+' rises into guard');
    for(let i=0;i<60;i++) carry(false);
    assert.ok(gap(idle,carry(false))<0.01,blade+' settles to idle');
  }
  console.log('PASS · '+(frames-heldStart)+' khung cầm súng dài, vai chịu giật và thủ thế cận chiến');
  // Each close-range variant uses its parent strike's timing and damage. The
  // locked pose must survive movement across the range threshold during wind-up.
  const comboStart = frames;
  P.weapon = 'fist';
  for (const [k, d, style] of [['jab', 14, 'body'], ['hook', 15, 'elbow'],
    ['kick', 15, 'low'], ['kick', 18, 'round'], ['kick', 24, 'push']]) {
    G.t += 1;
    enemy.x = d; enemy.hp = 1000;
    P.vx = P.vy = 0; VO.tap = false; VO.step = VO_CHAIN.indexOf(k); VO.last = G.t;
    voPunch();
    assert.equal(voMine().style, style);
    const m = VO.mv;
    assert.equal(m.M, VO_MV[k]);
    enemy.x = 18;
    voTick(m.M.h - 0.001);
    assert.equal(enemy.hp, 1000);
    assert.equal(voMine().style, style);
    voTick(0.002);
    assert.ok(Math.abs(enemy.hp - (1000 - WEAP.fist.dmg * m.M.dmg)) < 1e-6, style + ' impact');
    voTick(m.M.T);
  }
  assert.equal(voStyle('jab', 18), null);
  assert.equal(voStyle('hook', 18), null);
  for (const weapon of ['sword', 'machete', 'spear', 'pigknife']) {
    P.weapon = weapon;
    const w = WEAP[weapon], thrust = weapon === 'spear' || weapon === 'pigknife';
    enemy.x = 14;
    assert.equal(voBladeStart(w, enemy), thrust ? 'lowThrust' : 'diagonal');
    G.t += w.rate + 1;
    enemy.x = 26;
    assert.equal(voBladeStart(w, enemy), thrust ? 'highThrust' : null);
    G.t += w.rate;
    assert.equal(voBladeStart(w, enemy), thrust ? 'lowThrust' : 'backhand');
  }
  P.weapon = 'fist';
  RIGC.palmR = [-0.33, 0.95, 0.06];
  const atContact = {}, follow = {};
  for (let i = 0; i <= 40; i++) {
    const p = i / 40;
    for (const [k, style, bone] of [['jab', 'straight', 'hand.L'], ['jab', 'body', 'hand.L'],
      ['hook', 'hook', 'forearm.L'], ['hook', 'elbow', 'forearm.L'], ['kick', 'low', 'foot.R'],
      ['kick', 'round', 'foot.R'], ['kick', 'push', 'foot.R']]) {
      rigPose('Idle_Loop', p);
      voPose({m:0}, {k, p, style, g:0.6, contact:1}, {});
      finite(style, p);
      if (p === VO_HIT) atContact[style] = point(bone);
    }
    for (const bladeStyle of ['backhand', 'diagonal', 'lowThrust', 'highThrust']) {
      const pole = bladeStyle.endsWith('Thrust'), o = {bladeStyle, swing:1-p};
      rigPose(pole ? 'Idle_Loop' : 'Sword_Attack', p);
      voBlade(o, pole);
      if (pole) vkPole({pk:1}, {near:true,dt:1/60}, o);
      finite(bladeStyle, p);
      if (p === VO_HIT) atContact[bladeStyle] = point('hand.R');
      if (p === 0.75) follow[bladeStyle] = point('hand.R');
    }
  }
  const a = atContact;
  assert.ok(a.body[1] < a.straight[1] - 0.15, 'Body punch reaches lower');
  assert.ok(gap(a.elbow, a.hook) > 0.08, 'Elbow has a separate trajectory');
  assert.ok(a.low[1] < a.push[1] - 0.12 && gap(a.round, a.push) > 0.12, 'Distinct kicks');
  // Paths cross near mid-swing, so verify the approach AND follow-through.
  assert.ok(a.diagonal[0] < a.backhand[0] - 0.15 && follow.diagonal[0] > follow.backhand[0] + 0.3);
  assert.ok(a.highThrust[1] > a.lowThrust[1] + 0.1, 'Height of the pole');
  assert.ok(vkFpHold(0.75, 'backhand')[3] < 0 && vkFpHold(0.25, 'backhand')[3] > 0);
  assert.ok(vkFpHold(0.25, 'diagonal')[2] < vkFpHold(0.25)[2] - 0.6);
  assert.deepEqual(vkFpHold(0, 'backhand'), vkFpHold(0));
  console.log('PASS · '+(frames-comboStart)+' khung đòn theo cự ly, hướng chém và đâm, thời điểm và sát thương');
}

Function(...Object.keys(fixture), ['"use strict";', ...sources, '(' + checks.toString() + ')();'].join('\n'))(...Object.values(fixture));
