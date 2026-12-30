// node web-prototype/tests/alchemist.cjs [msedge|chrome] [папка для снимков]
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
    const key=k=>p.keyboard.press(k);
    const state=name=>p.waitForFunction(n=>G.state===n&&!G.fadeDir,name);
    p.setDefaultTimeout(12000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await p.goto(url+'?nointro');await state('title');
    await p.evaluate(()=>collection(2));
    assert.equal(await p.evaluate(()=>page.title),'Мирон Медник');
    await shot('miron-collection');
    await key('Escape');await key('Enter');await state('hall');
    assert.deepEqual(await p.evaluate(()=>hall.residents.map(n=>[n.kind,n.locked])),[['moon',true],['alchemist',false],['crown_knight',false]]);
    await p.keyboard.down('ArrowLeft');
    await p.waitForFunction(()=>hall.p.x<=171&&(keys.clear(),true));
    await p.keyboard.up('ArrowLeft');await p.keyboard.down('ArrowUp');
    await p.waitForFunction(()=>hallTarget()?.kind==='alchemist'&&(keys.clear(),true));
    await p.keyboard.up('ArrowUp');await shot('miron-hall');
    await key('f');await shot('miron-talk');await key('Enter');
    await p.waitForFunction(()=>profile.hero==='alchemist'&&!hall.phase);
    assert.deepEqual(await p.evaluate(()=>hall.residents.map(n=>n.kind)),['moon','pixie','crown_knight']);
    await p.reload();await state('title');
    assert.deepEqual(await p.evaluate(()=>[profile.hero,saveWarning]),['alchemist','']);
    await key('Enter');await state('hall');
    await p.keyboard.down('ArrowUp');
    await p.waitForFunction(()=>hallTarget()===gate&&hall.p.anim.name==='run'&&(keys.clear(),true));
    await p.keyboard.up('ArrowUp');await key('f');
    for(let i=0;i<4;i++)await key('ArrowDown');
    await key('Enter');await state('play');
    await p.waitForFunction(()=>alive(G.player));
    assert.deepEqual(await p.evaluate(()=>[G.hero,!!G.run]),['alchemist',true]);
    await p.mouse.click(920,360);
    await p.waitForFunction(()=>G.projectiles.some(b=>b.vial));
    await shot('miron-pier');
    // Плоская площадка и неподвижные цели. Шаги симуляции совпадают с игровым циклом.
    const checks=await p.evaluate(()=>{
      const out=[],check=(v,msg)=>{if(!v)throw Error(msg);out.push(msg)};
      Math.random=()=>.5;
      window.step=n=>{for(let i=0;i<n;i++)update(1/60)};
      window.arena=(dx,...foes)=>{
        const tiles=Array.from({length:16},(_,y)=>Array.from({length:28},(_,x)=>y<2||y===15||!x||x===27?17:0));
        MAPS[1]={player:[12,8],portal:[12,3],tiles};
        closePage();clearInput();G.stop=0;
        G.run.rooms={};G.run.fragments=[];startGame('alchemist');
        const p=G.player;
        p.action=null;p.spawning=false;p.aim={x:p.x+dx,y:p.y};p.flip=dx<0;play(p,'idle');
        mouse.sx=p.aim.x-G.cam.x;mouse.sy=p.y-G.cam.y;
        G.enemies=foes.map(d=>Object.assign(makeActor('swamp_spirit',p.x+d,p.y,{team:'enemy',hp:40}),{cd:999,speed:0}));
        for(const e of G.enemies)play(e,'idle');
        G.messageT=0;G.waveTimer=999;
        return p;
      };
      let p=arena(150,150,180,230);
      const skills=SKILLS.alchemist;
      skills.primary(p);step(27);
      check(!G.projectiles.length,'до кадра 7 пробирка в руке');
      step(1);
      const b=G.projectiles[0];
      check(G.projectiles.length===1&&b.vial&&b.startX===p.x+1&&b.startY===actorY(p)-26,'одна пробирка на кадре 7');
      step(12);
      check(b.y<b.startY&&G.enemies.every(e=>e.hp===40),'до приземления урона нет');
      step(40);
      check(!G.projectiles.length&&G.enemies.map(e=>e.hp).join()==='36.5,36.5,40','урон по площади один раз');
      p=arena(380,330);skills.primary(p);step(80);
      check(G.enemies[0].hp===40,'ограничение дальности');
      p=arena(-100,-90,-120,60);p.hp-=3;skills.secondary(p);step(19);
      check(G.enemies.every(e=>e.hp===40),'до струи урона нет');
      step(70);
      check(G.enemies.map(e=>e.hp).join()==='36,36,40'&&p.hp===p.maxHp-2,'струя бьёт влево один раз и лечит один раз');
      p=arena(90,64);
      G.room.tiles[8*G.room.w+13]=17;TM.refresh(G.room);
      skills.primary(p);step(28);
      check(G.projectiles[0].target.x<13*TILE,'пробирка разбивается перед стеной');
      step(45);skills.secondary(p);step(85);
      check(G.enemies[0].hp===40,'стена закрывает от смеси и распыления');
      p=arena(80);p.hp-=5;skills.special(p);step(65);
      check(G.effects[0]?.name==='heal_mist'&&p.hp===p.maxHp-5,'вдали от облака лечения нет');
      p.x+=80;step(15);
      check(p.hp===p.maxHp-2,'вход в облако восстанавливает 3 здоровья');
      step(80);check(!G.effects.length&&p.hp===p.maxHp-2,'одно лечение за облако');
      p=arena(100,170);skills.super(p);step(110);
      check(p.catalysis>6,'катализ включается после проверки состава');
      skills.primary(p);step(80);
      check(G.enemies[0].hp===34.7,'катализ усиливает взрыв и расширяет зону');
      step(370);check(p.catalysis<=0,'катализ заканчивается');
      p=arena(50);hurt(p,1,0,0);
      check(p.anim.name==='hurt','анимация получения урона');
      kill(p);step(45);
      check(G.state==='over'&&G.run.paid,'гибель возвращает к итогам');
      return out;
    });
    if(dir){
      for(const [name,skill,steps,dx] of [['throw','primary',39,160],['spray','secondary',48,-100],['mist','special',82,26]]){
        await p.evaluate(([skill,n,dx])=>{
          const a=arena(dx,dx>0?160:-120,212);
          a.hp-=4;SKILLS.alchemist[skill](a);step(n);G.stop=1e9;render();
        },[skill,steps,dx]);
        await shot('miron-'+name);
      }
    }
    await p.goto(url+'?room=1');await state('select');await shot('miron-select');
    if(dir){
      await p.evaluate(()=>{
        G.stop=1e9;
        G.cards.forEach((card,i)=>{
          card.idx=card.list.indexOf(['nova','orbit','spray','whirl'][i]);card.t=[.46,.45,.68,.28][i];
        });
        render();
      });
      await shot('select-action');
      await p.evaluate(()=>{G.stop=0});
    }
    await key('3');await state('play');
    assert.deepEqual(await p.evaluate(()=>[G.hero,!!G.run]),['alchemist',false]);
    await p.waitForFunction(()=>alive(G.player));
    await key('Escape');await key('Tab');await state('select');
    const [x,y]=await p.evaluate(()=>{const r=cardRect(HERO_KINDS.indexOf('alchemist')),b=canvas.getBoundingClientRect();return [b.left+(r.x+r.w/2)*b.width/VIEW_W,b.top+(r.y+r.h/2)*b.height/VIEW_H]});
    await p.mouse.click(x,y);await state('play');
    assert.equal(await p.evaluate(()=>G.hero),'alchemist');
    for(const kind of ['alchemist','fire_reaper','swamp_spirit']){
      await p.goto(url+'?hero='+kind+'&room=5&demo');await state('play');
      await p.waitForFunction(()=>alive(G.player)&&G.enemies.some(e=>e.boss&&alive(e)));
      assert.deepEqual(await p.evaluate(()=>[G.hero,G.roomNo,G.demo,!!G.run,G.error]),[kind,5,true,false,null]);
      await shot('demo-'+kind);
    }
    assert.deepEqual(errors,[]);
    console.log(checks.map(s=>'✓ '+s).join('\n'));
    console.log('PASS · Мирон, зал, сохранение, поход, выбор и демо');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
