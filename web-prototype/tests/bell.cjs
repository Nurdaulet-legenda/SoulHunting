// node web-prototype/tests/bell.cjs [msedge|chrome] [папка для снимков]
// Звонарь: кадры удара, честность кольца, укрытия, вторая фаза, обход колонн, награда.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({channel:process.argv[2]||'msedge'});
  try{
    const p=await browser.newPage({viewport:{width:1152,height:648}});
    p.setDefaultTimeout(12000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href+'?nointro');
    await p.waitForFunction(()=>G.state==='title');
    const log=await p.evaluate(()=>{
      const out=[];
      const check=(x,msg)=>{if(!x)throw Error(msg);out.push(msg)};
      // Ровная комната 24×16 и колонна 2×2 правее центра.
      const tiles=Array.from({length:16},(_,y)=>Array.from({length:24},(_,x)=>
        y<2||y===15||!x||x===23||(x>=15&&x<=16&&y>=7&&y<=8)?17:0));
      MAPS[3]={player:[4,8],portal:[12,3],tiles};
      const run=(route=0)=>{
        closePage();G.fade=G.fadeDir=0;profile=fresh();
        G.run={route,difficulty:1,vow:0,gear:0,end:route?3:5,rooms:{},kills:0,types:{},fragments:[],visited:[],cleared:[]};
        startGame('pixie');startRoom(3);
        G.player.spawning=false;G.player.action=null;
      };
      const step=(n,each)=>{for(let i=0;i<n;i++){each?.(i);update(1/60)}};
      const stand=(a,x,y)=>{a.x=x;a.y=y-FOOT};
      window.arena=(dx,dy=0,enraged=false)=>{
        run();G.waves=[];
        const e=makeActor('bell_ringer',0,0,{team:'enemy',hp:30,speed:62,boss:true,body:22});
        stand(e,400,240);G.enemies=[e];
        e.enraged=enraged;e.cd=e.cd2=99;G.run.tide=99;
        stand(G.player,400+dx,240+dy);
        play(e,variant(e,'idle'));
        return e;
      };
      const ring=e=>{toll(e);e.cd=e.cd2=99};
      const dash=key=>{keys.add(key);pressedAt.ShiftLeft=clock()};

      let e=arena(-100),hp=G.player.hp,early=true,hits=0,last=hp;
      ring(e);
      step(130,()=>{
        if(frameOf(e)<8&&!G.run.rings.length&&tolling(e)&&G.player.hp<hp)early=false;
        if(G.player.hp<last){hits++;last=G.player.hp}
      });
      check(early,'замах не наносит урон');
      check(hits===1&&hp-G.player.hp===2,'кольцо бьёт один раз на 2');
      check(!G.run.rings.length,'кольцо исчезает на границе');

      e=arena(-(TOLL_REACH+6));hp=G.player.hp;e.speed=0;ring(e);step(130);
      check(G.player.hp===hp,'за контуром безопасно');

      // Кольцо подходит к ногам: рывок навстречу.
      const dodge=(enraged,from)=>{
        const e=arena(-from,0,enraged),hp=G.player.hp;e.speed=0;ring(e);
        let done=false;
        step(170,()=>{
          const q=G.run.rings[0];
          if(q&&!done&&dist(q.x,q.y,G.player.x,G.player.y+FOOT)-q.r<30){done=true;dash('KeyD')}
          if(done&&G.player.dash<=0)keys.clear();
        });
        keys.clear();
        return hp-G.player.hp;
      };
      check(dodge(false,120)===0,'рывок сквозь кольцо спасает');
      check(dodge(true,140)===0,'один рывок проходит оба кольца второй фазы');

      // Колонна закрывает игрока справа.
      e=arena(170);hp=G.player.hp;e.speed=0;
      check(soundPath(400,240,0,TOLL_REACH)<170,'луч упирается в колонну');
      ring(e);step(130);check(G.player.hp===hp,'колонна укрывает от звона');

      // Язык на цепи: круг впереди, за спиной безопасно.
      const swing=(dx,dy=0)=>{const e=arena(dx,dy),hp=G.player.hp;e.flip=true;swingClapper(e);
        e.cd=99;const at=[];step(40,()=>{if(G.player.hp<hp&&!at.length)at.push(frameOf(e))});return [hp-G.player.hp,at[0]]};
      let [dmg,frame]=swing(-50);
      check(dmg===1&&frame===8,'язык попадает на кадре 8');
      check(swing(45)[0]===0&&swing(-30,60)[0]===0,'за спиной и сбоку безопасно');

      // Вторая фаза
      e=arena(-150);e.cd=99;e.hp=14;swampTick(1/60);
      check(e.enraged&&e.action.name==='crack','на половине здоровья колокол раскалывается');
      step(80);check(!e.action||e.anim.name.startsWith('broken_'),'дальше идут расколотые анимации');
      e.cd=99;toll(e);let rings=0,seen=new Set();
      step(80,()=>G.run.rings.forEach(q=>seen.add(q)));
      check(seen.size===2,'во второй фазе два кольца');

      // Обход колонны
      for(const kind of ['bell_ringer','swamp_spirit']){
        e=arena(0);const s=makeActor(kind,0,0,{team:'enemy',hp:30,speed:70,body:kind==='bell_ringer'?22:15});
        s.cd=s.cd2=99;stand(s,17.5*TILE,8*TILE);stand(G.player,13*TILE,8*TILE);G.enemies=[s];
        G.player.invuln=99;step(300);
        check(dist(s.x,s.y,G.player.x,G.player.y)<60,'обходит колонну: '+kind);
      }

      // Награда и срезка на обоих маршрутах
      for(const route of [0,1]){
        run(route);
        step(260,()=>{G.player.invuln=9});
        const boss=G.enemies.find(q=>q.boss);
        check(boss?.kind==='bell_ringer','в комнате 3 выходит Звонарь');
        toll(boss);step(60);
        for(const q of G.enemies)if(alive(q))kill(q);
        for(let i=0;i<240&&!G.portal.active;i++)update(1/60);
        check(G.portal.active&&profile.checkpoint&&G.run.drops.has('echo'),'срезка и «Эхо звонаря», маршрут '+route);
        check(!G.run.rings.length&&G.run.types[5]===1,'звон стих, душа босса получена');
        closePage();
        if(route){stand(G.player,G.portal.x,G.portal.y);crossings();check(profile.wins===1&&G.state==='over','короткая охота завершена')}
      }
      return out;
    });
    const shots=process.argv[3];
    if(shots){
      const snap=async(name,fn)=>{
        await p.evaluate(fn);
        await p.evaluate(()=>{showMessage('');G.messageT=0;snapCamera();G.stop=1e9});
        await p.waitForTimeout(90);
        await p.screenshot({path:path.join(shots,name+'.png')});
        await p.evaluate(()=>{G.stop=0;keys.clear()});
      };
      const go=n=>`for(let i=0;i<${n};i++)update(1/60);`;
      await snap('bell-idle',`(()=>{const e=arena(-90);${go(20)}})()`);
      await snap('bell-windup',`(()=>{const e=arena(-90,30);G.player.invuln=0;toll(e);${go(33)}})()`);
      await snap('bell-ring',`(()=>{const e=arena(-90,30);toll(e);${go(66)}})()`);
      await snap('bell-swing',`(()=>{const e=arena(-60);e.flip=true;swingClapper(e);${go(30)}})()`);
      await snap('bell-swing-hint',`(()=>{const e=arena(-85);e.flip=true;swingClapper(e);${go(18)}})()`);
      await snap('bell-phase2',`(()=>{const e=arena(-120,20,true);e.hp=12;toll(e);${go(67)}})()`);
      await snap('bell-spawn',`(()=>{const e=arena(-90);startAction(e,'spawn',{moveMul:0});${go(34)}})()`);
      await snap('bell-death',`(()=>{const e=arena(-90);kill(e);G.waves=[1];G.waveTimer=99;${go(58)}})()`);
      // Стоимость кадра с двумя кольцами и предупреждением
      const cost=await p.evaluate(()=>{const e=arena(-120,20,true);toll(e);const t=performance.now();
        for(let i=0;i<120;i++){update(1/60);render()}return (performance.now()-t)/120});
      console.log('кадр в бою, мс:',cost.toFixed(2));
    }
    assert.deepEqual(errors,[]);
    console.log('PASS · Звонарь,',log.length,'проверок\n  '+[...new Set(log)].join('\n  '));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
