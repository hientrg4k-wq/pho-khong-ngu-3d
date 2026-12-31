/* =====================================================================
   3w-people.js: realistic people (người dùng chọn "mẫu 2"): skinned meshes with photo clothes (3o-people.js) on the
   game's skeleton. personRig (3l-body.js) works out the bones; personReal() here writes one row of bone matrices per
   person into a float texture, and rpDraw() draws everybody of one model with one call (VS_SKIN blends up to 4 bones).
   Shirts and trousers can be dyed (gangs, police, passers-by) through a mask picture. Far people use lighter meshes.
   ===================================================================== */
const RP3 = { on: typeof RPD !== 'undefined', ready: false, W: 96, H: 384, rows: 0, B: [], fr: -1, tall: [0.94, 0.895], chan: 1.07, dau: 0.95 };   // tall: men, women (the scans stand 1.85 m); chan: legs longer, dau: head smaller (rpDang)
const RP_KD = RK * 3 + 18;   // texel of the colours, after 23 + 6 bones
const RP_MEN = [], RP_WOM = [];
// cloth weave of shirt and trousers (r denim, g knit, b woven cotton; 3o2-matdata.js), how strong
const RP_FAB = { nathan: [0, 0.9, 0.1, 1, 0, 0], manuel: [0, 1, 0, 1, 0, 0], eric: [0, 0, 0.8, 0, 0, 1], tuan: [0, 0, 0.8, 0, 0, 1], sophia: [0, 0, 0.7, 1, 0, 0], carla: [0, 0.3, 0.6, 0, 0, 0.9], claudia: [0, 0, 0.7, 0, 0, 1], lan: [0, 0, 0.7, 0, 0, 1] };
const RP_SL = ['shoulder.L', 'upper_arm.L', 'forearm.L', 'shoulder.R', 'upper_arm.R', 'forearm.R'].map(n => 'k == ' + RB[n]).join(' || ');
// The rest position vBP is measured in centimetres. The stitches, wear and print therefore
// follow the bones, including in the mirror. Use the pixel footprint to fade out narrow stripes.
const RP_SURFACE_GLSL = `
    if (uFine > 0.0 && distance(vPos, uCam) < 180.0) {
      float pxCM = max(0.045, 5.0 * (length(dpx) + length(dpy)));
      float fine = 1.0 - smoothstep(0.42, 1.8, pxCM);
      float nearBody = 1.0 - smoothstep(90.0, 180.0, distance(vPos, uCam));
      float ax = abs(vBP.x);
      if (vHM == 1 && skn > 0.0) {
        base *= 1.0 + skn * nearBody * (vec3(0.046,-0.011,-0.019)*vTail.x-vec3(0.25,0.31,0.31)*vTail.y);
      }
      if (vHM == 3 && skn < 0.85 && fine > 0.0) {
        // Clumps follow the crown and separate near the temples. Preserve the original hair colour.
        float grain = dot(vBP, vec3(0.82, 0.2, 0.34)) + sin(vBP.y * 0.38 - vBP.z * 0.25);
        // Break up parallel bands at partings without a new texture map.
        float tufts=sin(vBP.x*0.71+vBP.z*0.52+sin(vBP.y*0.64));
        grain+=0.46*tufts+0.16*sin(vBP.z*1.5-grain);
        float strand = sin(grain * 4.1) * (1.0 - smoothstep(0.18, 0.78, pxCM));
        base *= 1.0 + (strand * 0.145 + 0.09 * sin(grain * 2.3 + 1.7) + 0.045*tufts) * fine * (1.0 - skn);
      }
      if (!hd && dt > 0.2 && clo > 0.0) {
        float den = uFabP.r * m.g, shirt = m.r * (1.0 - vSl);
        // Faded knee panels, twill on the outseam and small compression folds above the waist.
        float knee = (1.0 - smoothstep(2.0, 16.0, abs(vBP.y - 50.0))) * smoothstep(1.0, 7.0, vBP.z);
        float seam = (1.0 - smoothstep(0.15, 0.7 + pxCM, abs(vBP.z + 1.0))) * smoothstep(11.0, 16.0, ax);
        float crease = sin(vBP.y * 1.04 + ax * 0.52 + sin(ax * 0.29 - vBP.y * 0.19) * 2.2);
        float fold = (1.0 - smoothstep(1.0, 17.0, abs(vBP.y - 107.0))) * (0.4 + 0.6 * smoothstep(4.0, 14.0, ax));
        base *= 1.0 + nearBody * (den * (0.15 * knee + 0.3 * fine * seam) + 0.078 * shirt * crease * fold * (1.0 - smoothstep(1.1, 3.0, pxCM)));
        base += vec3(0.018, 0.023, 0.033) * den * knee * nearBody;
        // Minh's original tee only: a screen-printed sunset over the high rises, skyline reflected in water.
        if (vDyeS.a > 1.1 && vDyeS.a < 1.4 && shirt > 0.4 && vBP.z < -5.0) {
          vec2 p = vBP.xy - vec2(0.0, 129.0);
          float aa = clamp(pxCM * 0.58, 0.11, 2.0);
          float disc = 1.0 - smoothstep(10.4 - aa, 10.4 + aa, length(p));
          float tower = max(5.2 - 6.0 * step(1.43, abs(p.x + 1.8)), 2.8 - 4.0 * step(1.52, abs(p.x - 3.5)));
          float roof = max(tower, -1.4 - 2.3 * step(0.74, fract((p.x + 0.7) * 0.27)));
          float city = 1.0 - smoothstep(roof - aa, roof + aa, p.y);
          vec3 ink = mix(vec3(1.0, 0.53, 0.17), vec3(1.0, 0.91, 0.66), smoothstep(-3.0, 8.0, p.y));
          ink = mix(ink, vec3(0.12, 0.085, 0.137), city);
          float waves = smoothstep(0.15, 0.75, cos(p.y * 3.0 + sin(p.x * 0.6) * 0.22));
          ink = mix(ink, vec3(0.98, 0.63, 0.27), (1.0 - smoothstep(-6.1, -5.5, p.y)) * waves * fine);
          base = mix(base, ink * f.x * (1.0 + 0.2 * wv), 0.88 * disc * nearBody * shirt);
        }
      }
    }
`;
// Hair, skin and cloth seen from close by. uPeople: strength of the three, reach in map units (0-config.js, people).
// rpHair, rpPore, rpFold are heights: they shade the colour here and bend the normal in FS_LIT.
const RP_DETAIL_GLSL = `
    float dRange = uPeople.w > 0.0 ? 1.0 - smoothstep(uPeople.w * 0.55, uPeople.w, distance(vPos, uCam)) : 0.0;
    if (dRange > 0.0) {
      float cm = max(0.02, 5.0 * (length(dpx) + length(dpy)));   // centimetres in a pixel
      if (vHM == 3) rpHr = (1.0 - skn) * (1.0 - min(dt, 1.0));
      else if (vHM == 1 && vMark.z > 0.0) {
        // manuel and claudia: the scan has hair and skin in one surface. Dark and above the brow, or behind the temples, is hair.
        rpHr = (1.0 - smoothstep(0.2, 0.36, dot(ph, vec3(0.3, 0.59, 0.11)))) * max(smoothstep(3.0, 4.2, vBP.y - vMark.y), smoothstep(-6.5, -8.0, vBP.z - vMark.z) * smoothstep(-2.0, 0.0, vBP.y - vMark.y));
        skn *= 1.0 - rpHr;
      }
      if (rpHr > 0.1) {
        // Locks run back and down from the brow. Two sizes of strand, each gone before it is thinner than a pixel.
        vec3 q = vBP + 0.7 * vec3(sin(vBP.y * 0.9 + vBP.z * 0.5), 0.0, sin(vBP.x * 0.8 + vBP.y * 0.4));
        float across = q.y * 0.5 + q.z * 0.86, along = q.z * 0.5 - q.y * 0.86;
        float lock = n3(vec3(q.x * 1.5, across * 0.55, along * 0.16));
        float strand = n3(vec3(q.x * 7.0 + lock * 3.0, across * 2.1, along * 0.3));
        float thin = n3(vec3(q.x * 17.0 + lock * 5.0, across * 5.0, along * 0.42));
        float a = 1.0 - smoothstep(0.1, 0.34, cm), b = 1.0 - smoothstep(0.04, 0.13, cm);
        rpHair = clamp(0.5 + 0.85 * (lock - 0.5) + 1.05 * (strand - 0.5) * a + 0.7 * (thin - 0.5) * b, 0.0, 1.0);
        float k = uPeople.x * dRange * rpHr;
        base *= mix(1.0, 0.52 + 1.02 * rpHair, k);
        base += k * vec3(0.013, 0.0095, 0.007) * smoothstep(0.52, 0.9, rpHair);
      } else if (skn > 0.0 && vHM != 2) {
        // Uneven blood under the skin, pores, and a flush on nose, cheeks and ears.
        float k = uPeople.y * dRange * skn, patchy = n3(vBP * 0.42) - 0.5, spot = n3(vBP * 2.3) - 0.5;
        rpPore = (n3(vBP * 11.0) - 0.5) * (1.0 - smoothstep(0.05, 0.15, cm));
        base *= 1.0 + k * (vec3(0.05, -0.035, -0.045) * patchy + 0.05 * spot + 0.10 * rpPore);
        if (vHM == 1 && vMark.z > 0.0) {
          vec3 e = vec3(vBP.xy - vMark.xy, vBP.z - vMark.z); float front = smoothstep(-5.0, -0.5, e.z), lip = vBP.y - vMark.w;
          float cheeks = exp(-0.16 * ((abs(e.x) - 4.7) * (abs(e.x) - 4.7) + (e.y + 3.6) * (e.y + 3.6)));
          float nose = exp(-0.5 * (e.x * e.x * 0.7 + (e.y + 3.5) * (e.y + 3.5)));
          base *= 1.0 + k * front * (cheeks * 0.6 + 0.8 * nose) * vec3(0.055, -0.045, -0.04);
          rpOil = front * (nose + 0.7 * exp(-0.05 * (e.x * e.x + (e.y - 4.6) * (e.y - 4.6))));
          rpLip = front * (1.0 - smoothstep(1.7, 2.7, abs(e.x))) * (1.0 - smoothstep(0.35, 0.95, abs(lip)));
        }
      } else if (clo > 0.0 && !hd) {
        // Folds gather where the cloth bends: waist, elbows, knees, ankles. Hung cloth in between falls straight.
        float ax2 = abs(vBP.x), turn = atan(vBP.z, ax2 - 9.0);
        float low = 1.0 - smoothstep(74.0, 90.0, vBP.y);   // trouser legs
        float bend = max(1.0 - smoothstep(3.0, 15.0, abs(vBP.y - 52.0)), 1.0 - smoothstep(2.0, 13.0, abs(vBP.y - 13.0))) * low
                   + (1.0 - smoothstep(4.0, 19.0, abs(vBP.y - 104.0))) * (1.0 - low);
        vec3 q = vBP + 2.2 * (vec3(n3(vBP * 0.11), n3(vBP * 0.11 + 7.0), n3(vBP * 0.11 + 13.0)) - 0.5);
        float gather = 1.0 - abs(2.0 * n3(vec3(q.x * 0.13, q.y * 0.42 + turn * 0.7, q.z * 0.13)) - 1.0);
        float hang = 1.0 - abs(2.0 * n3(vec3(q.x * 0.27, q.y * 0.045, q.z * 0.27) + 31.0) - 1.0);
        rpFold = (gather * gather * (0.25 + 0.75 * clamp(bend + vSl * 0.8, 0.0, 1.0)) + 0.4 * hang * (1.0 - vSl)) * clo;
        float k = uPeople.z * dRange * clo;
        base *= 1.0 + k * (0.19 * (rpFold - 0.42));
        if (m.g > 0.4 && vSl < 0.1) {
          // Trouser seams with their thread: front pockets, fly, outer leg.
          float th = 1.0 - smoothstep(0.35, 0.8, cm), pocket = abs((ax2 - 9.0) * 0.9 + (vBP.y - 101.0) * 0.52) * step(8.0, ax2) * step(88.0, vBP.y) + 9.0 * step(vBP.y, 88.0) + 9.0 * step(ax2, 8.0);
          float fly = abs(vBP.x - vMark.x * step(0.1, vMark.z) - 0.9) + 9.0 * (1.0 - step(86.0, vBP.y) * step(vBP.y, 100.0));
          float line = min(pocket, fly) + 9.0 * step(vBP.z, 1.0);
          base *= 1.0 - k * m.g * th * (0.34 * (1.0 - smoothstep(0.1, 0.32 + cm, line)) - 0.13 * (1.0 - smoothstep(0.05, 0.16 + cm, abs(line - 0.62))));
        }
      }
    }
`;
const VS_SKIN = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in uvec4 aBone; layout(location=3) in vec2 aUV; layout(location=4) in vec4 aWt; layout(location=5) in uint iRow; layout(location=6) in vec2 aUV2; layout(location=7) in uint aMat; layout(location=8) in vec4 aCtr; layout(location=9) in vec2 aCloth; out vec4 vTail;
uniform mat4 uVP; uniform highp sampler2D uBones;
out vec3 vPos; out vec3 vNor; out vec3 vCol; out vec2 vUV; out float vEm; out float vMat; out vec4 vDyeS; out vec4 vDyeP; out float vSl; out vec3 vBP; flat out int vR; out vec2 vHUV; flat out int vHM; flat out vec4 vMark;
void main() {
  int r = int(iRow); vec4 a = vec4(0.0), b = vec4(0.0), c = vec4(0.0); float sz = 0.0;
  for (int i = 0; i < 4; i++) { float w = aWt[i]; if (w <= 0.0) continue; int k = int(aBone[i]) * 3; vec4 a1 = texelFetch(uBones, ivec2(k, r), 0), b1 = texelFetch(uBones, ivec2(k + 1, r), 0), c1 = texelFetch(uBones, ivec2(k + 2, r), 0); a += w * a1; b += w * b1; c += w * c1; sz += w * sqrt((dot(a1.xyz, a1.xyz) + dot(b1.xyz, b1.xyz) + dot(c1.xyz, c1.xyz)) / 3.0); }
  vSl = 0.0; for (int i = 0; i < 4; i++) { int k = int(aBone[i]); if (${RP_SL}) vSl += aWt[i]; } vSl = smoothstep(0.3, 0.6, vSl);   // on the arm: long sleeves for uniforms
  vec4 p = vec4(aPos / 150.0, 1.0);
  ${RP_CLOTH_VS}
  // Head space is still in centimetres here. Move the lids toward each
  // other and recess the eyeball. The two painted-eye scans use skin only.
  if (aMat==1u || aMat==2u) {
    vec4 moveFace=texelFetch(uBones,ivec2(2,r),0);
    vTail.xy=vec2(0.0);
    if (any(notEqual(moveFace,vec4(0.0)))) {
      vec4 mark=texelFetch(uBones,ivec2(${RP_KD + 8},r),0);
      vec2 eye=p.xy-mark.xy;
      float side=abs(eye.x), lidX=abs(side-3.0), lipY=p.y-mark.w;
      float front=smoothstep(mark.z-1.65,mark.z-0.38,p.z);
      float socket=(1.0-smoothstep(0.72,2.08,lidX))*front;
      float closeEye=moveFace.x*socket;
      if (aMat==2u) {
        p.y-=clamp(eye.y,-0.95,0.95)*0.83*closeEye;
        p.z-=0.44*closeEye;
      } else {
        float lid=(1.0-smoothstep(0.52,1.32,abs(eye.y)))*closeEye;
        p.y-=(smoothstep(-0.42,0.45,eye.y)-0.31)*0.87*lid;
        p.z+=0.09*lid;
        float brow=socket*(1.0-smoothstep(0.35,1.72,abs(eye.y-1.71)));
        p.y+=moveFace.w*0.31*brow;
        // Ease open at the jaw hinge, with both lip corners and cheeks lifted independently.
        float jaw=front*(1.0-smoothstep(1.7,5.2,side))*(1.0-smoothstep(-0.63,0.15,lipY));
        float grin=front*moveFace.z*(1.0-smoothstep(0.32,2.8,abs(side-2.45)));
        float cheek=grin*(1.0-smoothstep(0.7,3.7,abs(lipY-1.12)));
        p.y+=0.32*cheek-0.66*moveFace.y*jaw;
        p.x+=sign(eye.x)*0.22*cheek;
        p.z+=0.105*cheek-0.14*moveFace.y*jaw;
        // Face vertices don't use garment coverage. Carry cheek and lip masks instead.
        vTail.xy=vec2(cheek,moveFace.y*front*(1.0-smoothstep(0.08,0.52,abs(lipY)))*(1.0-smoothstep(1.3,2.46,side)));
      }
    }
  }
  mat3 m = mat3(a.xyz, b.xyz, c.xyz); vec4 j = vec4(0.0, 0.0, 0.0, 1.0);
  // the mean of two turns is smaller than a turn: shoulders, elbows, knees and hips sank in. Its turning part is made whole
  // again (Newton's way to the nearest rotation) and goes round the joint the two bones share (aCtr, rpJoints below)
  if (aCtr.w > 0.004) {
    mat3 q = m / sz; bool ok = true;
    for (int i = 0; i < 3; i++) { mat3 k = mat3(cross(q[1], q[2]), cross(q[2], q[0]), cross(q[0], q[1])); float d = dot(q[0], k[0]); if (d < 0.03) { ok = false; break; } q = 0.5 * (q + k / d); }
    if (ok) { m += (q * sz - m) * aCtr.w; j.xyz = aCtr.xyz * (32767.0 / 150.0); }
  }
  vPos = vec3(dot(a, j), dot(b, j), dot(c, j)) + (p.xyz - j.xyz) * m; vNor = aNor * m;
  vec4 t = texelFetch(uBones, ivec2(${RP_KD + 2}, r), 0);
  vDyeS = texelFetch(uBones, ivec2(${RP_KD}, r), 0); vDyeP = texelFetch(uBones, ivec2(${RP_KD + 1}, r), 0); vCol = t.rgb; vEm = t.a; vMat = 0.0; vUV = aUV; vHUV = aUV2; vHM = int(aMat); vBP = aPos / 150.0; vR = texelFetch(uBones, ivec2(${RP_KD + 3}, r), 0).w > 0.0 ? r : -1; vMark = texelFetch(uBones, ivec2(${RP_KD + 8}, r), 0);   // vBP, vR: blood (6zzr-maunguoi.js); vMark: the face (RP_LANDMARKS)
  gl_Position = uVP * vec4(vPos, 1.0);
}`;
/* The proportions of the scanned people (người dùng: "nhìn hơi lùn"): thighs and shins longer along the bone, the head a
   little smaller round its joint. Done on the bones (m.A, m.rt), so walk, clothes, hats and blood all follow */
function rpDang(m) {
  if (m.dang) return; m.dang = 1; const kL = RP3.chan, len = v => Math.hypot(v[0], v[1], v[2]); let L = 0;
  for (const s of ['L', 'R']) for (const [a, b] of [['thigh.', 'shin.'], ['shin.', 'foot.']]) {
    const k = RB[a + s], c = RB[b + s], t = m.rt[c], l = len(t), n = [t[0] / l, t[1] / l, t[2] / l], A = m.A[k], B = A.slice(); L += l / 2;
    for (let j = 0; j < 4; j++) { const d = n[0] * A[j] + n[1] * A[4 + j] + n[2] * A[8 + j]; for (let i = 0; i < 3; i++) B[i * 4 + j] = A[i * 4 + j] + (kL - 1) * n[i] * d; }
    m.A[k] = B; m.rt[c] = [t[0] * kL, t[1] * kL, t[2] * kL];
  }
  m.hk *= 1 + (kL - 1) * 0.92; m.A[RB.head] = m.A[RB.head].map(v => v * RP3.dau);   // hips up with the legs (the foot itself, 8 % of the height of the hips, stays)
}
function rpInit() {
  if (!RP3.on) return;
  RPD.m.forEach(rpDang);
  rpProps();
  RP3.P = glProgram(VS_SKIN, FS_LIT(false, true)); RP3.P.lit = true; RP3.PD = glProgram(VS_SKIN, FS_DEPTH);
  const mk = (px) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px)); return t; };
  gl.activeTexture(gl.TEXTURE0); RP3.tex = mk([150, 125, 110, 255]); RP3.mask = mk([0, 0, 0, 255]); RP3.head = mk([150, 125, 110, 255]); RP3.fab = mk([128, 128, 128, 255]); RP3.hd = {};
  RP3.af = gl.getExtension('EXT_texture_filter_anisotropic');
  const load = RP3.load = (src, t, w, rep) => { const im = new Image(); im.onload = () => {
    let s = im; if (w && im.width > w) { s = document.createElement('canvas'); s.width = w; s.height = w / 2; s.getContext('2d').drawImage(im, 0, 0, w, w / 2); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (t === RP3.mask) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, s); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, rep ? 9 : 6);
    if (RP3.af && !LOWEND) gl.texParameteri(gl.TEXTURE_2D, RP3.af.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    if (rep) for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.REPEAT); else if (t === RP3.tex) RP3.ready = true; if (rep === undefined) t.ok = true;
  }; im.src = src; };
  load(RPD.tex, RP3.tex, LOWEND ? 2048 : 0); load(RPD.mask, RP3.mask, LOWEND ? 2048 : 0); load(RPH.tex, RP3.head, LOWEND ? 2048 : 0); load(RPH.fab, RP3.fab, 0, true);
  // the bone rows
  RP3.data = new Float32Array(RP3.W * RP3.H * 4); RP3.bt = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, RP3.bt);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, RP3.W, RP3.H, 0, gl.RGBA, gl.FLOAT, null);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  RP3.rowB = gl.createBuffer(); RP3.rowD = new Uint32Array(RP3.H * 2); gl.bindBuffer(gl.ARRAY_BUFFER, RP3.rowB); gl.bufferData(gl.ARRAY_BUFFER, RP3.rowD.byteLength, gl.DYNAMIC_DRAW);
  RPD.m.forEach((m, i) => { RP3.B.push(rpBody(m)); (m.fem ? RP_WOM : RP_MEN).push(i); });
  zmInit();   // 3w3-zombie.js
}
/* Where a vertex hangs on bones that turn against each other: the joint they share (at rest, 1/150 cm) and how much it counts
   (0..1); VS_SKIN turns the vertex round it. Four numbers for every vertex */
const rpJoint = A => { if (!A) return null; const [a, b, c, x, d, e, f, y, g, h, i, z] = A, D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g); return [-((e * i - f * h) * x + (c * h - b * i) * y + (b * f - c * e) * z) / D, -((f * g - d * i) * x + (a * i - c * g) * y + (c * d - a * f) * z) / D, -((d * h - e * g) * x + (b * g - a * h) * y + (a * e - b * d) * z) / D]; };   // where a joint is on the scan at rest
const RP_PAR = RIG.par.concat([RB['hand.L'], RK, RB['hand.L'], RB['hand.R'], RK + 3, RB['hand.R']]);
function rpJoints(m, V) {
  const J = m.A.map(rpJoint);
  for (const [s, k] of [['L', RK], ['R', RK + 3]]) for (let i = 0; i < 3; i++) J[k + i] = m.fin[s][i + 1];
  const above = (a, b) => { for (let i = RP_PAR[b]; i >= 0; i = RP_PAR[i]) if (i === a) return true; return false; }, limb = new Set(['thigh.L', 'thigh.R', 'upper_arm.L', 'upper_arm.R'].map(n => RB[n])), T = new Map();
  const share = (a, b) => { const k = a * 64 + b; let j = T.get(k); if (!j) { const x = above(a, b) ? b : above(b, a) ? a : limb.has(a) === limb.has(b) ? -1 : limb.has(a) ? a : b; T.set(k, j = x < 0 ? J[a].map((v, i) => (v + J[b][i]) / 2) : J[x]); } return j; };
  const n = V.length / 28, out = new Int16Array(n * 4);
  for (let i = 0, o = 0; i < n; i++, o += 28) {
    let x = 0, y = 0, z = 0, s = 0;
    for (let p = 0; p < 4; p++) for (let q = p + 1; q < 4; q++) { const w = V[o + 20 + p] * V[o + 20 + q] / 65025, a = V[o + 16 + p], b = V[o + 16 + q]; if (!w || a === b) continue; const j = share(a, b); x += j[0] * w; y += j[1] * w; z += j[2] * w; s += w; }
    if (s > 0) { out[i * 4] = Math.round(x / s * 150); out[i * 4 + 1] = Math.round(y / s * 150); out[i * 4 + 2] = Math.round(z / s * 150); out[i * 4 + 3] = Math.round(smooth01(s, 0, 0.12) * 32767); }
  }
  const a = J[RB['upper_arm.L']], b = J[RB['forearm.L']]; return { out, neck: J[RB.neck][1] + 5, flat: clamp(1 + (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 1.4, 0, 1) };   // flat: 1 = scanned with the arms straight out, 0 = with the arms hanging
}
/* The figure of a body, changed a little: [height in cm, how wide, how deep] round the middle [x, z], for the trunk only.
   manuel wore a shirt two sizes too big: a block without a waist. sl: how far down the arm (0 shoulder, 1 elbow) it is
   surely the sleeve: in the armpit the photo is brown, so the clothes mask took it for skin */
const RP_SHAPE = { nathan: { sl: 0.2 }, sophia: {}, manuel: { sl: 0.68, c: [-8.4, 1.2], k: [[76, 1, 1], [88, 0.93, 0.9], [100, 0.905, 0.87], [111, 0.9, 0.88], [122, 0.93, 0.92], [134, 0.985, 0.98], [141, 1, 1]] } };
function rpVerts(m) {   // the vertices of a body (28 bytes each, see tools/make-people.js)
  const V = b64Arr(m.v, Uint8Array), S = RP_SHAPE[m.name]; if (!S) return V;
  const D = new DataView(V.buffer), arm = new Set(Object.keys(RB).filter(n => /arm|hand/.test(n)).map(n => RB[n])), K = S.k, up = ['L', 'R'].map(s => { const a = rpJoint(m.A[RB['upper_arm.' + s]]), b = rpJoint(m.A[RB['forearm.' + s]]), d = b.map((v, i) => v - a[i]), l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; return [RB['upper_arm.' + s], a, d.map(v => v / l)]; });
  if (S.sl) for (let o = 0; o < V.length; o += 28) for (const [k, a, d] of up) { let w = 0; for (let j = 0; j < 4; j++) if (V[o + 16 + j] === k) w += V[o + 20 + j]; if (V[o + 11] !== 0 && V[o + 11] !== 4) continue; const p = [0, 1, 2].map(i => D.getInt16(o + i * 2, true) / 150 - a[i]), t = p[0] * d[0] + p[1] * d[1] + p[2] * d[2]; if (w > 6 && t < S.sl || t < 0.1 && p[1] < -1 && Math.hypot(...p) < 13) V[o + 11] = 5; }
  if (K) for (let o = 0; o < V.length; o += 28) {
    let w = 0; for (let j = 0; j < 4; j++) if (V[o + 16 + j] >= RK || arm.has(V[o + 16 + j])) w += V[o + 20 + j] / 255;
    const y = D.getInt16(o + 2, true) / 150, t = 1 - smooth01(w, 0.15, 0.75); if (t <= 0 || y <= K[0][0] || y >= K[K.length - 1][0]) continue;
    let i = 0; while (K[i + 1][0] < y) i++; const u = smooth01(y, K[i][0], K[i + 1][0]), fx = 1 + (lerp(K[i][1], K[i + 1][1], u) - 1) * t, fz = 1 + (lerp(K[i][2], K[i + 1][2], u) - 1) * t;
    for (const [c, m0, f] of [[0, S.c[0], fx], [4, S.c[1], fz]]) D.setInt16(o + c, Math.round((m0 + (D.getInt16(o + c, true) / 150 - m0) * f) * 150), true);
    const nx = D.getInt8(o + 8) / fx, ny = D.getInt8(o + 9), nz = D.getInt8(o + 10) / fz, l = 127 / (Math.hypot(nx, ny, nz) || 1); D.setInt8(o + 8, Math.round(nx * l)); D.setInt8(o + 9, Math.round(ny * l)); D.setInt8(o + 10, Math.round(nz * l));
  }
  return V;
}
// one body into the graphics card
function rpBody(m) {
  const { V, L, parts } = rpTailor(m, rpVerts(m), m.l.map(s => b64Arr(s, Uint16Array)));
  const jt = rpJoints(m, V), vb = gl.createBuffer(), all = new Uint16Array(L.reduce((n, l) => n + l.length, 0)), lod = []; let o = 0;
  for (const l of L) { all.set(l, o); lod.push([o * 2, l.length]); o += l.length; }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW);
  const at = (k, n, t, nz, off) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, t, nz, 28, off); };
  at(9, 2, gl.UNSIGNED_BYTE, false, 6); at(0, 3, gl.SHORT, false, 0); at(1, 3, gl.BYTE, true, 8); at(3, 2, gl.UNSIGNED_SHORT, true, 12); at(4, 4, gl.UNSIGNED_BYTE, true, 20); gl.enableVertexAttribArray(2); gl.vertexAttribIPointer(2, 4, gl.UNSIGNED_BYTE, 28, 16);
  at(6, 2, gl.UNSIGNED_SHORT, true, 24); gl.enableVertexAttribArray(7); gl.vertexAttribIPointer(7, 1, gl.UNSIGNED_BYTE, 28, 11);   // the place in the atlas of heads and hands; 1 skin, 2 eye, 3 hair, 4 skin in the picture of the clothes
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, jt.out, gl.STATIC_DRAW); gl.enableVertexAttribArray(8); gl.vertexAttribPointer(8, 4, gl.SHORT, true, 8, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, RP3.rowB); gl.enableVertexAttribArray(5); gl.vertexAttribDivisor(5, 1); gl.vertexAttribIPointer(5, 1, gl.UNSIGNED_INT, 4, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, all, gl.STATIC_DRAW); gl.bindVertexArray(null);
  return { vao, lod, parts, A: m.A.map(a => a && Float32Array.from(a)), fin: m.fin, flat: jt.flat, neck: RP_SHAPE[m.name] ? jt.neck : 0, bt: m.bt, fold: m.fold, fab: RP_FAB[m.name] || RP_FAB.eric, rows: [[], [], [], []], sh: [[], [], [], []] };
}
/* ---------- who looks like whom ---------- */
// look.rp: the model, chosen once from the look's colours, so the same person stays the same. role: 'gang' / 'cop' (mostly
// men), or a name such as "Cô Ba" (women by their title)
const RP_IDX = {}; if (RP3.on) RPD.m.forEach((m, i) => { RP_IDX[m.name] = i; });
function rpOf(look, who) {
  if (look.rp !== undefined) return look.rp; if (look.rpn) return look.rp = RP_IDX[look.rpn];
  const F = look.fit ? FITS[look.fit] : null, h = hashStr((look.shirt || '') + (look.skin || '') + (look.pants || '') + (look.hair || '') + (look.fit || '') + (who || '')), r = (h % 1000) / 1000;
  who = who || look.who; const fem = look.fem !== undefined ? !!look.fem : who ? /^(Cô|Bà|Chị|Bé)/iu.test(who) : F ? !!F.fem : look.role ? r > 0.86 : r > 0.52, q = ((h >>> 10) % 1000) / 1000;
  const L = fem ? [['lan', 0.62], ['sophia', 0.8], ['carla', 0.9], ['claudia', 1]] : [['eric', 0.3], ['manuel', 0.64], ['nathan', 0.84], ['tuan', 1]];
  let n = L.find(e => q < e[1])[0]; if (!fem && /^(Ông|Chú|Bác)/iu.test(who || '')) n = 'tuan'; if (look === P.look) n = fem ? 'sophia' : 'manuel';
  return look.rp = RP_IDX[n];
}
const rpFem = look => !!(RP3.on && look && RPD.m[rpOf(look)].fem);
/* ---------- one person ---------- */
const _RM = new Float32Array(12), _RN = new Float32Array(12), _RO = new Float32Array(12);
const rpRot = (o, ax, p, t) => {   // turn about axis ax through point p
  const [x, y, z] = ax, c = Math.cos(t), s = Math.sin(t), k = 1 - c; o[0] = k * x * x + c; o[1] = k * x * y - s * z; o[2] = k * x * z + s * y; o[4] = k * x * y + s * z; o[5] = k * y * y + c; o[6] = k * y * z - s * x; o[8] = k * x * z - s * y; o[9] = k * y * z + s * x; o[10] = k * z * z + c;
  o[3] = p[0] - o[0] * p[0] - o[1] * p[1] - o[2] * p[2]; o[7] = p[1] - o[4] * p[0] - o[5] * p[1] - o[6] * p[2]; o[11] = p[2] - o[8] * p[0] - o[9] * p[1] - o[10] * p[2]; return o;
};
const RP_NEAR = { pc: [78, 158, 310], phone: [0, 52, 143] };   // how far each body mesh reaches (levels without their own `people` in 0-config.js)
// mi: model; gL, gR: how far the fingers are closed (0 open .. 1 fist); dyeS, dyeP: [r,g,b] or null
function personReal(mi, x, z, yo, gL, gR, dyeS, dyeP, em, me, fp, sl) {
  const M = RP3.B[mi], r = RP3.rows; if (!M || r >= RP3.H) return; RP3.rows++;
  const D = RP3.data, o = r * RP3.W * 4;
  D[o+8]=D[o+9]=D[o+10]=D[o+11]=0; // Rows are reused for different characters every frame.
  for (let k = 1; k < RK; k++) { rigOut(_BM, k, yo); m34mul(_RN, _B, _BM); m34mul(_RM, _RN, M.A[k]); D.set(_RM, o + k * 12); }
  if (fp) {   // through the player's own eyes: no head in the way (it shrinks into the neck)
    const h = o + RB.head * 12, n = RB.neck; if (me) RP3.fpH = { o: h, M: D.slice(h, h + 12) }; rigOut(_BM, RB.head, yo); m34mul(_RN, _B, _BM); mtGrab(_RN, x, z); rigOut(_BM, n, yo); m34mul(_RN, _B, _BM); for (let i = 0; i < 12; i++) D[h + i] = i % 4 === 3 ? _RN[i] : 0;
  }
  for (let s = 0; s < 2; s++) {
    const k = RB[s ? 'hand.R' : 'hand.L'], f = M.fin[s ? 'R' : 'L'], c0 = s ? gR : gL, c = c0 + M.flat * 0.24 * smooth01(c0, 0.1, 0.26) * Math.max(0, 1 - c0), sg = s ? 1 : -1, H = D.subarray(o + k * 12, o + k * 12 + 12), at = o + (RK + s * 3) * 12;
    m34mul(_RN, H, rpRot(_RO, f[0], f[1], sg * c * 1.35)); D.set(_RN, at); m34mul(_RM, _RN, rpRot(_RO, f[0], f[2], sg * c * 1.7)); D.set(_RM, at + 12);
    m34mul(_RN, H, rpRot(_RO, f[0], f[3], sg * c * 0.7)); D.set(_RN, at + 24);
  }
  const q = o + RP_KD * 4;
  D[q] = dyeS ? dyeS[0] : 0; D[q + 1] = dyeS ? dyeS[1] : 0; D[q + 2] = dyeS ? dyeS[2] : 0; D[q + 3] = dyeS ? sl ? 2 : 1 : 0;
  // Dye strength is clamped to 1 in the fragment shader, 2 is reserved for uniforms.
  if (me && dyeS && !sl && mi === RP_IDX.manuel && !P.look.fit && !P.look.tien && P.look.shirt === '#d7263d') D[q + 3] = 1.25;
  D[q + 4] = dyeP ? dyeP[0] : 0; D[q + 5] = dyeP ? dyeP[1] : 0; D[q + 6] = dyeP ? dyeP[2] : 0; D[q + 7] = dyeP ? 1 : 0;
  D[q + 8] = D[q + 9] = D[q + 10] = 1; D[q + 11] = em || 0; for (let i = 15; i < 33; i += 4) D[q + i] = 0; D[q + 34] = 0;   // (34: no face landmarks until rpExpression gives them)
  const d = Math.hypot(x - R3.eye[0], z - R3.eye[2]), R = gfx().people ? gfx().people.lod : LOWEND ? RP_NEAR.phone : RP_NEAR.pc, l = me ? LOWEND ? 1 : 0 : d < R[0] ? 0 : d < R[1] ? 1 : d < R[2] ? 2 : 3;
  M.rows[l].push(r); M.sh[!LOWEND && !l && d<78 ? 1 : Math.min(3, l + (l ? 1 : 2))].push(r);
}
function rpReset() { RP3.rows = 0; RP3.fpH = null; for (const M of RP3.B) for (let l = 0; l < 4; l++) M.rows[l].length = M.sh[l].length = 0; }
function rpUpload() {
  // The shadow pass uploads once, but creating / resizing the depth buffer
  // may reassign unit 7 between that pass and the colour pass.
  gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, RP3.bt);
  if (RP3.fr === R3.frame) { gl.activeTexture(gl.TEXTURE0); return; }
  RP3.fr = R3.frame;
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, RP3.W, RP3.rows, gl.RGBA, gl.FLOAT, RP3.data); gl.activeTexture(gl.TEXTURE0);
  let n = 0; for (const M of RP3.B) for (const S of [M.rows, M.sh]) for (const L of S) { L.at0 = n; for (const r of L) RP3.rowD[n++] = r; }
  gl.bindBuffer(gl.ARRAY_BUFFER, RP3.rowB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, RP3.rowD, 0, n);
}
function rpBatches(key, u, zm) {   // zm: only the zombies (they have a picture and a program of their own); without u both
  gl.disable(gl.CULL_FACE);
  for (const M of RP3.B) { if (u && !!M.zom !== !!zm) continue; let first = !zm; M[key].forEach((L, l) => {
    if (!L.length) return;
    if (u && first) {   // this body's weaves and, at CAO, its clothes at twice the size
      first = false; const h = gfx().hd && RP3.hd[M.bt], ok = h && h.ok; gl.uniform3f(u.uFabS, M.fab[0], M.fab[1], M.fab[2]); gl.uniform3f(u.uFabP, M.fab[3], M.fab[4], M.fab[5]);
      gl.uniform4f(u.uBT, M.bt % 4, M.bt >> 2, ok ? 1 : 0, M.neck); gl.uniform4f(u.uFold, ...M.fold); gl.bindTexture(gl.TEXTURE_2D, ok ? h : RP3.tex);
    } gl.bindVertexArray(M.vao); gl.bindBuffer(gl.ARRAY_BUFFER, RP3.rowB); gl.vertexAttribIPointer(5, 1, gl.UNSIGNED_INT, 4, L.at0 * 4);
    // One buffer per scan. Submit the three disjoint ranges together on
    // phones, in shadow passes and at distance to avoid extra draw calls.
    const layers = !LOWEND && u && !l && M.parts && M.parts[l];
    if (layers) {
      for (const part of layers) {
        gl.drawElementsInstanced(gl.TRIANGLES, part.count, gl.UNSIGNED_SHORT, M.lod[l][0]+part.start, L.length);
        R3.calls++;
      }
    } else {
      gl.drawElementsInstanced(gl.TRIANGLES, M.lod[l][1], gl.UNSIGNED_SHORT, M.lod[l][0], L.length);
      R3.calls++;
    }
    R3.tris += M.lod[l][1] / 3 * L.length;
  }); }
  gl.bindVertexArray(null); gl.enable(gl.CULL_FACE);
}
function rpDetail(u) { const p = gfx().people; if (p) gl.uniform4f(u.uPeople, p.hair, p.skin, p.cloth, p.reach * eased('people')); else gl.uniform4f(u.uPeople, 0, 0, 0, 0); }
function rpDraw() {
  if (!RP3.rows) return; rpUpload(); useProg(RP3.P); const u = RP3.P.u;
  gl.uniform1i(u.uBones, 7); gl.uniform1i(u.uTex, 3); gl.uniform1f(u.uUnlit, 0); gl.uniform1f(u.uWater, 0); gl.uniform1f(u.uGloss, 0); gl.uniform1f(u.uDetK, 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, RP3.mask);
  gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, RP3.head); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, RP3.fab); gl.uniform1i(u.uHead, 9); gl.uniform1i(u.uFab, 10); gl.uniform1f(u.uFine, GFX.level === 'low' ? 0 : 1); rpDetail(u);
  if (gfx().hd && !RP3.hd.on) { if (typeof RPHD === 'undefined') BOOT.more('aohd'); else rpHd(); }
  gl.activeTexture(gl.TEXTURE0); rpBatches('rows', u);
  zmDraw();   // 3w3-zombie.js
}
// the clothes at twice the size (3o3-aohd.js), a picture at a time
function rpHd() {
  const L = Object.keys(RPHD); RP3.hd.on = true; if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < 2048) return;
  const next = () => { const k = L.shift(); if (k === undefined) return; const t = RP3.hd[k] = gl.createTexture(); RP3.load(RPHD[k], t, 0); setTimeout(next, 260); }; next();
}
function rpDepth(vp) {
  if (!RP3.rows) return; rpUpload(); gl.useProgram(RP3.PD.p); R3.prog = RP3.PD; RP3.PD.frame = -1;
  gl.uniformMatrix4fv(RP3.PD.u.uVP, false, vp); gl.uniform1i(RP3.PD.u.uBones, 7); rpBatches('sh');
}
/* ---------- life: smooth moves, looks, hands ---------- */
// per person (rigState): yaw rate and speed give the lean; far people skip the costly parts
const _RL = { near: true, d: 0, act: null, w: 0, look: 0 };
let L_FEM = 0;
function rpLife(st, x, z, a, moving, o, ex) {
  const d = Math.hypot(x - R3.eye[0], z - R3.eye[2]); _RL.d = d; _RL.near = d < (LOWEND ? 160 : 300); st.ex = ex; st.fem = L_FEM;
  const dt = Math.min(0.1, Math.max(0, G.t - (st.lt === undefined ? G.t : st.lt))); st.lt = G.t; _RL.dt = dt;
  if (st.la === undefined) { st.la = a; st.lv = 0; st.ln = st.lf = 0; st.gw = 0; st.hy = 0; st.still = 0; }
  if (dt > 0) {
    const w = clamp(wrapAng(a - st.la) / dt, -6, 6), v = moving ? st.v : 0, ac = clamp((v - st.lv) / dt / 90, -1, 1), k = Math.min(1, dt * 7);
    st.ln += ((moving ? clamp(-w * v * 0.0013, -0.2, 0.2) : 0) - st.ln) * k; st.lf += ((moving ? ac * 0.1 : 0) - st.lf) * k;
    // Eyes lead the turn and settle before the shoulders. Suppress isolated heading jumps
    // (spawning, warps) and keep the view through the player's eyes stable.
    const lead = !o.fp && moving && !o.gun && !o.blade && !o.punch && Math.abs(wrapAng(a - st.la)) < 0.72
      ? clamp(w * 0.088, -0.27, 0.27) * smooth01(v, 2, 17) : 0;
    st.lead = lerp(st.lead || 0, lead, 1 - Math.exp(-dt * (lead ? 11 : 6)));
    st.la = a; st.lv = v; st.still = moving ? 0 : st.still + dt;
    if (o.hp !== undefined) { if (st.hp !== undefined && o.hp < st.hp - 0.5) st.hit = 0.33; st.hp = o.hp; } if (st.hit > 0) st.hit -= dt;
  }
  return _RL;
}
// a change of pose is blended over a quarter of a second instead of a jump
function rpBlend(st, key, near) {
  const Q = RP.q; if (!near) { st.key = key; st.q = null; return; }
  if (st.hit > 0 && key !== 'lie') { rigMix([RIG.clips.Hit_Chest, 0.33 - st.hit, 0.8], UPPER); }
  if (!st.q) { st.q = Float32Array.from(Q); st.tp = Float32Array.from(RP.t); st.key = key; st.tr = 0; }
  if (key !== st.key) { st.fq = Float32Array.from(st.q); st.ft = Float32Array.from(st.tp); st.key = key; st.tr = key === 'lie' ? 0.12 : 0.26; st.t0 = st.tr; }
  if (st.tr > 0) {
    st.tr -= _RL.dt; const u = clamp(st.tr / st.t0, 0, 1), w = u * u * (3 - 2 * u), F = st.fq;
    for (let k = 0; k < RK * 4; k += 4) { const s = Q[k] * F[k] + Q[k + 1] * F[k + 1] + Q[k + 2] * F[k + 2] + Q[k + 3] * F[k + 3] < 0 ? -w : w; let l = 0; for (let j = 0; j < 4; j++) { Q[k + j] = Q[k + j] * (1 - w) + F[k + j] * s; l += Q[k + j] ** 2; } l = 1 / Math.sqrt(l || 1); for (let j = 0; j < 4; j++) Q[k + j] *= l; }
    for (let j = 0; j < 6; j++) RP.t[j] = RP.t[j] * (1 - w) + st.ft[j] * w;
  }
  st.q.set(Q); st.tp.set(RP.t);
}
// breathing, the head turned to what is interesting, moods in the shoulders. Returns the nod (for hats)
function rpTwist(st, L, act, emo, lie, sit, tm, tb, o) {
  if (lie || !L.near) return 0; if (!act && st.gw > 0.2 && st.act === 'text') act = 'text';
  let nod = act === 'cower' ? 0.5 : act === 'sky' ? -0.52 : act === 'text' ? 0.42 : act === 'phone' ? 0.08 : act === 'talk' ? Math.sin(tm * 1.7) * 0.07 : act === 'cook' || act === 'chop' || act === 'sweep' ? 0.35 : act === 'pray' ? 0.22 + Math.max(0, Math.sin(tm * 0.55)) * 0.25 : act === 'puff' ? -0.25 : emo === 'sad' ? 0.3 : emo === 'happy' ? -0.05 : 0, want = 0;
  // Look down to pick up objects, then raise the chin for the other person's turn.
  const beat=G.t-(st.at===undefined?G.t:st.at);
  if (act==='listen') nod=0.025+0.13*Math.pow(Math.max(0,Math.sin(beat*4.7)),5);
  if (act==='text') nod=0.38+0.045*Math.sin(beat*2.4);
  if (act==='pour' || act==='collectCup' || act==='take' || act==='give') nod=0.25;
  if (act==='carryCup' || act==='serve') nod=0.08+0.16*Math.max(0,Math.cos(beat*2.2));
  if (act==='sipCoffee' || act==='drink' || act==='cheers') nod=0.12-0.24*(st.tip||0);
  if (act==='eat') nod=0.15+0.09*Math.cos(beat*2.1);
  if (o.flinch) nod=0.39*o.flinch;
  if (o.see && P.active && act !== 'text') { const px = P.x - _B[3], pz = P.y - _B[11], d = Math.hypot(px, pz); if (d > 6 && d < 130) { const rel = wrapAng(Math.atan2(pz, px) - st.la); if (Math.abs(rel) < 1.9) want = clamp(rel, -1.05, 1.05) * clamp((130 - d) / 40, 0, 1); } }
  else if (o.look !== undefined) want = clamp(o.look, -1.2, 1.2);
  if (!want && !o.fp && !o.see && !act && !sit && !o.gun && o.look === undefined) want = st.lead || 0;
  if (!want && !o.gun && !act && st.still > 1) want = Math.sin(tb * 0.23) * Math.max(0, Math.sin(tb * 0.41)) * 0.6;   // looks about
  st.hy += (want - st.hy) * Math.min(1, L.dt * 5); st.nd = (st.nd || 0) + (nod - (st.nd || 0)) * Math.min(1, L.dt * 6);
  const T = (b, x, y, z) => { const l = Math.hypot(x, y, z); if (l > 1e-4) tw(b, x / l, y / l, z / l, l); }, br = Math.sin(tb * (act === 'puff' ? 5.1 : st.v > 45 ? 4.5 : 1.7)), hy = -st.hy;
  st.pf = (st.pf || 0) + ((act === 'puff' && !sit ? 1 : 0) - (st.pf || 0)) * Math.min(1, L.dt * 4);   // out of breath: bent over
  if (st.pf > 0.01) { T('spine.001', 0.62 * st.pf, 0, 0); for (const S of ['L', 'R']) { T('thigh.' + S, -0.3 * st.pf, 0, 0); T('shin.' + S, 0.34 * st.pf, 0, 0); } }
  T('spine.002', -(o.kb || 0) * 0.06 - Math.abs(o.ht || 0) * 0.22 + st.pf * (0.5 + br * 0.055) + br * 0.012 + (emo === 'sad' ? 0.1 : 0) + (act === 'cook' || act === 'sweep' || act === 'chop' ? 0.18 : act === 'pray' ? 0.04 + Math.max(0, Math.sin(tb * 0.55)) * 0.3 : 0), hy * 0.14 + (o.ht || 0) * 0.35 - (st.pk || 0) * 0.34 - (o.gun && !o.fp ? st.lg || 0 : 0) * 0.42, sit ? 0 : Math.sin(tb * 0.37) * 0.02); { const n = 0.3 * (st.pk || 0) + (o.gun && !o.fp ? st.lg || 0 : 0) * 0.36; if (n > 0.01) T('neck', 0, n, 0); }   // a spear or a long gun in both hands: side on
  if (o.flinch) {
    T('spine.001',0.24*o.flinch,0,-0.075*o.flinch);
    for (const side of ['L','R']) T('shoulder.'+side,0,0,(side==='L'?1:-1)*0.22*o.flinch);
  }
  if (act==='listen' || act==='talk') {
    const sign=st.ex.h&1?1:-1;
    T('spine.001',act==='listen'?0.055:0.02,0.035*Math.sin(beat*3),0.025*sign);
    T('head',0,0,0.045*sign);
  }
  // standing at ease: the clips stand like a fighter, feet wide and arms out; bring them in
  const ez = st.pl > 0.5 || sit || o.gun || o.crouch || act === 'cower' ? 0 : 1 - st.m;
  if (ez > 0.02) { const fem = st.fem, l = (fem ? 0.2 : 0.15) * ez; for (const [s, k] of [['L', 1], ['R', -1]]) { T('thigh.' + s, 0.1 * ez, 0, -k * l); T('shin.' + s, -0.12 * ez, 0, 0); T('foot.' + s, 0.02 * ez, 0, k * l); if (!o.blade && !o.punch) T('upper_arm.' + s, 0, 0, -k * (fem ? 0.2 : 0.14) * ez); } }
  T('neck', st.nd * 0.4, hy * 0.36, 0); T('head', st.nd * 0.6, hy * 0.5, Math.sin(tb * 0.31) * 0.03);
  return st.nd;
}
/* two-bone reach: hand s ('L'/'R') to point (x,y,z) of the body (metres, +x left, +y up, +z forward), elbow toward (px,py,pz), weight w */
const _ik = { r: new Float32Array(9) };
function rpTurnBones(list, px, py, pz, ax, ay, az, an) {
  const c = Math.cos(an), s = Math.sin(an), t = 1 - c, r = _ik.r; r[0] = t * ax * ax + c; r[1] = t * ax * ay - s * az; r[2] = t * ax * az + s * ay; r[3] = t * ax * ay + s * az; r[4] = t * ay * ay + c; r[5] = t * ay * az - s * ax; r[6] = t * ax * az - s * ay; r[7] = t * ay * az + s * ax; r[8] = t * az * az + c;
  for (const k of list) { const g = RG[k]; g[3] -= px; g[7] -= py; g[11] -= pz; for (let i = 0; i < 4; i++) { const a = g[i], b = g[4 + i], d = g[8 + i]; g[i] = r[0] * a + r[1] * b + r[2] * d; g[4 + i] = r[3] * a + r[4] * b + r[5] * d; g[8 + i] = r[6] * a + r[7] * b + r[8] * d; } g[3] += px; g[7] += py; g[11] += pz; }
}
function rpAim(list, k, ex, ey, ez, tx, ty, tz) {   // turn `list` about bone k so that e goes to the direction of t
  const g = RG[k], ax = ex - g[3], ay = ey - g[7], az = ez - g[11], bx = tx - g[3], by = ty - g[7], bz = tz - g[11]; const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx, l = Math.hypot(cx, cy, cz), d = ax * bx + ay * by + az * bz;
  if (l > 1e-7) rpTurnBones(list, g[3], g[7], g[11], cx / l, cy / l, cz / l, Math.atan2(l, d));
}
const RP_ARM = { l: [RB['thigh.L'], RB['shin.L'], RB['foot.L']], r: [RB['thigh.R'], RB['shin.R'], RB['foot.R']], L: [RB['upper_arm.L'], RB['forearm.L'], RB['hand.L']], R: [RB['upper_arm.R'], RB['forearm.R'], RB['hand.R']] };
let RP_STR = 0.985;   // how far a limb may straighten (3w2-gait.js: nearly all the way)
function rpReach(s, x, y, z, px, py, pz, w, roll) {
  if (w < 0.01) return; const [u, f, h] = RP_ARM[s], S = RG[u], E = RG[f], H = RG[h], l1 = Math.hypot(E[3] - S[3], E[7] - S[7], E[11] - S[11]), l2 = Math.hypot(H[3] - E[3], H[7] - E[7], H[11] - E[11]);
  let tx = H[3] + (x - H[3]) * w - S[3], ty = H[7] + (y - H[7]) * w - S[7], tz = H[11] + (z - H[11]) * w - S[11], d = Math.hypot(tx, ty, tz) || 1; const m = (l1 + l2) * RP_STR; if (d > m) { tx *= m / d; ty *= m / d; tz *= m / d; d = m; }
  if (d < Math.abs(l1 - l2) + 0.05) return;
  const nx = tx / d, ny = ty / d, nz = tz / d, a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  // the elbow's side: between where it is now and the wanted side
  const ex = E[3] - S[3], ey = E[7] - S[7], ez = E[11] - S[11]; let qx = ex * (1 - w) + px * w, qy = ey * (1 - w) + py * w, qz = ez * (1 - w) + pz * w; const k = qx * nx + qy * ny + qz * nz; qx -= nx * k; qy -= ny * k; qz -= nz * k; const ql = Math.hypot(qx, qy, qz) || 1;
  rpAim([u, f, h], u, E[3], E[7], E[11], S[3] + nx * a + qx / ql * hh, S[7] + ny * a + qy / ql * hh, S[11] + nz * a + qz / ql * hh);
  const T = [S[3] + tx, S[7] + ty, S[11] + tz]; rpAim([f, h], f, H[3], H[7], H[11], T[0], T[1], T[2]);
  if (roll) { const dx = H[3] - E[3], dy = H[7] - E[7], dz = H[11] - E[11], l = Math.hypot(dx, dy, dz); rpTurnBones([h], H[3], H[7], H[11], dx / l, dy / l, dz / l, roll * w); rpTurnBones([f], E[3], E[7], E[11], dx / l, dy / l, dz / l, roll * w * 0.5); }
}
// how a hand lies: its fingers along D, its palm facing N (metres, rig frame: x to the left, y up, z ahead); the forearm follows by half
function rpHandTo(s, dx, dy, dz, nx, ny, nz, w) {
  const l = Math.hypot(dx, dy, dz), H = RG[RB['hand.' + s]], t = vkTw(s), g = s === 'L' ? 1 : -1; dx /= l; dy /= l; dz /= l; const d = nx * dx + ny * dy + nz * dz; nx -= dx * d; ny -= dy * d; nz -= dz * d; const m = g / (Math.hypot(nx, ny, nz) || 1); nx *= m; ny *= m; nz *= m;
  const C = [nx, dx, ny * dz - nz * dy, ny, dy, nz * dx - nx * dz, nz, dz, nx * dy - ny * dx]; for (let i = 0; i < 9; i++) { const k = (i / 3 | 0) * 4 + i % 3; H[k] += (C[i] - H[k]) * w; } vkOrtho(H); vkTwist(s, t);
}
/* what the hands do. act: talk, text, phone, wave, fist, hands (up), cower, cover from the game; for people at work or at a
   table (o.job) a little routine picks: drink, eat, cheers, smoke, cook, chop, sweep, serve; standing about: hips, cross, back, pocket */
const RP_SIT_ACTS = ['drink', 'talk', 'eat', 'drink', 'text', 'eat', 'talk', 'cheers', 'smoke', 'eat'], RP_IDLE = [null, 'cross', 'hips', 'pocket1', 'pocket', 'back', 'text', 'smoke'], RP_MINE = [null, 'pocket1', null, 'hips', 'pocket1', null, 'cross', 'text'];
function rpRoutine(st, act, tb, o, sit, ex) {
  if (act || o.gun || o.blade || o.vo || o.air && !o.jp || o.wave || o.crouch || o.fp) return o.wave ? 'wave' : act;
  const slot = (n, len) => { const k = Math.floor(tb / len + ex.h % 7); return hash3(ex.h % 9973, k, 17) % n; };
  if (sit) return o.job ? RP_SIT_ACTS[slot(RP_SIT_ACTS.length, 5.5)] : null;
  if (st.m > 0.3) return o.job === 'serve' || o.job === 'waiter' ? 'serve' : null;
  if (o.job === 'cook' || o.job === 'kitchen') return slot(3, 4) ? 'cook' : 'chop';
  if (st.still > 1.6 && o.see) return RP_IDLE[slot(RP_IDLE.length, 9)];   // see = false: in a fight, nobody looks at a phone
  if (st.still > 7 && o.me && !o.rdy) return RP_MINE[Math.floor(st.still / 9) % RP_MINE.length];   // the player, left standing
  return null;
}
const rpPocket = (s, k, hp, w) => { rpReach(s, hp[3] + k * 0.17, hp[7] + 0.005, hp[11] + 0.035, k * 0.8, 0, -1, w); rpHandTo(s, -k * 0.36, -1, 0.02, -k, 0.36, 0.1, w); };
const GUN_LONG = { rifle: 1, smg: 1, shotgun: 1 };
function rpHands(st, L, act0, pose, tm, tb, o, lie, sit, ex) {
  L.act = L.prop = null; st.gL = st.gL === undefined ? 0.28 : st.gL; st.gR = st.gR === undefined ? 0.28 : st.gR;
  let gl = 0.32 + (ex.h % 5) * 0.03, gr = 0.32 + ((ex.h >> 4) % 5) * 0.03; if (!L.near) return;
  let act = lie || pose === 'dance' || o.held ? null : rpRoutine(st, act0, tb, o, sit, ex); if ((o.gun || o.blade) && act !== 'talk' && act !== 'puff') act = null; if (o.gun || o.blade || (!act0 && st.W && st.W[13] > 0.5)) act = null;
  // Don't blend an old cup or phone into a startled or defensive pose.
  if ((act==='flinch' || act==='cower' || act==='hands' || act==='watch' || lie) && st.act!==act) {
    st.act=act; st.gw=act==='flinch'?0.78:0; st.at=G.t;
  }
  if (act !== st.act) { st.gw -= L.dt * 5; if (st.gw <= 0 || !st.act) { st.gw = 0; st.act = act; st.at = G.t; } } else st.gw = Math.min(1, st.gw + L.dt * 3.6);
  const A = st.act, w0 = st.gw, w = w0 * w0 * (3 - 2 * w0), H = RG[RB.head], N = RG[RB.neck], hp = RG[RB.hips], t = tm || tb, R = (...q) => rpReach('R', ...q), Lh = (...q) => rpReach('L', ...q);
  if (st.drawGun !== o.gun) { st.drawGun = o.gun; st.drawAt = G.t; }
  if (o.gun) {
    const lo = 1 - smooth01(o.up === undefined ? 1 : o.up,0,1);
    gr = 0.95; gl = VK_FORE[o.gun] ? 0.82 : 0.43+0.37*(1-lo);
    if (!sit && !lie && VK_FORE[o.gun]) vkGunHands(st, o, pose === 'walk' ? lo : 0);
    else if (!sit && !lie && pose === 'walk' && o.kb !== undefined && !o.fp && RIGC.gun[o.gun]) vkSidearm(st, o, lo);
    else if (lo > 0.02 && !sit && !lie && pose === 'walk') R(-0.17, hp[7] + 0.13, 0.2, -1, 0, -0.9, lo * (1 - 0.85 * gaitRun(st.v) * st.m));
  }
  if (o.gun === 'shotgun' && o.re > 0 && !lie && !sit) {
    vkShell(o); gl = 0.78;
  } else if (o.gun && o.re > 0 && !lie) {   // reloading (6zzq-dasung.js): the gun comes in, the left hand to the belt, back to the gun, then the bolt
    const p = o.re, k = smooth01(p, 0, 0.14) * (1 - smooth01(p, 0.88, 1)), a = smooth01(p, 0.12, 0.34), b = smooth01(p, 0.42, 0.62), c = smooth01(p, 0.7, 0.82), y = hp[7];
    R(-0.12, y+0.3, 0.3, -1, 0, -0.7, k);
    const u=a*(1-b);
    if (RIGC.gun[o.gun]) {
      vkTurnTo(o.gun,0.38,0.26,0.86,k);
      const mag=vkGunPt(o.gun,VK_FORE[o.gun]?[0.28,-1.16]:VK_GRIP[o.gun]);
      Lh(lerp(mag[0]+0.066,0.19,u),lerp(mag[1]-0.068,y+0.025,u)+0.108*c,
         lerp(mag[2],0.11,u)-0.084*c, 1,-0.35,-0.35,k);
      rpHandTo('L',-0.42,0.56,0.8,0.1,1,0,k*0.74);
    }
    gl=0.69+0.13*u;
  }
  if (o.blade && !POLE(o.blade) && !lie && !sit && pose==='walk') vkCarryBlade(st,o,L.dt||0);
  if (o.gun) { /* set above */ } else if (o.blade) gr = 1; else if (o.vo) gl = gr = 1.15;
  else if (pose === 'ride') gl = gr = 0.95; else if (st.v > 24 && st.m > 0.5) gl = gr = 0.7;
  if (A && w > 0) {
    const hx = H[3], hy = H[7], hz = H[11], c = Math.sin(t * 1.9), c2 = Math.sin(t * 2.7 + 1), ty = sit ? hp[7] + 0.27 : hp[7] + 0.12;   // ty: table height
    const age=G.t-st.at, cfg=GAME_CONFIG.streetLife;
    const reach=smooth01(age,0.12,0.65)*(1-smooth01(age,1.22,1.72));
    switch (A) {
      case 'talk': {
        // Emphasise a syllable, pause, then open the other hand to invite an answer.
        const q=(age%cfg.gestureCycle)/cfg.gestureCycle;
        const first=smooth01(q,0,0.17)*(1-smooth01(q,0.26,0.49));
        const second=smooth01(q,0.44,0.61)*(1-smooth01(q,0.69,0.95));
        const hand=ex.h&1?'R':'L', side=hand==='R'?-1:1;
        rpReach(hand,side*(0.18+0.07*first),hp[7]+0.16+0.22*first,0.21+0.14*first,side,-1,-0.4,w);
        rpHandTo(hand,-side*0.3,0.14+first*0.44,1,-side*0.5,0.94,0,w);
        rpReach(hand==='R'?'L':'R',-side*0.18,hp[7]+0.21+0.14*second,0.29+0.12*second,-side,-1,-0.4,w*second);
        gl=gr=0.14; break;
      }
      case 'listen':
        if (sit) { R(-0.18,ty,0.32,-1,-0.5,-0.2,w*0.82); Lh(0.15,ty,0.3,1,-0.6,-0.3,w*0.75); }
        break;
      case 'flinch': {
        const k=w*(o.flinch||0);
        R(hx-0.21,hy-0.055,hz+0.22,-1,-0.5,0.4,k);
        Lh(hx+0.18,hy+0.03,hz+0.19,1,-0.32,0.4,k);
        rpHandTo('R',0,1,0.15,0,0,1,k); rpHandTo('L',-0.2,1,0,0,0,1,k);
        gl=gr=0.1; break;
      }
      case 'text': {
        const q=age%cfg.phoneCycle, scroll=smooth01(q,0.15,0.63)*(1-smooth01(q,0.66,0.96));
        const tap=Math.max(0,Math.sin(q*17))*(1-smooth01(q,1.85,2.35));
        R(-0.048,N[7]-0.18,hz+0.25,-0.5,-1,-0.1,w);
        Lh(0.056,N[7]-0.21+0.061*scroll,hz+0.23+0.014*tap,0.5,-1,-0.15,w);
        rpHandTo('L',-0.6,0.58,0.3,-0.75,0,0.76,w);
        gl=0.4+0.22*tap; gr=0.66; break;
      }
      case 'phone':
        R(hx-0.125,hy-0.02,hz+0.07,-0.55,-1,0.35,w);
        rpHandTo('R',0.16,0.9,-0.12,1,0,0.15,w);
        Lh(0.23,N[7]-0.3+c*0.05,0.3,0.7,-1,0,w*Math.max(0,Math.sin(2.1*age)));
        gr=0.6; break;
      case 'wave': { const q = Math.sin(t * 7) * 0.1; R(-0.34 + q, hy + 0.16, 0.18, -1, -0.6, -0.2, w); rpHandTo('R', q * 2.4, 1, 0.12, 0.1, 0, 1, w); gr = 0.02; break; }
      case 'helm': { const k = clamp(o.hk || 0, 0, 1), g = clamp((o.hk || 0) - 1, 0, 1), a = smooth01(k, 0, 0.6), b = smooth01(k, 0.5, 0.9), e = 0.15 - g * 0.11, y = hp[7] + 0.24 + (hy + 0.24 - hp[7] - 0.24) * a - 0.12 * b - 0.17 * g, z = 0.36 + (hz + 0.24 - 0.36) * a - 0.2 * b + 0.09 * g; R(-e + hx, y, z, -1, -0.5, -0.2, w); Lh(e + hx, y, z, 1, -0.5, -0.2, w); gl = gr = 0.45; L.hk = k; break; }   // the helmet: from the lap, over the head, the strap
      case 'sky': { const k = ex.h % 5; if (k === 0) { R(-0.2, hy + 0.3, 0.42, -1, -0.5, 0, w); rpHandTo('R', -0.12, 0.75, 0.7, 1, 0, 0, w); gr = 0.7; } else if (k < 3) { R(-0.075, hy + 0.13, hz + 0.3, -1, -0.8, 0, w); Lh(0.075, hy + 0.13, hz + 0.3, 1, -0.8, 0, w); gl = gr = 0.55; L.prop = 'phone'; } else if (k === 3) { R(hx - 0.13, hy + 0.07, hz + 0.12, -1, -0.2, 0, w); rpHandTo('R', 0.85, 0.2, 0.3, 0, 0.7, 0.7, w); gr = 0.05; } break; }   // looking up: pointing, filming, a hand over the eyes, just staring
      case 'pray': { const q = Math.max(0, Math.sin(t * 0.55)) * 0.05; R(-0.028, N[7] - 0.26 - q, hz + 0.17, -0.8, -0.6, -0.2, w); Lh(0.028, N[7] - 0.26 - q, hz + 0.17, 0.8, -0.6, -0.2, w); rpHandTo('R', 0.02, 1, 0.2, 1, 0, 0, w); rpHandTo('L', -0.02, 1, 0.2, -1, 0, 0, w); gl = gr = 0.02; break; }
      case 'puff': { const a = RG[RB['shin.R']], b = RG[RB['shin.L']]; if (!o.gun && !o.blade) R(a[3] - 0.01, a[7] + 0.08, a[11] + 0.07, -1, 0.1, -0.5, w); Lh(b[3] + 0.01, b[7] + 0.08, b[11] + 0.07, 1, 0.1, -0.5, w); gl = 0.5; if (!o.gun && !o.blade) gr = 0.5; break; }
      case 'salute': R(hx - 0.21, hy + 0.05, hz + 0.1, -1, -0.3, 0.1, w); rpHandTo('R', 0.82, 0.55, 0.02, 0.35, -0.6, 0.7, w); gr = 0.02; break;
      case 'gym': { const q = (0.5 - 0.5 * Math.cos(t * 2.2)) * 3; for (const [f, s] of [[R, -1], [Lh, 1]]) f(s * (0.17 + 0.46 * Math.sin(q)), N[7] - 0.06 - 0.5 * Math.cos(q), 0.04, s, -0.4, -0.2, w); gl = gr = 0.05; break; }
      case 'flag': R(-0.04, N[7] - 0.3, 0.36, -1, -0.7, 0, w); Lh(0.02, N[7] - 0.5, 0.34, 1, -0.7, 0, w); gr = 0.95; break;
      case 'spray': R(-0.12 + Math.sin(t * 3.1) * 0.2, N[7] - 0.05 + Math.sin(t * 7) * 0.1, 0.52, -1, -0.7, 0, w); gr = 0.95; break;
      case 'fist': R(-0.24, hy + 0.12 + Math.sin(t * 10) * 0.1, 0.22, -1, -0.4, 0, w); gr = 1.15; break;
      case 'hands': R(-0.31, hy + 0.17, 0.1 + Math.sin(t * 3) * 0.02, -1, -0.5, -0.1, w); Lh(0.31, hy + 0.17, 0.1, 1, -0.5, -0.1, w); rpHandTo('R', 0.06, 1, 0.05, 0.1, 0, 1, w); rpHandTo('L', -0.06, 1, 0.05, -0.1, 0, 1, w); gl = gr = 0.05; break;
      case 'cower': case 'cover': R(hx - 0.09, hy + 0.17, hz + 0.0, -1, 0.2, 0.9, w); Lh(hx + 0.09, hy + 0.17, hz + 0.0, 1, 0.2, 0.9, w); gl = gr = 0.35; break;
      case 'cross': Lh(-0.07, N[7] - 0.29, 0.165, 0.85, -1, -0.1, w); R(0.075, N[7] - 0.25, 0.215, -0.85, -1, -0.1, w); rpHandTo('L', -0.9, 0.16, -0.42, 0.35, 0, -1, w); rpHandTo('R', 0.84, 0.3, -0.42, -0.35, 0.1, -1, w); gl = 0.25; gr = 0.42; break;   // one hand on the other arm, one tucked under
      case 'hips': R(-0.19, hp[7] + 0.1, 0.05, -1, 0, -0.7, w); Lh(0.19, hp[7] + 0.1, 0.05, 1, 0, -0.7, w); gl = gr = 0.5; break;
      case 'back': R(-0.03, hp[7] + 0.02, -0.15, -1, 0, -0.6, w); Lh(0.05, hp[7] + 0.06, -0.15, 1, 0, -0.6, w); gl = gr = 0.4; break;
      case 'pocket': for (const [s, k] of [['L', 1], ['R', -1]]) rpPocket(s, k, hp, w); gl = gr = 0.2; break;
      case 'pocket1': { const s = ex.h & 1 ? 'R' : 'L', k = s === 'L' ? 1 : -1; rpPocket(s, k, hp, w); if (k > 0) gl = 0.2; else gr = 0.2; break; }   // one hand in the pocket
      case 'drink': case 'cheers': { const q = (G.t - st.at) % 5.5, u = A === 'cheers' ? smooth01(q, 0.4, 1) * (1 - smooth01(q, 1.8, 2.4)) : 0, v = smooth01(q, 1.7, 2.5) * (1 - smooth01(q, 3.6, 4.4)); R(-0.2 + 0.18 * u + (hx + 0.17) * v, ty + (hy - ty - 0.06) * v + 0.33 * u, 0.33 + u * 0.16 + (hz + 0.12 - 0.33) * v, -1, -0.8, 0, w); rpHandTo('R', 0.3 + 0.4 * v, 0.1 + 0.25 * v, 1 - 0.6 * v, 1 - 0.3 * v, 0.1, -0.2 - 0.6 * v, w); st.tip = v; gr = 0.72; L.prop = 'glass'; break; }
      case 'eat': { const v = 0.5 - 0.5 * Math.cos((G.t - st.at) * 2.1), m = v * v * (3 - 2 * v); Lh(0.09, N[7] - 0.26, 0.27, 1, -1, 0, w); R(-0.06 + m * 0.02, N[7] - 0.2 + m * (hy - N[7] + 0.17), 0.29 + (hz + 0.13 - 0.29) * m, -1, -0.7, 0, w); gl = 0.5; gr = 0.8; L.prop = 'bowl'; break; }
      case 'smoke': { const q = (G.t - st.at) % 5, v = smooth01(q, 0.8, 1.6) * (1 - smooth01(q, 2.6, 3.3)); R(-0.2 + (hx + 0.17) * v, ty - 0.04 + (hy - ty + 0.03) * v, 0.24 + (hz + 0.12 - 0.24) * v, -1, -0.8, 0, w * (sit ? 1 : 0.35 + 0.65 * v)); gr = 0.35; L.prop = 'cig'; break; }
      case 'cook': R(-0.12 + Math.cos(t * 4) * 0.07, hp[7] + 0.17, 0.36 + Math.sin(t * 4) * 0.06, -1, -0.5, -0.2, w); Lh(0.16, hp[7] + 0.16, 0.33, 1, -0.6, -0.2, w); gl = gr = 0.9; L.prop = 'ladle'; break;
      case 'chop': R(-0.1 + Math.sin(t * 0.9) * 0.05, hp[7] + 0.15 + Math.abs(Math.sin(t * 7)) * 0.09, 0.32, -1, -0.4, -0.2, w); Lh(0.1, hp[7] + 0.11, 0.34, 1, -0.6, -0.2, w); gl = 0.5; gr = 0.95; L.prop = 'knife'; break;
      case 'sweep': { const q = Math.sin(t * 2.4) * 0.16; R(-0.09 + q, hp[7] + 0.02, 0.25, -1, -0.5, -0.2, w); Lh(0.05 + q, hp[7] + 0.33, 0.1, 1, -0.4, -0.2, w); rpHandTo('R', 0.7, 0.1, 0.7, 0.7, 0, -0.7, w); rpHandTo('L', -0.75, 0.25, 0.65, -0.65, 0, -0.75, w); gl = gr = 0.95; L.prop = 'broom'; break; }
      case 'give': case 'take': {
        const give=A==='give';
        R(-0.14+0.075*reach,N[7]-0.38+0.12*reach,0.18+0.27*reach,-0.7,-1,-0.1,w);
        rpHandTo('R',0.12,0.12,1,0.3,0.92,0,w);
        gr=give?0.65:0.1+0.55*smooth01(age,0.8,1.2); break;
      }
      case 'serve':
        R(-0.17,N[7]-0.22+0.06*reach,0.31+0.08*reach,-1,-1,0,w,-1.2);
        Lh(0.11,N[7]-0.21,0.34,1,-1,0,w*0.87);
        gr=gl=0.09; break;
      case 'carryCup': case 'collectCup': case 'sipCoffee': {
        const q=age%cfg.sipCycle;
        const sip=A==='sipCoffee'?smooth01(q,0.65,1.62)*(1-smooth01(q,2.42,3.25)):0;
        const out=A==='collectCup' ? reach : o.handoff ? reach : 0;
        R(-0.13+0.095*sip, N[7]-0.31+0.06*out+(hy-N[7]+0.22)*sip,
          0.3+0.17*out+(hz+0.11-0.3)*sip,-1,-0.8,0,w);
        rpHandTo('R',0.28,0.2,0.96,1,0.05,-0.25,w);
        gr=0.77; st.tip=sip; break;
      }
      case 'pour': {
        const q=age%2.8, k=smooth01(q,0.09,0.53)*(1-smooth01(q,1.03,1.44));
        Lh(0.07,hp[7]+0.16,0.33,1,-0.7,-0.28,w);
        R(-0.22+k*0.16,hp[7]+0.26+0.15*k,0.33,-1,-0.35,-0.04,w);
        rpHandTo('R',0.2,0.1,1,0.86,0.58*k,-0.2,w);
        st.pour=k; gr=gl=0.75; break;
      }
    }
    if (w > 0.5) L.act = A;
  }
  if (o.leo) leoPose(st, o.leo);   // on a wall (6zzv-leotreo.js)
  if (o.vo && !lie && !sit) voPose(st, o.vo, o);   // boxing, the guard, kicks (6zzs-vothuat.js)
  const kf = Math.min(1, L.dt * 9); st.gL += (gl - st.gL) * kf; st.gR += (gr - st.gR) * kf;
}
/* ---------- the body, what is on the head and in the hands ---------- */
function rpProps() {
  const g = () => new Geo(), one = (n, build, max) => { const q = g(); build(q); PM[n] = glInst(q, max || 60); }, W = [1, 1, 1];
  const rod = (q, r, y0, y1, col, n) => loft(q, [[y0, r, r], [y1, r, r]], n || 8, col, true, true);
  // Independent front and back panels. The waist curves around the hips,
  // then the open sides fall into loose folds with a narrow stitched hem.
  for (const f of [1, -1]) one(f > 0 ? 'aoPanel' : 'aoBack', q => {
    const rows = [[1.45, 1.23, 1.52], [1.1, 1.47, 1.73], [0.4, 1.69, 1.93],
      [-0.65, 1.78, 2], [-2.4, 1.8, 2.03], [-4, 1.86, 2.08], [-5.9, 1.9, 2.15],
      [-6.63, 1.95, 2.22], [-6.7, 1.95, 2.22]];
    const steps = 24, stride = steps + 1;
    q.grow(rows.length * stride, (rows.length - 1) * steps * 6);
    for (let j = 0; j < rows.length; j++) {
      const [y, depth, width] = rows[j], drop = (1.45 - y) / 8.15;
      for (let i = 0; i <= steps; i++) {
        const u = i * 2 / steps - 1, t = 11 * u + 0.6 * Math.sin(3 * drop + 4 * u);
        const fold = drop * (0.105 * Math.sin(t) + 0.035 * Math.sin(2 * t));
        const arc = 1.03 - drop * 0.65, dx = (-2 * arc * u + drop * (1.15 * Math.cos(t) + 0.77 * Math.cos(2 * t))) / width;
        const shade = (j === rows.length - 1 || !i || i === steps ? 0.77 : 0.92) + fold * 0.48;
        const v = q.v(0.52 + f * (depth - arc * u * u + fold), y + drop * drop * (0.16 * u * u + fold * 0.55),
          width * u, [f / Math.hypot(1, dx), 0.05, -dx / Math.hypot(1, dx)], [shade, shade, shade]);
        if (i && j) {
          const a = v - stride - 1, b = f > 0 ? v - stride : v - 1, d = f > 0 ? v - 1 : v - stride;
          q.I.set([a, b, v, a, v, d], q.ic); q.ic += 6;
        }
      }
    }
  }, 40);
  one('pMag', q => {
    q.box(-0.20,-0.64,-0.12,0.2,0.65,0.12,[0.145,0.15,0.16],W);
    q.box(-0.23,-0.71,-0.15,0.23,-0.58,0.15,[0.074,0.08,0.09],W);
    q.box(-0.18,0.64,-0.08,0.18,0.74,0.08,[0.73,0.55,0.27],W);
  }, 2);
  one('pShell', q => {
    rod(q,0.105,-0.35,0.3,[0.65,0.09,0.045],10);
    rod(q,0.12,-0.4,-0.24,[0.8,0.59,0.28],10);
  }, 2);
  one('pPhone',q=>{
    q.box(-0.055,-0.76,-0.37,0.055,0.76,0.37,[0.055,0.061,0.068],W);
    q.box(-0.063,-0.67,-0.32,-0.055,0.68,0.32,[0.27,0.46,0.59],W);
    for(let i=0;i<4;i++) q.box(-0.068,0.36-i*0.23,-0.26,-0.064,0.49-i*0.23,i%2?0.04:0.24,i%2?[0.32,0.7,0.58]:[0.87,0.91,0.93],W);
    q.box(0.055,0.42,-0.31,0.08,0.69,-0.08,[0.16,0.17,0.2],W);
  });
  const coffeeCup=q=>{
    loft(q,[[-0.6,0.28,0.28],[-0.53,0.31,0.31],[0.58,0.39,0.39]],12,[0.49,0.24,0.091],true,true);
    loft(q,[[-0.29,0.34,0.34],[0.2,0.376,0.376]],12,[0.96,0.79,0.5]);
  };
  one('pOpenCoffee',q=>{
    coffeeCup(q);
    loft(q,[[0.56,0.4,0.4],[0.61,0.395,0.395],[0.62,0.36,0.36]],12,[0.94,0.79,0.61]);
    rod(q,0.36,0.58,0.6,[0.25,0.108,0.046],12);
  });
  one('pCoffeeStream',q=>rod(q,0.057,0,1,[0.41,0.195,0.074],6));
  one('pCoffee',q=>{
    coffeeCup(q);
    loft(q,[[0.56,0.4,0.4],[0.63,0.41,0.41],[0.7,0.36,0.36]],12,[0.97,0.92,0.79],false,true);
    rod(q,0.035,0.68,1.18,[0.095,0.23,0.17],6);
  });
  one('pPitcher',q=>{
    loft(q,[[-0.55,0.44,0.44],[0.3,0.38,0.38],[0.63,0.47,0.43]],12,[0.59,0.65,0.7],true,false);
    loft(q,[[0.56,0.43,0.39],[0.6,0.44,0.4]],12,[0.27,0.12,0.05],false,true);
    q.box(-0.095,-0.28,0.36,0.095,0.33,0.64,[0.13,0.12,0.1],W);
  });
  one('pGlass', q => { loft(q, [[-0.55, 0.3, 0.3], [0.7, 0.4, 0.4]], 10, [0.9, 0.72, 0.28], true, false); loft(q, [[0.55, 0.385, 0.385], [0.72, 0.4, 0.4]], 10, [0.98, 0.97, 0.92], false, true); });
  one('pBowl', q => { loft(q, [[-0.1, 0.35, 0.35], [0.18, 0.62, 0.62], [0.45, 0.78, 0.78]], 12, [0.95, 0.95, 0.97], true, false); loft(q, [[0.3, 0.7, 0.7], [0.36, 0.68, 0.68]], 12, [0.93, 0.86, 0.66], false, true); });
  one('pSticks', q => { for (const z of [-0.09, 0.09]) q.box(-0.5, -0.05, z - 0.035, 1.7, 0.03, z + 0.035, [0.55, 0.32, 0.16], W); });
  one('pCig', q => { q.box(0, -0.04, -0.04, 0.75, 0.04, 0.04, [0.95, 0.94, 0.9], W); q.box(0.75, -0.045, -0.045, 0.85, 0.045, 0.045, [1, 0.42, 0.12], W); });
  one('pLadle', q => { rod(q, 0.07, -2.4, 0.9, [0.62, 0.64, 0.66]); loft(q, [[-2.75, 0.25, 0.25], [-2.3, 0.5, 0.5]], 10, [0.62, 0.64, 0.66], true, false); });
  one('pKnife', q => { q.box(-0.4, -0.12, -0.1, 0.5, 0.12, 0.1, [0.2, 0.14, 0.1], W); q.box(0.5, -0.45, -0.03, 2.6, 0.25, 0.03, [0.8, 0.82, 0.84], W); });
  one('pBroom', q => { rod(q, 0.13, -7.2, 5.2, [0.72, 0.58, 0.34]); loft(q, [[-9.6, 1.5, 0.45], [-7.2, 0.3, 0.3]], 8, [0.78, 0.66, 0.36], true, true); });
  one('pCane', q => { const s = RIG.scale; rod(q, 0.14, -0.86 * s, 0.1, [0.4, 0.24, 0.12]); q.box(-0.75, -0.02, -0.16, 0.45, 0.3, 0.16, [0.34, 0.2, 0.1], W); q.box(-0.2, -0.86 * s - 0.1, -0.2, 0.2, -0.86 * s + 0.35, 0.2, [0.1, 0.1, 0.1], W); });
  one('pMoney', q => { for (const [a, y] of [[-0.24, 0], [0.02, 0.03], [0.26, 0.06]]) { const c = Math.cos(a), s = Math.sin(a), P = (x, z) => [x * c - z * s, y + x * x * 0.03, x * s + z * c]; for (const [x0, x1, z0, z1, k, h] of [[-0.2, 1.25, -0.33, 0.33, [0.86, 0.5, 0.53], 0], [0.55, 0.95, -0.2, 0.2, [0.95, 0.78, 0.76], 0.012]]) { const A = P(x0, z0), B = P(x1, z0), C = P(x1, z1), D = P(x0, z1), u = v => [v[0], v[1] + h, v[2]]; q.quad(u(A), u(D), u(C), u(B), [0, 1, 0], k); if (!h) q.quad(A, B, C, D, [0, -1, 0], k); } } });
  one('pTray', q => { loft(q, [[0, 1.7, 1.7], [0.16, 1.8, 1.8]], 16, [0.75, 0.77, 0.8], true, true); for (const [x, z] of [[0.6, 0.5], [-0.7, 0.3], [0, -0.8]]) loft(q, [[0.16, 0.26, 0.26,x,z], [1.1, 0.34, 0.34,x,z]], 8, [0.92, 0.74, 0.3], false, true); });
}
const RP_WHITE = [1, 1, 1];
// Scan-space landmarks, centimetres before skinning. Centre X, eye line,
// front of the eye sockets and the line where the lips meet. The eight scans
// have different origins. This is independent of body scale, pose and hats.
const RP_LANDMARKS = {
  nathan:[0.15,172.05,10.50,165.45], manuel:[-7.95,175.40,10.00,168.26],
  eric:[-1.68,172.57,10.65,165.65], tuan:[0.24,168.95,10.49,162.35],
  sophia:[-3.48,157.67,3.96,151.02], carla:[0,161.58,10.07,154.89],
  claudia:[0,170.79,11.12,164.42], lan:[0.04,171.48,11.39,164.68]
};
function rpExpression(row,name,ex,o,st,d,dt) {
  const cfg=GAME_CONFIG.expression, far=LOWEND ? cfg.phone : cfg.range;
  const mark=RP_LANDMARKS[name];
  if (!mark || d>=far || REDUCED_MOTION || o.fp) return;
  const weight=1-smooth01(d,far*0.62,far), act=o.act, t=G.t+ex.bo;
  const phase=t%(ex.blink || 3.7);
  const blink=smooth01(phase,0,cfg.close)*(1-smooth01(phase,cfg.close,cfg.close+cfg.open));
  const talking=act==='talk' || act==='phone';
  const beat=G.t-(st.at===undefined?G.t:st.at);
  const pulse=0.5+0.5*Math.sin(beat*cfg.syllable+0.65*Math.sin(t*8));
  const voice=talking ? (0.16+0.84*pulse)*(0.6+0.4*Math.sin(t*4.3))
    : act==='eat' ? 0.2+0.16*Math.cos(beat*8) : 0;
  const alarm=o.emo==='surprised' || act==='flinch';
  const smile=alarm ? 0 : o.emo==='happy' ? 1 : talking ? 0.32 : act==='listen' ? 0.21 : 0;
  const brow=alarm ? 1 : o.emo==='angry' ? -0.7 : talking ? 0.15+0.24*Math.sin(t*4.3) : act==='listen' ? 0.24 : 0;
  const k=1-Math.exp(-dt*cfg.response);
  st.jaw=lerp(st.jaw||0,voice,k); st.smile=lerp(st.smile||0,smile,k);
  st.brow=lerp(st.brow||0,brow,k);
  // Third root texel after rpDress. Last texel after five wound positions.
  const D=RP3.data, i=row*RP3.W*4;
  D[i+8]=weight*Math.max(alarm ? 0 : cfg.rest, blink,0.68*(o.flinch||0));
  D[i+9]=weight*st.jaw; D[i+10]=weight*st.smile; D[i+11]=weight*st.brow;
  D.set(mark,i+(RP_KD+8)*4);
}
function rpPerson(look, mi, F, ex, o, yo, lie, x, z, st, L) {
  const civ = !look.role && look !== P.look && !F && !look.uni, h = ex.h, soft = c => { const g = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return [c[0] * 0.7 + g * 0.22 + 0.05, c[1] * 0.7 + g * 0.22 + 0.05, c[2] * 0.7 + g * 0.22 + 0.05]; };
  const top = F && F.jacket ? F.jacket : look.shirt;
  const TN = look.tien, dS = TN ? TN.c : civ && h % 10 > 6 ? null : civ || look.ao0 && look.ao0.shirt ? soft(rgb01(top)) : rgb01(top), dP = TN ? TN.t : civ && h % 7 > 3 ? null : civ ? soft(rgb01(look.pants)) : rgb01(look.pants);
  const lod = L.d, r0 = RP3.rows;
  personReal(mi, x, z, yo, st.gL === undefined ? 0.3 : st.gL, st.gR === undefined ? 0.3 : st.gR, dS, dP, o.headE, look === P.look, o.fp, look.uni); if (MAU.m.size && RP3.rows > r0) mauFill(look, r0);
  if (RP3.rows > r0) {
    rpDress(r0,look,ex,st,lod,L.dt);
    if (!lie) rpExpression(r0,RPD.m[mi].name,ex,o,st,lod,L.dt);
  }
  if (lod > 420) return;
  // nu_ao_dai is cut for the female scans. A forced character model can
  // retain the outfit of the passer-by it replaced (including a man's suit).
  if (F && F.legs === 'aodai' && RPD.m[mi].fem) {
    rigOut(_BM, RB.hips, yo); m34mul(_Bt, _BM, RIGC.hips);
    const c = rgb01(look.shirt), hip = RG[RB.hips];
    // Swing each half clear of the corresponding leading or trailing knee.
    const reach = k => {
      const n = RG[k], x = n[11] - hip[11], y = n[7] - hip[7], z = hip[3] - n[3];
      return Math.atan2(x * _Bt[0] + y * _Bt[4] + z * _Bt[8], -(x * _Bt[1] + y * _Bt[5] + z * _Bt[9]));
    };
    const l = reach(RB['shin.L']), r = reach(RB['shin.R']);
    for (const f of [1, -1]) {
      const pitch = f * clamp(Math.max(f * l, f * r) - 0.07, 0, 1.35);
      m34(_Lc, 0, 0, 0, 0, pitch, 0, 1); m34mul(_BM, _Bt, _Lc); m34mul(_O, _B, _BM);
      instPushM(f > 0 ? PM.aoPanel : PM.aoBack, _O, c[0], c[1], c[2], 0);
    }
  }
  if (look.tien) tnWear(look, mi, o, yo, L, st.m > 0.3);   // robes (3z6-tutien.js)
  if (look.emo && lod < 160) { rigOut(_BM, RB.hips, yo); m34mul(_Bt, _BM, RIGC.hips); m34mul(_O, _B, _Bt); if (!PM.eBelt) emoProps(); instPushM(PM.eBelt, _O, 1, 1, 1, 0); }
  // hats and helmets sit on the head bone, which already carries the nod and the turn
  if (!o.fp) {
    rigOut(_BM, RB.head, yo); m34mul(_Bt, _BM, RIGC.head); m34mul(_HB, _B, _Bt);
    const hp = (m, c, sc, dy, dx) => { if (!m) return; m34(_Lc, dx || 0, dy || 0, 0, 0, 0, 0, sc || 1); m34mul(_O, _HB, _Lc); instPushM(m, _O, c[0], c[1], c[2], 0); }, helm = o.helmet || F && !o.bare && F.helm;
    if (TN && lod < 330) tnHead(look, mi, _HB);
    if (look.emo) emoDraw(look, mi, lod); else if (helm) hp(PM.helm, rgb01(helm), 1.2, -0.6, 0.05); else if (o.cap) hp(PM.cap, rgb01(o.capCol || '#1b2742'), 1.2, -0.75, 0.1); else if (look.hat && !o.bare && !TN) hp(PM.hat, rgb01('#e6d3a0'), 0.9, 0.5, 0.1);
    if (F && F.shades && !helm) hp(pkFit(mi, 'shades'), WHITE3);
    if (PK.on && civ && !TN && !look.emo && lod < 230 && !lie && !(x === P.x && z === P.y)) pkDraw(look, h, RPD.m[mi].fem, hp, yo, o, L);   // 3w2-phukien.js
  }
  if (look.ao && !o.fp) aoDraw(look.ao, look, mi, (m, c, sc, dy, dx) => { m34(_Lc, dx || 0, dy || 0, 0, 0, 0, 0, sc || 1); m34mul(_O, _HB, _Lc); instPushM(m, _O, c[0], c[1], c[2], 0); }, yo, o, L, !!(o.helmet || F && F.helm), lod);   // 6zzu-quanao.js
  if (look.kt && !o.fp && lod < 260) ktDraw(look, mi, (m, c) => { m34(_Lc, 0, 0, 0, 0, 0, 0, 1); m34mul(_O, _HB, _Lc); instPushM(m, _O, c[0], c[1], c[2], 0); });   // plaster, bandage, eye patch (6zzz-kethu.js)
  // things in the hands
  const at = (m, s, f, u, r, yw, pt, rl) => { rigOut(_BM, RB['hand.' + s], yo); const p = m34pt(_BM, RIGC['palm' + s]); partAt(m, p[0] + f, p[1] + u, p[2] + r, yw || 0, pt || 0, rl || 0, RP_WHITE); };
  const A = L.act; if (lie) return;
  if (o.gun && o.re > 0) {
    if (o.gun === 'shotgun' && o.re > 0.35 && o.re < 0.61) at(PM.pShell, 'L', 0.07, 0.12, 0, 0, 1.24, 0);
    if (o.re > 0.33 && o.re < 0.62 && ['pistol','autopis','rifle','assault','smg','sniper'].includes(o.gun))
      at(PM.pMag, 'L', 0.06, 0.22, 0, 0, 0.17, -0.15);
  }
  if (o.act === 'helm' && !o.helmet) { const q = s => { rigOut(_BM, RB['hand.' + s], yo); return m34pt(_BM, RIGC['palm' + s]); }, a = q('R').slice(), b = q('L'); m34(_Lc, (a[0] + b[0]) / 2 - 0.1, (a[1] + b[1]) / 2 - 2.1, (a[2] + b[2]) / 2, 0, 0, 0, 1.2); m34mul(_O, _B, _Lc); const c = rgb01('#1d1d1f'); instPushM(PM.helm, _O, c[0], c[1], c[2], 0); }
  if (!A && st.W && st.W[13] > 0.5 && st.pa > 0.5) at(PM.pCane, 'R', 0, 0, 0, 0, -(st.cane || 0), 0);
  if (!A) return;
  if (A==='pour') {
    const pour=st.pour||0;
    at(PM.pOpenCoffee,'L',0.22,0.08,0);
    // Follow the final world transforms of both palms, even when the torso leans.
    const cx=_O[3]+0.59*_O[1], cy=_O[7]+0.59*_O[5], cz=_O[11]+0.59*_O[9];
    at(PM.pPitcher,'R',0.24,0.12,0,0,0,1.15*pour);
    if (pour>0.65) {
      const x=_O[3]+0.61*_O[1]+0.41*_O[2], y=_O[7]+0.61*_O[5]+0.41*_O[6], z=_O[11]+0.61*_O[9]+0.41*_O[10];
      if (y>cy) {
        m34(_Lc,cx,cy,cz,0,0,0,smooth01(pour,0.63,0.91));
        _Lc[1]=x-cx; _Lc[5]=y-cy; _Lc[9]=z-cz;
        instPushM(PM.pCoffeeStream,_Lc,1,1,1,0);
      }
    }
  }
  else if ((A==='carryCup' && o.hasCup!==false) || A==='sipCoffee' || (A==='collectCup' && o.hasCup)) at(PM.pCoffee,'R',0.2,0.08,0,0,(st.tip||0)*0.38,0);
  else if (A === 'phone') at(PM.pPhone, 'R', 0, 0.35, 0, Math.PI / 2, 0.25, 0); else if (A === 'text') at(PM.pPhone, 'R', 0.2, 0.5, 0.3, 0, -0.75, 0);
  else if (A === 'drink' || A === 'cheers') at(PM.pGlass, 'R', 0.3, 0.25, 0, 0, (st.tip || 0) * 1.1, 0);
  else if (A === 'eat') { at(PM.pBowl, 'L', 0.35, 0.1, 0.1); at(PM.pSticks, 'R', 0.1, 0.1, -0.2, 0.25, -0.55, 0); }
  else if (A === 'smoke') at(PM.pCig, 'R', 0.6, 0.2, 0, 0, 0.1, 0); else if (A === 'cook') at(PM.pLadle, 'R', 0.2, 0, 0, 0, 0.5, 0); else if (A === 'chop') at(PM.pKnife, 'R', 0.2, 0, 0, 0, -0.1, 0);
  else if (A === 'sweep') at(PM.pBroom, 'R', 0.2, 0, 0, 0, 0.45, 0); else if (A === 'give') at(PM.pMoney, 'R', 0.75, 0.22, 0, 0, 0.12, 0); else if (A === 'serve') at(PM.pTray, 'R', 0.2, 0.35, 0);
}
// someone on a real seat: the feet on the floor (o.fl, or the ring of a bar stool), knees up when the seat is low
const _ft = new Float32Array(9);
function rpSitLegs(o, yo, s, ex, st) {
  const H = RG[RB.hips], fy = ((o.fl - (o.y || 0)) / s - yo) / RIG.scale, wide = 0.11 + (ex.h % 5) * 0.018, low = clamp((0.5 - (H[7] - fy)) / 0.3, 0, 1);
  for (const [c, k, S] of [['l', 1, 'L'], ['r', -1, 'R']]) {
    const F = RG[RB['foot.' + S]], O = RG[RB['toe.' + S]], ox = O[3] - F[3], oy = O[7] - F[7], oz = O[11] - F[11]; for (let i = 0; i < 9; i++) _ft[i] = F[(i / 3 | 0) * 4 + i % 3];
    const fz = H[11] + (H[7] - fy < 0.2 ? 0.74 : o.fl ? 0.3 : 0.36 + low * 0.04) + ((ex.h >> 3) % 3 - 1) * 0.05 * k; rpReach(c, k * wide, fy + 0.095, fz, k * (0.1 + low * 0.25), 1, 0.7, 1);
    for (let i = 0; i < 9; i++) F[(i / 3 | 0) * 4 + i % 3] = _ft[i]; O[3] = F[3] + ox; O[7] = F[7] + oy; O[11] = F[11] + oz;   // the toes stay on the foot
  }
  // hands with nothing to do lie on the thighs, wherever the seat has put these
  const w = 1 - (st.act ? smooth01(st.gw, 0, 1) : 0); if (w < 0.02 || o.gun || o.blade || o.fp || o.held || o.wave) return;
  for (const [S, k] of [['L', 1], ['R', -1]]) {
    const T = RG[RB['thigh.' + S]], N = RG[RB['shin.' + S]], f = 0.5 + ((ex.h >> (k > 0 ? 6 : 9)) % 4) * 0.06, dx = N[3] - T[3], dy = N[7] - T[7], dz = N[11] - T[11], l = Math.hypot(dx, dy, dz) || 1, uy = dz / l, uz = -dy / l;
    rpReach(S, T[3] + dx * f + k * 0.012, T[7] + dy * f + uy * 0.1, T[11] + dz * f + uz * 0.1, k, -0.35, -0.9, w); rpHandTo(S, -k * 0.38 + dx / l, dy / l - uy * 0.12, dz / l - uz * 0.12, k * 0.12, -uy, -uz, w);
  }
}
// hands and feet to places in the world (o.ik: { j: 'R' 'L' 'r' 'l', x, y, z, w }; 6zzg-lenxe.js)
function rpWorld(ik, yo) {
  const q = 1 / (_B[0] * _B[0] + _B[4] * _B[4] + _B[8] * _B[8]), k = 1 / RIG.scale;
  for (const T of ik) {
    if (!(T.w > 0.01)) continue; const dx = T.x - _B[3], dy = T.y - _B[7], dz = T.z - _B[11], c = i => (_B[i] * dx + _B[i + 4] * dy + _B[i + 8] * dz) * q, X = -c(2) * k, Y = (c(1) - yo) * k, Z = c(0) * k;
    if (T.j === 'R' || T.j === 'L') { const sd = T.j === 'L' ? 1 : -1; rpReach(T.j, X, Y, Z - 0.06, sd * 0.7, -0.7, -0.35, Math.min(1, T.w)); }
    else { const S = T.j === 'l' ? 'L' : 'R', F = RG[RB['foot.' + S]], O = RG[RB['toe.' + S]], ox = O[3] - F[3], oy = O[7] - F[7], oz = O[11] - F[11]; for (let i = 0; i < 9; i++) _ft[i] = F[(i / 3 | 0) * 4 + i % 3]; rpReach(T.j, X, Y, Z, T.j === 'l' ? 0.3 : -0.3, 0.6, 1, Math.min(1, T.w)); for (let i = 0; i < 9; i++) F[(i / 3 | 0) * 4 + i % 3] = _ft[i]; O[3] = F[3] + ox; O[7] = F[7] + oy; O[11] = F[11] + oz; }   // the toes stay on the foot
  }
}
// on a motorbike: hands on the grips, feet on the board or the pegs (MOTO_RIDE: bar, ft, pf in the bike's frame)
function rpOnBike(o, ride, yo, s, st) {
  const R = o.mr, x0 = ride ? R.x : R.px, y0 = ride ? R.y : R.py, L = ride ? R.lean || 0 : (R.lean || 0) * 0.5, c = Math.cos(L), n = Math.sin(L), k = 1 / RIG.scale;
  const to = (p, sd, f) => { const X = p[0] - x0, Y = p[1] - y0; return f(sd * p[2] / s * k, ((X * n + Y * c) / s - yo) * k, (X * c - Y * n) / s * k); };
  const F = ride ? R.ft : R.pf; if (F) for (const [q, sd, S] of [['l', 1, 'L'], ['r', -1, 'R']]) {
    // the ankle over the rest, the foot flat on it, the toes a little outwards (the toes go with the foot)
    const B = RG[RB['foot.' + S]], O = RG[RB['toe.' + S]], ox = O[3] - B[3], oy = O[7] - B[7], oz = O[11] - B[11], l = Math.hypot(ox, oy, oz); for (let i = 0; i < 9; i++) _ft[i] = B[(i / 3 | 0) * 4 + i % 3];
    to(F, sd, (x, y, z) => rpReach(q, x, y, z, sd * 0.45, 0.5, 1, 1)); for (let i = 0; i < 9; i++) B[(i / 3 | 0) * 4 + i % 3] = _ft[i];
    O[3] = B[3] + ox; O[7] = B[7] + oy; O[11] = B[11] + oz; const ty = n - 0.42 * c, tz = c + 0.42 * n; rpAim([RB['foot.' + S], RB['toe.' + S]], RB['foot.' + S], O[3], O[7], O[11], B[3] + sd * 0.16 * l, B[7] + ty * l, B[11] + tz * l);
  }
  if (!ride || !R.bar && R.sw === undefined) return;
  const one = !!(o.gun || o.blade || o.act || o.wave), dir = (a, b) => [a * n + b * c, a * c - b * n];   // (ahead, up) of the vehicle in the leaning rider's frame
  for (const sd of one ? [1] : [1, -1]) {
    const S = sd > 0 ? 'L' : 'R';
    if (R.sw !== undefined) {   // a steering wheel: the wrist outside and behind the rim, the palm on it, the fingers round it
      const G = R.rim || R.bar, cw = Math.cos(R.sw), sw = Math.sin(R.sw) * sd, h = sw * G[2], D = dir(0.96, 0.05), N = dir(-0.15, -sw);
      to([G[0] + h * 0.4 + 0.14, G[1] + h * 0.92 + 0.32, cw * G[2]], sd, (x, y, z) => { rpReach(S, x + sd * (cw * 0.03 + 0.016), y - D[0] * 0.082 - N[0] * 0.03, z - D[1] * 0.082, sd * 0.6, -1, -0.2, 1); rpHandTo(S, -sd * 0.2, D[0], D[1], -sd * cw, N[0], N[1], 1); });
    } else to(R.bar, sd, (x, y, z) => {   // the grips of a motorbike: the palm on top, the fingers over it
      const D = dir(1, 0.06), N = dir(0.12, -1); rpReach(S, x + sd * 0.006, y - D[0] * 0.08 - N[0] * 0.03, z - D[1] * 0.08 - N[1] * 0.03, sd * 0.7, -0.6, -0.4, 1); rpHandTo(S, -sd * 0.12, D[0], D[1], 0, N[0], N[1], 1);
    });
    if (st) st['g' + S] = 0.92;
  }
}
