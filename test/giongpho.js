// node test/giongpho.js — tiếng đường phố, lời đáp theo vai và thời lượng thật của bản thu.
const { openGame } = require('./lib');
const assert = require('node:assert/strict');
(async () => {
  const { page, browser, errors } = await openGame({ simulationOnly: true });
  try {
    await page.waitForFunction(() => typeof VOX_PHO !== 'undefined');
    const result = await page.evaluate(async () => {
      if (!AU.ctx) audioInit();
      AU.on = true; voxSetLevel('to');
      const keys = Object.keys(VOX_PHO), bad = [];
      for (const key of keys) {
        const data = voxClip(key), b = await voxBuf(key);
        if (!b || Math.abs(b.duration - data[0]) > 0.07 ||
            !b.getChannelData(0).some(x => Math.abs(x) > 0.05)) bad.push(key);
      }
      const mk = (vk, dx) => ({ x: cam.x+dx, y: cam.y, vk, state:'walk', role:'ped', look:{},
        act:null, idleT:0, holdT:0, emoT:0, panicT:0, pers:'calm', say:'', sayT:0, sayCD:0 });
      for (const k of 'MNFD') for (const j of 'MNFD') {
        for (const [lines,other] of [[PED_CHAT,PED_CHAT_OLD],[CL_BARGAIN,CL_BARGAIN_OLD]]) {
          const pair = pedPair(mk(k,5),mk(j,10),lines,other);
          if (!lines.includes(pair) || !VOX_PHO[k+'|'+pair[0]] || !VOX_PHO[j+'|'+pair[1]]) bad.push([k,j,pair]);
        }
      }
      for (const [k,line] of [['M','Cho em một ly cà phê sữa đá.'], ['D','Cho em một ly cà phê sữa đá.'],
        ['F','Cà phê của anh đây!'], ['F','Cà phê của em đây!']]) {
        voxHush();
        const p=mk(k,3); p.x=P.x; p.y=P.y;
        if (!(benLine(p,line)>0) || VOX.live[0]?.key!==k+'|'+p.say) bad.push([k,line]);
      }
      const real=Math.random, a=mk('N',5), b=mk('F',22);
      peds.length=0; peds.push(a,b); G.rain=0;
      let now=100;
      Object.defineProperty(AU.ctx,'currentTime',{get:()=>now,configurable:true});
      const exchange = () => {
        voxHush(); Object.assign(a,mk('N',5)); Object.assign(b,mk('F',22));
        a.exchange=b.exchange=null;
        Math.random=()=>0.45;
        try { pedMind(a,1/60); } finally { Math.random=real; }
      };
      exchange();
      const first=VOX.live[0], wait=b.later.t;
      if (!first || a.holdT < wait + voxClip(b.vk+'|'+b.later.key)[0]/voxRate(b) || wait <= voxClip(first.key)[0]/a.vRate) bad.push('đáp sớm');
      now+=wait; G.t+=wait; pedMind(b,wait);
      if (!PED_CHAT.some(([q,r])=>q===a.say && r===b.say) ||
          !VOX.live.some(q=>q.key==='F|'+b.say)) bad.push([a.say,b.say]);
      voxSetLevel('tat'); exchange(); voxSetLevel('to');
      pedMind(b,b.later.t);
      if (!b.say || VOX.live.length) bad.push('nghe câu trả lời dù câu hỏi bị tắt');
      exchange(); a.exchange.stopped=true; pedMind(b,b.later.t);
      if (b.later || b.say) bad.push('đã ngừng nói mà vẫn trả lời');
      return { clips:keys.length, lines:new Set(keys.map(k=>k.slice(2))).size, bad };
    });
    assert.deepEqual(result.bad,[]);
    assert.deepEqual(errors,[]);
    console.log('PASS giọng phố',result);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
