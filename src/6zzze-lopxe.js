// Độ hỏng từng bánh xe, từ 0 tới 1. Trước trái, trước phải, sau trái, sau phải.
// Xe máy dùng ô đầu mỗi trục. Không đổi d, VDEF hoặc kích thước va chạm.
function tyreRoad(v) {
  return worldActive() && !G.mission && !DD.on && !CUT.on && !v.mission &&
    !v.ghost && !v.boat && !v.dead && !v.amb && !v.biker && !v.csgt &&
    v.type !== 'police' && v.role !== 'police' && v.role !== 'csgt' &&
    v.model !== 'apc' && v.model !== 'moto_bg' && v.model !== 'moto_xl';
}
function tyreCopy(q) {
  if (!Array.isArray(q) || q.length !== 4 || !q.every(Number.isFinite)) return null;
  return q.map(n=>clamp(n,0,1));
}
function tyreImpact(v, other, e) {
  const C = GAME_CONFIG.wheels;
  if (!tyreRoad(v) || e.power <= C.onset) return;
  const ratio = other ? clamp(other.d.mass / v.d.mass, C.massMin, C.massMax) : 1;
  const force = (e.power-C.onset) / C.crush * Math.sqrt(ratio);
  const dx = e.x-v.x, dy = e.y-v.y, ca = Math.cos(v.a), sa = Math.sin(v.a);
  const x = 2*(dx*ca+dy*sa)/v.d.L, z = 2*(dy*ca-dx*sa)/v.d.W;
  // Đâm thẳng chính giữa thì chia đều hai bánh, không tự kéo lệch tay lái.
  const axle = x < 0 ? 2 : 0, moto = v.type === 'moto';
  const bias = moto ? -1 : clamp(z/C.side,-1,1);
  const k = force * sstep(C.center,C.axle,Math.abs(x));
  if (!k) return;
  const a = v.tyreWear || (v.tyreWear=[0,0,0,0]);
  const worst = Math.max(...a);
  a[axle] = Math.min(1,a[axle]+k*(1-bias)/2);
  a[axle+1] = Math.min(1,a[axle+1]+k*(1+bias)/2);
  if (v === P.car && worst < C.warn && Math.max(...a) >= C.warn)
    toast(tyreLabel(v)+' · Giảm tốc và ghé gara');
}
worldOn('impact', e=>{
  if (e.ped || !e.source) return;
  tyreImpact(e.source,e.target,e);
  if (e.target) tyreImpact(e.target,e.source,e);
});
function tyreLabel(v) {
  const a = v.tyreWear, names = v.type==='moto' ? ['trước','','sau',''] :
    ['trước trái','trước phải','sau trái','sau phải'];
  return 'Hỏng lốp '+names[a.indexOf(Math.max(...a))];
}
// Không tích lũy góc lái vào v.steer. Người chơi luôn bù được bằng tay lái.
function tyrePull(v, wear) {
  if (!wear || v.type === 'moto') return 0;
  const C=GAME_CONFIG.wheels;
  return clamp(wear[1]-wear[0]+C.rearPull*(wear[3]-wear[2]),-1,1)*C.pull;
}
function tyreBrake(v, surf, worn) {
  const C=GAME_CONFIG.wheels, load=clamp(v.d.mass-1,0,C.maxLoad);
  return v.d.brake*(1-C.wetBrake*G.wet)*(1-C.roughBrake*(1-surf.g))*
    (1-C.brakeWear*worn)/(1+C.heavy*load);
}
// Trượt ngang kéo dài lúc khóa bánh, chỉ khi chọn THỰC TẾ. Giữ quán tính
// người lái qua hệ va chạm sẵn có, bánh vừa chạm phanh chưa làm ngã xe.
function tyreSkid(v,dt,active,worn) {
  const C=GAME_CONFIG.wheels;
  const risk = active && v===P.car && DRIVE.pick==='real' && FIGHTPHYS.on && !v._air &&
    v.vf>C.skidSpeed && Math.abs(v.steer)>C.skidSteer && (v.hb || v.throttle < -C.skidBrake) &&
    (G.wet>C.skidWet || v.surf.g<C.skidGrip || worn>C.warn);
  v.skidHold = risk ? (v.skidHold||0)+dt : 0;
  if (v.skidHold>=C.skidTime) {
    v.skidHold=0;
    fpMotoSpill(v,v.vx,v.vy);
  }
}
// Nén trục đứng sau khi bánh đã xoay. Mép dưới vẫn chạm mặt đường.
function tyrePose(v,m) {
  const C=GAME_CONFIG.wheels, side=v.type==='moto' ? 0 : +(m[11]>0);
  const wear=v.tyreWear[(m[3]<0 ? 2 : 0)+side];
  if (!wear) return;
  const k=1-C.flatten*wear;
  m[4]*=k; m[5]*=k; m[6]*=k; m[7]*=k;
  if (v.type==='moto') return;
  const a=(side ? 1 : -1)*C.toe*wear, ca=Math.cos(a), sa=Math.sin(a);
  for(let i=0;i<3;i++) {
    const f=m[i], z=m[i+8];
    m[i]=f*ca-z*sa; m[i+8]=f*sa+z*ca;
  }
}
