// Hồ sơ theo vị trí làm việc, không theo thứ tự sinh người đi đường.
// Mỗi bãi có hai người quen nhau. Dùng lại nhân viên thật ở quầy và quán.
const CUDAN = {
  list: [], byID: new Map(), talkAt: 0,
  men: 'Huy Nam Cường Đạt Toàn Nghĩa Dũng Tuấn Sơn Trí Thắng Tiến Phúc An Hùng Chiến Long Hiếu Thịnh Khoa Lâm Phong Quyết Vinh Bảo Chính Đức Hải Duy Bình Khang Mạnh Tâm Thiện'.split(' '),
  women: 'Thủy Hạnh Hương Liên Thu Mai Lan Đào Hà Quỳnh Chi Ngọc Linh Vân Liễu Trang Thảo Vy Ngân Hằng Hồng Nhung Oanh Xuân Ánh Hòa My Yến Hiền'.split(' ')
};
function residentReset() {
  CUDAN.talkAt=0;
  for (const r of CUDAN.list) {
    r.visits=r.trust=r.hurt=r.saw=0; r.near=false; r.metAt=-Infinity;
  }
}
{
  const C=GAME_CONFIG.residents;
  let m=0, f=0;
  for (const V of CL.V) {
    const bike=V.nv==='xeom', bread=V.nv==='banhmi';
    if (!bike && !bread && !(V.k==='cafe' || V.k==='nhau' && !V.garden)) continue;
    if (V.wide || V.big || V.store || V.inner || V.park || V.home || V.tra) continue;
    const roles=bike ? ['driver','seat'] : bread ? ['mi'] : ['cook','waiter'];
    V.residents=roles.map(role=>{
      const female=bread || role==='waiter';
      const names=female?CUDAN.women:CUDAN.men, idx=female?f++:m++;
      const id=[role,Math.round(V.x),Math.round(V.y)].join('/');
      const h=hash3(Math.round(V.x),Math.round(V.y),C.seed+roles.indexOf(role));
      const age=C.ageMin+h%C.ageRange, older=age>=C.mature;
      const name=(female ? older?'Cô ':'Chị ' : older?'Chú ':'Anh ')+names[idx%names.length];
      const job=bike?'xe ôm':bread?'bán bánh mì':role==='waiter'?'phục vụ':V.k==='cafe'?'pha cà phê':'đầu bếp';
      const r={id,V,role,name,job,age,female,h,older};
      CUDAN.list.push(r); CUDAN.byID.set(id,r); return r;
    });
  }
  residentReset();
}
function residentBind(p) {
  const J=p.job, V=J && J.V;
  if (!V || !V.residents) return;
  const role=J.role==='xeom' ? J.sit?'seat':'driver' : J.role;
  const r=V.residents.find(a=>a.role===role);
  if (!r || V.peds.some(q=>q!==p && q.resident===r)) return;
  p.resident=r; p.name=r.name;
  p.pers=['calm','timid','cheerful','brave'][r.h%4];
  p.vk=r.female ? r.older?'D':'F' : r.older?'N':'M';
  // Chỉ tạo lại bộ đồ khi nhân vật thực sự trở lại phố.
  const shirt=role==='mi'?NV_BABA[r.h%NV_BABA.length]:role==='waiter'?'#f2f2ee':SHIRTS[r.h%SHIRTS.length];
  p.look={shirt,pants:'#252932',skin:SKINS[r.h%SKINS.length],hair:'#211913',hat:role==='mi',fem:r.female};
  if (V.nv==='xeom') p.look=Object.assign(fitLook('nam_xe_om'),{skin:p.look.skin,shirt});
}
function residentTask(r) {
  const C=GAME_CONFIG.residents, min=(G.clock%1440+1440)%1440;
  if (!clOpen(r.V)) return min<C.night*60 || min>r.V.K.open.at(-1)[1]*60?'đã về nhà':'nghỉ giữa ca';
  if (r.V.nv && worldTier(r.V.x,r.V.y)===0 && NHIP.rain) return r.role==='driver'?'trú mưa':r.role==='mi'?'che bánh khỏi mưa':'nghe điện thoại';
  const meal=r.role==='seat'?C.dinner:C.lunch;
  if (r.V.nv && min>=meal*60 && min<meal*60+C.breakMinutes) return 'nghỉ ăn cơm';
  return r.V.nv==='xeom'?'đón khách':r.role==='mi'?'bán bánh mì':'đang làm việc';
}
// Chỉ ngắt lúc rảnh, không cắt ngang lượt phục vụ, chào khách hay phản ứng khi gặp nguy hiểm.
function residentJob(p,J,dt) {
  const r=p.resident;
  if (!r || !r.V.nv || !worldActive() || p.panicT>0 || p.foe) return false;
  const C=GAME_CONFIG.residents, task=residentTask(r);
  if (r.role==='driver') {
    const shelter=task==='trú mưa';
    if (shelter || J.shelter) {
      const [x,y]=clPt(r.V,J.u,shelter?C.shelterW:J.w);
      J.shelter=shelter;
      if (!clMoveTo(p,J,x,y,C.shelterSpeed,dt)) { J.shelter=true; return true; }
      p.a=J.a;
    }
  }
  if (task!=='nghỉ ăn cơm' && task!=='trú mưa' && task!=='che bánh khỏi mưa' && task!=='nghe điện thoại') return false;
  if (J.t<=0) {
    p.act=task==='nghỉ ăn cơm'?'drink':task==='che bánh khỏi mưa'?'cook':'phone';
    p.actT=C.pause; J.t=C.duty;
  }
  return true;
}
function residentHarm(e) {
  const p=e.target, r=p && p.resident;
  if (!r || (e.source!==P && !(e.ped && e.source && e.source.driver==='player'))) return;
  const C=GAME_CONFIG.residents;
  r.trust=Math.min(-1,Math.max(C.minTrust,r.trust-2)); r.hurt=Math.min(C.countLimit,r.hurt+1);
  for (const q of r.V.peds) {
    const friend=q.resident;
    if (!friend || friend===r || q.state!=='job' || dist2(q.x,q.y,p.x,p.y)>C.witness**2 || !hasLOS(q.x,q.y,p.x,p.y)) continue;
    friend.saw=Math.min(C.countLimit,friend.saw+1); friend.trust=Math.max(C.minTrust,friend.trust-1);
    pedFeel(q,'scared',C.pause,null,'cower',C.pause); pedLookAt(q,p.x,p.y,C.pause);
  }
}
function residentFriendly(V) {
  if (!V.residents || BEN_DEMO || ZG.on || HORDE.on) return;
  for (const r of V.residents) if (V.peds.some(p=>p.resident===r && p.state==='job'))
    r.trust=Math.min(GAME_CONFIG.residents.maxTrust,r.trust+1);
}
function residentTick() {
  const C=GAME_CONFIG.residents;
  for (const r of CUDAN.list) {
    const V=r.V;
    if (!V.live || worldTier(V.x,V.y)>0 || P.car) { r.near=false; continue; }
    const p=V.peds.find(q=>q.resident===r && q.state==='job');
    if (!p || dist2(p.x,p.y,P.x,P.y)>C.leave**2) { r.near=false; continue; }
    if (r.near || !clNearPlayer(p,C.meet) || p.panicT>0 || p.job.service || p.job.mv || CUT.on || !hasLOS(p.x,p.y,P.x,P.y)) continue;
    r.near=true;
    if (G.t-r.metAt<C.greetGap) continue;
    r.visits=Math.min(C.countLimit,r.visits+1); r.metAt=G.t;
    const afraid=r.trust<0;
    if (afraid) {
      if (r.hurt && dist2(p.x,p.y,P.x,P.y)<C.scare**2 && p.pers==='timid') {
        clQuit(p); p.state='run'; p.fx=P.x; p.fy=P.y; p.runT=p.panicT=C.pause;
      } else pedFeel(p,'scared',C.pause,null,'cower',C.pause);
    } else pedFeel(p,'happy',C.pause,null,'wave',C.pause);
    if (CUDAN.talkAt>G.t || p.sayT>0) continue;
    const line=afraid ? r.hurt?'Lần trước anh đánh tôi, nhớ không?':'Đừng gây chuyện với bạn tôi nữa nhé!'
      : NHIP.rain?'Mưa to đấy, đứng vào trong đi!':r.trust>0?'Khách quen đây rồi!':r.visits>1?'Lâu rồi mới thấy anh ghé!':'Anh ơi, ghé tí không?';
    pedSay(p,line,true); CUDAN.talkAt=G.t+C.pause;
  }
}
function residentBook(L) {
  const near=r=>dist2(r.V.x,r.V.y,P.x,P.y);
  const sorted=CUDAN.list.slice().sort((a,b)=>near(a)-near(b));
  for (const r of sorted.slice(0,GAME_CONFIG.residents.list)) {
    const peer=r.V.residents.find(q=>q!==r);
    const mood=r.trust<0 ? (r.hurt?'ngại gặp anh':'nhớ chuyện của bạn') : r.trust>0?'quý anh':r.visits?'đã gặp':'chưa quen';
    const sub=[residentTask(r),peer?'làm cùng '+peer.name:'',mood,placeName(r.V.x,r.V.y)].filter(Boolean).join(' · ');
    phRow(L,r.V.K.icon,r.name+' · '+r.age+' tuổi · '+r.job,sub,()=>worldPin(r.V.x,r.V.y));
  }
}
worldOn('assault',residentHarm);
worldOn('impact',residentHarm);
worldSystem('people',{
  tick:residentTick,reset:residentReset,book:residentBook,
  save(){return CUDAN.list.filter(r=>r.visits||r.hurt||r.saw||r.trust).map(r=>[r.id,r.visits,r.trust,r.hurt,r.saw]);},
  restore(data){
    if (!Array.isArray(data)) return;
    const C=GAME_CONFIG.residents;
    for (const a of data.slice(0,CUDAN.list.length)) {
      if (!Array.isArray(a)) continue;
      const r=CUDAN.byID.get(a[0]); if (!r) continue;
      r.visits=clamp(a[1]|0,0,C.countLimit); r.trust=clamp(a[2]|0,C.minTrust,C.maxTrust);
      r.hurt=clamp(a[3]|0,0,C.countLimit); r.saw=clamp(a[4]|0,0,C.countLimit);
    }
  }
});
