'use strict';
/* =====================================================================
   THẦN THÚ ĐÊM GIÔNG (người dùng yêu cầu: "những đêm mưa to sấm chớp có thể thấy các sinh vật huyền ảo bí ẩn bay trên trời").

   Ten creatures of Vietnamese legend: Rồng, Phượng hoàng, Cá Ông, Rùa Vàng, đàn chim Lạc, Kỳ Lân, Ngựa Sắt Thánh Gióng, Ngũ Hổ,
   Voi Chín Ngà, đàn Cá Chép. Their models are in 3z3-thanthudata.js (TTD, made by tools/make-thanthu.js, loaded late).
   Người dùng yêu cầu: "hiện ngẫu nhiên, có thể xen kẽ các loại và có thêm số lượng, cả số lượng lẫn chủng loại". So several fly at once
   (THU.fly; THU.on = the one to look at) and they come in waves drawn by lot (thuWave, THU_W): one alone, a pair twisting round one
   another, two to four different ones, a mother with her young, or HỘI THẦN THÚ. Each one has its own
   colours (K.pals), size, way (thuRoute) and number in a flock.
   thuStart lays its way (O.Q, a line every TH_ST units: from far off, past the player, away), thuMove moves it, thuSpine puts TH_N
   points of its body on that way, one behind the other, and the shader bends the model along them (VS_THU). thDraw is called by
   tvDraw (3a3-troi.js) right after the sky: real depth, so houses hide it. They come in any storm at night (tvnPlan 'giong' = nights
   that surely bring one), or at once from SỰ KIỆN → THẦN THÚ ĐÊM GIÔNG (thuCall → thuOpen: THU.show).
   HỘI THẦN THÚ (người dùng yêu cầu: "tất cả xuất hiện đồng loạt và có tương tác với nhau trên bầu trời, bỏ cách chọn từng con
   riêng lẻ"): all ten at the same moment, on one stage in the sky before the player (THU.hoi). They do not follow a way over the
   player but a dance written down as places at a time (THH: gather, play in pairs, fight and court, one great whirl, fly apart).
   Whoever sees one for the first time gets it into the notebook; it drops a keepsake (THU.drop) to be picked up.
   ===================================================================== */
const THU = { on: null, fly: [], q: [], seen: {}, rel: {}, all: 0, wait: 26, drop: null, n: 0, show: null, bt: 1.2, say: 0, w: '', last: '', lastW: '', hoi: null, ask: null };
/* sc: units of the world per unit of the model; v: speed; wa, wb, wl: how far it weaves sideways and up, over what length; bank: leaning in turns;
   beat: the tail (whale); flap: [swing, times a second, lag towards the tip, resting angle]; hin: the wing's hinge x, y and its reach; way: [ahead, aside, up];
   pals: the colours one of them may have (6: body, back or shade, belly or cloth, then three of the mane, from root to tip; flocks: one for each) with `rim`, `sp` = sparks;
   leg: [strides a second, swing of the hip, fold of the knee, right leg after left], hind: hind legs after front ones, piv: hip and knee [y, z] in front, then behind;
   rock: nodding; swim: [how far, times a second, waves along the body]; flock: from .. to, gap: [behind, aside, up and down]; duo: how two fly together; me: has young */
const THU_K = {
  rong: {
    ic: '🐉', n: 'Rồng', tip: 'Rồng thời Lý, mình dài trăm mét, đuổi theo viên ngọc giữa mây giông', xp: 90, sc: 106, v: 235, hair: 0.17, wa: 118, wb: 74, wl: 900, bank: 420, mist: [34, 150], spark: [54, 5, 1, 0.72, 0.3], rim: [0.55, 0.85, 0.75], r: 0.4,
    way: [[4300, -1500, 1200], [3100, -900, 860], [2050, 250, 560], [1350, 900, 420], [760, 720, 340], [330, 150, 300], [-260, -430, 360], [-1300, -820, 640], [-3000, -400, 1100], [-5600, 600, 1700]],
    rel: 'Vảy Rồng', rt: 'To bằng bàn tay, sờ vào thấy ấm như còn sống', col: [0.3, 1, 0.7],
    duo: 'xoan', me: 1, pals: [{ c: [[0.05, 0.36, 0.25], [0.02, 0.2, 0.2], [0.92, 0.7, 0.4], [0.5, 0.045, 0.02], [0.95, 0.3, 0.05], [1, 0.72, 0.25]] }, { c: [[0.8, 0.48, 0.07], [0.42, 0.2, 0.03], [1, 0.85, 0.55], [0.55, 0.04, 0.02], [0.95, 0.2, 0.04], [1, 0.6, 0.2]], rim: [1, 0.8, 0.4] }, { c: [[0.6, 0.06, 0.04], [0.28, 0.02, 0.03], [0.95, 0.7, 0.35], [0.6, 0.25, 0.02], [1, 0.6, 0.1], [1, 0.9, 0.5]], rim: [1, 0.55, 0.35] }, { c: [[0.7, 0.76, 0.86], [0.38, 0.46, 0.62], [0.95, 0.92, 0.85], [0.05, 0.16, 0.5], [0.15, 0.5, 0.95], [0.7, 0.95, 1]], rim: [0.7, 0.85, 1], sp: [0.5, 0.85, 1] }, { c: [[0.08, 0.07, 0.14], [0.02, 0.02, 0.06], [0.5, 0.42, 0.6], [0.25, 0.03, 0.4], [0.6, 0.15, 0.85], [1, 0.6, 1]], rim: [0.65, 0.5, 1], sp: [0.9, 0.5, 1] }],
    say(d, k) { const t = now0(); nz(3.4, 210, 0.62 * k, 'lowpass', 2, d, t); nz(2.6, 620, 0.2 * k, 'bandpass', 1.4, d, t + 0.15); for (const [f, g, s] of [[62, 0.34, 38], [93, 0.2, 52], [141, 0.11, 66]]) tone(f, 3, g * k, 'sawtooth', t + 0.05, s, d); tone(320, 1.5, 0.05 * k, 'sawtooth', t + 0.2, 130, d); }
  },
  phuong: {
    ic: '🔥', n: 'Phượng hoàng', tip: 'Lông vũ rực lửa, đuôi dài thướt tha, bay tới đâu tàn lửa rơi tới đó', xp: 80, sc: 92, v: 215, hair: 0.3, wa: 46, wb: 40, wl: 1500, bank: 520, flap: [0.62, 0.36, 1.15, 0.12], hin: [0.15, 0.1, 3], mist: [10, 120], spark: [110, 5.5, 1, 0.5, 0.14], rim: [1, 0.62, 0.3], r: 0.9,
    way: [[4200, 1700, 1000], [2900, 1300, 760], [1900, 420, 520], [1250, -520, 400], [720, -640, 330], [260, -260, 290], [-320, 260, 340], [-1300, 900, 620], [-2900, 1300, 1050], [-5200, 1000, 1500]],
    rel: 'Lông Phượng Hoàng', rt: 'Cầm trên tay vẫn còn ánh lửa, mà không nóng', col: [1, 0.55, 0.2],
    duo: 'xoan', me: 1, pals: [{ c: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0.72, 0.04, 0.02], [1, 0.4, 0.04], [1, 0.82, 0.3]] }, { c: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0.03, 0.1, 0.52], [0.08, 0.5, 0.95], [0.62, 0.95, 1]], rim: [0.4, 0.75, 1], sp: [0.4, 0.75, 1] }, { c: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0.4, 0.02, 0.36], [0.92, 0.18, 0.55], [1, 0.75, 0.82]], rim: [1, 0.5, 0.85], sp: [1, 0.45, 0.8] }],
    say(d, k) { const t = now0(); for (const [a, b, w, g] of [[1180, 2350, 0, 0.13], [2350, 1560, 0.62, 0.12], [1760, 2650, 1.15, 0.1], [2650, 990, 1.7, 0.11]]) { tone(a, 0.7, g * k, 'triangle', t + w, b, d); tone(a * 1.5, 0.6, g * 0.4 * k, 'sine', t + w, b * 1.5, d); } nz(2.4, 3800, 0.05 * k, 'bandpass', 3, d, t); }
  },
  caong: {
    ic: '🐋', n: 'Cá Ông', tip: 'Cá voi thần dân chài thờ, bơi giữa trời mưa như bơi dưới biển', xp: 80, sc: 158, v: 135, hair: 0, wa: 60, wb: 46, wl: 2100, bank: 260, beat: [0.42, 0.24], flap: [0.2, 0.12, 0.6, -0.08], hin: [0.42, -0.1, 0.85], mist: [22, 190], spark: [80, 5, 0.3, 0.85, 1], rim: [0.3, 0.75, 1], r: 0.62,
    way: [[3400, -2100, 900], [2500, -1300, 700], [1750, -350, 520], [1250, 560, 420], [760, 820, 360], [220, 420, 330], [-420, -120, 400], [-1400, -500, 640], [-3000, -500, 1000], [-5000, -200, 1400]],
    rel: 'Ngọc Biển', rt: 'Áp vào tai nghe thấy tiếng cá Ông hát', col: [0.35, 0.8, 1],
    duo: 'kem', me: 1, pals: [{ c: [[0.05, 0.14, 0.24], [0.42, 0.62, 0.74], [0, 0, 0], [0.25, 0.85, 1], [0, 0, 0], [0, 0, 0]] }, { c: [[0.4, 0.48, 0.58], [0.92, 0.96, 1], [0, 0, 0], [0.7, 0.9, 1], [0, 0, 0], [0, 0, 0]], rim: [0.75, 0.9, 1], sp: [0.7, 0.9, 1] }, { c: [[0.12, 0.06, 0.25], [0.55, 0.45, 0.8], [0, 0, 0], [0.85, 0.5, 1], [0, 0, 0], [0, 0, 0]], rim: [0.75, 0.5, 1], sp: [0.8, 0.5, 1] }],
    say(d, k) { const t = now0(); for (const [a, b, w, l, g] of [[190, 88, 0, 2.6, 0.2], [96, 310, 2.4, 2.2, 0.13], [420, 170, 4.4, 2.8, 0.1], [140, 72, 6.6, 3, 0.18]]) { tone(a, l, g * k, 'sine', t + w, b, d); tone(a * 2.01, l * 0.8, g * 0.35 * k, 'sine', t + w, b * 2.01, d); } nz(5, 140, 0.16 * k, 'lowpass', 1, d, t); }
  },
  rua: {
    ic: '🐢', n: 'Rùa Vàng', tip: 'Thần Kim Quy chở tháp trên lưng, miệng ngậm gươm báu', xp: 80, sc: 470, v: 125, hair: 0, stiff: 1, wa: 40, wb: 34, wl: 1700, bank: 200, flap: [0.55, 0.2, 1.5, 0], hin: [0.27, 0.0, 0.42], mist: [18, 170], spark: [60, 4.5, 1, 0.8, 0.3], rim: [1, 0.85, 0.45], r: 0.42,
    way: [[3300, 1900, 900], [2400, 1200, 680], [1650, 300, 500], [1150, -520, 410], [700, -700, 350], [200, -330, 330], [-420, 160, 400], [-1400, 600, 640], [-3000, 700, 1000], [-5000, 300, 1400]],
    rel: 'Móng Rùa Vàng', rt: 'Ngày xưa An Dương Vương dùng nó làm lẫy nỏ thần', col: [1, 0.82, 0.35],
    duo: 'kem', me: 1, pals: [{ c: [[1, 0.7, 0.22], [1.15, 0.86, 0.46], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]] }, { c: [[0.28, 0.85, 0.5], [0.55, 1.05, 0.7], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], rim: [0.45, 1, 0.65], sp: [0.4, 1, 0.6] }, { c: [[0.8, 0.88, 1], [0.95, 1, 1.1], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], rim: [0.75, 0.85, 1], sp: [0.7, 0.85, 1] }],
    say(d, k) { const t = now0(); for (const [f, l, g] of [[73, 6, 0.36], [146, 5, 0.16], [201, 4.4, 0.13], [395, 3, 0.06], [583, 2.2, 0.035]]) tone(f, l, g * k, 'sine', t, f * 0.985, d); nz(0.5, 420, 0.2 * k, 'lowpass', 1, d, t); }
  },
  lac: {
    ic: '🕊️', n: 'Đàn chim Lạc', tip: 'Đàn chim trên mặt trống đồng Đông Sơn, bay theo hình mũi tên', xp: 70, sc: 52, v: 230, hair: 0.05, stiff: 1, flock: [9, 23], gap: [1.75, 1.6, 0.17], wa: 60, wb: 40, wl: 1900, bank: 300, flap: [0.6, 0.85, 0.9, 0.1], hin: [0.1, 0.05, 2], mist: [0, 0], spark: [0, 0, 1, 1, 1], rim: [1, 0.75, 0.35], r: 1,
    way: [[3900, -1300, 760], [2700, -900, 600], [1700, -150, 420], [1050, 420, 310], [560, 420, 250], [120, 60, 230], [-460, -300, 280], [-1500, -500, 520], [-3000, -300, 900], [-5200, 200, 1300]],
    rel: 'Mảnh Trống Đồng', rt: 'Hoa văn mặt trời và chim Lạc, gõ vào còn ngân', col: [1, 0.7, 0.28],
    pals: [{ c: [[0.42, 0.24, 0.07], [0.85, 0.55, 0.18], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]] }, { c: [[0.1, 0.3, 0.26], [0.35, 0.78, 0.6], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], rim: [0.5, 1, 0.8] }],
    say(d, k) { const t = now0(); for (let i = 0; i < 6; i++) { tone(118, 1.1, 0.24 * k * (i % 3 ? 0.55 : 1), 'sine', t + i * 0.34, 84, d); tone(292, 0.5, 0.06 * k, 'triangle', t + i * 0.34, 260, d); } for (let i = 0; i < 9; i++) tone(rr(760, 1050), 0.22, 0.035 * k, 'sawtooth', t + 0.2 + i * rr(0.18, 0.3), rr(520, 700), d); }
  },
  kylan: {
    ic: '🦄', n: 'Kỳ Lân', tip: 'Đầu rồng, mình phủ vảy, một sừng, bờm lửa. Hiện ra ở đâu là nơi đó gặp điều lành', xp: 80, sc: 122, v: 205, hair: 0.16, stiff: 1, wa: 56, wb: 44, wl: 1300, bank: 300, leg: [0.95, 0.62, 1.15, 0.55], hind: 2.7, piv: [[-0.05, 0.5], [-0.52, 0.52], [-0.05, -0.56], [-0.5, -0.42]], rock: 0.07, mist: [24, 120, 1], spark: [70, 5, 1, 0.6, 0.2], rim: [0.6, 0.8, 1], r: 0.5,
    way: [[4000, 1500, 900], [2800, 1000, 680], [1900, 250, 470], [1250, -460, 370], [720, -560, 310], [230, -220, 290], [-360, 280, 350], [-1400, 700, 620], [-3000, 900, 1000], [-5200, 700, 1500]],
    rel: 'Sừng Kỳ Lân', rt: 'Nhỏ như đầu ngón tay, để trong túi thấy lòng nhẹ hẳn', col: [0.55, 0.8, 1], duo: 'kem', me: 1,
    pals: [{ c: [[0.05, 0.24, 0.34], [0.015, 0.09, 0.19], [0.8, 0.1, 0.06], [0.55, 0.05, 0.02], [1, 0.36, 0.05], [1, 0.8, 0.32]] }, { c: [[0.16, 0.48, 0.2], [0.04, 0.22, 0.12], [0.8, 0.1, 0.06], [0.6, 0.3, 0.02], [1, 0.68, 0.12], [1, 0.95, 0.6]], rim: [0.7, 1, 0.5] }, { c: [[0.78, 0.8, 0.86], [0.46, 0.5, 0.64], [0.1, 0.2, 0.7], [0.04, 0.2, 0.5], [0.12, 0.6, 0.95], [0.7, 0.98, 1]], rim: [0.7, 0.9, 1], sp: [0.45, 0.85, 1] }, { c: [[0.66, 0.1, 0.05], [0.32, 0.03, 0.03], [0.8, 0.5, 0.06], [0.6, 0.28, 0.02], [1, 0.62, 0.1], [1, 0.92, 0.55]], rim: [1, 0.6, 0.35] }],
    say(d, k) { const t = now0(); [659, 880, 1109, 1319].forEach((f, i) => tone(f, 2, 0.045 * k, 'sine', t + i * 0.13, f * 1.003, d)); for (const [f, g, s] of [[118, 0.2, 70], [176, 0.1, 96]]) tone(f, 1.7, g * k, 'sawtooth', t + 0.5, s, d); nz(1.6, 420, 0.24 * k, 'lowpass', 1.6, d, t + 0.5); }
  },
  ngua: {
    ic: '🐎', n: 'Ngựa Sắt Thánh Gióng', tip: 'Cậu bé làng Gióng cầm bụi tre, cưỡi ngựa sắt phun lửa bay về trời', xp: 90, sc: 128, v: 265, hair: 0.15, stiff: 1, wa: 44, wb: 40, wl: 1500, bank: 330, leg: [1.3, 0.72, 1.35, 0.45], hind: 2.8, piv: [[-0.05, 0.52], [-0.55, 0.54], [-0.05, -0.6], [-0.5, -0.44]], rock: 0.075, mist: [18, 110, 1], spark: [120, 6, 1, 0.5, 0.12], rim: [1, 0.55, 0.28], r: 0.42,
    way: [[4300, -1500, 860], [3000, -1000, 650], [2000, -250, 450], [1300, 460, 360], [760, 560, 310], [240, 220, 300], [-380, -300, 380], [-1400, -700, 700], [-3000, -800, 1200], [-5400, -500, 1900]],
    rel: 'Mảnh Ngựa Sắt', rt: 'Đã nguội cả nghìn năm mà hơ gần vẫn thấy nóng', col: [1, 0.5, 0.2], duo: 'kem',
    pals: [{ c: [[0.26, 0.28, 0.33], [1, 0.3, 0.06], [0.6, 0.05, 0.04], [0.6, 0.06, 0.02], [1, 0.42, 0.05], [1, 0.86, 0.4]] }, { c: [[0.62, 0.42, 0.16], [1, 0.45, 0.1], [0.55, 0.04, 0.04], [0.6, 0.08, 0.02], [1, 0.5, 0.06], [1, 0.9, 0.5]], rim: [1, 0.75, 0.35] }, { c: [[0.13, 0.14, 0.2], [0.2, 0.6, 1], [0.08, 0.14, 0.5], [0.04, 0.14, 0.6], [0.15, 0.55, 1], [0.75, 0.96, 1]], rim: [0.45, 0.7, 1], sp: [0.4, 0.75, 1] }],
    say(d, k) { const t = now0(); for (let i = 0; i < 12; i++) { const w = t + Math.floor(i / 3) * 0.42 + (i % 3) * 0.1; nz(0.09, 1500, 0.2 * k, 'bandpass', 2.4, d, w); tone(150, 0.12, 0.2 * k, 'square', w, 70, d); } for (const [a, b, w, l] of [[720, 1500, 0.3, 0.35], [1500, 900, 0.62, 0.5], [980, 520, 1.1, 0.7]]) tone(a, l, 0.07 * k, 'sawtooth', t + w, b, d); nz(1.8, 900, 0.3 * k, 'lowpass', 1, d, t + 1.5); }
  },
  ho: {
    ic: '🐅', n: 'Ngũ Hổ', tip: 'Năm ông hổ năm màu trong tranh Hàng Trống, cưỡi mây canh năm phương trời', xp: 80, sc: 64, v: 215, hair: 0.2, stiff: 1, flock: [5, 5], gap: [2.7, 2.5, 0.5], wa: 60, wb: 40, wl: 1500, bank: 300, leg: [1.05, 0.72, 1.1, 0.4], hind: 2.9, piv: [[-0.05, 0.5], [-0.42, 0.5], [-0.05, -0.58], [-0.42, -0.46]], rock: 0.1, mist: [30, 74, 1], spark: [40, 4, 1, 0.8, 0.4], rim: [1, 0.8, 0.5], r: 0.5,
    way: [[3700, 1400, 800], [2600, 950, 610], [1700, 220, 420], [1100, -420, 320], [620, -460, 270], [170, -160, 255], [-420, 260, 310], [-1500, 560, 560], [-3000, 600, 900], [-5100, 400, 1300]],
    rel: 'Vuốt Hổ Thần', rt: 'Đeo vào cổ thì chó trong xóm thôi không sủa nữa', col: [1, 0.75, 0.3],
    pals: [{ c: [[1, 0.62, 0.12], [0.86, 0.17, 0.05], [0.12, 0.42, 0.6], [0.92, 0.92, 0.95], [0.1, 0.1, 0.13], [0, 0, 0]] }],
    say(d, k) { const t = now0(); for (const [w, g] of [[0, 1], [1.5, 0.7]]) { nz(1.2, 520, 0.42 * g * k, 'bandpass', 1.2, d, t + w); for (const [a, b, q] of [[128, 58, 0.26], [190, 84, 0.13]]) tone(a, 1.15, q * g * k, 'sawtooth', t + w, b, d); } }
  },
  voi: {
    ic: '🐘', n: 'Voi Chín Ngà', tip: 'Sính lễ Vua Hùng thách cưới Mị Nương. Mỗi bước chân là một tiếng sấm', xp: 80, sc: 168, v: 118, hair: 0.08, stiff: 1, wa: 30, wb: 26, wl: 1900, bank: 200, leg: [0.36, 0.36, 0.62, 3.14], hind: 1.6, piv: [[-0.15, 0.55], [-0.75, 0.56], [-0.15, -0.7], [-0.8, -0.62]], rock: 0.02, mist: [26, 170, 1.35], spark: [50, 5, 1, 0.85, 0.5], rim: [0.7, 0.85, 1], r: 0.6,
    way: [[3300, -1900, 900], [2400, -1250, 720], [1650, -350, 560], [1150, 480, 470], [700, 720, 420], [200, 360, 400], [-420, -160, 460], [-1400, -560, 680], [-3000, -600, 1000], [-5000, -200, 1400]],
    rel: 'Lục Lạc Voi Thần', rt: 'Lắc nhẹ thôi, lắc mạnh là trời gầm theo', col: [0.8, 0.9, 1], duo: 'kem', me: 1,
    pals: [{ c: [[0.74, 0.76, 0.82], [0.34, 0.37, 0.46], [0.62, 0.05, 0.04], [0.3, 0.2, 0.12], [0.5, 0.35, 0.2], [0.8, 0.6, 0.4]] }, { c: [[0.4, 0.46, 0.6], [0.14, 0.17, 0.28], [0.55, 0.32, 0.04], [0.2, 0.15, 0.2], [0.4, 0.3, 0.3], [0.7, 0.6, 0.5]], rim: [0.5, 0.65, 1] }, { c: [[0.82, 0.6, 0.52], [0.42, 0.26, 0.24], [0.1, 0.18, 0.5], [0.3, 0.2, 0.12], [0.5, 0.35, 0.2], [0.8, 0.6, 0.4]], rim: [1, 0.8, 0.65] }],
    say(d, k) { const t = now0(); for (const [a, b, w, l, g] of [[340, 620, 0, 0.35, 0.13], [620, 560, 0.35, 0.8, 0.15], [560, 300, 1.1, 0.5, 0.1]]) { tone(a, l, g * k, 'sawtooth', t + w, b, d); tone(a * 1.5, l, g * 0.5 * k, 'square', t + w, b * 1.5, d); } nz(1.5, 1100, 0.14 * k, 'bandpass', 2, d, t); for (let i = 0; i < 4; i++) { tone(44, 0.7, 0.4 * k, 'sine', t + 1.7 + i * 0.75, 30, d); nz(0.4, 130, 0.3 * k, 'lowpass', 1, d, t + 1.7 + i * 0.75); } }
  },
  chep: {
    ic: '🎏', n: 'Đàn Cá Chép', tip: 'Đàn cá chép bơi ngược mưa lên trời, tìm đường vượt Vũ Môn hóa rồng', xp: 70, sc: 78, v: 165, hair: 0.09, stiff: 1, flock: [7, 15], gap: [1.9, 1.35, 0.95], wa: 70, wb: 88, wl: 1250, bank: 300, swim: [0.2, 0.75, 1.5], mist: [16, 70, 0], spark: [70, 4, 1, 0.8, 0.45], rim: [1, 0.75, 0.5], r: 0.45,
    way: [[3400, -1500, 780], [2400, -950, 620], [1650, -200, 440], [1050, 400, 350], [560, 460, 300], [140, 120, 290], [-420, -260, 340], [-1400, -480, 560], [-2800, -300, 900], [-4800, 200, 1300]],
    rel: 'Vảy Cá Chép Vàng', rt: 'Ép vào vở, tết ông Công ông Táo lấy ra xem', col: [1, 0.62, 0.25],
    pals: [{ c: [[0.95, 0.2, 0.05], [1, 0.62, 0.1], [0.95, 0.3, 0.12], [0.1, 0.1, 0.13], [0.95, 0.93, 0.9], [0, 0, 0]] }, { c: [[1, 0.66, 0.12], [1, 0.72, 0.2], [0.95, 0.5, 0.06], [1, 0.82, 0.35], [0.95, 0.35, 0.06], [0, 0, 0]] }, { c: [[0.16, 0.42, 0.7], [0.4, 0.65, 0.85], [0.95, 0.93, 0.9], [0.1, 0.2, 0.42], [0.55, 0.35, 0.75], [0, 0, 0]], rim: [0.55, 0.8, 1], sp: [0.5, 0.85, 1] }],
    say(d, k) { const t = now0(); for (let i = 0; i < 5; i++) { nz(0.35, rr(900, 1900), 0.16 * k, 'bandpass', 1.6, d, t + i * rr(0.22, 0.4)); tone(rr(500, 800), 0.16, 0.06 * k, 'sine', t + i * 0.33, rr(1100, 1600), d); } [784, 988, 1175].forEach((f, i) => tone(f, 1.6, 0.04 * k, 'sine', t + 0.4 + i * 0.2, f, d)); }
  },
};
const THU_O = Object.keys(THU_K), TH_N = 26, TH_ST = 24;
const THQ = { M: {}, ok: true, P: null, F: null };

/* ---------- draw: the shaders ---------- */
const TH_CR = `
vec3 spine(float k, out vec3 f) {   // the centre line at point k (they run from the head back), f = forwards
  float kc = clamp(k, 0.0, uSp.w - 1.001); int i = int(kc), n = int(uSp.w) - 1; float t = kc - float(i); vec3 b = uS[i].xyz, c = uS[i + 1].xyz, a = i > 0 ? uS[i - 1].xyz : 2.0 * b - c, d = i + 2 <= n ? uS[i + 2].xyz : 2.0 * c - b;
  vec3 e = c - a, g = 2.0 * a - 5.0 * b + 4.0 * c - d, h = 3.0 * b - a - 3.0 * c + d, tg = 0.5 * (e + 2.0 * g * t + 3.0 * h * t * t); f = -normalize(tg);
  return 0.5 * (2.0 * b + e * t + g * t * t + h * t * t * t) + tg * (k - kc); }`;
const TH_FAR = `if (gl_Position.w > 0.9 * uFar.z) { float w = gl_Position.w; gl_Position.z = w * (uFar.x - uFar.y / (uFar.z * (1.0 - 0.09 * uFar.z / w))); }   // beyond the end of the picture: squeezed in behind everything`;
const VS_THU = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aP; layout(location=1) in vec2 aM; layout(location=2) in vec4 aN; layout(location=3) in vec2 aU; layout(location=4) in vec2 aL;
uniform mat4 uVP; uniform vec4 uS[${TH_N}], uSp, uFlap, uHin, uLeg, uPv, uPw, uSw; uniform vec3 uFar, uFw; uniform vec2 uMu; uniform float uT, uHair, uRk; uniform int uFlock;
out vec3 vN, vP, vQ, vO; out vec2 vU; out vec4 vE; flat out int vM, vI;
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
${TH_CR}
void main() {
  vec3 p = aP * uMu.x, n = aN.xyz; float w = max(aN.w, 0.0), ph = aL.y / 255.0 * 12.0, T = uT, fp = 0.0; int l = int(aL.x + 0.5); vM = int(aM.x + 0.5); vQ = p; vO = n; vU = aU * uMu.y; vE = vec4(aM.y / 255.0, 0.0, ph, w); vI = gl_InstanceID;
  if (uFlock > 0) { fp = uS[gl_InstanceID].w; T += fp; }
  if (uFlap.x > 0.0 && l == 1) {   // wings, flippers: bent along their length, the tip comes after the root
    float sx = sign(p.x), d = abs(p.x) - uHin.x;
    if (d > 0.0) { vec2 q = vec2(uHin.x, 0.0); float a = 0.0, st = d / 8.0, w0 = T * uFlap.y * 6.2832, gl = 0.55 + 0.45 * smoothstep(-0.4, 0.5, sin(T * 0.43 + fp));
      for (int i = 0; i < 8; i++) { float u = (float(i) + 0.5) * st / uHin.z; a = uFlap.w * (1.0 - u) + uFlap.x * gl * (0.5 + 0.7 * u) * sin(w0 - u * uFlap.z * 2.0); q += vec2(cos(a), sin(a)) * st; }
      float h = p.y - uHin.y; p.x = sx * (q.x - sin(a) * h); p.y = uHin.y + q.y + cos(a) * h; n = vec3(n.x * cos(a) - sx * n.y * sin(a), n.y * cos(a) + sx * n.x * sin(a), n.z);
      p.y += min(p.z - uHin.w, 0.0) * 0.32 * gl * uFlap.x * cos(w0 - uFlap.z) * smoothstep(0.0, 0.5, d / uHin.z); } }
  else if (l == 2) { float a = sin(T * 1.3 + (p.x > 0.0 ? 0.0 : 1.6)); p.y += w * 0.05 * a; p.x += sign(p.x) * w * 0.03 * a; }
  else if (l == 3) { p.z += w * 0.2 * sin(T * 1.7 + ph); p.y += w * 0.09 * cos(T * 1.7 + ph); }
  else if (l == 5) p.xy += w * uHair * vec2(sin(T * 2.7 + p.z * 1.9 + ph * 5.0), cos(T * 2.3 + p.z * 1.5 + ph * 3.7));
  else if (l == 6) p.xy += w * vec2(0.24, 0.34) * sin(T * vec2(1.7, 2.1) + p.z * 2.4 + ph);
  else if (l == 7) p.xy += w * vec2(0.34, 0.2) * sin(T * vec2(2.2, 1.7) + p.z * 1.3 + ph * 0.3);
  else if (l == 9 || l == 10) {   // a leg: swung round the hip, folded at the knee while it comes forward
    bool F = l == 9; vec4 H = F ? uPv : uPw; float q = T * uLeg.x * 6.2832 + (p.x > 0.0 ? 0.0 : uLeg.w) + (F ? 0.0 : uSw.w), ka = uLeg.z * max(0.0, cos(q)) * smoothstep(H.z + 0.1, H.z - 0.1, p.y) * w, ha = -uLeg.y * (sin(q) + (F ? 0.28 : -0.2)) * w;
    mat2 a = rot(ka), b = rot(ha); p.yz = H.zw + a * (p.yz - H.zw); p.yz = H.xy + b * (p.yz - H.xy); n.yz = b * (a * n.yz); }
  else if (l == 4) { float a = sin(T * 1.5 + (p.x > 0.0 ? 0.0 : 0.5)); p.z += w * 0.3 * a; p.x -= sign(p.x) * w * 0.12 * a; }   // ears
  else if (l == 11) p += w * vec3(0.24 * sin(T * 0.9 + p.y * 1.2), 0.1 * sin(T * 1.1), 0.16 * sin(T * 0.7));   // trunk
  else if (l == 8) p += vec3(sin(T * 0.9) * 0.3, cos(T * 1.4) * 0.22, sin(T * 0.7) * 0.4);
  vec3 f, c; float s = uSp.x - p.z, ro = 0.0; if (uSw.x > 0.0) { float a = s * uSw.z - T * uSw.y * 6.2832, k = uSw.x * (0.12 + s * s * 0.14); p.x += k * sin(a); n.z += k * uSw.z * cos(a) * n.x; }   // a fish
  if (uFlock > 0) { f = normalize(uFw + vec3(0.0, 0.08 * sin(T * 0.9) + uRk * sin(T * uLeg.x * 6.2832 + 0.9), 0.0)); c = uS[gl_InstanceID].xyz - f * s * uSp.z; ro = 0.14 * sin(T * 0.6 + fp * 3.0); }
  else { float k = s / uSp.y; c = spine(k, f); int i = int(clamp(k, 0.0, uSp.w - 1.001)); ro = mix(uS[i].w, uS[i + 1].w, clamp(k - float(i), 0.0, 1.0)); }
  vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), f)), Y = cross(f, X), x = X * cos(ro) + Y * sin(ro), y = Y * cos(ro) - X * sin(ro);
  vP = c + (x * p.x + y * p.y) * uSp.z; vN = x * n.x + y * n.y + f * n.z; vE.y = s; gl_Position = uVP * vec4(vP, 1.0); ${TH_FAR}
}`;
const FS_THU = `#version 300 es
precision highp float; precision highp int;
in vec3 vN, vP, vQ, vO; in vec2 vU; in vec4 vE; flat in int vM, vI; uniform vec3 uPal[6], uCam, uAmb, uGnd, uKey, uKeyC, uFlD, uRim, uMist; uniform float uFl, uT, uVis, uVeil; uniform int uK, uPass; uniform sampler2D uTex, uNoi; out vec4 oCol;
float n2(vec2 u) { return texture(uNoi, u).a; }
float hs(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// overlapping scales: x how near its rim (0..1), y 0 at the root, 1 at the free end, z its own number
vec3 scl(vec2 u) { float j = ceil((u.y - 0.62) * 2.0); for (int i = 0; i < 4; i++) { float o = mod(j, 2.0) * 0.5, c = floor(u.x - o + 0.5) + o; vec2 q = vec2((u.x - c) / 0.56, (u.y - j * 0.5) / 0.62); float d = length(q); if (d < 1.0) return vec3(d, q.y * 0.5 + 0.5, hs(vec2(c, j))); j += 1.0; } return vec3(1.0, 0.0, 0.5); }
vec3 bump(vec3 n, float h, float k) { vec3 a = dFdx(vP), b = dFdy(vP), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - k * g + 1e-7 * n); }
float fil(float v) { return 1.0 - smoothstep(0.7, 2.4, fwidth(v)); }   // fades a stripe pattern before it gets finer than the picture
vec2 side(vec3 q, vec3 a) { return a.x > max(a.y, a.z) ? vec2(q.y, -q.z) : a.y > a.z ? vec2(q.x, -q.z) : vec2(q.x, -q.y); }
void main() {
  vec3 V = uCam - vP; float D = length(V), fa = smoothstep(500.0, 1900.0, D); V /= D; vec3 n = normalize(vN), gold = vec3(1.0, 0.7, 0.26); int m = vM; float t = vU.y, x = vU.x * 2.0 - 1.0, ph = vE.z, ao = vE.x, cut = 9.0, cv = 1.0;
  if (m == 11) { float hw = smoothstep(-0.03, 0.22, t) * sqrt(max(0.0, 1.0 - pow(max(0.0, (t - 0.68) / 0.32), 2.0))); hw *= 1.0 - 0.12 * smoothstep(0.5, 0.9, n2(vec2(t * 0.35 + x * 0.1, ph * 0.13))); cut = hw - abs(x); }
  if (m == 10) { float e = length(vec2(x * 1.02, (t - 0.925) * 13.0)), st = 0.34 + 0.3 * n2(vec2(t * 2.2 - abs(x) * 0.12, ph * 0.11 + sign(x) * 0.3)); st *= smoothstep(-0.01, 0.06, t); cut = max(st - abs(x), 0.96 - e); }
  if (m == 21) { float hw = t < 0.72 ? 1.0 : sqrt(max(0.0, 1.0 - pow((t - 0.72) / 0.28, 2.0))); cut = hw - abs(x); }
  if (m == 22 && ph > 8.5) cut = 1.5 * sqrt(max(t, 0.0)) * (1.0 - t) - abs(x) * 0.62 + 0.02;
  if (cut < 9.0) { cv = clamp(cut / max(fwidth(cut), 1e-4) + 0.5, 0.0, 1.0); if (cv < (uPass == 0 ? 0.5 : 0.02)) discard; }
  if (uPass == 0) { if (m == 23) discard; oCol = vec4(0.0); return; }
  if (dot(n, V) < 0.0) n = -n;
  vec3 al = vec3(0.4), em = vec3(0.0); float gs = 0.35, sh = 26.0;
  if (m == 0) {
    vec2 u = vec2(vU.x * 26.0, vU.y * 10.0); float fd = 1.0 - smoothstep(0.35, 1.0, length(fwidth(vU * vec2(26.0, 10.0)))), be = min(vU.x, 1.0 - vU.x), tp = 1.0 - abs(vU.x - 0.5) * 2.0; vec3 s = scl(u); float rim = smoothstep(0.66, 0.98, s.x) * fd;
    vec3 c = mix(uPal[0], uPal[1], smoothstep(0.45, 1.0, tp)); c *= 0.62 + 0.66 * mix(0.5, s.z, fd) + 0.3 * (s.y - 0.5) * fd; c = mix(c, gold * vec3(0.95, 0.82, 0.6), rim * 0.62 + 0.16 * (1.0 - fd));
    float b = smoothstep(0.135, 0.11, be), y = fract(vU.y * 10.0 / 1.9); vec3 cb = mix(uPal[2], uPal[2] * vec3(0.54, 0.37, 0.25), smoothstep(0.7, 1.0, y) + 0.3 * smoothstep(0.12, 0.0, y)); al = mix(c, cb, b);
    n = bump(n, mix((1.0 - s.x * s.x) * 0.6 + s.y * 0.7, 1.0 - y * y, b), 2.6 * fd); gs = 0.75; sh = 34.0; float wv = pow(0.5 + 0.5 * sin(vE.y * 2.1 - uT * 2.4), 12.0); em = gold * (rim * (0.13 + 0.9 * wv) + (0.05 + 0.5 * fa) * wv) * (1.0 - b) + mix(c, cb * 0.6, b) * (0.14 + 0.75 * fa);
  } else if (m == 1) {
    vec2 u = side(vQ, abs(vO)) * (uK == 0 ? 12.0 : 15.0); float fd = 1.0 - smoothstep(0.35, 1.0, length(fwidth(u))), h = vE.y < (uK == 0 ? 1.75 : 0.72) ? 0.45 : 1.0; vec3 s = scl(u); float rim = smoothstep(0.7, 0.98, s.x) * fd * h, no = n2(vQ.zy * 0.22 + vQ.x * 0.1);
    vec3 c = mix(uPal[1] * 1.2, uPal[0] * 1.2, no) * (0.7 + 0.5 * mix(0.5, s.z, fd * h)); c = mix(c, gold * vec3(0.9, 0.78, 0.55), rim * 0.55); if (h < 1.0) { float g = smoothstep(0.34, 0.75, ao) * smoothstep(0.2, 1.0, n.y * 0.5 + 0.5); c = mix(vec3(0.3, 0.09, 0.05), c, smoothstep(0.12, 0.42, ao)); c = mix(c, gold * vec3(0.8, 0.66, 0.42), 0.34 * smoothstep(0.7, 1.0, ao) * smoothstep(0.55, 0.95, no + 0.2 * g)); }
    al = c; n = bump(n, (1.0 - s.x * s.x) * h + no * 1.6, 2.2 * fd); gs = 0.6; em = c * (uK == 0 ? 0.12 : 0.2) + gold * rim * 0.1; if (uK != 0) em += gold * rim * h * 0.55 * pow(0.5 + 0.5 * sin(vE.y * 3.0 - uT * 2.2), 8.0);
  } else if (m == 2) { float g = n2(vec2(vE.y * 1.3, vQ.y * 1.9)); al = mix(vec3(0.62, 0.42, 0.18), vec3(1.0, 0.9, 0.66), 0.35 + 0.65 * g); gs = 0.7; sh = 50.0; em = al * 0.14; if (uK == 1 || uK == 5 || uK == 6) { al = uK == 1 ? vec3(1.0, 0.66, 0.16) : vec3(0.95, 0.6, 0.18) * (0.45 + 0.75 * g) * (0.5 + 0.5 * ao); em = al * (uK == 1 ? 0.3 : 0.13); } if (uK == 3) { al = vec3(1.0, 0.68, 0.22); em = al * 0.28; } }
  else if (m == 3) { float k = min(t, 1.0), w = vU.x * 34.0 + n2(vec2(vU.x * 0.7, t * 0.22 + ph)) * 5.0, st = 1.0 + 0.24 * sin(w) * fil(w) + 0.22 * (hs(vec2(floor(ph * 7.0), 1.0)) - 0.5); al = mix(uPal[3], uPal[4], smoothstep(0.0, 0.5, k)); al = mix(al, uPal[5], smoothstep(0.42, 1.0, k)) * st; em = al * (0.2 + 0.4 * k * (0.6 + 0.4 * sin(uT * 2.2 - vE.y * 2.0 + ph))); gs = 0.35; sh = 14.0; }
  else if (m == 4) { float r = length(vU); vec3 i = mix(vec3(1.0, 0.86, 0.3), vec3(1.0, 0.36, 0.05), smoothstep(0.15, 0.85, r)); float pu = uK == 0 || uK == 5 ? smoothstep(0.03, 0.0, abs(vU.x) - 0.17 * (1.0 - vU.y * vU.y * 1.5)) : smoothstep(0.42, 0.36, r); al = i * (1.0 - pu) * smoothstep(1.0, 0.86, r); em = al * (uK == 0 || uK >= 5 && uK <= 7 ? 2.3 : uK == 1 ? 1.5 : 0.7); gs = 1.4; sh = 90.0; }
  else if (m == 5) { al = mix(vec3(0.34, 0.03, 0.02), vec3(0.85, 0.2, 0.14), ao); em = vec3(1.0, 0.3, 0.06) * (0.12 + 0.75 * (1.0 - ao) * (0.7 + 0.3 * sin(uT * 3.0))); gs = 0.7; }
  else if (m == 6) { float g = n2(vQ.xy * 1.4 + uT * 0.03) + 0.5 * n2(vQ.zy * 2.6 - uT * 0.05); al = vec3(1.0); em = mix(vec3(1.0, 0.62, 0.22), vec3(1.0, 0.98, 0.86), smoothstep(0.5, 1.0, g)) * (1.15 + 0.5 * pow(max(dot(n, V), 0.0), 2.0)); }
  else if (m == 9) { vec2 u = side(vQ, abs(vO)) * 17.0; float fd = 1.0 - smoothstep(0.35, 1.0, length(fwidth(u))); vec3 s = scl(u); float rim = smoothstep(0.55, 0.98, s.x) * fd, ch = smoothstep(0.1, -0.2, vQ.y); vec3 c = mix(uPal[3] * 0.92, uPal[4] * 1.03, ch * 0.8 + 0.25 * s.z); al = mix(c, gold, rim * 0.65); n = bump(n, s.y + 0.4 * (1.0 - s.x), 1.4 * fd); em = al * 0.34; }
  else if (m == 11) {
    float w = t * 54.0 - abs(x) * 9.0, br = (0.92 + 0.16 * sin(w) * fil(w)) * (0.5 + 0.5 * smoothstep(0.0, 0.55, t)) * (0.86 + 0.28 * hs(vec2(floor(ph * 40.0), 2.0))), sf = smoothstep(0.09, 0.02, abs(x)) * (1.0 - t * 0.6);
    if (uK == 4) { float ln = smoothstep(0.2, 0.9, sin(t * 26.0)) * step(0.5, t) * fil(t * 26.0); al = mix(uPal[0], uPal[1], 0.2 + ln * 0.6 + sf * 0.4) * br; em = gold * (0.12 + 0.4 * ln + 0.2 * sf) * 0.5 + al * 0.55 * fa + gold * 0.12 * fa; gs = 0.9; sh = 30.0; }
    else { float q = ph < 1.0 ? 1.0 : ph < 1.99 ? 0.72 : 0.36; vec3 a = uPal[3], b = uPal[4], c = uPal[5]; al = mix(a, mix(b, c, smoothstep(0.55, 1.0, t)), smoothstep(0.1, 0.75, t) * q); if (ph > 1.99) al = mix(al, c, smoothstep(0.74, 0.95, t) * 0.55); al *= br; al += c * sf * 0.35; em = al * (0.32 + 0.5 * smoothstep(0.35, 1.0, t) * q); }
  } else if (m == 10) { float e = length(vec2(x * 1.02, (t - 0.925) * 13.0)), k = smoothstep(0.0, 0.8, t); vec3 a = mix(uPal[3] * 1.18, mix(uPal[4] * vec3(1.0, 1.25, 1.3), uPal[5], k), smoothstep(0.0, 0.35, t)); { float w = t * 230.0 - abs(x) * 14.0; al = a * (0.85 + 0.2 * sin(w) * fil(w)) * (1.1 - 0.7 * smoothstep(0.1, 0.62, abs(x))); } al += gold * smoothstep(0.07, 0.0, abs(x)) * 0.5; em = al * (0.4 + 0.25 * sin(uT * 2.0 - t * 9.0 + ph));
    if (e < 0.96) { al = e < 0.26 ? vec3(0.03, 0.05, 0.2) : e < 0.5 ? vec3(0.05, 0.75, 0.7) : e < 0.74 ? vec3(1.0, 0.66, 0.12) : vec3(0.8, 0.12, 0.03); em = al * (e < 0.74 && e > 0.26 ? 0.95 : 0.35); } }
  else if (m == 12) { vec2 u = vec2(vQ.z, vQ.y); float p = n2(vQ.zy * 0.9 + vQ.x), ci = length(fract(u * vec2(7.0, 7.0)) - 0.5), ln = (smoothstep(0.06, 0.03, abs(ci - 0.33)) + smoothstep(0.12, 0.07, ci)) * (1.0 - smoothstep(0.1, 0.4, length(fwidth(u)) * 7.0)); al = mix(uPal[0] * 1.2, vec3(0.16, 0.4, 0.32), smoothstep(0.62, 0.85, p)); al = mix(al, vec3(0.95, 0.66, 0.26), ln * 0.6); em = gold * ln * 0.3 + al * (0.14 + 0.5 * fa) + gold * 0.16 * fa; gs = 1.0; sh = 36.0; }
  else if (m == 13) { vec2 q = vec2(fract(vU.x) - 0.5, vU.y); al = vec3(0.46, 0.42, 0.35) * (0.6 + 0.6 * n2(vQ.xy * 5.0 + vQ.z * 3.0)); gs = 0.1; if (vU.y >= 0.0) { float a = max(abs(q.x) - 0.21, max(q.y - 0.5, 0.0) > 0.0 ? length(vec2(q.x, q.y - 0.5)) - 0.21 : -1.0); if (a < 0.0 && q.y > 0.06) { al = vec3(0.05); em = vec3(1.0, 0.62, 0.2) * (1.5 + 0.3 * sin(uT * 5.0 + vU.x * 9.0)); } } em += al * 0.12; }
  else if (m == 14) { al = vec3(0.7, 0.9, 1.0); em = vec3(0.5, 0.85, 1.0) * (1.5 + 0.4 * sin(uT * 4.0 - vQ.x * 20.0)); gs = 1.5; sh = 80.0; }
  else if (m == 15) {   // iron plates, riveted, the fire inside shows between them
    vec2 u = side(vQ, abs(vO)) * vec2(4.6, 5.2); u.x += 0.5 * mod(floor(u.y), 2.0); vec2 q = abs(fract(u) - 0.5); float fd = 1.0 - smoothstep(0.2, 0.7, length(fwidth(u))), e = 0.5 - max(q.x, q.y), g = n2(vQ.zy * 1.3 + vQ.x), se = smoothstep(0.055, 0.015, e) * fd, ri = smoothstep(0.05, 0.03, length(q - 0.39)) * fd, wv = 0.35 + 0.9 * pow(0.5 + 0.5 * sin(vE.y * 2.6 - uT * 3.4), 4.0);
    al = uPal[0] * (0.55 + 0.75 * g) * (0.85 + 0.3 * hs(floor(u))) + ri * 0.25; al *= 1.0 - 0.6 * se; n = bump(n, smoothstep(0.0, 0.09, e) + ri, 1.6 * fd); em = uPal[1] * (se * wv * 1.5 + 0.1 * smoothstep(0.6, 0.2, ao) + 0.1 * fa * wv) + al * 0.1; gs = 1.6; sh = 38.0; }
  else if (m == 16) { al = vec3(0.86, 0.55, 0.36); if (vQ.z > 0.1 && vQ.y > 1.1) { vec2 q = vec2(abs(vQ.x), vQ.y); al *= 1.0 - 0.9 * smoothstep(0.02, 0.012, length((q - vec2(0.04, 1.2)) * vec2(0.8, 1.4))); al *= 1.0 - 0.8 * smoothstep(0.012, 0.006, abs(q.y - 1.232 + abs(q.x - 0.042) * 0.25)) * step(abs(q.x - 0.042), 0.03); al = mix(al, vec3(0.6, 0.12, 0.08), smoothstep(0.012, 0.006, abs(q.y - 1.125)) * step(q.x, 0.028)); } em = al * 0.16; gs = 0.2; }
  else if (m == 17) { vec2 q = abs(fract(vU) - 0.5); float d = q.x + q.y, li = fil(vU.x * 6.0), pt = (smoothstep(0.05, 0.02, abs(d - 0.36)) + smoothstep(0.13, 0.09, d)) * li, fo = 0.85 + 0.3 * n2(vQ.zy * 0.8 + vQ.x); al = mix(uPal[2] * fo, gold, clamp(pt, 0.0, 1.0) * 0.85); em = al * 0.2 + gold * pt * 0.12; gs = 0.5; }
  else if (m == 18) {   // elephant: creased skin, pale, a light running under it
    float a = n2(vQ.zy * 0.9 + vQ.x * 0.7), b = n2(vec2(vQ.y * 1.3 + vQ.x * 0.5, vQ.z * 0.42)), c = n2(vec2(vQ.z * 1.2, vQ.y * 0.45 + vQ.x * 0.5) + 0.37), cr = smoothstep(0.035, 0.0, abs(b - 0.5)) + smoothstep(0.03, 0.0, abs(c - 0.46)) + smoothstep(0.03, 0.0, abs(b - 0.62)), fd = 1.0 - smoothstep(0.02, 0.12, length(fwidth(vQ))); al = mix(uPal[1], uPal[0], clamp(0.25 + 0.75 * ao, 0.0, 1.0)) * (0.72 + 0.5 * a) * (1.0 - 0.24 * fd * min(cr, 1.0)); n = bump(n, (b + c) * 1.6 - cr * 0.12, 2.0 * fd);
    float ln = smoothstep(0.035, 0.012, abs(a - 0.5)) * fd, wv = pow(0.5 + 0.5 * sin(vE.y * 2.0 - uT * 1.5), 5.0); em = al * 0.2 + uRim * ln * wv * 0.5; gs = 0.35; sh = 16.0; }
  else if (m == 19) {   // tiger: its own coat, stripes across the back, rings on legs and tail
    int i = vI % 5; float no = n2(vQ.zy * 0.7 + vQ.x * 0.5 + float(i) * 0.13) - 0.5, y = vO.y, w = vQ.z * 33.0 + no * 7.0 + abs(vQ.x) * 5.0, hd = smoothstep(0.86, 0.98, vQ.z); if (vE.w > 0.35 && vQ.z > -0.86) w = vQ.y * 38.0 + no * 5.0; if (vQ.z < -0.86) w = vU.y * 34.0; w = mix(w, vQ.y * 44.0 + abs(vQ.x) * 24.0 * sign(vQ.y - 0.33) + no * 5.0, hd);
    float st = smoothstep(0.25, 0.62, sin(w) - 0.25 * smoothstep(0.1, -0.8, y)) * fil(w * 0.6); st *= 1.0 - smoothstep(1.24, 1.3, vQ.z); float be = smoothstep(0.0, -0.75, y) * step(vE.w, 0.3) + hd * smoothstep(0.27, 0.2, vQ.y) * smoothstep(1.05, 1.2, vQ.z) + hd * smoothstep(0.05, 0.02, length(vec2(abs(vQ.x) - 0.1, vQ.y - 0.415)));
    vec3 co = uPal[i], dk = i == 4 ? vec3(0.95, 0.62, 0.2) : i == 2 ? vec3(0.02, 0.05, 0.12) : vec3(0.05, 0.03, 0.03); float fu = 0.85 + 0.3 * n2(vec2(vQ.z * 3.0, vQ.y * 14.0 + vQ.x * 9.0)); al = mix(co, i == 4 ? vec3(0.4, 0.38, 0.4) : vec3(0.97, 0.93, 0.85), clamp(be, 0.0, 1.0) * 0.85) * fu; al = mix(al, dk, st * 0.92);
    al = mix(al, i == 4 ? vec3(0.7, 0.3, 0.2) : vec3(0.55, 0.16, 0.13), smoothstep(1.43, 1.45, vQ.z) * step(0.28, vQ.y)); em = al * (0.24 + 0.4 * fa) + (i == 4 ? dk * st * 0.35 : vec3(0.0)); gs = 0.22; sh = 12.0; }
  else if (m == 20) {   // carp: overlapping scales, patches of another colour
    int i = vI % 5; vec2 u = side(vQ, abs(vO)) * 11.0; float fd = 1.0 - smoothstep(0.35, 1.0, length(fwidth(u))), h = smoothstep(0.42, 0.56, vE.y), pa = smoothstep(0.5, 0.56, n2(vQ.zy * 0.33 + vQ.x * 0.12 + float(vI) * 0.37) + 0.12 * vO.y); vec3 s = scl(u); float rim = smoothstep(0.62, 0.98, s.x) * fd * h;
    vec3 a = uPal[i], b = i == 4 ? uPal[0] : vec3(0.96, 0.93, 0.88); al = mix(b, a, i == 1 || i == 3 ? 1.0 - 0.3 * pa : pa) * (0.72 + 0.5 * mix(0.5, s.y, fd * h)); al = mix(al, vec3(0.96, 0.9, 0.8), smoothstep(-0.35, -0.9, vO.y) * 0.7); al = mix(al, gold, rim * 0.45); n = bump(n, ((1.0 - s.x * s.x) * 0.5 + s.y * 0.6) * h, 1.8 * fd); em = al * (0.3 + 0.3 * fa) + gold * rim * 0.35 * pow(0.5 + 0.5 * sin(vE.y * 3.0 - uT * 2.5), 6.0); gs = 1.1; sh = 40.0; }
  else if (m == 21) { vec3 a = uPal[vI % 5]; float w = x * 9.0 + ph, r = 0.8 + 0.3 * sin(w) * fil(w); al = mix(a, vec3(1.0, 0.95, 0.88), 0.25 + 0.55 * t) * r; em = al * (0.34 + 0.2 * t); gs = 0.6; cv *= 1.0 - 0.45 * t; }
  else if (m == 23) { float q = n2(vec2(vQ.z * 0.9 - uT * 0.75, vQ.x * 0.8 + vQ.y * 0.6 + ph)); al = mix(vec3(1.0, 0.96, 0.75), uPal[5], smoothstep(0.0, 0.22, t)); al = mix(al, uPal[4], smoothstep(0.2, 0.55, t)); al = mix(al, uPal[3], smoothstep(0.55, 1.0, t)); em = al * 1.3; cv *= clamp((1.0 - t) * 1.25 - (0.75 - q) * 1.5 * smoothstep(0.1, 0.6, t), 0.0, 1.0) * 0.55; gs = 0.0; }   // breath of fire
  else if (m == 22) { float g = ph > 8.5 ? t : 0.5 + 0.5 * sin(vU.y * 60.0); al = mix(vec3(0.1, 0.27, 0.05), vec3(0.5, 0.6, 0.16), g * 0.75); em = al * 0.22; gs = 0.7; }
  else if (m == 8) { vec3 c = texture(uTex, vU).rgb; float lu = dot(c, vec3(0.3, 0.59, 0.11));
    if (uK == 2) { al = mix(uPal[0], uPal[1], smoothstep(0.1, 0.75, lu)); vec2 u = vec2(vQ.z * 7.0, vQ.y * 9.0 + sign(vQ.x) * 31.0), i = floor(u); float g = hs(i), d = length(fract(u) - 0.5 - 0.3 * vec2(hs(i + 3.1) - 0.5, hs(i + 7.7) - 0.5)), wv = pow(0.5 + 0.5 * sin(vQ.z * 3.2 + uT * 1.5), 6.0), sp = smoothstep(0.24 * g, 0.03, d) * step(0.45, g) * smoothstep(-0.32, -0.05, vQ.y);
      float ed = smoothstep(0.03, 0.0, abs(vQ.y - 0.02 - 0.05 * sin(vQ.z * 5.0))); em = uPal[3] * (sp * (0.55 + 1.5 * wv) + ed * step(vE.w, 0.01) * (0.12 + 0.8 * wv)) + al * 0.16; gs = 0.7; sh = 40.0; }
    else { vec2 h = vec2(vQ.x, vQ.z + 0.09) * 6.6; h.x *= 0.95; vec2 g1 = vec2(1.0, 1.732), a1 = mod(h, g1) - g1 * 0.5, b1 = mod(h - g1 * 0.5, g1) - g1 * 0.5, q = abs(dot(a1, a1) < dot(b1, b1) ? a1 : b1); float hx = 0.5 - max(q.x, dot(q, vec2(0.5, 0.866))), shl = step(vE.w, 0.02) * smoothstep(0.02, 0.1, vQ.y) * smoothstep(0.34, 0.24, vQ.z), se = max(smoothstep(0.07, 0.02, hx), 0.45 * smoothstep(0.06, 0.03, abs(hx - 0.2)));
      c = mix(c, c * (0.72 + 0.5 * hs(floor(h * 0.5 + 9.0))), shl); lu = mix(lu, lu * 0.75, shl); float wv = pow(0.5 + 0.5 * sin(length(vQ.xz) * 17.0 - uT * 1.9), 5.0); al = mix(c * uPal[1], uPal[0] * (0.3 + 0.75 * lu), 0.6) * (1.0 - 0.5 * se * shl); em = mix(gold, uPal[0], 0.6) * (se * shl * (0.22 + 0.9 * wv) + 0.1 * al.g) + al * 0.14; gs = 0.7; } }
  float nk = max(dot(n, uKey), 0.0), nf = max(dot(n, uFlD), 0.0), fr = pow(1.0 - max(dot(n, V), 0.0), 3.0), oc = 0.35 + 0.65 * ao;
  vec3 li = mix(uGnd, uAmb, n.y * 0.5 + 0.5) * oc + uKeyC * nk + vec3(0.86, 0.92, 1.1) * uFl * (nf * 1.15 + 0.22 * oc), c = al * li;
  float sk = pow(max(dot(n, normalize(uKey + V)), 0.0), sh), sf = pow(max(dot(n, normalize(uFlD + V)), 0.0), sh); c += gs * (uKeyC * sk + vec3(0.9, 0.95, 1.1) * uFl * sf * 1.5) * mix(vec3(1.0), al, 0.4) + uRim * fr * oc * (0.3 + 0.5 * fa + 1.1 * uFl) + em;
  float v = uVis; if (uVeil > 0.0) { float a = n2(vP.xz * 0.00042 + vP.y * 0.0007 + uT * 0.004) * 0.7 + n2(vP.zy * 0.0013 - uT * 0.006) * 0.3; v *= mix(1.0, smoothstep(0.34, 0.6, a), uVeil); }   // far off it swims in the clouds
  c = mix(uMist * (1.0 + uFl * 1.6), c, 0.35 + 0.65 * v); float mx = max(c.r, max(c.g, c.b)); if (mx > 1.0) c *= (1.0 + (mx - 1.0) * 0.22) / mx; oCol = vec4(c, clamp(v * 1.15, 0.0, 1.0) * cv);   // held down near 1: brighter than that its outline turns to steps
}`;
// clouds it drags along (uKi 0) and sparks it leaves behind (1)
const VS_THM = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec2 aQ; uniform mat4 uVP; uniform vec4 uS[${TH_N}], uSp; uniform vec3 uFar, uRi, uUp; uniform vec4 uA; uniform vec3 uFw; uniform float uT, uLn; uniform int uKi, uFlk; out vec2 vQ; out vec4 vR;
${TH_CR}
float h1(float n) { return fract(sin(n * 91.345 + 3.7) * 4745.5453); }
void main() {
  float i = float(gl_InstanceID), a = h1(i), b = h1(i + 37.0), c = h1(i + 71.0), e = h1(i + 113.0), ag, k, sz, al, r; vec3 f;
  if (uKi == 0) { ag = 0.0; k = (i + b) / uA.x * (uSp.w - 1.0) * 1.08; sz = uA.y * (0.7 + 0.8 * c); al = 0.55 + 0.45 * sin(uT * 0.5 + e * 6.3); r = uA.z * (0.5 + 1.2 * a); }
  else { ag = fract(a + uT * (0.16 + 0.1 * c)); k = (0.02 + b * 0.55 + ag * 0.9) * (uSp.w - 1.0); sz = uA.y * (0.35 + e) * (1.0 - ag * 0.6); al = smoothstep(0.0, 0.05, ag) * (1.0 - ag) * (0.6 + 0.4 * sin(uT * (9.0 + 8.0 * c) + e * 20.0)); r = uA.z * (0.3 + 1.2 * e) * (1.0 + ag); }
  vec3 p; if (uFlk > 0) { f = uFw; p = uS[gl_InstanceID % uFlk].xyz - f * uLn * (uKi == 0 ? b * 1.1 : b * 0.8 + ag * 1.6); } else p = spine(k, f); if (uKi == 0) p.y -= uA.w;
  vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), f)), Y = cross(f, X); float an = e * 6.283 + a * 3.0 + uT * 0.12;
  p += (X * cos(an) + Y * sin(an) * 0.75) * r; if (uKi == 1) p += vec3(sin(uT * 0.7 + a * 30.0) * 26.0 * ag, -150.0 * ag * ag * uA.w, cos(uT * 0.6 + c * 30.0) * 26.0 * ag);
  p += (uRi * aQ.x + uUp * aQ.y) * sz; vQ = aQ; vR = vec4(al, a, c, e); gl_Position = uVP * vec4(p, 1.0); ${TH_FAR}
}`;
const FS_THM = `#version 300 es
precision highp float; precision highp int;
in vec2 vQ; in vec4 vR; uniform vec3 uC; uniform float uT, uVis; uniform int uKi; uniform sampler2D uNoi; out vec4 oCol;
void main() { float r = dot(vQ, vQ); if (uKi == 1) { oCol = vec4(uC, exp(-r * 6.0) * smoothstep(1.0, 0.7, r) * vR.x * uVis); return; }
  vec2 u = vQ * 0.085 + vR.yz * 7.0 + vec2(uT * 0.006, 0.0); float a = texture(uNoi, u).a * 0.65 + texture(uNoi, u * 2.7 + 0.3).a * 0.35; oCol = vec4(uC * (0.82 + 0.4 * a), smoothstep(0.42, 0.78, a + 0.3 * (1.0 - r) - 0.12) * smoothstep(1.0, 0.25, r) * 0.5 * vR.x * uVis); }`;

/* ---------- draw: the models ---------- */
function thuInit() {
  if (THQ.P || !THQ.ok) return THQ.ok; try { THQ.P = glProgram(VS_THU, FS_THU); THQ.F = glProgram(VS_THM, FS_THM); } catch (e) { THQ.ok = false; console.error('thần thú: ' + e); } return THQ.ok;
}
const thuData = () => { if (typeof TTD !== 'undefined') return TTD; if (!THQ.ask && typeof BOOT !== 'undefined') { THQ.ask = true; BOOT.more('thanthudata'); } return null; };
function thuMesh(k) {
  if (THQ.M[k]) return THQ.M[k]; const T = thuData(), D = T && T[k]; if (!D) return null; const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, b64Arr(D.v, Uint8Array), gl.STATIC_DRAW); for (const [i, n, t, q, o] of [[0, 3, gl.SHORT, true, 0], [1, 2, gl.UNSIGNED_BYTE, false, 6], [2, 4, gl.BYTE, true, 8], [3, 2, gl.SHORT, true, 12], [4, 2, gl.UNSIGNED_BYTE, false, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, q, 20, o); }
  const a = b64Arr(D.i, Uint16Array), b = b64Arr(D.j, Uint16Array), I = new Uint16Array(a.length + b.length); I.set(a); I.set(b, a.length); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindVertexArray(null);
  const M = THQ.M[k] = { vao, n: a.length, lo: b.length, D, tex: null }; if (D.tex) { const im = new Image(); im.onload = () => { gl.activeTexture(gl.TEXTURE0); M.tex = glTex(im, true, true); }; im.src = D.tex; } return M;
}
const thuReady = k => { const M = thuMesh(k); return M && !(M.D.tex && !M.tex) ? M : null; };
function thDraw(mir) {
  if (!THU.fly.length || mir || CV.in || TR.dark || !thuInit()) return; const w = R3.fwd || [1, 0, 0], e = R3.eye || [P.x, 15, P.y];
  const L = THU.fly.filter(O => { if (!O.sp || O.vis <= 0.004 || !thuReady(O.k)) return false; const n = O.n || TH_N, m = O.K.sc * O.z * 3; for (let i = 0; i < n; i += 2) if ((O.S[i * 4] - e[0]) * w[0] + (O.S[i * 4 + 1] - e[1]) * w[1] + (O.S[i * 4 + 2] - e[2]) * w[2] > -m) return true; return false; }).sort((a, b) => b.dist - a.dist); if (!L.length) return;   // far ones first
  const pr = R3.proj, far = R3.fog[1] + 200, fl = Math.max(TV.fl, (G.flash || 0) * 0.6), fog = TV.fogB ? mix3(R3.fogCol, TV.fogB, 0.5) : R3.fogCol, u3 = (u, c) => gl.uniform3f(u, c[0], c[1], c[2]), nt = R3.night, low = GFX.level === 'low', full = low ? 0 : GFX.level === 'high' ? 2 : 1;
  let P1 = useProg(THQ.P), u = P1.u; gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, TV.noi); gl.uniform1i(u.uNoi, 11); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uTex, 0); gl.uniform3f(u.uFar, -pr[10], -pr[14], far);
  u3(u.uAmb, mul3(R3.sky, lerp(0.9, 1.75, nt))); u3(u.uGnd, mul3(R3.gnd, lerp(0.9, 3.4, nt))); u3(u.uKey, R3.sunDir); u3(u.uKeyC, mul3(R3.sunCol, lerp(1, 2.3, nt))); u3(u.uFlD, TV.flD); gl.uniform1f(u.uFl, fl); u3(u.uMist, fog); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  L.forEach((O, q) => {
    const M = thuMesh(O.k), K = O.K, D = M.D, F = K.flap, g = K.leg, v = K.piv, s = K.swim, near = O.dist < 1500 && L.length - q <= full; gl.bindTexture(gl.TEXTURE_2D, M.tex || R3.white);
    gl.uniform4fv(u.uS, O.S); gl.uniform4f(u.uSp, D.z0, O.ds, K.sc * O.z, TH_N); if (F) { gl.uniform4f(u.uFlap, F[0], F[1] * O.fq, F[2], F[3]); gl.uniform4f(u.uHin, K.hin[0], K.hin[1], K.hin[2], 0.25); } else gl.uniform4f(u.uFlap, 0, 0, 0, 0);
    if (g) { gl.uniform4f(u.uLeg, g[0] * O.fq, g[1], g[2], g[3]); gl.uniform4f(u.uPv, v[0][0], v[0][1], v[1][0], v[1][1]); gl.uniform4f(u.uPw, v[2][0], v[2][1], v[3][0], v[3][1]); } gl.uniform1f(u.uRk, K.flock && K.rock || 0); gl.uniform4f(u.uSw, s ? s[0] : 0, s ? s[1] : 0, s ? s[2] : 0, K.hind || 0);
    u3(u.uFw, O.fw); gl.uniform2f(u.uMu, D.m, D.us); gl.uniform1f(u.uT, (O.T0 + O.t) % 4000); gl.uniform1f(u.uHair, K.hair); gl.uniform1i(u.uFlock, O.n); gl.uniform3fv(u.uPal, O.pal); u3(u.uRim, O.rim); gl.uniform1f(u.uVis, O.vis); gl.uniform1f(u.uVeil, smoothstep(800, 2600, O.dist) * 0.62); gl.uniform1i(u.uK, THU_O.indexOf(O.k));
    const go = () => { const n = near ? M.n : M.lo, at = near ? 0 : M.n * 2; if (O.n) gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, at, O.n); else gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, at); R3.calls++; };
    gl.bindVertexArray(M.vao); gl.depthMask(true); gl.colorMask(false, false, false, false); gl.uniform1i(u.uPass, 0); go(); gl.colorMask(true, true, true, true); gl.uniform1i(u.uPass, 1); go();
  }); gl.depthMask(false);
  if (TV.quad) {   // clouds and sparks, thinner the more there are
    P1 = useProg(THQ.F); u = P1.u; gl.uniform1i(u.uNoi, 11); gl.uniform3f(u.uFar, -pr[10], -pr[14], far); u3(u.uRi, R3.right); u3(u.uUp, R3.up); gl.bindVertexArray(TV.quad); const lw = (low ? 0.5 : 1) * (L.length > 2 ? 1.6 / Math.sqrt(L.length) : 1);
    for (const O of L) {
      const K = O.K, m = K.mist, s = K.spark, sc = K.sc * O.z, c = O.spc; if (!m[0] && !s[0]) continue; gl.uniform4fv(u.uS, O.S); gl.uniform4f(u.uSp, M0(O).z0, O.ds, sc, TH_N); u3(u.uFw, O.fw); gl.uniform1f(u.uLn, M0(O).len * sc); gl.uniform1i(u.uFlk, O.n); gl.uniform1f(u.uT, (O.T0 + O.t) % 4000);
      if (m[0]) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(u.uKi, 0); gl.uniform1f(u.uVis, O.vis * lerp(1, 0.6, smoothstep(700, 2200, O.dist))); gl.uniform4f(u.uA, m[0] * lw, m[1] * lerp(0.5, 1, O.z), K.r * sc, (m[2] || 0) * sc); gl.uniform3f(u.uC, fog[0] * 1.3 + 0.045 + fl * 0.34, fog[1] * 1.3 + 0.053 + fl * 0.37, fog[2] * 1.3 + 0.075 + fl * 0.44); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.ceil(m[0] * lw)); R3.calls++; }
      if (s[0] && O.dist < 3000) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.uniform1i(u.uKi, 1); gl.uniform1f(u.uVis, O.vis); gl.uniform4f(u.uA, s[0] * lw, s[1], K.r * sc, O.k === 'caong' ? 0.2 : 1); gl.uniform3f(u.uC, c[0] * 1.7, c[1] * 1.7, c[2] * 1.7); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.ceil(s[0] * lw)); R3.calls++; }
    }
  }
  gl.disable(gl.BLEND);
}
const M0 = O => thuMesh(O.k).D;
// the keepsake that falls, turning, under a beam of light (from honDraw's row of small things in 6zz-thuyen.js)
function thuDropDraw() {
  thuHoiDraw();
  const d = THU.drop; if (!d || dist2(d.x, d.y, P.x, P.y) > 1600 * 1600) return; if (!PM.thuRel) { const g = new Geo(), c = [1, 1, 1]; for (const s of [1, -1]) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, b = (i + 1) / 10 * TAU, q = w => [Math.sin(w) * 1.5, Math.cos(w) * (Math.cos(w) < 0 ? 2.5 : 1.7), 0]; g.tri(...(s > 0 ? [[0, 0, 0.6], q(b), q(a)] : [[0, 0, -0.6], q(a), q(b)]), c); } PM.thuRel = glInst(g, 2); }
  const c = THU_K[d.k].col, f = 0.75 + 0.25 * Math.sin(G.t * 3); instPush(PM.thuRel, d.x, d.z + 5 + Math.sin(G.t * 1.6) * 0.8, d.y, G.t * 1.5, 0, 0, 1.5, c[0], c[1], c[2], 1.1); qPush(QB.beam, d.x, d.z, d.y, 9, d.x, d.z + 420, d.y, AT.beam, c[0], c[1], c[2], 0.75 * f); qPush(QB.beam, d.x, d.z, d.y, 26, d.x, d.z + 420, d.y, AT.beam, c[0], c[1], c[2], 0.2 * f);
}

/* ---------- the way it flies ---------- */
// other ways than its own (K.way), all for the point where the player stands: across in front of them, from behind over their head, a turn round them
const THU_R = {
  ngang: [[2100, -4300, 1100], [1700, -3000, 820], [1400, -1700, 580], [1120, -600, 430], [1000, 420, 400], [1120, 1500, 520], [1500, 2900, 820], [2000, 4700, 1350]],
  sau: [[-4300, 800, 1300], [-2900, 560, 940], [-1600, 330, 620], [-600, 170, 420], [260, -170, 370], [1050, -430, 420], [2200, -330, 640], [3800, 300, 1100], [5600, 800, 1650]],
  vong: [[4000, -1700, 1100], [2600, -1250, 780], [1350, -900, 520], [250, -960, 430], [-640, -700, 420], [-930, 60, 430], [-560, 780, 430], [320, 1020, 420], [1150, 700, 420], [1500, -250, 500], [2300, -1500, 760], [3600, -2900, 1250], [4800, -4200, 1700]],
};
// its own way or one of those, turned a little, wider or closer, higher or lower: never twice the same
function thuRoute(K, o) {
  const st = o.route || (Math.random() < 0.5 ? '' : ['ngang', 'sau', 'vong'][Math.random() * 3 | 0]), ka = rr(0.75, 1.35), kh = rr(0.95, 1.4), b = o.calm ? 0 : rr(-260, 260); return (THU_R[st] || K.way).map(([f, r, h]) => [f, r * (st === 'vong' ? 1 : ka) + b, h * kh + (o.lift || 0)]);
}
// from those points (ahead of the player's eyes, to one side, up) a line with a point every TH_ST units, well above hills and roofs
function thuWay(O, way) {
  const K = O.K, ca = Math.cos(O.a), sa = Math.sin(O.a), g = groundZ(P.x, P.y) + (P.ez || 0), C = way.map(([f, r, h]) => { const x = P.x + f * ca - r * O.s * sa, y = P.y + f * sa + r * O.s * ca; let top = 0; const w = O.wide ? 260 : 170, m = O.wide ? 2 : 1; for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) top = Math.max(top, heightAt(x + i * w, y + j * w), groundZ(x + i * w, y + j * w)); return [x, Math.max(g + h, top + 130 + O.up0 + (K.leg ? K.sc * 1.3 : K.swim ? 120 : 0)), y]; });
  for (let i = 1; i < C.length - 1; i++) C[i][1] = Math.max(C[i][1], (C[i - 1][1] + C[i + 1][1]) / 2 - 190);
  const at = (i, t) => { const n = C.length - 1, a = C[Math.max(0, i - 1)], b = C[i], c = C[i + 1], d = C[Math.min(n, i + 2)]; return [0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); };
  const Q = [C[0]]; let p = C[0], q = 0; for (let i = 0; i < C.length - 1; i++) for (let j = 1; j <= 90; j++) { const r = at(i, j / 90); let l = Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]); while (q + l >= TH_ST) { const t = (TH_ST - q) / l; p = [lerp(p[0], r[0], t), lerp(p[1], r[1], t), lerp(p[2], r[2], t)]; Q.push(p); l = Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]); q = 0; } q += l; p = r; }
  O.Q = Q; O.len = (Q.length - 1) * TH_ST;
}
// where the head is after d units of it, weaving; O.lat, O.up: its place beside a leader, O.hx: [radius, length, turn] twisting round the line
function thuPos(O, d, o) {
  if (O.act) return thuAct(O, d / O.K.v, o);
  const Q = O.Q, K = O.K, i = clamp(Math.floor(d / TH_ST), 0, Q.length - 2), t = d / TH_ST - i, a = Q[i], b = Q[i + 1], x = b[0] - a[0], z = b[2] - a[2], l = Math.hypot(x, z) || 1, w = d / K.wl * TAU + O.wp, h = O.hx, q = h ? d / h[1] * TAU + h[2] : 0, k = h ? 0.4 : O.z, s = K.wa * k * (Math.sin(w) + 0.3 * Math.sin(w * 1.7 + 1)) + O.lat + (h ? h[0] * Math.cos(q) : 0);
  o[0] = a[0] + x * t - z / l * s + O.ox; o[1] = a[1] + (b[1] - a[1]) * t + K.wb * k * Math.sin(w * 1.27 + 0.8) + O.up + (h ? h[0] * Math.sin(q) : 0); o[2] = a[2] + z * t + x / l * s + O.oy; return o;
}
const _tA = [0, 0, 0], _tB = [0, 0, 0], _tC = [0, 0, 0];
function thuSpine(O) {
  const K = O.K, D = TTD[O.k], sc = K.sc * O.z, L = D.len * sc, S = O.S, N = TH_N, sg = L * 1.01 / (N - 1), T = O.T0 + O.t; O.ds = sg / sc; const put = (i, p) => { S[i * 4] = p[0]; S[i * 4 + 1] = p[1]; S[i * 4 + 2] = p[2]; S[i * 4 + 3] = 0; }, h = thuPos(O, O.d, _tA);
  if (K.stiff) {   // a stiff body: along the line from where it was to where it is; a flock: a wedge of birds
    const b = thuPos(O, O.d - Math.max(L, 260), _tB), f = v3n([h[0] - b[0], (h[1] - b[1]) * 0.7, h[2] - b[2]]); if (K.leg && !O.n) { f[1] += K.rock * Math.sin(T * K.leg[0] * O.fq * TAU + 0.9); const l = Math.hypot(f[0], f[1], f[2]); f[0] /= l; f[1] /= l; f[2] /= l; h[1] += sc * K.rock * 0.8 * Math.sin(T * K.leg[0] * O.fq * TAU - 0.6); } O.fw = f;
    if (O.n) { const r = Math.hypot(f[0], f[2]) || 1, sx = -f[2] / r, sz = f[0] / r, gp = K.gap; for (let i = 0; i < O.n; i++) { const k = K.swim ? Math.ceil(i / 3) : (i + 1) >> 1, s = K.swim ? (i ? (i - 1) % 3 - 1 : 0) : i & 1 ? 1 : -1, e = i * 2.4 + O.wp, q = thuPos(O, O.d - k * sc * gp[0] - Math.sin(e) * sc * 0.3, _tB), w = s * (K.swim ? 1.2 : k) * sc * gp[1] + Math.sin(T * 0.4 + e) * sc * 0.23; S[i * 4] = q[0] + sx * w; S[i * 4 + 1] = q[1] + Math.sin(T * 0.7 + e * 1.3) * sc * gp[2] + (K.swim ? Math.sin(e * 3.1) * sc * 0.9 : k * 2); S[i * 4 + 2] = q[2] + sz * w; S[i * 4 + 3] = i ? 0.4 + (e % 1.7) : 0; } return; }
    const g = thuPos(O, O.d + 240, _tC), tu = (f[2] * (g[0] - h[0]) - f[0] * (g[2] - h[2])) / 240; for (let i = 0; i < N; i++) { put(i, [h[0] - f[0] * sg * i, h[1] - f[1] * sg * i, h[2] - f[2] * sg * i]); S[i * 4 + 3] = clamp(tu * K.bank / 300, -0.5, 0.5); } return;
  }
  put(0, h); let p = h.slice(), q = O.d, k = 1, ac = 0; const st = sg / 3; for (let n = 0; n < 400 && k < N; n++) { q -= st; const r = thuPos(O, q, _tB); let l = Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]); while (ac + l >= sg && k < N) { const t = (sg - ac) / l; p = [lerp(p[0], r[0], t), lerp(p[1], r[1], t), lerp(p[2], r[2], t)]; put(k++, p); l = Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]); ac = 0; } ac += l; p = [r[0], r[1], r[2]]; }
  while (k < N) put(k++, p); O.fw = v3n([S[0] - S[8], S[1] - S[9], S[2] - S[10]]);
  for (let i = 1; i < N - 1; i++) { const a = i * 4, ax = S[a - 4] - S[a], az = S[a - 2] - S[a + 2], bx = S[a] - S[a + 4], bz = S[a + 2] - S[a + 6]; S[a + 3] = clamp((az * bx - ax * bz) / (sg * sg * sg) * K.bank, -0.75, 0.75); } S[3] = S[7]; S[N * 4 - 1] = S[N * 4 - 5];
  if (K.beat) for (let i = 0; i < N; i++) { const u = i / (N - 1); S[i * 4 + 1] += sc * K.beat[0] * (u * u - 0.12) * Math.sin(T * K.beat[1] * O.fq * TAU - u * 2.7); }
}

/* ---------- HỘI THẦN THÚ: all ten together ---------- */
/* Places on the stage at the time t (seconds since it began): [right, up, away], 10 units = 1 m; i: number in the ring. The stage is THH_F ahead of the player.
   Each part goes over into the next within 7 seconds (thuAct), so nobody ever jumps. */
const THH_F = 1350, THH_T = [0, 17, 42, 66], THH_X = 86, THH_O = ['rong', 'rua', 'kylan', 'ngua', 'caong', 'phuong', 'voi', 'ho', 'chep', 'lac'], THH_W = 0.28;
const thhC = (x, y, z, r, a, h = 0) => [x + r * Math.cos(a), y + h, z + r * Math.sin(a)];
// Cá Ông's great round in the third part; the carp swim round it
const thhWh = t => [1000 * Math.cos(0.16 * t), 960 + 60 * Math.sin(0.3 * t), 800 * Math.sin(0.16 * t)];
const THH = [
  // 1. from all sides at once onto one ring
  (k, i, t) => thhC(0, 420 + (i * 3 % 10) * 58, 0, lerp(1750, 620 + (i % 3) * 190, smoothstep(0, 13, t)), i / 10 * TAU + t * 0.17),
  // 2. two by two: Rồng and Phượng twist round one another, Kỳ Lân and Ngựa Sắt race, Ngũ Hổ hunt the carp, Cá Ông swims round Rùa Vàng, the Lạc birds round Voi Chín Ngà
  (k, i, t) => {
    switch (k) {
      case 'rong': return thhC(0, 640, 0, 330, 0.55 * t, 130 * Math.sin(0.4 * t)); case 'phuong': return thhC(0, 640, 0, 330, 0.55 * t + Math.PI, -130 * Math.sin(0.4 * t));
      case 'kylan': { const b = 0.14 * t + 0.13 * Math.sin(0.4 * t); return [1300 * Math.cos(b), 330, 830 * Math.sin(b)]; } case 'ngua': { const b = 0.14 * t - 0.13 * Math.sin(0.4 * t); return [1480 * Math.cos(b), 345, 990 * Math.sin(b)]; }
      case 'chep': { const b = -0.2 * t; return [860 * Math.cos(b), 950 + 100 * Math.sin(1.1 * t), 700 * Math.sin(b)]; } case 'ho': { const b = -0.2 * t + 0.42 - 0.2 * Math.sin(0.35 * t); return [860 * Math.cos(b), 950 + 100 * Math.sin(1.1 * t - 0.6), 700 * Math.sin(b)]; }
      case 'rua': return thhC(-760, 470, 100, 230, 0.28 * t); case 'caong': return thhC(-760, 560, 100, 460, -0.32 * t, 230 * Math.sin(1 - 0.32 * t));
      case 'voi': return thhC(760, 440, 100, 220, 0.3 * t); default: return thhC(760, 660, 100, 400, -0.5 * t, 70 * Math.sin(0.8 * t));
    }
  },
  // 3. Rồng and Ngũ Hổ charge at one another (lightning when they meet), Phượng and Kỳ Lân dance, Ngựa Sắt gallops round Voi, the carp swirl round Cá Ông, the birds make a crown over Rùa Vàng
  (k, i, t) => {
    const w = THH_W * t;
    switch (k) {
      case 'rong': return [640 * Math.sin(w), 620 + 50 * Math.cos(w), 300 * Math.sin(2 * w)]; case 'ho': return [-640 * Math.sin(w), 790 - 50 * Math.cos(w), 300 * Math.sin(2 * w)];
      case 'phuong': return thhC(-980, 760, 250, 250, 0.8 * t, 90 * Math.sin(0.5 * t)); case 'kylan': return thhC(-980, 760, 250, 250, 0.8 * t + Math.PI, -90 * Math.sin(0.5 * t));
      case 'voi': return thhC(1080, 450, 50, 200, 0.42 * t); case 'ngua': return thhC(1080, 520, 50, 470, -0.48 * t, 60 * Math.sin(0.9 * t));
      case 'caong': return thhWh(t); case 'chep': { const p = thhWh(t - 1.5), a = 0.16 * t, h = 1.2 * t; return [p[0] + 230 * Math.cos(h) * Math.cos(a), p[1] + 230 * Math.sin(h), p[2] + 230 * Math.cos(h) * Math.sin(a)]; }
      case 'rua': return thhC(0, 420, -480, 250, 0.3 * t); default: return thhC(0, 690, -480, 400, -0.5 * t, 50 * Math.sin(0.9 * t));
    }
  },
  // 4. one great whirl, closer and closer, Rồng climbing in the middle; at THH_X they fly apart
  (k, i, t) => {
    const u = Math.max(0, t - THH_X), v = t - u, q = 0.3 * (v - THH_T[3]) + 0.6 * (1 - Math.exp(-u * 0.5)), out = u < 5 ? 30 * u * u : 750 + 300 * (u - 5), up = Math.min(500, 14 * u * u);
    if (k === 'rong') return thhC(0, 660 + 230 * Math.sin(0.28 * v) + up, 0, 270 + out, 0.7 * (v - THH_T[3]) + 1.4 * (1 - Math.exp(-u * 0.5)));
    return thhC(0, 360 + (i * 4 % 9) * 74 + 40 * Math.sin(0.6 * v + i * 2) + up, 0, lerp(980, 600, smoothstep(THH_T[3], THH_X, v)) + (i % 2) * 210 + out, i / 9 * TAU + q);
  },
];
function thuAct(O, t, o) {
  const H = O.act, i = THH_O.indexOf(O.k); let j = 0; while (j < 3 && t >= THH_T[j + 1]) j++; let p = THH[j](O.k, i, t); const w = j ? smoothstep(THH_T[j], THH_T[j] + 7, t) : 1; if (w < 1) { const q = THH[j - 1](O.k, i, t); p = [0, 1, 2].map(n => lerp(q[n], p[n], w)); }
  const f = THH_F + p[2], r = p[0] * H.s; o[0] = H.x + f * H.ca - r * H.sa; o[1] = H.g + H.up + p[1]; o[2] = H.y + f * H.sa + r * H.ca; return o;
}
// how much the whole stage has to be lifted so that nobody touches a roof or a hill
function thuHoiTop(H) {
  let top = 0; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const f = THH_F + a * 340, r = b * 400, x = H.x + f * H.ca - r * H.sa, y = H.y + f * H.sa + r * H.ca; top = Math.max(top, heightAt(x, y), groundZ(x, y)); } return clamp(top + 90 - 200 - H.g, 0, 900);
}
function thuHoiOn() {
  const w = R3.fwd || [1, 0, 0], a = P.car ? P.a : Math.atan2(w[2], w[0]), H = THU.hoi = { t: 0, x: P.x, y: P.y, g: groundZ(P.x, P.y) + (P.ez || 0), ca: Math.cos(a), sa: Math.sin(a), s: Math.random() < 0.5 ? -1 : 1, up: 0, to: 0, tT: 1, hit: 0, gl: null, got: [], end: false }; H.up = H.to = thuHoiTop(H); return H;
}
function thuHoiTick(dt) {
  const H = THU.hoi; if (!H) return; if (!THU.fly.some(O => O.act)) { thuHoiEnd(); return; } H.t += dt;
  // the stage goes along with whoever walks or drives away, and over higher roofs
  H.x += clamp((P.x - H.x) * dt * 0.5, -300 * dt, 300 * dt); H.y += clamp((P.y - H.y) * dt * 0.5, -300 * dt, 300 * dt); H.tT -= dt; if (H.tT <= 0) { H.tT = 1; H.to = thuHoiTop(H); } H.up += clamp(H.to - H.up, -40 * dt, 90 * dt);
  const boom = (O, Q) => { const a = O.S, b = Q ? Q.S : a; H.gl = { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, y: (a[2] + b[2]) / 2, t: 0 }; G.flash = 1; G.boltT = Math.max(G.boltT || 0, 5); G.thunderT = 0.35; };
  // Rồng and Ngũ Hổ meet; the whirl bursts
  const R = THU.fly.find(O => O.k === 'rong'), T = THU.fly.find(O => O.k === 'ho'); if (H.t > THH_T[2] + 5 && H.t < THH_T[3] + 2) { const n = Math.floor(THH_W * H.t / Math.PI); if (H.hit && n !== H.hit && R && T) { boom(R, T); if (THU.say > 0.6) THU.say = 0.6; R.say = 0; T.say = 1.2; } H.hit = n; }
  if (H.t > THH_X && !H.end) { H.end = true; if (R) boom(R); thuHoiEnd(true); } if (H.gl && (H.gl.t += dt) > 1.1) H.gl = null;
}
// those met for the first time are told in one line, not one by one, and only when it is over (no LÊN CẤP across the sky)
function thuHoiEnd(keep) {
  const H = THU.hoi; if (!H) return; const n = H.got.length, xp = H.got.reduce((q, k) => q + THU_K[k].xp, 0); H.got = []; if (xp) xpGain(xp, 'dự hội thần thú'); if (!keep) THU.hoi = null; if (n) toast('📖 Ghi thêm ' + n + ' loài vào Sổ thần thú (' + THU_O.filter(k => THU.seen[k]).length + '/' + THU_O.length + ')', 4);
}
// the light where they clash, and the pillar the whirl turns round
function thuHoiDraw() {
  const H = THU.hoi; if (!H) return; const x = H.x + THH_F * H.ca, y = H.y + THH_F * H.sa, k = smoothstep(THH_T[3], THH_T[3] + 9, H.t) * smoothstep(THH_X + 2.5, THH_X, H.t); if (k > 0.01) { const f = k * (0.85 + 0.15 * Math.sin(H.t * 7)); qPush(QB.beam, x, H.g, y, 70, x, H.g + H.up + 1500, y, AT.beam, 0.55, 0.85, 1, 0.5 * f); qPush(QB.beam, x, H.g, y, 260, x, H.g + H.up + 1500, y, AT.beam, 0.35, 0.6, 1, 0.16 * f); }
  const g = H.gl; if (g) { const u = g.t / 1.1, a = (1 - u) * (1 - u); qPush(QB.billA, g.x, g.z, g.y, 260 + 700 * u, ...atCell(AT.soft), 0, 1, 1, 0.92, 0.7, 0.75 * a); qPush(QB.billA, g.x, g.z, g.y, 120 + 220 * u, ...atCell(AT.star), u * 1.5, 1, 1, 1, 1, a); }
}

/* ---------- running ---------- */
// one of them: o {z size, pal which colours, n how many in the flock, L whom it follows (then back, lat, up: its place), hx twisting, route, calm, lift, up0 room below}
function thuStart(k, o = {}) {
  const K = THU_K[k]; if (!K || !thuData()) return null; const w = R3.fwd || [1, 0, 0], a = P.car ? P.a : Math.atan2(w[2], w[0]), pal = K.pals[o.pal !== undefined ? o.pal % K.pals.length : Math.random() < 0.4 ? 0 : Math.random() * K.pals.length | 0], f = K.flock, z = o.z || rr(0.88, 1.16);
  const O = { k, K, L: o.L || null, back: o.back || 0, lat: o.lat || 0, up: o.up || 0, up0: o.up0 || 0, hx: o.hx || null, z, fq: 1 / Math.sqrt(z) * rr(0.94, 1.06), wp: o.calm ? 0 : rr(0, 6), n: f ? o.n || Math.round(rr(f[0], f[1])) : 0, wide: !!f || !!o.wide, pal: new Float32Array(pal.c.flat()), rim: pal.rim || K.rim, spc: pal.sp || K.spark.slice(2), S: new Float32Array(TH_N * 4), t: 0, T0: Math.random() * 60, d: o.d || 60, act: o.act ? THU.hoi || thuHoiOn() : null, a: a + (o.calm ? rr(-0.12, 0.12) : rr(-0.55, 0.55)), s: Math.random() < 0.5 ? -1 : 1, px: P.x, py: P.y, ox: 0, oy: 0, vis: 0, dist: 9999, best: 1e9, say: rr(1.5, 5), seeT: 0, fw: [1, 0, 0], ds: 1, sp: false };
  if (O.act) { O.d = 0; O.z = o.z || rr(0.9, 1.08); O.len = 1e9; O.gave = 1; } else if (O.L) { O.Q = O.L.Q; O.len = O.L.len; O.px = O.L.px; O.py = O.L.py; O.ox = O.L.ox; O.oy = O.L.oy; } else thuWay(O, thuRoute(K, o));
  THU.fly.push(O); if (!THU.on) THU.on = O; THU.n++; TVN.gzN = 0; thuMesh(k); thuInit(); return O;
}
function thuStop() { THU.on = THU.hoi = THU.ask = null; THU.fly.length = THU.q.length = 0; THU.show = null; TV.aim = null; if (TVN.gz && THU_K[TVN.gz.k]) TVN.gz = null; }
// where to look for it: its head, a little towards the middle of its body
function thuDir(O) {
  const e = R3.eye || [P.x, 15, P.y]; if (!O && THU.hoi) { const H = THU.hoi; return v3n([H.x + THH_F * H.ca - e[0], H.g + H.up + 600 - e[1], H.y + THH_F * H.sa - e[2]]); }   // all together: the middle of the stage
  O = O || THU.on; if (!O || !O.sp) return null; const S = O.S, m = O.K.stiff ? 0 : 20, x = S[0] * 0.7 + S[m] * 0.3 - e[0], y = S[1] * 0.7 + S[m + 1] * 0.3 - e[1], z = S[2] * 0.7 + S[m + 2] * 0.3 - e[2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l];
}

/* ---------- which come, how many: by lot ---------- */
const THU_W = { don: 24, doi: 20, dan: 34, me: 12, hoi: 10 }, thuCap = () => LOWEND ? 3 : GFX.level === 'low' ? 5 : GFX.level === 'mid' ? 7 : 10;
const thuLot = W => { let s = 0; for (const k in W) s += W[k]; s *= Math.random(); for (const k in W) if ((s -= W[k]) < 0) return k; return Object.keys(W)[0]; };
// a kind: those not met yet are three times as likely, never the last one again
function thuOne(no, ok) { const W = {}; for (const k of THU_O) if (!no.includes(k) && (!ok || ok(THU_K[k]))) W[k] = (THU.seen[k] ? 1 : 3) * (k === THU.last ? 0.15 : 1); return thuLot(W); }
// one wave: a list of [kind, seconds from now, options, whom it follows] put into THU.q; first = the kind that has to be in it
function thuWave(w, first) {
  if (!w) { const W = { ...THU_W }; if (THU.lastW) W[THU.lastW] *= 0.3; w = thuLot(W); } const K1 = first && THU_K[first], q = []; let t = 0;
  if (w === 'doi' && K1 && !K1.duo || w === 'me' && K1 && !K1.me) w = 'dan';
  if (w === 'don') q.push([first || thuOne([]), 0, {}]);
  else if (w === 'doi') {   // two of a kind, twisting round one another or side by side
    const k = first || thuOne([], K => K.duo), K = THU_K[k], x = K.duo === 'xoan', r = K.sc * (k === 'rong' ? 0.95 : 1.9), p = Math.random() * K.pals.length | 0, L = K.sc * (k === 'rong' ? 9 : 14); q.push([k, 0, { pal: p, wide: 1, up0: x ? r : 0, lift: x ? r * 0.6 : 0, hx: x ? [r, L, 0] : null, lat: x ? 0 : -K.sc * 1.5 }], [k, 0, { pal: p + 1 + (Math.random() * (K.pals.length - 1) | 0), hx: x ? [r, L, Math.PI] : null, lat: x ? 0 : K.sc * 1.5, up: x ? 0 : K.sc * 0.4, back: x ? 0 : K.sc * 0.9 }, 0]);
  } else if (w === 'me') {   // a mother and her young
    const k = first || thuOne([], K => K.me), K = THU_K[k], l = (typeof TTD !== 'undefined' ? TTD[k].len : 4) * K.sc, n = LOWEND ? 2 : 2 + (Math.random() * 2 | 0); q.push([k, 0, { pal: 0, wide: 1, up0: K.sc * 0.5, lat: 0 }]); for (let i = 0; i < n; i++) q.push([k, 0, { z: rr(0.32, 0.46), pal: Math.random() * K.pals.length | 0, back: l * (k === 'rong' ? 0.35 : 0.5) + i * l * 0.16, lat: (i & 1 ? 1 : -1) * K.sc * rr(1.1, 1.5), up: rr(0, 0.7) * K.sc }, 0]);
  } else if (w === 'hoi') for (const k of THH_O) q.push([k, 0, { act: 1 }]);   // every one of them, at the same moment
  else {   // different ones, one after another from all sides
    const n = 2 + (Math.random() * (LOWEND ? 2 : 3) | 0), no = []; for (let i = 0; i < n; i++) { const k = !i && first || thuOne(no); no.push(k); q.push([k, t, {}]); t += rr(1.5, 8); }
  }
  THU.q = q; THU.w = THU.lastW = w; THU.qt = 0; THU.last = q[q.length - 1][0]; THU.told = 0; return w;
}
// the next ones of the wave, as long as there is room in the sky (the feast: always all ten)
function thuNext(dt, calm) {
  THU.qt += dt; while (THU.q.length && THU.q[0][1] <= THU.qt && (THU.q[0][2].act || THU.fly.length < thuCap())) { const [k, , o, L] = THU.q.shift(); if (L === 0) { if (!THU.lead || !THU.fly.includes(THU.lead)) continue; o.L = THU.lead; } if (calm) { o.calm = 1; o.route = 'own'; o.d = 700; } const O = thuStart(k, o); if (!O) { THU.q.length = 0; return; } if (L !== 0) THU.lead = O; }
}
function thuTell() {
  const O = THU.fly[0], n = O && O.K.n; THU.told = 1; if (!O) return; if (THU.w === 'hoi') { bigMsg('HỘI THẦN THÚ', 'Cả mười loài cùng tụ về giữa mây giông, ngẩng lên mà xem!', '', 4); return; }
  toast(O.K.ic + ' ' + (THU.w === 'doi' ? 'Có hai ' + n + ' đang bay ' + (O.hx ? 'quấn lấy nhau' : 'cùng nhau') + ' trên trời kìa!' : THU.w === 'me' ? n + ' mẹ đang dẫn đàn con bay qua...' : THU.w === 'dan' ? 'Không phải một, mà nhiều bóng lạ đang bay trong mây giông...' : 'Có gì đó đang bay trong mây giông...'), 4);
}
const thuStorm = () => G.rain > 0.5 && G.wind > 0.5 && R3.night > 0.55;
function thuTick(dt, calm, plan, n, h) {
  thuDropTick(dt); if (THU.ask) thuAskTick(dt); const W = THU.show; if (W) calm = !thuWhy(); if (!W && THU.fly.length && !calm) thuStop(); if (W && !calm) { W.t = 0; THU.q.length = 0; }
  if (W) { W.t -= dt; TVN.hard = true; TVN.wx = 'storm'; G.rain = Math.max(G.rain, 0.8); if (W.t <= 0 && !THU.fly.length && !THU.q.length) THU.show = null; }
  // the next wave: a few to thirty seconds after the last one began, so there may still be some in the sky
  if (!THU.q.length && !THU.hoi && (W ? W.t > 0 : calm && !TVN.live.length && tvnOut() && thuStorm())) { THU.wait -= dt; if (THU.wait < 8 && thuData()) { const k = THU_O.find(k => !THQ.M[k]); if (k) thuMesh(k); } if (THU.wait <= 0) { if (thuData()) { thuWave(W && W.first ? W.w : '', W && W.first); if (W) W.first = null; } THU.wait = W ? rr(5, 16) : rr(8, 32); } } else if (!W && !THU.fly.length && !THU.q.length) THU.wait = Math.max(THU.wait, 7);
  if (THU.q.length && thuData()) thuNext(dt); if (!THU.fly.length) { THU.on = null; thuHoiEnd(); return; } TVN.wx = 'storm'; if (!thuData()) return; if (G.clockLock == null) HOMES.skip -= dt * 500;   // the night waits a little
  thuHoiTick(dt); for (let i = THU.fly.length - 1; i >= 0; i--) if (!thuMove(THU.fly[i], dt)) THU.fly.splice(i, 1); let O = THU.on; if (O && !THU.fly.includes(O)) O = null;
  // the one to look at: the nearest, kept while the player gazes at it
  if (!O || !TVN.gz) for (const q of THU.fly) if (!O || q.dist < O.dist * 0.72) O = q; THU.on = O; if (!O) { TV.aim = null; return; }
  if (!THU.told && THU.fly[0].t > 3) thuTell();
  THU.bt -= dt; if (THU.bt <= 0) { THU.bt = rr(3.2, 6.5); const q = Math.random() < 0.6 ? O : THU.fly[Math.random() * THU.fly.length | 0], d = thuDir(q), el = Math.asin(clamp(d[1], -1, 1)), az = Math.atan2(d[2], d[0]); TV.aim = el < 1 ? [az + rr(-0.2, 0.2), clamp(el + rr(-0.05, 0.2), 0.22, 0.95)] : null; G.flash = 0.85; G.boltT = Math.max(G.boltT || 0, 5); G.thunderT = clamp(q.dist / 1500, 0.5, 2.4); }   // lightning behind one of them
  THU.say -= dt; tvnPeds(dt, O.k);
}
// false: it is gone
function thuMove(O, dt) {
  const K = O.K, S = O.S, sc = K.sc * O.z, L = TTD[O.k].len * sc; O.t += dt;
  // it keeps up a little with whoever drives; slower as it passes close by
  if (O.act) O.d = O.t * K.v; else if (O.L && THU.fly.includes(O.L)) { O.ox = O.L.ox; O.oy = O.L.oy; O.d = O.L.d - O.back; } else { O.ox += clamp((P.x - O.px - O.ox) * dt * 0.5, -260 * dt, 260 * dt); O.oy += clamp((P.y - O.py - O.oy) * dt * 0.5, -260 * dt, 260 * dt); O.d += K.v * dt * lerp(1.35, 0.8, smoothstep(2600, 900, O.dist)); } thuSpine(O); O.sp = true;
  const e = R3.eye || [P.x, 15, P.y]; let nr = 1e9; for (let i = 0; i < (O.n || TH_N); i += O.n ? 1 : 3) nr = Math.min(nr, Math.hypot(S[i * 4] - e[0], S[i * 4 + 1] - e[1], S[i * 4 + 2] - e[2])); O.dist = nr; O.vis = smoothstep(4400, 2300, nr) * smoothstep(0, 2.5, O.t);
  O.say -= dt; if (O.say <= 0) { if (THU.say > 0) O.say = rr(0.5, 3); else { O.say = rr(11, 17); THU.say = O.act ? 2.2 : 3.6; const x = S[0], z = S[2]; K.say(spat(x, z, true), clamp(1.25 - nr / 3600, 0.25, 1) * lerp(0.55, 1, clamp(O.z, 0, 1))); if (nr < 1100 && !O.n) cam.shake = Math.max(cam.shake || 0, O.k === 'rong' || O.k === 'voi' ? 2.2 : 1); } }
  if (O.dist < O.best) O.best = O.dist; else if (!O.gave && !O.L && !THU.rel[O.k] && O.dist > O.best + 60 && O.best < 1700 && O.dist < 3200 && !THU.drop) { O.gave = 1; thuDropStart(O.k); }
  thuLook(O, dt); if (O.act) { if (O.gave && O.t > 24 && !THU.drop && !THU.rel[O.k] && Math.random() < dt * 0.05) thuDropStart(O.k); return !(O.t > THH_X + 5 && (O.dist > 4500 || O.t > THH_X + 22)); } return !(O.d - L > O.len || O.t > 20 && O.dist > 4600 && O.d > O.len * 0.5);
}
function thuLook(O, dt) {
  if (THU.seen[O.k] || !tvnOut() || O.dist > 2700 || O.vis < 0.3) return; const d = thuDir(O), w = R3.fwd; if (!d || !w || v3d(d, w) < 0.76) return; O.seeT += dt; if (O.seeT < 1.5) return;
  THU.seen[O.k] = 1; const n = THU_O.filter(k => THU.seen[k]).length; if (O.act && THU.hoi) { THU.hoi.got.push(O.k); return; } xpGain(O.K.xp, 'thấy ' + O.K.n.toLowerCase()); bigMsg(O.K.n.toUpperCase(), O.K.tip, '', 4.5); toast(O.K.ic + ' Ghi vào Sổ thần thú (' + n + '/' + THU_O.length + ')', 4);
}

/* ---------- what it leaves ---------- */
function thuDropStart(k) {
  const w = R3.fwd || [1, 0, 0], a0 = Math.atan2(w[2], w[0]); for (let i = 0; i < 40; i++) { const a = a0 + (Math.random() - 0.5) * (0.8 + i * 0.12), r = rr(60, 110) + i * 4, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (solidAt(x, y) || heightAt(x, y) > groundZ(x, y) + 6 || groundZ(x, y) < -3) continue; THU.drop = { k, x, y, z: groundZ(x, y) + 420, g: groundZ(x, y), v: 0, t: 0 }; toast('✨ ' + THU_K[k].rel + ' rơi xuống gần anh kìa, tới nhặt đi!', 5); return; }
}
function thuDropTick(dt) {
  const d = THU.drop; if (!d) return; d.t += dt; if (d.z > d.g) { d.z = Math.max(d.g, d.z - dt * 70); if (d.z === d.g) { const t = now0(); [1318, 1760, 2637].forEach((f, i) => tone(f, 1.4, 0.05, 'sine', t + i * 0.09, 0, spat(d.x, d.y))); } }
  const r = dist2(d.x, d.y, P.x, P.y); if (d.t > 150 && r > 700 * 700 || r > 2600 * 2600) { THU.drop = null; return; } if (d.z > d.g + 14 || P.car || !P.active || r > 15 * 15) return; THU.drop = null; thuGive(d.k);
}
function thuGive(k) {
  const K = THU_K[k]; THU.rel[k] = 1; const n = THU_O.filter(q => THU.rel[q]).length; G.money += 150000; sfxCash(); sfxPickup(); xpGain(60, 'nhặt ' + K.rel); bigMsg(K.rel.toUpperCase(), K.rt, '', 4.5); toast(K.ic + ' Được ' + K.rel + ' (' + n + '/' + THU_O.length + ') · ' + fmtMoney(150000), 4.5);
  if (n === THU_O.length && THU.all < 2) { THU.all = 2; G.money += 1000000; xpGain(300, 'đủ ' + n + ' báu vật'); setTimeout(() => bigMsg('NGƯỜI CỦA TRỜI', 'Đủ cả ' + n + ' báu vật đêm giông · thưởng ' + fmtMoney(1000000), '', 5.5), 4600); }
}

/* ---------- opened by hand, notebook ---------- */
// why they cannot come just now ('' = they can). Story missions do not stop them any more, only a clock held at daytime does
function thuWhy() { const h = tvnHour(); return ZG.on || HORDE.on ? 'Zombie đang tới' : HT.md === 1 ? 'Đang ở đoạn mở màn' : G.clockLock != null && h > 5 && h < 19.5 ? 'Đang làm nhiệm vụ ban ngày' : CUT.on || MGM.on || G.over || !P.active ? 'Đang bận' : ''; }
/* The buttons in SỰ KIỆN (người dùng báo: bấm mà không thấy hiện). One press is enough: what is not loaded yet is waited for, and if
   they cannot come now they come as soon as they can (THU.ask {k, t waited, n loading, f it is already night}). */
function thuCall(k) {
  thuStop(); const w = thuWhy(), out = tvnOut(); THU.ask = { k, t: 0, n: 0, f: false }; thuData();
  if (w) toast('⛈️ ' + w + ', xong là thần thú tới ngay', 4); else if (!out) toast('⛈️ Ra ngoài trời đi, thần thú đang chờ', 4); else thuAskTick(0); return !!THU.on;
}
function thuNight(quiet) {
  tvnStopAll(); if (!quiet) fadeFlash(); const h = tvnHour(); if (h > 5 && h < 20.4) tvnSkip(21.5); G.rain = 1; G.cloud = 1; G.wind = 1; G.wet = Math.max(G.wet, 0.8); G.fog = 0.1; TV.first = true; TVN.wx = G.skyWx = 'storm'; TVN.hard = G.skyHard = true;
}
function thuAskTick(dt) {
  const A = THU.ask; if (!A) return; A.t += dt; if (thuWhy() || !tvnOut()) { if (A.t > 900) THU.ask = null; return; }
  const all = thuData() && THU_O.every(thuReady); if (!A.f && !all) { A.f = true; thuNight(); } if (A.f) { TVN.wx = 'storm'; TVN.hard = true; G.rain = Math.max(G.rain, 0.8); }   // the storm begins at once
  if (!all) {
    A.n += dt; if (thuData()) { const k = THU_O.find(k => !THQ.M[k]); if (k) { thuMesh(k); A.n = 0; return; } if (A.n < 5) return; }
    else { if (A.n > 3 && !A.told) { A.told = 1; toast('⛈️ Mây giông đang kéo tới, đợi chút nhé', 4); } if (A.n > 25 && !A.re) { A.re = 1; const f = (BOOT.lazy || []).find(q => q.includes('thanthudata')); if (f) { const s = document.createElement('script'); s.src = f; document.body.appendChild(s); } } if (A.n > 90) { THU.ask = null; toast('Mạng yếu quá, chưa tải được thần thú. Anh thử lại sau nhé', 4); } return; }
  }
  const f = A.f; THU.ask = null; thuOpen(A.k, '', f);
}
// at once, with everything loaded. k: 'hoi' (all together), 'rand', or a kind that comes first (tests); w: which wave to begin with; quiet: it is already night
function thuOpen(k, w, quiet) {
  if (thuWhy() || !thuData()) return false; thuStop(); thuNight(quiet);
  const one = THU_K[k] ? k : null; THU.show = { t: k === 'hoi' ? 6 : 90, first: null }; THU.last = ''; thuWave(w || (k === 'hoi' ? 'hoi' : one ? thuLot({ don: 2, doi: 2, me: 2, dan: 3 }) : thuLot({ don: 2, doi: 3, me: 2, dan: 5 })), one); THU.wait = rr(9, 18); thuNext(0, true); if (!THU.fly.length) { THU.show = null; return false; } TVN.gz = P.car ? null : { k: THU.on.k, t: THU.hoi ? 6 : 8 }; return true;
}
function thuBook(L, row) {
  const n = THU_O.filter(k => THU.seen[k]).length, m = THU_O.filter(k => THU.rel[k]).length; row(L, '⛈️', 'SỔ THẦN THÚ · ' + n + '/' + THU_O.length + ' · BÁU VẬT ' + m + '/' + THU_O.length, 'Đêm giông bão chúng bay ngang trời, có khi cả đàn · muốn gặp cả mười: SỰ KIỆN → THẦN THÚ ĐÊM GIÔNG', null);
  for (const k of THU_O) { const K = THU_K[k], s = THU.seen[k], r = THU.rel[k]; row(L, s ? K.ic : '❔', s ? K.n + ' · ĐÃ GẶP' : '???', (s ? K.tip : 'Chỉ hiện trong đêm mưa to sấm chớp') + (r ? ' · có ' + K.rel : ''), null); }
}
