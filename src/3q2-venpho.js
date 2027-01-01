// Phố thưa dần ra ruộng. Khung đường nối định hướng mặt tiền, không thay tọa độ
// nhà, dân hay cửa hàng ở phố cũ. Mỗi cụm có lối đi giữa các nhà.
const VENPHO = { ready: false, homes: [], fields: [], garden: new Map() };

function vpGarden(x, y) {
  const a = VENPHO.garden.get(msgKey(Math.floor(x / CELL), Math.floor(y / CELL)));
  return !!a && a.some(b => inRect(b, x, y, 4));
}

function vpPrepare() {
  if (!ISLAND || VENPHO.ready) return;
  VENPHO.ready = true;
  const V = VENPHO, C = GAME_CONFIG.outskirts, rand = mulberry32(C.seed);
  const reserve = [...CAP_LOTS, ...LANDMARKS, ...PADDIES, KM.L];
  const points = [...CONTACTS, ...NV.stands, ...GANG_HQ, ...SHOPS, ...spots, ...BIZ, ...pickups];
  const poles = lamps.filter(p => inMerge(p.x, p.y));
  const overlap = (a, b, gap) => a.x1 + gap > b.x0 && a.x0 - gap < b.x1 && a.y1 + gap > b.y0 && a.y0 - gap < b.y1;
  const clear = b => {
    const x = (b.x0+b.x1)/2, y = (b.y0+b.y1)/2, r = Math.hypot(b.x1-b.x0, b.y1-b.y0)/2;
    if (b.y0 < MRIV.y1 + C.verge && b.y1 > MRIV.y0 - C.verge) return false;
    for (const u of [b.x0 - C.gap, b.x1 + C.gap]) for (const v of [b.y0 - C.gap, b.y1 + C.gap])
      if (!inMerge(u,v) || kmIn(u,v) || lhClear(u,v) || trClear(u,v)) return false;
    if (Math.abs(trD(x,y)) < r + C.verge || TR.ST.some(st => dist(x,y,st.x,st.y) < st.len / 2 + r)) return false;
    if (reserve.some(q => overlap(b,q,C.gap)) || points.some(p => inRect(b,p.x,p.y,C.verge*2))) return false;
    if (poles.some(p => inRect(b,p.x,p.y,6)) || querySolids(x,y,r+C.gap).some(o => overlap(b,o,C.gap))) return false;
    if (queryCircs(x,y,r+C.gap).some(o => inRect(b,o.x,o.y,o.r+7))) return false;
    // Lưới MSG chỉ phủ phần mặt đường. Thử toàn bộ thửa đất,
    // kể cả ở mép ô lưới và sát nhánh rẽ chéo.
    for (const s of MSEGS) {
      const m = s.w + r + 4;
      if (x < Math.min(s.x0,s.x1)-m || x > Math.max(s.x0,s.x1)+m || y < Math.min(s.y0,s.y1)-m || y > Math.max(s.y0,s.y1)+m) continue;
      if (distToSeg(x,y,s.x0,s.y0,s.x1,s.y1) < m) return false;
    }
    return true;
  };
  const saveLot = b => {
    reserve.push(b);
    for (let i=Math.floor((b.x0-4)/CELL); i<=Math.floor((b.x1+4)/CELL); i++)
      for (let j=Math.floor((b.y0-4)/CELL); j<=Math.floor((b.y1+4)/CELL); j++) {
        const key=msgKey(i,j);
        if (!V.garden.has(key)) V.garden.set(key, []);
        V.garden.get(key).push(b);
      }
  };
  // Các cụm nhà bám theo bốn trục, thửa ruộng nằm xa hơn về phía ngoài.
  const F = MFRAME;
  const bands = [
    ['north',true,F.n,0,F.x1,-1], ['south',true,F.s,0,F.x1,1],
    ['east',false,F.e,0,SPAN,1], ['west',false,F.w,0,SPAN,-1]
  ];
  for (const field of [false,true]) {
    const list = field ? V.fields : V.homes, limit = field ? C.fields : C.homes;
    for (let t=0; t<limit*5 && list.length<limit; t++) {
      const [zone,h,row,lo,hi,out] = bands[t%bands.length], side = field && h ? out : rand()<0.5 ? 1 : -1;
      const exterior = side === out, spread = field ? 130 : 82;
      const centre = lo + (hi-lo) * rand(), offset = RW + C.verge + (field ? 76 + rand()*130 : 52 + rand()*29);
      const count = field ? 2 : exterior ? 3 : 4;
      for (let j=0; j<count && list.length<limit; j++) {
        const u=centre+(j-(count-1)*0.5)*spread, v=row+side*(offset+rand()*8);
        const x=h?u:v, y=h?v:u;
        const width=field?40+rand()*15:21+rand()*8, depth=field?30+rand()*8:32+rand()*9;
        const hx=h?width:depth, hy=h?depth:width, front = h ? (side > 0 ? 3 : 2) : (side > 0 ? 1 : 0);
        const b={zone,x,y,hx,hy,x0:x-hx,x1:x+hx,y0:y-hy,y1:y+hy};
        const lot={...b};
        if (!field) {
          if (h) { if (side>0) lot.y0-=C.verge; else lot.y1+=C.verge; }
          else { if (side>0) lot.x0-=C.verge; else lot.x1+=C.verge; }
        }
        if (!clear(lot)) continue;
        saveLot(lot);
        if (field) {
          b.k = ['young','green','ripe','vegetables','flood'][Math.floor(rand()*5)];
        } else {
          Object.assign(b,{lot,front,c:1,s:0,a:0,col:Math.floor(rand()*12),street:true,
            h:exterior?32+rand()*16:50+rand()*35,roof:exterior||rand()<0.5?1:2});
          addSolid(b.x0,b.y0,b.x1,b.y1);
        }
        list.push(b);
      }
    }
  }
}

function vpBuild() {
  buildPaddies(VENPHO.fields);
  for (const b of VENPHO.homes) {
    townHouse(b);
    const g=chunkAt(b.x,b.y).g.ground, q=b.lot;
    const col=rgb01(b.roof===1?'#af8262':'#a89e89');
    g.flat(q.x0,q.y0,q.x1,q.y1,0.15,mat(col,2));
  }
}

function vpPaint(m) {
  m.save();
  for (const f of VENPHO.fields) {
    m.fillStyle=PADDY_COL[f.k];
    m.fillRect(f.x0,f.y0,2*f.hx,2*f.hy);
  }
  for (const b of VENPHO.homes) {
    const q=b.lot;
    m.fillStyle='#968467'; m.fillRect(q.x0,q.y0,q.x1-q.x0,q.y1-q.y0);
    m.fillStyle=b.roof===1?'#a85f48':'#757f86';
    m.fillRect(b.x0,b.y0,2*b.hx,2*b.hy);
  }
  m.restore();
}
