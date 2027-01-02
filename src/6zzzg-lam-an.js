// Một chuyến nước suối. Đồng hồ chạy theo thời gian chơi, không dùng setTimeout.
// Chỉ giữ số lượng, tiền và thời gian chờ. Nhân viên giao hàng là dân thường.
const SO_HANG = { courier:null, order:null, stock:[], elapsed:0, spent:0, earned:0 };
const MARKET = GAME_CONFIG.market;
const marketPeak = () => MARKET.peak.some(([a,b])=>G.clock/60%24>=a && G.clock/60%24<b);
const marketCost = () => MARKET.cost + MARKET.tariff*((NHIP.rain?1:0)+(marketPeak()?1:0));
const marketFree = () => !BEN_DEMO && !ZG.on && !HORDE.on && !BRAWL.on && !G.mission && !G.over && P.active && !CUT.on;
function marketZone(B) {
  // Nơi không thuộc địa bàn nào lấy hàng qua khu gần nhất.
  return zoneAt(B.x,B.y) || ZONES.reduce((best,z)=>!best ||
    dist2(z.cx,z.cy,B.x,B.y)<dist2(best.cx,best.cy,B.x,B.y)?z:best,null);
}
function marketOffer(B) {
  const i=BIZ.indexOf(B), z=marketZone(B), n=SO_HANG.stock[i] || 0;
  const busy=marketPeak(), local=z && zoneMine(z);
  const closed=B.shutT>0 || BIZR.on?.B===B, contested=z && (TURF.fight?.z===z || TURF.atk?.z===z);
  const stop=closed ? 'Tạm đóng cửa' : contested ? 'Tranh chấp ở '+z.name :
    n>MARKET.carton*(MARKET.packs-1) ? 'Đã đủ hàng' : '';
  const customers=(busy?MARKET.busy:1)*(NHIP.rain?MARKET.damp:1)*(B.own?B.lv:1);
  const quote=MARKET.prices[i]+MARKET.tariff*((busy?MARKET.busy:0)+(local?MARKET.ally:0)-Math.floor(n/MARKET.carton));
  return {stop,customers,quote,z,active:!closed && !contested};
}
function marketOrder(bill) {
  const S=SO_HANG;
  if (!marketFree() || !TRO.H || S.order || bill!==marketCost() || G.money<bill) return false;
  G.money-=bill; S.spent+=bill;
  S.order={left:MARKET.delivery+(NHIP.rain?MARKET.wetDelay:0),carried:false,delayed:false};
  save();
  return true;
}
function marketSell(B,bid) {
  const S=SO_HANG, o=marketOffer(B);
  if (!Number.isFinite(bid) || !marketFree() || !S.order?.carried || bizNear()!==B || o.stop || bid!==o.quote) return false;
  S.order=null; S.stock[BIZ.indexOf(B)]+=MARKET.carton;
  S.earned+=bid; G.money+=bid; sfxCash(); save();
  return true;
}
function marketRelease() {
  const p=SO_HANG.courier;
  if (p?.state==='wait') p.state='return';
  SO_HANG.courier=null;
}
function marketTick(dt) {
  const S=SO_HANG, q=S.order, H=TRO.H;
  S.elapsed+=dt;
  if (S.elapsed>=MARKET.interval) {
    S.elapsed%=MARKET.interval;
    BIZ.forEach((B,i)=>{
      if (!S.stock[i]) return;
      const o=marketOffer(B);
      if (o.active) S.stock[i]=Math.max(0,S.stock[i]-o.customers);
    });
  }
  if (!q || q.carried || !H || !marketFree()) {marketRelease();return;}
  const [x,y]=H.gate;
  const home=!P.car && P.downT<=0 && (troIn() || dist2(P.x,P.y,x,y)<=MARKET.gate**2 && hasLOS(P.x,P.y,x,y));
  if (q.left>0) {
    q.left=Math.max(0,q.left-dt);
    if (q.left>0 && q.left<=MARKET.arrival && !S.courier && dist2(P.x,P.y,x,y)>MARKET.minSpawn**2 && worldTier(x,y)===0 && !solidAt(x,y) && !circAt(x,y,MARKET.clearance)) {
      S.courier=spawnPedFree(x,y);
      Object.assign(S.courier,{state:'wait',name:'Giao nước',look:vnDress('xeom'),a:Math.atan2(-H.ny,-H.nx)});
    }
    if (!q.left) {
      marketRelease();
      if (!home) {
        phAdd('Đại lý nước','Đã để thùng nước ở phòng trọ. Anh về lấy rồi mở Nhịp sống để xem nơi thu mua nhé.');
        save();
      }
      worldNews('Nước đã giao đến phòng trọ',x,y);
    }
  }
  if (!q.left && home) {
    q.carried=true; phAdd('Đại lý nước','Anh đã nhận hàng. Mang tới cơ sở, xuống xe và mở Sổ hàng để bán.'); save();
  }
}
worldOn('impact',e=>{
  const q=SO_HANG.order,H=TRO.H;
  if (!H || !q || q.left<=MARKET.arrival || q.delayed || (!e.ped && e.power<GAME_CONFIG.world.severe)) return;
  if (dist2(e.x,e.y,H.x,H.y)<MARKET.around**2) {
    q.delayed=true;q.left+=MARKET.disruption;
    worldNews('Đơn nước đến muộn vì tắc đường',H.x,H.y);
  }
});
// Cơ sở đã tiếp tế có người trông, ít bị chọn hơn. Không miễn trừ cơ sở nào.
function marketRaidTarget(open) {
  const weight=B=>SO_HANG.stock[BIZ.indexOf(B)]>0 ? MARKET.warn : 1;
  if (open.every(B=>weight(B)===1)) return pick(open);
  let n=Math.random()*open.reduce((a,B)=>a+weight(B),0);
  return open.find(B=>(n-=weight(B))<0) || open[0];
}
function marketScreen(L,confirm=0) {
  const S=SO_HANG,q=S.order, cost=marketCost(), H=TRO.H;
  L.replaceChildren();
  phRow(L,'←','Sổ hàng · '+fmtMoney(G.money),'Thu '+fmtMoney(S.earned)+' · Chi '+fmtMoney(S.spent)+' · Trở về',()=>phRender());
  if (q && !q.carried) {
    phRow(L,'📦',q.left?'Đang giao · '+fmtTime(q.left):'Đã giao tới phòng trọ',
      (q.delayed?'Có tắc đường · ':'')+'Chạm để tìm đường về nhận hàng',()=>worldPin(...H.gate));
  } else if (!q) {
    const ok=marketFree() && G.money>=cost;
    phRow(L,'🚚',confirm?'Xác nhận trả '+fmtMoney(cost):'Đặt một thùng nước · '+fmtMoney(cost),
      !ok?(!marketFree()?'Đang bận, quay lại sau':'Chưa đủ tiền'):confirm?'Giao tới phòng trọ · Chạm để thanh toán':'Nhận ở phòng trọ rồi tự giao cho cơ sở',
      !ok?null:()=>{if (confirm) marketOrder(confirm);marketScreen(L,confirm?0:cost);});
    if (confirm) phRow(L,'×','Hủy đặt hàng','Chưa trừ tiền',()=>marketScreen(L));
  }
  BIZ.forEach((B,i)=>{
    const o=marketOffer(B),here=q?.carried && marketFree() && bizNear()===B && !o.stop;
    const desc=o.stop || (marketPeak()?'Đông khách':'Đang thu mua')+' · '+fmtMoney(o.quote);
    phRow(L,'🏪',here?'Bán cho '+B.name+' · '+fmtMoney(o.quote):B.name+' · '+desc,
      'Còn '+Math.ceil(S.stock[i])+' lốc · '+(o.z?.name || 'Ngoại ô')+' · '+(here?'Chạm để bán':'Dẫn đường'),
      here?()=>{marketSell(B,o.quote);marketScreen(L);}:()=>worldPin(B.x,B.y));
  });
}
function marketReset() {
  marketRelease();
  Object.assign(SO_HANG,{order:null,stock:BIZ.map(()=>0),elapsed:0,spent:0,earned:0});
}
marketReset();
worldSystem('market',{
  tick:marketTick,reset:marketReset,
  book(L) {
    if (!TRO.H) return;
    const q=SO_HANG.order;
    phRow(L,'📦','Sổ hàng · Nước suối',!q?'Xem giá thu mua và đặt hàng':q.carried?'Đã nhận · Giao hàng':q.left?'Đang giao · '+fmtTime(q.left):'Về phòng trọ lấy hàng',()=>marketScreen(L));
  },
  save() {
    const {order,stock,elapsed,spent,earned}=SO_HANG;
    return {order:order && {...order},stock:stock.slice(),elapsed,spent,earned};
  },
  restore(d) {
    if (!d || typeof d!=='object') return;
    const limit=(n,cap)=>Number.isFinite(n)?clamp(n,0,cap):0;
    const S=SO_HANG,q=d.order;
    if (TRO.H && q && typeof q.carried==='boolean' && Number.isFinite(q.left))
      S.order={left:limit(q.left,MARKET.delivery+MARKET.wetDelay+MARKET.disruption),carried:q.carried,delayed:!!q.delayed};
    S.stock=BIZ.map((B,i)=>limit(d.stock?.[i],MARKET.packs*MARKET.carton));
    S.elapsed=limit(d.elapsed,MARKET.interval);
    S.spent=limit(d.spent,MARKET.maxTotal);S.earned=limit(d.earned,MARKET.maxTotal);
  }
});
