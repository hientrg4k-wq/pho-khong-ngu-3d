'use strict';
// Thông số chung. Khoảng cách theo đơn vị bản đồ, thời gian tính bằng giây.
const GAME_CONFIG = Object.freeze({
  market: Object.freeze({
    cost:16000, delivery:14, arrival:4, wetDelay:7, disruption:8, around:430,
    tariff:1000, prices:[22000,21000,20000,21000], peak:[[11,14],[17,21]],
    busy:2, ally:1, damp:0.8, interval:24, carton:6, packs:3, warn:0.52,
    gate:28, minSpawn:12, clearance:5, maxTotal:1000000000
  }),
  streetTeam: Object.freeze({
    legTime:5.4, armTime:4.3, limp:0.62, stride:0.17, armSpread:0.103,
    armLow:8.6, armHigh:13.5, armSide:1.65, armEdge:3.9, recover:1.3,
    parryDistance:27, facing:0.56, stepOut:17, guard:0.25, reply:0.12, rest:2.4,
    margin:9, sidestep:0.26, retry:0.14,
    reach:22, rescue:165, threat:350, health:0.5, helpRate:2, playerReach:40
  }),
  wheels: Object.freeze({
    // Vận tốc va chạm theo đơn vị bản đồ/giây, tải so với sedan, thời gian theo giây.
    onset: 145, crush: 215, massMin: 0.5, massMax: 1.65, warn: 0.5,
    center: 0.18, axle: 0.62, side: 0.48, pull: 0.036, rearPull: 0.4,
    gripLoss: 0.24, drag: 0.18, brakeWear: 0.19, wetBrake: 0.18,
    heavy: 0.045, maxLoad: 3, roughBrake: 0.46, flatten: 0.23, toe: 0.13,
    skidWet: 0.56, skidGrip: 0.72, skidSpeed: 170, skidSteer: 0.71,
    skidBrake: 0.82, skidTime: 0.24
  }),
  rescue: Object.freeze({
    limit:2, wall:240, merge:130, witness:260, call:2, wait:18, service:3.5,
    remote:22, timeout:38, dispatch:540, arrive:95, unload:18, clear:180,
    walk:36, reach:17, fast:95, slow:43, speed:13, alert:320, width:64,
    detour:175, space:365, pass:3.2, rain:0.18, fog:0.28
  }),
  residents: Object.freeze({
    meet: 63, leave: 106, witness: 145, scare: 48, greetGap: 12, pause: 2.8,
    shelterW: -9, shelterSpeed: 14, duty: 8, minTrust: -4, maxTrust: 4,
    night: 5, lunch: 12, dinner: 18, breakMinutes: 25, list: 6, countLimit: 999,
    ageMin: 23, ageRange: 32, mature: 40, seed: 4982
  }),
  world: Object.freeze({
    step:0.25, distances:[500,1500,4000], rain:0.36, dry:0.16, severe:150,
    cluster:360, repeat:18, limit:6, expiry:120, soundBarrier:0.28, soundReach:900
  }),
  outskirts: Object.freeze({ homes: 68, fields: 38, verge: 24, gap: 18, seed: 73191 }),
  climate: Object.freeze({
    // Dải mưa trôi về đông nam cùng hướng mây và hạt mưa. Đơn vị thế giới / giây.
    speed: 52, drift: 0.42, radius: 2110, detail: 830, carry: 1060, horizon: 1240,
    rainRate: 0.095, cloudRate: 0.082, mistRate: 0.092, windRate: 0.085,
    temperature: { snow:-18, pine:-6, volcano:9, canyon:5, desert:5, swamp:-2, bamboo:-2, hills:-1, coast:-1 }
  }),
  landscapes: Object.freeze({
    // Tâm và bán trục của các vùng chồng lấn. Đông bắc và phía bắc cùng có đèo tuyết.
    lobes: {
      swamp:[[1610,-2190,2370,1730]], bamboo:[[4070,-2430,2080,1710]],
      snow:[[4550,-4790,1740,2040],[9550,-5060,2020,2410]],
      pine:[[1900,-4650,2590,2360],[9380,-1920,1960,2740],[-2230,-4040,3430,2430]],
      volcano:[[6540,-4680,1710,1840]], canyon:[[6680,-2320,2000,1950],[9610,1040,1660,2440]],
      hills:[[9680,4050,2020,2780],[1260,8140,2030,1570]],
      desert:[[1340,9920,1940,1540],[9670,7160,1810,2250]],
      coast:[[9720,10090,2450,1860],[5250,10210,3750,1450]]
    },
    warp: 1050, detail: 290, core: 0.34, falloff: 1.19, slope: 0.21,
    relief: 88, bank: 405, shore: 150, groves: 170, seed: 92807
  }),
  peninsula: Object.freeze({ shore: 425, coves: 140, join: 320, trees: 108, verge: 94 }),
  links: Object.freeze({
    bend: 390, step: 220, shoulder: 22, valley: 168, slope: 490, lamp: 310,
    // Điểm đầu và cuối thuộc các đường cũ. Ngã ba trong rừng dùng chung một tọa độ.
    lines: [
      [[-1300,-500],[-1210,-960],[-800,-1300],[450,-1350]],
      [[-1440.9,6514.3],[-1160,6620,140],[-900,6630],[-400,6630]],
      [[-400,6435],[-400,6630]],
      [[-400,6630],[440,6630]],
      [[-3600,6200],[-4340,6490],[-5520,6320],[-6190,6460],[-6820,6488]],
      [[-3600,-500],[-3600,-1620],[-3330,-2220],[-3400,-3460]],
      [[-3400,-3460],[-2590,-3580],[-1680,-3320],[-790,-3530],[450,-3500]],
      [[-3400,-3460],[-3940,-3840],[-4220,-4370],[-4900,-4800]],
      [[1320,-625],[1390,-1350]], [[2200,-625],[2200,-1350]],
      [[5280,-625],[5210,-1350]], [[6600,-625],[6600,-1350]],
      [[440,6435],[440,6630]], [[440,6630],[450,7250]], [[1320,6435],[1320,7250]],
      [[2200,6435],[2290,7250]], [[6160,6435],[6160,7250]],
      [[1390,-1350],[1400,-1460],[1510,-1780],[1510,-1890],[1480,-1995],[1180,-2530],[840,-3070],[800,-3180],[800,-3290],[840,-3500]],
      [[5210,-1350],[5180,-1810],[5200,-2120],[5130,-2580],[5110,-2880],[5050,-3190],[5020,-3500]],
      [[2290,7250],[2290,7540],[2340,8000],[2370,8300],[2340,8700],[2310,8900]],
      [[2310,8900],[2250,9200],[2250,9350],[2410,9950],[2410,10200],[2370,10550]],
      [[7130,7250],[7130,7550],[7170,8150],[7120,8900]],
      [[7120,8900],[7110,9050],[6990,9350],[6740,9800],[6650,10100],[6580,10400],[6570,10550]]
    ]
  }),
  // Last pass over the picture. aa: edge smoothing, vib: life for dull colours, split: warm light and cool shade, calm: tames neon.
  grade: Object.freeze({aa:0.7, vib:0.16, split:0.05, calm:0.16}),
  laptop: Object.freeze({
    facade:2048,
    pixels:1920*1080, q0:1, qmax:1, view:1.2, traffic:46, peds:56,
    shadow:2048, shadowR:590, msaa:2, rain:1480, ripples:220, sharp:0.5,
    city:Object.freeze({mib:256, frame:4, near:360, ahead:2600, jump:240, lod:Object.freeze([1000,1850])}),
    grade:Object.freeze({aa:0.8, vib:0.24, split:0.07, calm:0.2}),
    // Close-up people: hair strands, skin, cloth folds (0 = off), how far they reach, body mesh ranges.
    people:Object.freeze({hair:1, skin:1, cloth:1, reach:150, lod:Object.freeze([104,205,390])}),
    // soft: shadow samples (0 = the plain edge). lamps: street light map (3a7-den.js), pool: how much of the painted pools it replaces.
    // light: sun and sky strength on a clear day, gold: colour of the low sun.
    soft:9, lamps:Object.freeze({size:128, span:1280, reach:2.7, power:0.72, pool:0.66}),
    light:Object.freeze({sun:1.24, fill:0.87, gold:1}),
    // env: panorama for reflections (3a8-phanchieu.js), painted at most every `every` seconds after `step` units.
    env:Object.freeze({mute:0.6, width:512, height:128, every:0.4, step:36, range:900})
  }),
  // iPhone 17 Pro Max and other phones, by level (2-game.js, MOBILE_GFX).
  phone: Object.freeze({
    mid:Object.freeze({city:Object.freeze({mib:64, frame:2, near:240, ahead:1900, jump:220, lod:Object.freeze([620,1150])}),
      people:Object.freeze({hair:0.8, skin:0.65, cloth:0.6, reach:50, lod:Object.freeze([0,56,150])}),
      soft:0, lamps:Object.freeze({size:64, span:900, reach:2.5, power:0.66, pool:0.6}), light:Object.freeze({sun:1.14, fill:0.92, gold:0.8}),
      env:Object.freeze({mute:0.6, width:256, height:64, every:0.8, step:60, range:600}), grade:Object.freeze({aa:0.7, vib:0.22, split:0.06, calm:0.18})}),
    high:Object.freeze({city:Object.freeze({mib:80, frame:3, near:280, ahead:2100, jump:220, lod:Object.freeze([700,1300])}),
      people:Object.freeze({hair:0.85, skin:0.75, cloth:0.7, reach:62, lod:Object.freeze([0,66,165])}),
      soft:6, lamps:Object.freeze({size:96, span:1080, reach:2.6, power:0.7, pool:0.6}), light:Object.freeze({sun:1.18, fill:0.9, gold:0.9}),
      env:Object.freeze({mute:0.6, width:384, height:96, every:0.6, step:48, range:700}), grade:Object.freeze({aa:0.7, vib:0.22, split:0.06, calm:0.18})}),
    ultra:Object.freeze({city:Object.freeze({mib:96, frame:3, near:300, ahead:2300, jump:220, lod:Object.freeze([760,1400])}),
      people:Object.freeze({hair:1, skin:0.9, cloth:0.85, reach:78, lod:Object.freeze([0,78,185])}),
      soft:8, lamps:Object.freeze({size:128, span:1200, reach:2.7, power:0.72, pool:0.66}), light:Object.freeze({sun:1.2, fill:0.88, gold:1}),
      grade:Object.freeze({aa:0.75, vib:0.24, split:0.07, calm:0.2})})
  }),
  impact: Object.freeze({
    duration:0.39, peak:0.069, headPeak:0.045, lag:0.033, release:0.25,
    reduced:0.32, kneeDip:0.119, fall:0.45, stand:0.72, settleClip:1.55,
    shotScale:76, wallScale:88, impulse:1800, min:0.26, max:1.13,
    // Rig metres from root to the contact surface, including opponent depth.
    reach:Object.freeze({round:1.14, low:1.02, push:1.09, body:0.83, elbow:0.68}),
    maxStep:0.46
  }),
  moves: Object.freeze({body:17, elbow:17, low:16, round:22,
    // Step-in speed towards the opponent, least and most. brake: how fast legs slow down (moveStep).
    lunge:Object.freeze({min:26, max:90, brake:150})}),
  // Đòn của vũ khí cận chiến (6zzs3-donvukhi.js). link: nghỉ quá số giây này thì về đòn đầu. hit: trúng ở phần nào của đòn,
  // không sớm hơn hitMin, không muộn hơn hitMax. step: địch xa hơn tầm chừng này vẫn bước tới. meet: dừng cách địch mấy phần tầm.
  blade: Object.freeze({link:0.44, hit:0.42, hitMin:0.09, hitMax:0.3, step:14, meet:0.8, quake:1100}),
  hold: Object.freeze({
    draw:0.32, grip:0.16, shoulder:0.15,
    // Stock offset, recoil travel, low-ready pitch and carry height in rig space.
    rifle:Object.freeze([0.27,0.037,-0.61,0.016]),
    smg:Object.freeze([0.245,0.027,-0.42,0.043]),
    shotgun:Object.freeze([0.273,0.058,-0.73,0.003]),
    lmg:Object.freeze([0.265,0.044,-0.56,-0.012]),
    sniper:Object.freeze([0.29,0.046,-0.55,0.015]),
    rocket:Object.freeze([0.20,0.028,-0.38,0.076])
  }),
  gunAim: Object.freeze({
    assist:0.075, auto:0.23, hold:1.28, attackBias:0.69, heldBias:0.54,
    distanceBias:0.15, chest:11, maxRays:5, near:11, maxRange:400
  }),
  expression: Object.freeze({rest:0.2, phone:64, range:116, close:0.066, open:0.122, syllable:24, response:22}),
  autoSave: Object.freeze({interval:8, resumeWindow:120, reloadDelay:1.5}),
  mobile: Object.freeze({mapScale:0.08, cityMiB:48, trimFrames:12, holdFrames:8}),
  // City districts on the graphics card (3a5-pho.js). mib: how much may stay there, frame: MiB sent in one frame, near: closer ones
  // never wait, ahead: how far round the player they are fetched early, jump: a camera cut, lod: from here on without tiny / small
  // triangles. area: what counts as tiny and small (square units).
  // Small cuts on a busy frame (adaptTrim in 4-ui.js). at: average frame time in seconds that starts cut 1 and cut 2.
  // The other rows say how much is kept without a cut, at cut 1 and at cut 2.
  ease: Object.freeze({at:Object.freeze([0.0205,0.0245]), soft:Object.freeze([1,0.6,0]), far:Object.freeze([1,0.8,0.6]),
    people:Object.freeze([1,0.8,0.55]), env:Object.freeze([1,0.6,0.35])}),
  city: Object.freeze({area:Object.freeze([0.5,1.8]),
    pc:Object.freeze({mib:384, frame:6, near:420, ahead:3000, jump:260, lod:Object.freeze([1150,2100])}),
    phone:Object.freeze({mib:48, frame:2, near:260, ahead:0, jump:220, lod:Object.freeze([520,1000])})}),
  service: Object.freeze({
    walk:34, carry:24, order:2.4, confirm:1.6, prep:4.8, handoff:1.9,
    pay:1.8, meal:7.2, rest:4, repeat:22
  }),
  streetLife: Object.freeze({
    impact:105, impactRadius:150, witness:160, recoil:0.62, glance:1.65,
    quiet:0.85, answerDelay:1.6, phoneCycle:3.1, gestureCycle:2.75, sipCycle:4.5,
    replyMin:0.23, replyMax:0.46, subtitleTail:0.4
  }),
  // Băng đảng ngoài phố. onlyBack: chỉ đánh khi người chơi (hoặc đồng đội) đánh người của họ trước;
  // va vào, chĩa súng, lấy xe, vào nhà, xịt tường thì họ chỉ nói. Cảnh đánh nhau trong nhiệm vụ giữ nguyên.
  // hq: ô phố của bốn trụ sở [cột, hàng, mép trên T / mép dưới B]. gap: hai nhóm khác băng đi tuần cách nhau ít nhất.
  // xe đàn em bị kẹt: đứng im bao lâu thì tính đường thoát, chạy chậm tới tốc độ nào khi thoát
  convoy: Object.freeze({wedgeT:2, wedgeSpeed:70}),
  gangs: Object.freeze({
    onlyBack:true, grumble:8, gap:700,
    hq:Object.freeze([[2, 1, 'B'], [11, 11, 'B'], [11, 2, 'T'], [2, 12, 'B']])
  }),
  // Người đi đường bị đánh: chịu được vài đòn rồi mới ngã, và biết đánh lại (6zzs2-danhlai.js).
  pedFight: Object.freeze({
    hp:90, rest:12, getUp:0.5,        // sức chịu đòn (đấm thẳng trừ 18, đá trừ 35), nghỉ rest giây thì hồi lại
    tough:Object.freeze({timid:0.7, calm:0.9, cheerful:0.9, grumpy:1.1, brave:1.3}),
    dare:Object.freeze({timid:0, calm:0.6, cheerful:0.6, grumpy:1, brave:1}),   // khả năng đánh lại
    armed:0.4,                        // người chơi cầm đao thì khả năng đánh lại nhân số này
    max:4, time:14, lose:170,         // số người đánh cùng lúc, đánh tối đa bao lâu, bỏ cuộc ở khoảng cách nào
    speed:52, reach:11, rateMin:0.8, rateMax:1.5, dmg:8,
    push:22, stagger:0.24, fall:120
  }),
  quay: Object.freeze({
    x:2926, y:3504, hour:15*60+40, color:'#353b43',
    orbitDelay:.9, orbitEnd:10.8, yaw:2.21, sweep:1.47,
    pitch:.156, dip:.185, lift:.082, distance:57, targetHeight:15,
    stopSpeed:3, throttle:.02, steering:.06, cruiseSpeed:165, fov:60
  })
});

// Nhân vật và cách di chuyển
const PLAYER_HP = 300;
const MOVE = { walk: 17, jog: 36, run: 90, crouch: 12, cover: 13, grav: 98, moon: 16.2, jump: 30, jumpRun: 27, jumpMoon: 36 };
const FOOT_K = 0.52;
const MATE_RUSH = 1.32;   // đồng đội ở xa anh hơn 16 m thì chạy nhanh thêm chừng này để theo kịp MOVE.run

// Vận tốc, gia tốc, phanh và độ bền xe cơ bản
const MODEL_DEF = {   // body styles with their own size and speed (more in 6zo-nguoiviet.js)
  // the army's troop carrier (a van to the rest of the game: its doors, seats, unloading); noflip: it never rolls over
  apc: { L: 62, W: 27, max: 370, acc: 235, brake: 540, turn: 2.05, grip: 9.5, mass: 3.4, hp: 480, cruise: [190, 240], noflip: true },
};
const VDEF = {
  moto: { L: 26, W: 10, max: 400, acc: 340, brake: 640, turn: 3.4, grip: 11, mass: 0.35, hp: 45, cruise: [190, 250] },
  hatch: { L: 38, W: 17, tw: 20, max: 410, acc: 270, brake: 560, turn: 2.8, grip: 9.5, mass: 0.85, hp: 90, cruise: [210, 260] },
  sedan: { L: 44, W: 17.5, tw: 21, max: 450, acc: 280, brake: 600, turn: 2.6, grip: 9, mass: 1, hp: 100, cruise: [220, 270] },
  taxi: { L: 44, W: 17, tw: 21, max: 460, acc: 290, brake: 600, turn: 2.65, grip: 9, mass: 1, hp: 100, cruise: [240, 290] },
  sport: { L: 46, W: 19.5, tw: 22, max: 620, acc: 430, brake: 720, turn: 2.75, grip: 10.5, mass: 1, hp: 85, cruise: [250, 310] },
  van: { L: 58, W: 21.5, tw: 25, max: 340, acc: 190, brake: 480, turn: 2.1, grip: 8, mass: 2, hp: 150, cruise: [180, 230] },
  bus: { L: 86, W: 24.5, tw: 28, max: 300, acc: 140, brake: 420, turn: 1.6, grip: 8, mass: 3.6, hp: 220, cruise: [160, 200] },
  police: { L: 46, W: 18.6, tw: 22, max: 560, acc: 380, brake: 700, turn: 2.8, grip: 10.5, mass: 1.2, hp: 140, cruise: [220, 270] },
};

// Vũ khí, sức chịu đòn và điểm Đêm Zombie
const WEAP = {
  fist: { name: 'Tay không', short: 'ĐẤM', rate: 0.36, dmg: 34, range: 60, melee: true },
  pistol: { name: 'Súng ngắn', short: 'SÚNG NGẮN', rate: 0.3, dmg: 38, range: 440, spread: 0.03, pellets: 1, pick: 24, len: 8, tip: 10.6 },
  smg: { name: 'Tiểu liên', short: 'TIỂU LIÊN', rate: 0.085, dmg: 20, range: 380, spread: 0.075, pellets: 1, pick: 90, len: 11, tip: 10.7 },
  shotgun: { name: 'Súng hoa cải', short: 'HOA CẢI', rate: 0.8, dmg: 20, range: 250, spread: 0.3, pellets: 7, pick: 10, len: 13, tip: 13.6 },
  rifle: { name: 'Súng trường', short: 'SÚNG TRƯỜNG', rate: 0.24, dmg: 52, range: 640, spread: 0.012, pellets: 1, pick: 30, len: 16, tip: 15 },
  // blades: melee, reach in front of the body and the half-angle of the cut; owned for good once picked up
  sword: { name: 'Kiếm', short: 'KIẾM', verb: 'CHÉM', rate: 0.42, dmg: 60, range: 70, reach: 19, arc: 1.15, melee: true, blade: true },
  spear: { name: 'Thương', short: 'THƯƠNG', verb: 'ĐÂM', rate: 0.6, dmg: 58, range: 80, reach: 28, arc: 0.45, melee: true, blade: true },
  machete: { name: 'Đao', short: 'ĐAO', verb: 'CHÉM', rate: 0.55, dmg: 80, range: 66, reach: 17, arc: 1.4, melee: true, blade: true },
  // the bikers' weapons (6n-bikers.js): a long knife lashed to a pole (thrust, the longest reach), and
  // beer bottles thrown in an arc that smash where they land (throw: counted like ammo, BOTTLES below)
  pigknife: { name: 'Dao phóng lợn', short: 'PHÓNG LỢN', verb: 'ĐÂM', rate: 0.62, dmg: 70, range: 92, reach: 32, arc: 0.5, melee: true, blade: true },
  bottle: { name: 'Vỏ chai bia', short: 'CHAI BIA', verb: 'NÉM', rate: 0.6, dmg: 46, range: 300, pick: 6, throw: true, len: 4, tip: 6 },
};
const GUN_K = 0.7;
const NPC_TOUGH = 1.5;
const WEAP_COP = { dmg: 6, range: 340, spread: 0.12, pellets: 1, len: 8, tip: 10.6 };
const ZK = {
  walker: { hp: 100, spd: [42, 56], dmg: 9, r: 8, score: 10 },
  runner: { hp: 70, spd: [92, 112], dmg: 7, r: 8, score: 15 },
  tank: { hp: 420, spd: [30, 36], dmg: 22, r: 12, score: 60 },
  king: { hp: 6000, spd: [38, 44], dmg: 40, r: 22, score: 1000 },
};
const ZEV_WAVES = 5, ZEV_PRIZE = 200000;
const BRAWL_HP = 500, BRAWL_FLEE = 10;

// Kinh tế, điểm kinh nghiệm và giới hạn kỹ năng
const ECO = { start: 200000, xe: 10, sung: 5, ao: 5, nha: 10, coso: 8, thu: 5, do: 3, bang: 10 };
const LV_MAX = 28;
const SKILLS = [
  { k: 'lai', name: 'LÁI XE', c: '#5fc8ff', L: [
    { id: 'lop', name: 'Tay lái lụa', what: 'xe bám đường hơn', v: 0.05, u: '%' },
    { id: 'nitro', name: 'Bơm nitro', what: 'nitro tốn ít, nạp nhanh hơn', v: 0.2, u: '%' },
    { id: 'giuxe', name: 'Giữ xe', what: 'va chạm ít hư xe hơn', v: -0.15, u: '%' } ] },
  { k: 'danh', name: 'ĐÁNH NHAU', c: '#ff7a5c', L: [
    { id: 'don', name: 'Đòn nặng', what: 'đấm, chém mạnh hơn', v: 0.15, u: '%' },
    { id: 'da', name: 'Da dày', what: 'trúng đòn mất ít máu hơn', v: -0.1, u: '%' },
    { id: 'sung', name: 'Tay súng vững', what: 'súng đỡ tản, bớt giật, nạp nhanh, đau hơn', v: 0.08, u: '%' } ] },
  { k: 'buon', name: 'BUÔN BÁN', c: '#7bd88f', L: [
    { id: 'gia', name: 'Mặc cả', what: 'mua gì cũng rẻ hơn', v: -0.06, u: '%' },
    { id: 'cong', name: 'Khéo miệng', what: 'tiền công việc nhiều hơn', v: 0.1, u: '%' },
    { id: 'loc', name: 'Có lộc', what: 'cơ sở, bảo kê thu nhiều hơn', v: 0.15, u: '%' } ] },
];
const SK_MAX = 3;

const XP_RULES = Object.freeze({
  base:60, perLevel:40, incomeLimit:120, incomeUnit:1500, spend:4, job:25, story:150, escape:30,
  driveDistance:1200, walkDistance:500, travel:1, zombie:4, tank:12, king:60
});
const WAVE_REWARD = Object.freeze({score:100, cash:20000, heal:75});
