// Все персонажи поворачиваются в восемь сторон, а удары идут туда, куда они смотрят.
// node web-prototype/tests/facing.cjs [msedge|chrome] [папка для снимков]
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs');
(async()=>{
  const browser=await chromium.launch({channel:process.argv[2]||'msedge'});
  try{
    const url=pathToFileURL(path.resolve(__dirname,'../index.html')).href,dir=process.argv[3],errors=[],log=[];
    if(dir)fs.mkdirSync(dir,{recursive:true});
    const open=async()=>{
      const p=await (await browser.newContext({viewport:{width:1280,height:720}})).newPage();
      p.setDefaultTimeout(40000);
      p.on('pageerror',e=>errors.push(e.message));
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
      await p.goto(url+'?nointro');await p.waitForFunction(()=>G.state==='title');
      await p.evaluate(()=>{
        Math.random=()=>.5; // без случайных критических ударов
        window.compass=[['',0,1,0],['downright',0,1,1],['down',0,0,1],['downright',1,-1,1],['',1,-1,0],['upright',1,-1,-1],['up',0,0,-1],['upright',0,1,-1]]
          .map(([side,flip,x,y])=>({side,flip:!!flip,x:x/Math.hypot(x,y),y:y/Math.hypot(x,y)}));
        window.arena=kind=>{
          MAPS[1]={player:[13,9],portal:[2,2],tiles:Array.from({length:19},(_,y)=>Array.from({length:28},(_,x)=>y<1||y===18||!x||x===27?17:0))};
          closePage();G.fade=G.fadeDir=0;G.stop=0;keys.clear();profile=fresh();profile.hero=kind;
          G.run={route:0,difficulty:1,vow:0,gear:0,end:5,rooms:{},kills:0,types:{},fragments:[],visited:[],cleared:[]};
          startGame(kind);G.waves=[[]];G.waveTimer=1e9;G.run.tide=1e9;
          const p=G.player;p.spawning=false;p.action=null;play(p,'idle');return p;
        };
        window.foe=(kind,x,y,o={})=>{
          const e=makeActor(kind,G.player.x+x,G.player.y+y,{...(MOBS[kind]?mobStats(kind,3):{team:'enemy'}),hp:60,...o});
          Object.assign(e,{cd:1e9,cd2:1e9,speed:0});play(e,variant(e,'idle'));G.enemies.push(e);return e;
        };
        window.look=(x,y)=>{mouse.sx=G.player.x+x*90-G.cam.x;mouse.sy=bodyY(G.player)+y*90-G.cam.y};
        window.step=n=>{for(let i=0;i<n;i++){G.player.chain=0;update(1/60)}};
        window.check=(v,msg)=>{if(!v)throw Error(msg)};
      });
      return p;
    };

    const sheets=async()=>{ // листы: те же кадры и интервалы, что у вида вбок, рисунок внутри картинки и не пустой
      const p=await open();
      log.push(await p.evaluate(()=>{
        let total=0;
        for(const [kind,def] of Object.entries(SPR))for(const name of Object.keys(def.animations)){
          if(!def.animations[name+'_down'])continue;
          for(const side of SIDES.filter(Boolean)){
            const a=def.animations[name],b=def.animations[name+'_'+side];
            check(b&&a.frames===b.frames&&a.frame_ms===b.frame_ms&&!!a.loop===!!b.loop,kind+' '+name+'_'+side+': другие кадры');
            if(a.release_offset)check(b.release_offset,kind+' '+name+'_'+side+': неизвестно, откуда летит шар');
            let biggest=0;
            for(let i=0;i<b.frames;i++){
              const r=frameRect(def,name+'_'+side,i);
              check(r.sx>=0&&r.sy>=0&&r.sx+r.sw<=r.img.width&&r.sy+r.sh<=r.img.height&&r.sw<=256&&r.sh<=256,kind+' '+name+'_'+side+' '+i+': кадр за листом');
              total++;biggest=Math.max(biggest,r.sw*r.sh);
            }
            check(biggest>600,kind+' '+name+'_'+side+': пустой кадр');
          }
        }
        const kinds=[...Object.keys(HEROES),...Object.keys(MOBS),'bell_ringer'];
        for(const k of kinds)for(const n of ['idle','hurt','death','spawn','fly']){
          const name=(HEROES[k]||MOBS[k])?.animations?.[n]||n;
          check(k==='bell_ringer'&&n==='hurt'||SIDES.every(s=>!s||SPR[k].animations[name+'_'+s]),k+': нет ракурсов '+name);
        }
        return 'ракурсы '+kinds.length+' персонажей на месте, кадров: '+total;
      }));
      await p.close();
    };

    const heroes=async()=>{ // герои смотрят на прицел, удар ранит впереди и не ранит за спиной
      const p=await open();
      log.push(...await p.evaluate(()=>{
        const out=[];
        for(const kind of Object.keys(HEROES)){
          for(const q of compass){
            const p=arena(kind);look(q.x,q.y);step(2);
            check((p.side||'')===q.side&&mirrored(p)===(q.x?q.flip:false),kind+' не повернулся к '+[q.x,q.y].map(v=>v.toFixed(1)));
            const [fx,fy]=facing(p);check(Math.hypot(fx-q.x,fy-q.y)<.01,kind+': взгляд '+[fx,fy]);
            for(const slot of ['primary','secondary','special']){
              if(kind==='alchemist'&&slot==='special')continue; // лечебный туман
              const p=arena(kind),round=['nova','orbit','whirl'].includes({pixie:'nova',moon:'orbit',crown_knight:'whirl'}[kind])&&slot==='special';
              const near=kind==='moon'&&slot==='secondary'?70:kind==='swamp_spirit'&&slot!=='primary'?64:48;
              const front=foe('night_hook',q.x*near,q.y*near),back=foe('night_hook',-q.x*62,-q.y*62);
              look(q.x*near/90,q.y*near/90);step(1);p.action=null;p.cds[slot]=0;
              // Враги не разлетаются от ударов: проверяем направление, а не отбрасывание
              const a=[front.x,front.y,back.x,back.y],hold=n=>{for(let i=0;i<n;i++){step(1);[front.x,front.y,back.x,back.y]=a}};
              SKILLS[kind][slot](p);hold(80);
              check(front.hp<60,kind+' '+slot+': удар не достал врага в стороне '+[q.x,q.y].map(v=>v.toFixed(1)));
              if(!round)check(back.hp===60,kind+' '+slot+': ранит за спиной, сторона '+[q.x,q.y].map(v=>v.toFixed(1)));
            }
          }
          out.push(HEROES[kind].title+': приёмы бьют во все восемь сторон');
        }
        // Дальность одинакова по кругу
        for(const [kind,slot,far] of [['fire_reaper','special',120],['swamp_spirit','special',110],['crown_knight','primary',62]]){
          for(const q of compass){
            const p=arena(kind),e=foe('night_hook',q.x*far,q.y*far);look(q.x,q.y);step(1);p.action=null;SKILLS[kind][slot](p);step(100);
            check(e.hp<60,kind+' '+slot+': '+far+' пикселей не хватило в стороне '+[q.x,q.y].map(v=>v.toFixed(1)));
          }
        }
        out.push('волна, бросок меча и рубка достают одинаково далеко вверх, вниз и вбок');
        return out;
      }));
      await p.close();
    };

    const foes=async()=>{ // враги поворачиваются к игроку и попадают по нему с любой стороны
      const p=await open();
      log.push(...await p.evaluate(()=>{
        const out=[];
        const near={night_hook:44,scarlet_bell:42,grave_moth:110,root_maw:48,swamp_spirit:48,fire_reaper:46};
        for(const [kind,d] of [...Object.entries(near),['bell_ringer',50],['fire_reaper',72]]){
          const boss=kind==='bell_ringer'||d===72;
          for(const q of compass){
            const p=arena('pixie'),e=foe(kind,-q.x*d,-q.y*d,{boss,scale:d===72?1.65:1}),hp=p.hp;
            look(1,0);step(3);
            check((e.side||'')===q.side&&(!q.x||e.flip===q.flip),kind+' не смотрит на игрока, сторона '+[q.x,q.y].map(v=>v.toFixed(1))+' → '+e.side);
            e.cd=0;e.cd2=kind==='grave_moth'?0:1e9;
            const a=[p.x,p.y];for(let i=0;i<150&&p.hp===hp;i++){step(1);[p.x,p.y]=a;if(e.action)e.cd=1e9}
            check(p.hp<hp,kind+' не достал игрока, сторона '+[q.x,q.y].map(v=>v.toFixed(1)));
          }
          out.push((MOBS[kind]?.title||{bell_ringer:'Звонарь',swamp_spirit:'Болотный дух'}[kind]||(boss?'Ирден':'Огненный жнец'))+' видит и бьёт во все стороны');
        }
        // Выпад духа и волна Ирдена с дальней дистанции
        for(const q of compass){
          let p=arena('pixie'),e=foe('swamp_spirit',-q.x*95,-q.y*95);const x=e.x,y=e.y;look(1,0);step(3);e.cd=0;step(2);
          check(e.action?.name==='thrust','дух не решился на выпад');step(60);
          check((e.x-x)*q.x+(e.y-y)*q.y>25&&p.hp<p.maxHp,'выпад духа мимо, сторона '+[q.x,q.y].map(v=>v.toFixed(1)));
          p=arena('pixie');e=foe('fire_reaper',-q.x*150,-q.y*150,{boss:true,scale:1.65});step(3);e.cd=e.cd2=0;step(2);
          check(e.action?.name==='flame_wave','Ирден не пустил волну');step(110);
          check(p.hp<p.maxHp,'волна Ирдена мимо, сторона '+[q.x,q.y].map(v=>v.toFixed(1)));
        }
        out.push('выпад духа и огненная волна Ирдена летят к игроку с любой стороны');
        return out;
      }));
      await p.close();
    };

    const hallWalk=async()=>{ // зал: клавиши поворачивают каждого героя, жители оборачиваются
      const p=await open();
      log.push(await p.evaluate(()=>{
        profile=fresh();profile.wins=1;closePage();enterHall();G.fade=G.fadeDir=0;
        const codes=q=>[q.x>.1?'KeyD':q.x<-.1?'KeyA':'',q.y>.1?'KeyS':q.y<-.1?'KeyW':''].filter(Boolean);
        for(const kind of HERO_KINDS)for(const q of compass){
          hall.p=inhabitant(kind,430,250);hall.residents=[];
          keys.clear();for(const k of codes(q))keys.add(k);
          for(let i=0;i<6;i++)update(1/60);
          check((hall.p.side||'')===q.side&&(!q.x||hall.p.flip===q.flip),'зал: '+kind+' '+q.side);
        }
        keys.clear();
        for(const kind of HERO_KINDS)for(const q of compass){
          const npc=resident(kind);hall.p=inhabitant(kind==='pixie'?'moon':'pixie',npc.x+q.x*28,npc.y+q.y*28);hall.residents=[npc];
          update(1/60);update(1/60);
          const d=Math.atan2(hall.p.y-npc.y,hall.p.x-npc.x),[x,y]=facing(npc);
          check(hallTarget()!==npc||x*Math.cos(d)+y*Math.sin(d)>.8,'житель '+kind+' не обернулся');
        }
        return 'зал: каждый герой ходит в восемь сторон, жители оборачиваются к гостю';
      }));
      await p.close();
    };

    const album=async()=>{ // снимки: каждый персонаж восемь раз по кругу, все смотрят наружу
      if(!dir)return;
      const p=await open();
      const list=await p.evaluate(()=>[...Object.keys(HEROES),...Object.keys(MOBS),'bell_ringer','irden'].filter(k=>k!=='alchemist'));
      const act={pixie:['spark',2],moon:['cut',8],crown_knight:['slash',null],swamp_spirit:['slash',4],fire_reaper:['scythe',4],irden:['blue_flame_wave',7],
        night_hook:['strike',null],scarlet_bell:['ring',null],grave_moth:['dive',null],root_maw:['bite',null],bell_ringer:['swing',8]};
      for(const kind of list)for(const mode of ['stand','strike']){
        await p.evaluate(([kind,mode,act])=>{
          const p=arena('pixie'),boss=kind==='irden'||kind==='bell_ringer',k=kind==='irden'?'fire_reaper':kind;
          G.enemies=compass.map(q=>{
            const e=foe(k,q.x*(boss?205:150),q.y*105,{boss:false,blue:kind==='irden',scale:kind==='irden'?1.65:1});
            turnTo(e,q.x,q.y);
            if(mode==='strike'){play(e,act[0]);const i=animInfo(e),f=act[1]??[i.events?.hit,i.events?.ring,i.events?.on].flat().find(v=>v!==undefined);e.anim.t=(f+.2)*i.frame_ms}
            return e;
          });
          G.messageT=0;p.x=-900;window.update=()=>{};render(); // цикл заморожен, копии сами не поворачиваются
        },[kind,mode,act[kind]]);
        await p.waitForTimeout(60);await p.screenshot({path:path.join(dir,kind+'-'+mode+'.png')});
      }
      await p.close();
    };
    await Promise.all([sheets(),heroes(),foes(),hallWalk(),album()]);
    assert.deepEqual(errors,[]);
    console.log(log.map(s=>'✓ '+s).join('\n'));
    console.log('PASS · восемь сторон у всех');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
