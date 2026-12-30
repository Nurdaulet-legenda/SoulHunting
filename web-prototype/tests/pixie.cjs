// node web-prototype/tests/pixie.cjs [msedge|chrome] [папка для снимков]
// Pixie: размер кадров, приёмы, роли монстров, перенос старых сохранений, походы автопилота.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({channel:process.argv[2]||'msedge'});
  try{
    const url=pathToFileURL(path.resolve(__dirname,'../index.html')).href,dir=process.argv[3],errors=[];
    const open=async()=>{
      const p=await (await browser.newContext({viewport:{width:1152,height:648}})).newPage();
      p.setDefaultTimeout(12000);
      p.on('pageerror',e=>errors.push(e.message));
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
      await p.goto(url+'?nointro');await p.waitForFunction(()=>G.state==='title');
      return p;
    };
    // Арена без волн: враг стоит в нужном месте и не двигается
    const helpers=()=>{
      window.run=(kind='pixie',difficulty=1)=>{
        closePage();G.fade=G.fadeDir=0;G.stop=0;keys.clear();profile=fresh();profile.hero=kind;
        G.run={route:0,difficulty,vow:0,gear:0,end:5,rooms:{},kills:0,types:{},fragments:[],visited:[],cleared:[]};
        startGame(kind);
      };
      window.arena=(...foes)=>{
        const tiles=Array.from({length:16},(_,y)=>Array.from({length:24},(_,x)=>y<2||y===15||!x||x===23?17:0));
        MAPS[1]={player:[8,8],portal:[12,3],tiles};
        run();G.waves=[[]];G.waveTimer=1e9;G.player.spawning=false;G.player.action=null;
        const p=G.player;
        G.enemies=foes.map(([dx,dy=0])=>Object.assign(makeActor('swamp_spirit',p.x+dx,p.y+dy,{team:'enemy',hp:40}),{cd:1e9,speed:0}));
        for(const e of G.enemies)play(e,'idle');
        p.aim={x:p.x+100,y:p.y};mouse.sx=p.x+100-G.cam.x;mouse.sy=bodyY(p)-G.cam.y;p.flip=false;
        return G.enemies;
      };
      window.step=(n,each)=>{for(let i=0;i<n;i++){update(1/60);each?.(i)}};
    };
    const p=await open();
    if(dir)await p.screenshot({path:path.join(dir,'pixie-title.png')});
    await p.evaluate(helpers);
    const log=await p.evaluate(()=>{
      const out=[],check=(x,msg)=>{if(!x)throw Error(msg);out.push(msg)};
      check(Object.values(SPR).every(d=>d.frame_size.join()==='128,128'),'у всех духов кадр 128×128');
      check(HERO_KINDS.join()==='pixie,moon,alchemist,crown_knight','герои: Pixie, Лунный странник, Мирон Медник и Ратмир');
      const kinds=new Set(Array.from({length:5},(_,i)=>encounter(i+1)).flat(2).map(m=>m.kind));
      check(kinds.has('swamp_spirit')&&kinds.has('fire_reaper')&&!HERO_KINDS.some(k=>kinds.has(k)),'Болотный дух и Жнец среди монстров');
      const lost=e=>Math.round((40-e.hp)*10)/10;
      Math.random=()=>.5; // без случайных критических ударов
      let [e]=arena([150]);
      SKILLS.pixie.primary(G.player);step(4);check(!G.projectiles.length&&!lost(e),'искра не вылетает раньше замаха');
      step(8);check(G.projectiles.length===1&&G.projectiles[0].star,'вылетает одна звезда');
      step(45);check(lost(e)===1.6&&!G.projectiles.length,'искра ранит на 1,6 и гаснет');
      [e]=arena([330]);SKILLS.pixie.primary(G.player);step(90);check(!lost(e),'у искры есть предел дальности');
      [e]=arena([60]);const x=G.player.x;
      SKILLS.pixie.secondary(G.player);step(40);
      check(lost(e)===3&&G.player.x-x>70,'комета проносит сквозь врага и ранит один раз');
      arena();G.player.x=700;SKILLS.pixie.secondary(G.player);step(40);
      check(!hitsWall(G.player.x,G.player.y+FOOT,8),'комета останавливается у стены');
      let near,far;[near,far]=arena([-45],[90]);const hp=G.player.hp;
      SKILLS.pixie.special(G.player);let safe=true;
      step(60,()=>{const f=frameOf(G.player);if(G.player.anim.name==='nova'&&f>=4&&f<=10){hurt(G.player,1,0,0);if(G.player.hp<hp)safe=false}});
      check(lost(near)===4&&!lost(far),'вспышка ранит рядом и не достаёт дальних');
      check(safe,'внутри вспышки удары проходят мимо');
      arena([150]);SKILLS.pixie.super(G.player);step(45);
      check(G.player.shine>5,'сияние включается');
      SKILLS.pixie.primary(G.player);step(10);check(G.projectiles.length===3,'в сиянии три искры');
      step(400);check(!(G.player.shine>0),'сияние проходит');
      arena();hurt(G.player,2,0,0);check(G.player.anim.name==='hurt','есть кадры получения урона');
      return out;
    });
    if(dir){
      const snap=async(name,code)=>{
        await p.evaluate(code);
        await p.evaluate(()=>{G.messageT=0;snapCamera();G.stop=1e9});
        await p.waitForTimeout(80);await p.screenshot({path:path.join(dir,name+'.png')});
      };
      await snap('pixie-spark',"arena([110],[150,40]);SKILLS.pixie.super(G.player);step(40);SKILLS.pixie.primary(G.player);step(14)");
      await snap('pixie-comet',"arena([60]);SKILLS.pixie.secondary(G.player);step(12)");
      await snap('pixie-nova',"arena([-45],[50,20]);SKILLS.pixie.special(G.player);step(23)");
      await snap('pixie-hurt',"arena([60]);hurt(G.player,2,0,0);step(2)");
    }
    // Старые сохранения: герой-монстр заменяется, лучшее переходит к Pixie, остальное возвращается душами
    const old=await p.evaluate(()=>[
      {hero:'swamp_spirit',bank:5,wins:1,runs:3,ranks:{swamp_spirit:2,fire_reaper:1,moon:1},blades:{fire_reaper:2},hearth:1,checkpoint:true},
      {hero:'moon',bank:0,wins:1,runs:1,ranks:{moon:3},hearth:0,checkpoint:false}
    ].map(o=>{localStorage.setItem('t',JSON.stringify(o));const once=withPixie(o),text=JSON.stringify(once);
      if(JSON.stringify(withPixie(once))!==text)throw Error('повторный перенос меняет данные');return JSON.parse(text)}));
    assert.deepEqual(old[0],{hero:'pixie',bank:9,wins:1,runs:3,ranks:{moon:1,pixie:2},blades:{pixie:2},hearth:1,checkpoint:true});
    assert.deepEqual(old[1].ranks,{moon:3});
    await p.evaluate(()=>localStorage.setItem(SAVE_KEY,JSON.stringify({version:1,options,profile:{hero:'fire_reaper',bank:7,wins:0,runs:1,ranks:{fire_reaper:1},hearth:0,checkpoint:false}})));
    await p.reload();await p.waitForFunction(()=>G.state==='title');
    assert.deepEqual(await p.evaluate(()=>[profile.hero,profile.ranks,profile.bank,saveWarning]),['pixie',{pixie:1},7,'']);
    log.push('старые сохранения читаются, прогресс не теряется');
    // Полные походы автопилота, по вкладке на сочетание
    const table=await Promise.all([['pixie',0],['pixie',1],['pixie',2],['moon',1]].map(async([kind,difficulty])=>{
      const q=await open();await q.evaluate(helpers);
      return q.evaluate(([kind,difficulty])=>{
        for(const k in MAPS)delete MAPS[k]; // случайные раскладки
        render=()=>{};
        let wins=0,stuck=0,rooms=0;const N=10;
        for(let g=0;g<N;g++){
          run(kind,difficulty);G.demo=true;
          for(let n=1;n<=5;n++){
            let f=0;
            for(;f<7200&&!G.portal.active&&G.state==='play';f++){
              if(page)page.rows[0][1]();
              if(G.player.hp<G.player.maxHp-3&&G.player.energy>=3)heal();
              update(1/60);
            }
            if(G.state!=='play')break;
            if(!G.portal.active){stuck++;break}
            rooms++;closePage();
            if(n===5)wins++;else startRoom(n+1);
          }
        }
        return `${kind}, сложность ${difficulty}: побед ${wins} из ${N}, комнат ${rooms} из ${N*5}, застрял ${stuck}`;
      },[kind,difficulty]);
    }));
    assert.deepEqual(errors,[]);
    console.log(log.map(s=>'✓ '+s).join('\n'));console.log(table.join('\n'));
    console.log('PASS · Pixie, проверок: '+log.length);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
