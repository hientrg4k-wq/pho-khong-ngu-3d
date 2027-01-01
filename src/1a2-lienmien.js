// Liên miền. Dùng cùng đường tâm cho nền 3D, va chạm, GPS và cả hai bản đồ.
// Lập trước lưới khoảng cách để hạ đèo, ghép nút sau 1i-elev để giữ số của các nút cũ.
const LM = { paths: [], grid: new Map(), edges: [], routes: [] };
if (ISLAND) {
  const C = GAME_CONFIG.links;
  for (const cp of C.lines) {
    const p = filletPath(cp, C.bend, C.step);
    // Các điểm gần nhau ở chỗ bắt đầu/kết thúc cung chỉ cần một nút.
    const path = [p[0]];
    for (const q of p.slice(1, -1)) {
      if (dist(...path.at(-1), ...q) > RW * 2 && dist(...q, ...p.at(-1)) > RW * 2) path.push(q);
    }
    path.push(p.at(-1)); LM.paths.push(path);
    for (let k = 1; k < path.length; k++) {
      const [x,y] = path[k-1], [u,v] = path[k], s = [x,y,u,v];
      for (let i = Math.floor((Math.min(x,u)-C.slope)/CELL); i <= Math.floor((Math.max(x,u)+C.slope)/CELL); i++)
        for (let j = Math.floor((Math.min(y,v)-C.slope)/CELL); j <= Math.floor((Math.max(y,v)+C.slope)/CELL); j++) {
          const key = i * 4096 + j;
          if (!LM.grid.has(key)) LM.grid.set(key, []);
          LM.grid.get(key).push(s);
        }
    }
  }
}
function lmDist(x, y) {
  const list = LM.grid.get(Math.floor(x / CELL) * 4096 + Math.floor(y / CELL));
  let d = Infinity;
  if (list) for (const s of list) d = Math.min(d, distToSeg(x,y,s[0],s[1],s[2],s[3]));
  return d;
}
function lmSlope(x, y) {
  const C = GAME_CONFIG.links;
  return sstep(C.valley, C.slope, lmDist(x,y));
}
function lmConnect() {
  const C = GAME_CONFIG.links;
  const ends = (a,b) => ({ a:a.id, b:b.id, h:a.y===b.y, x0:Math.min(a.x,b.x), x1:Math.max(a.x,b.x), y0:Math.min(a.y,b.y), y1:Math.max(a.y,b.y) });
  const at = (x,y,end) => {
    let n = end && nodes.find(q => dist2(x,y,q.x,q.y) < 1);
    if (n) { if (n.box === 0) n.box = undefined; return n; }
    n = {id:nodes.length,x,y,i:x/CELL,j:y/CELL,nb:[],off:0,lit:false,land:true,xg:true,lm:true,box:end ? undefined : 0};
    nodes.push(n);
    if (!end) return n;
    // Tách đoạn cũ thành hai cạnh để xe rẽ được tại ngã ba mới.
    for (const [group, pool] of [[NNODES,NEDGES],[SNODES,SEDGES]]) {
      const e = pool.find(e => e.h && e.y0 === y && x > e.x0 && x < e.x1);
      if (!e) continue;
      const a = nodes[e.a], b = nodes[e.b];
      n.nb.push(a.id,b.id);
      a.nb[a.nb.indexOf(b.id)] = n.id;
      b.nb[b.nb.indexOf(a.id)] = n.id;
      const e2 = {...e,...ends(n,b)};
      Object.assign(e, ends(a,n)); pool.push(e2); edges.push(e2);
      n[pool === NEDGES ? 'north' : 'south'] = true;
      group.push(n); break;
    }
    return n;
  };
  for (const path of LM.paths) {
    const line = path.map(([x,y],i) => at(x,y,i===0 || i===path.length-1));
    LM.routes.push(line);
    for (let i = 1; i < line.length; i++) {
      const a = line[i-1], b = line[i];
      a.nb.push(b.id); b.nb.push(a.id);
      const e = { ...ends(a,b), bridge:false, land:true, lm:true, w:RW };
      edges.push(e); LM.edges.push(e);
      const x = (a.x+b.x)/2, y = (a.y+b.y)/2;
      const pool = inNorth(x,y) ? NEDGES : inSouth(x,y) ? SEDGES : inMerge(x,y) ? MEDGES : LEDGES;
      pool.push(e);
      msegAdd({x0:a.x,y0:a.y,x1:b.x,y1:b.y,w:RW,e});
    }
  }
  // Giữ nguyên kết quả gieo hạt của từng vùng. Chỉ dọn cây đúng trên đường mới, cả trong lưới va chạm.
  const on = o => lmDist(o.x, o.y) < RW + C.shoulder;
  const remove = (list, test) => { for (let i=list.length-1; i>=0; i--) if (test(list[i])) list.splice(i,1); };
  for (const list of [trees,MTREES,palms,PINES,ISL_TREES,lamps]) remove(list,on);
  const blocked = new Set(circs.filter(o => (o.kind==='tree'||o.kind==='palm') && on(o)));
  remove(circs, o => blocked.has(o));
  for (const list of cgrid) remove(list, o => blocked.has(o));
  for (const line of LM.routes) {
    let next = C.lamp / 2, side = 1;
    for (let i=1; i<line.length; i++) {
      const a=line[i-1], b=line[i], L=dist(a.x,a.y,b.x,b.y);
      if (next < L) {
        const x = lerp(a.x,b.x,next/L) - side*(b.y-a.y)*(RW+10)/L, y = lerp(a.y,b.y,next/L) + side*(b.x-a.x)*(RW+10)/L;
        if (!solidAt(x,y) && !circAt(x,y,8) && mergeRoadDist(x,y)>0 && !line.some(q=>q.nb.length>=3 && dist(q.x,q.y,x,y)<RW*2)) {
          lamps.push({x,y}); lights.push({x,y,r:150}); side=-side;
        }
        next += C.lamp;
      }
      next -= L;
    }
  }
}
