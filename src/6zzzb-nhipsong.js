// Mỗi va chạm vật lý chỉ gửi một sự kiện. Đối tượng xe, người chỉ đi qua
// hàm nhận, không đưa vào bản lưu hay lịch sử của điện thoại.
const NHIP = { systems:new Map(), listeners:new Map(), news:[], elapsed:0, rain:null };
function worldSystem(name, system) {
  if (NHIP.systems.has(name)) throw Error('Trùng hệ thống ' + name);
  NHIP.systems.set(name,system);
}
function worldOn(kind, fn) {
  if (!NHIP.listeners.has(kind)) NHIP.listeners.set(kind,[]);
  NHIP.listeners.get(kind).push(fn);
}
function worldActive() {
  return G.state==='play' && P.active && !G.over && !BEN_DEMO && !ZG.on && !HORDE.on;
}
function worldEmit(kind,x,y,detail) {
  if (!worldActive()) return;
  const list=NHIP.listeners.get(kind);
  if (!list) return;
  const event={...detail,kind,x,y,t:G.t};
  for (const fn of list) fn(event);
}
function worldTier(x,y) {
  const d=dist2(x,y,P.x,P.y), r=GAME_CONFIG.world.distances;
  return d<=r[0]**2 ? 0 : d<=r[1]**2 ? 1 : d<=r[2]**2 ? 2 : 3;
}
function worldTick(dt) {
  if (!worldActive()) return;
  NHIP.elapsed+=dt;
  const C=GAME_CONFIG.world;
  if (NHIP.elapsed<C.step) return;
  const elapsed=NHIP.elapsed;
  NHIP.elapsed=0;
  const raining=G.rain >= (NHIP.rain ? C.dry : C.rain);
  if (NHIP.rain!==raining) {
    NHIP.rain=raining;
    worldEmit('weather',P.x,P.y,{raining,power:G.rain});
  }
  for (const s of NHIP.systems.values()) if (s.tick) s.tick(elapsed);
}
function worldSave() {
  const out={};
  for (const [name,s] of NHIP.systems) if (s.save) out[name]=s.save();
  return out;
}
function worldRestore(data) {
  NHIP.elapsed=0; NHIP.rain=null; NHIP.news.length=0;
  for (const [name,s] of NHIP.systems) {
    if (s.reset) s.reset();
    if (s.restore) s.restore(data && data[name]);
  }
}
function worldNews(text,x,y) {
  const C=GAME_CONFIG.world;
  if (!worldActive() || !Number.isFinite(x+y)) return;
  const last=NHIP.news.find(a=>a.text===text && dist2(a.x,a.y,x,y)<C.cluster**2 && G.t-a.at<C.repeat);
  if (last) return;
  NHIP.news.unshift({x,y,text,at:G.t,h:Math.floor(G.clock)%1440});
  if (NHIP.news.length>C.limit) NHIP.news.pop();
}
function worldPin(x,y) {
  G.waypoint={x,y}; G.gps=null; G.gpsT=0;
  closePhone(true);
}
function worldBook(L) {
  phRow(L,'←','Quay lại danh bạ','',()=>{PH.tab='db';phRender();});
  const fresh=NHIP.news.filter(q=>G.t-q.at<GAME_CONFIG.world.expiry);
  if (!fresh.length) phRow(L,'☀','Đường phố yên tĩnh','Tin quanh vùng sẽ hiện ở đây.');
  for (const q of fresh) {
    const time=[Math.floor(q.h/60),q.h%60].map(n=>('0'+n).slice(-2)).join(':');
    phRow(L,'📍',q.text,time+' · '+placeName(q.x,q.y)+' · Chạm để dẫn đường',()=>worldPin(q.x,q.y));
  }
  for (const s of NHIP.systems.values()) if (s.book) s.book(L);
}
worldOn('impact',e=>{
  if (e.ped || e.power>=GAME_CONFIG.world.severe)
    worldNews(e.ped?'Có người bị thương ở ven đường':'Va chạm mạnh, đi chậm qua đây',e.x,e.y);
});
worldOn('weather',e=>{
  if (e.raining) worldNews('Mưa xuống, mặt đường bắt đầu trơn',e.x,e.y);
});
