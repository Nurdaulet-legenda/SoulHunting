// Мирон поворачивается в восемь сторон: ракурс, отражение, струя по прицелу, зал.
// node web-prototype/tests/turn.cjs [msedge|chrome] [папка для снимков]
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({channel:process.argv[2]||'msedge'});
  try{
    const url=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
    const p=await browser.newPage({viewport:{width:1280,height:720}});
    const dir=process.argv[3],errors=[];
    const shot=async name=>{if(dir)await p.screenshot({path:path.join(dir,name+'.png')})};
    p.setDefaultTimeout(12000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await p.goto(url+'?hero=alchemist&room=1');
    await p.waitForFunction(()=>G.state==='play'&&!G.fadeDir&&alive(G.player));
    const checks=await p.evaluate(()=>{
      const out=[],check=(v,msg)=>{if(!v)throw Error(msg);out.push(msg)};
      const step=n=>{for(let i=0;i<n;i++)update(1/60)};
      window.arena=()=>{
        MAPS[1]={player:[13,8],portal:[2,2],tiles:Array.from({length:17},(_,y)=>Array.from({length:28},(_,x)=>y<1||y===16||!x||x===27?17:0))};
        clearInput();G.stop=0;startGame('alchemist');
        const p=G.player;p.action=null;p.spawning=false;play(p,'idle');
        G.enemies=[];G.messageT=0;G.waveTimer=999;return p;
      };
      const aimAt=(dx,dy)=>{mouse.sx=G.player.x+dx-G.cam.x;mouse.sy=bodyY(G.player)+dy-G.cam.y};
      window.compass=[['',0,1,0],['downright',0,1,1],['down',0,0,1],['downright',1,-1,1],['',1,-1,0],['upright',1,-1,-1],['up',0,0,-1],['upright',0,1,-1]];
      let p=arena();
      for(const [side,flip,x,y] of compass){
        p=arena();aimAt(x*90,y*90);step(2);
        check((p.side||'')===side&&mirrored(p)===(side==='up'||side==='down'?false:!!flip),'поворот '+[x,y]);
        const k=x&&y?60:85;
        G.enemies=[k,-k].map(d=>Object.assign(makeActor('swamp_spirit',p.x+x*d,p.y+y*d+4,{team:'enemy',hp:40}),{cd:999,speed:0}));
        for(const e of G.enemies)play(e,'idle');
        SKILLS.alchemist.secondary(p);step(90);
        check(G.enemies.map(e=>e.hp).join()==='36,40','струя бьёт только в сторону '+[x,y]);
      }
      for(const side of SIDES)for(const name of ['idle','run','inspect','throw','spray','hurt']){
        const a=p.def.animations[name],key=sideAnim({def:p.def,side},name),b=p.def.animations[key];
        if(side&&key===name||a.frames!==b.frames||a.frame_ms!==b.frame_ms)throw Error('ракурс '+name+' '+side);
        const r=frameRect(p.def,key,b.frames-1);
        if(r.sx+128>r.img.width||r.sy+128>r.img.height)throw Error('кадр за листом: '+key);
      }
      check(true,'шесть движений в пяти ракурсах с теми же интервалами');
      p=arena();const seen=new Set();
      for(let i=0;i<40;i++){const a=Math.PI/8+(i%2?.04:-.04);aimAt(120*Math.cos(a),120*Math.sin(a));step(1);seen.add(p.side)}
      check(seen.size===1,'на границе сторон герой не дрожит');
      return out;
    });
    if(dir)for(const name of ['idle','run','throw','spray','inspect','hurt']){
      await p.evaluate(name=>{
        // Восемь копий героя по кругу, каждая смотрит наружу
        const p=arena();
        G.enemies=compass.map(([,,x,y])=>{
          const a=makeActor('alchemist',p.x+x*(x&&y?105:120),p.y+y*95-20,{team:'player',hp:9});
          turnTo(a,x,y);play(a,name);a.anim.t=(name==='throw'?6:8)*animInfo(a).frame_ms;a.sprayAngle=Math.atan2(y,x);return a;
        });
        p.x=-900;window.update=()=>{};render(); // цикл заморожен, копии сами не двигаются
      },name);
      await shot('turn-'+name);
    }
    // Зал: настоящие клавиши
    await p.goto(url+'?nointro');await p.waitForFunction(()=>G.state==='title'&&!G.fadeDir);
    await p.evaluate(()=>{profile=null});
    await p.reload();await p.waitForFunction(()=>G.state==='title'&&!G.fadeDir);
    await p.keyboard.press('Enter');await p.waitForFunction(()=>G.state==='hall'&&!G.fadeDir);
    await p.evaluate(()=>{hall.p=inhabitant('alchemist',430,240);hall.residents=[]});
    for(const [keys,side] of [[['ArrowUp'],'up'],[['ArrowRight','ArrowUp'],'upright'],[['ArrowDown'],'down'],[['ArrowLeft','ArrowDown'],'downright'],[['ArrowRight'],'']]){
      for(const k of keys)await p.keyboard.down(k);
      await p.waitForFunction(s=>(hall.p.side||'')===s&&hall.p.anim.name==='run',side);
      await shot('hall-'+(side||'side'));
      for(const k of keys)await p.keyboard.up(k);
    }
    assert.deepEqual(errors,[]);
    console.log(checks.map(s=>'✓ '+s).join('\n')+'\n✓ зал: бег в пять ракурсов');
    console.log('PASS · повороты Мирона');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
