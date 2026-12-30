// npm install --no-save --package-lock=false playwright-core
// node web-prototype/tests/unit.cjs [msedge|chrome] [seed] [combat|alchemist]
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const file=name=>pathToFileURL(path.resolve(__dirname,'..',name+'.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:process.argv[2]||'msedge'});
  try{
    const p=await browser.newPage({viewport:{width:960,height:540}});
    p.setDefaultTimeout(12000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    const key=k=>p.keyboard.press(k);
    const state=async name=>p.waitForFunction(n=>G.state===n&&!G.fadeDir,name);
    await p.goto(file('index')+'?nointro');
    await state('title');
    assert.equal(await p.evaluate(()=>page.index),1);
    await p.mouse.click(195,331); // settings
    await key('ArrowDown');await key('ArrowDown');await key('Enter');
    assert.equal(await p.evaluate(()=>options.detail),false);
    await key('Escape');await key('Enter');await state('hall');
    if(process.argv[4]==='alchemist'){
      await p.keyboard.down('ArrowLeft');
      await p.waitForFunction(()=>hall.p.x<=171&&(keys.clear(),true));
      await p.keyboard.up('ArrowLeft');await p.keyboard.down('ArrowUp');
      await p.waitForFunction(()=>hallTarget()?.kind==='alchemist'&&(keys.clear(),true));
      await p.keyboard.up('ArrowUp');await key('f');await key('Enter');
      await p.waitForFunction(()=>profile.hero==='alchemist');
      await p.reload();await state('title');await key('Enter');await state('hall');
    }
    await p.keyboard.down('ArrowUp'); // из круга к воротам, мимо верхней свечи
    // Останавливаем героя в том же кадре: на загруженной машине он успевал пройти мимо цели.
    await p.waitForFunction(()=>hall.p.y<75&&(keys.clear(),true));
    await p.keyboard.up('ArrowUp');
    await key('f');
    assert.equal(await p.evaluate(()=>page.title),'Врата прилива');
    for(let i=0;i<4;i++)await key('ArrowDown');
    await key('Enter');await state('play');
    // У Мирона проверка состава длится дольше задержки первой волны.
    // Фиксируем выбор мест для врагов ещё до конца появления героя.
    if(process.argv[4]==='alchemist')await p.evaluate(seed=>{
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    },Number(process.argv[3]||31415));
    await p.waitForFunction(()=>alive(G.player));
    await key('Escape');
    const paused=await p.evaluate(()=>G.time);
    await p.waitForTimeout(120);
    assert.equal(await p.evaluate(()=>G.time),paused);
    await key('Escape');
    // Exercise actual frame events, collision masks, collection and room transitions.
    // Use controlled kills for the route so enemy placement cannot make assertions flaky.
    const result=await p.evaluate(([initialSeed,combat])=>{
      let seed=initialSeed;
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      const check=(x,msg)=>{if(!x)throw Error(msg)};
      const frames=n=>{for(let i=0;i<n&&!page;i++)update(1/60)};
      // Walk with the real movement code. A route through tile centres must fit the player's feet.
      function at(point){
        const r=G.room,p=G.player;
        const id=(x,y)=>Math.floor(y/TILE)*r.w+Math.floor(x/TILE);
        const src=id(p.x,p.y+FOOT),dest=id(point.x,point.y);
        const queue=[src],prev=new Map([[src,null]]);
        for(const i of queue){
          const x=i%r.w,y=Math.floor(i/r.w);
          if(i===dest)break;
          for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
            const j=i+dy*r.w+dx;
            if(!prev.has(j)&&!solidAt(x+dx,y+dy)){queue.push(j);prev.set(j,i)}
          }
        }
        check(prev.has(dest),'no route in '+G.roomNo);
        const route=[];
        for(let i=dest;i!==null;i=prev.get(i))route.unshift(i);
        for(const i of route){
          const step=cellCenter([i%r.w,Math.floor(i/r.w)]);
          for(let f=0;f<32&&footDistance(step)>1.5;f++){
            const dx=step.x-p.x,dy=step.y-p.y-FOOT;
            keys.clear();
            if(Math.abs(dx)>1.1)keys.add(dx>0?'KeyD':'KeyA');
            if(Math.abs(dy)>1.1)keys.add(dy>0?'KeyS':'KeyW');
            update(1/60);
          }
          keys.clear();
          check(footDistance(step)<2,'collision in room '+G.roomNo+' at '+i);
        }
      }
      const use=()=>{crossings();if(page&&G.state==='play')page.rows[0][1]();frames(65)};
      const clear=()=>{
        for(let i=0;i<15&&!G.portal.active;i++){
          frames(72);
          for(const e of G.enemies)if(alive(e))kill(e);
        }
        check(G.portal.active,'portal '+G.roomNo);
        if(page)page.rows[0][1]();
        frames(45);
        check(G.room.open.some(([x,y])=>x===G.room.portal[0]&&y===G.room.portal[1]),'blocked exit');
      };
      if(combat){
        for(let n=1;n<=5;n++){
          check(G.roomNo===n,'route '+n);
          G.demo=true;
          for(let f=0;f<4800&&!G.portal.active&&!page;f++){
            if(G.player.hp<G.player.maxHp-3&&G.player.energy>=3)heal();
            update(1/60);
          }
          G.demo=false;
          if(page&&G.state==='play')page.rows[0][1]();
          if(!G.portal.active){
            const describe=a=>[a.kind,a.hp,a.x,a.y,a.anim.name].join(' ');
            throw Error('combat room '+n+': '+[G.player,...G.enemies].map(describe).join(', '));
          }
          frames(120);at(G.portal);use();
        }
        check(profile.crown&&profile.wins===1,'victory');
        const hero=G.hero,bank=profile.bank;
        page.rows[0][1]();frames(90);hallAction();page.rows[0][1]();closePage();
        check(profile.ranks[hero]===1&&profile.bank===bank-4,'rank after combat');
        return {won:true,hero,bank,rank:profile.ranks[hero]};
      }
      const p=G.player;
      const e=makeActor('swamp_spirit',p.x+32,p.y,{team:'enemy',hp:12});
      G.enemies=[e];G.waveTimer=1;
      p.flip=false;
      SKILLS.pixie.special(p);tickAnim(p,.34);
      check(e.hp===12,'early hit');
      tickAnim(p,.02);check(e.hp<12,'missed frame 7');
      const hp=e.hp;tickAnim(p,.02);check(e.hp===hp,'double hit');
      kill(e);frames(85);
      clear();at(G.portal);use();
      check(G.roomNo===2,'garden');clear();
      at(G.room.lily);use();check(G.roomNo===6,'hidden boat');clear();
      check(G.run.lotus,'relic');at(G.portal);use();
      check(G.roomNo===2&&G.portal.active,'revisit');
      at(G.portal);use();check(G.roomNo===3,'bell');
      clear();at(G.portal);use();check(G.roomNo===4&&profile.checkpoint,'seal');
      clear();at(G.portal);use();check(G.roomNo===5,'court');
      frames(110);
      const boss=G.enemies.find(e=>e.boss);boss.hp=boss.maxHp*.4;
      G.run.tide=0;swampTick(.016);check(boss.enraged,'phase 2');
      clear();at(G.portal);use();
      check(profile.wins===1&&profile.crown&&profile.ferryman&&profile.bank>=20,'bank');
      const bank=profile.bank;
      finishRun(true);check(bank===profile.bank,'duplicate reward');
      page.rows[0][1]();frames(90);
      hallAction();page.rows[0][1]();closePage(); // герой возвращается прямо в круг
      check(profile.ranks.pixie===1&&profile.bank===bank-4,'rank');
      const moon=hall.residents.find(n=>n.kind==='moon');
      hall.p.x=moon.x-32;hall.p.y=moon.y;hallAction();page.rows[0][1]();frames(120);
      check(profile.hero==='moon','unlock');
      return {bank:profile.bank};
    },[Number(process.argv[3]||31415),['combat','alchemist'].includes(process.argv[4])]);
    if(result.won){
      assert.equal(result.hero,process.argv[4]==='alchemist'?'alchemist':'pixie');
      assert.deepEqual(errors,[]);
      console.log('PASS · five combat rooms, collision-aware travel, victory',result);
      return;
    }
    await p.reload();await state('title');
    assert.deepEqual(await p.evaluate(()=>[profile.bank,profile.hero,options.detail]),[result.bank,'moon',false]);
    await key('Enter');await state('hall');
    await p.evaluate(()=>{
      hall.p.x=gate.x;hall.p.y=gate.y;hallAction();page.rows[4][1]();
      for(let i=0;i<155;i++)update(1/60);
      G.soulsCount=5;kill(G.player);
    });
    await state('over');
    assert.equal(await p.evaluate(()=>profile.bank),result.bank+3);
    await key('Enter');await state('hall');
    await p.goto(file('index')+'?room=1');await state('select');
    assert.deepEqual(await p.evaluate(()=>G.cards.map(c=>c.kind)),['pixie','moon','alchemist','crown_knight']);
    await key('1');await state('play');
    assert.deepEqual(await p.evaluate(()=>[G.hero,G.room.drawn,!!G.run]),['pixie',true,false]);
    // Монстрами можно управлять только по тестовой ссылке
    await p.goto(file('index')+'?hero=fire_reaper&room=1');await state('play');
    assert.deepEqual(await p.evaluate(()=>[G.hero,!!G.run]),['fire_reaper',false]);
    await p.evaluate(()=>{
      const player=G.player;
      player.spawning=false;player.action=null;player.aim={x:player.x+50,y:player.y};
      SKILLS.fire_reaper.secondary(player);
      const ms=animInfo(player).frame_ms;
      const n=G.projectiles.length;
      tickAnim(player,ms*4.9/1000);
      if(G.projectiles.length!==n)throw Error('early projectile');
      tickAnim(player,ms*.2/1000);
      if(G.projectiles.length!==n+1)throw Error('missing projectile');
      const y=player.y;
      for(let i=0;i<150;i++)moveActor(player,0,4);
      if(player.y<=y||player.y+FOOT>G.room.ph-32)throw Error('collision');
      localStorage.setItem(SAVE_KEY,'{"version":999}');
    });
    await p.goto(file('index')+'?nointro');await state('title');
    assert.equal(await p.evaluate(()=>!!saveWarning&&!profile),true);
    await p.goto(file('editor'));
    await p.waitForFunction(()=>window.TileMap&&window.MAPS&&document.querySelector('canvas').width>0);
    await p.evaluate(()=>{
      const r=TileMap.fromMap(MAPS[1]);
      if(!TileMap.serialize({1:r}).includes('player: ['+r.player.join(', ')+']'))throw Error('map export');
      // Непроходимая карта: портал в стене и портал за перегородкой
      if(TileMap.problem(r))throw Error('good map rejected');
      const b=TileMap.blank(12,10);b.portal=[0,0];
      if(!TileMap.problem(b))throw Error('portal in wall');
      b.portal=[9,5];for(let y=0;y<b.h;y++)b.tiles[y*b.w+7]=17;
      TileMap.refresh(b);
      if(!TileMap.problem(b))throw Error('walled portal');
    });
    // Кнопка сохраняет такую карту только со второго раза. Файл подменён, диск не трогаем.
    const saves=await p.evaluate(async()=>{
      let written=0;const handle={name:'maps.js',queryPermission:async()=>'granted',
        createWritable:async()=>({write:async()=>{written++},close:async()=>{}})};
      E.fileHandle=handle;window.showSaveFilePicker=async()=>handle;
      const r=room(),old=r.portal;r.portal=[0,0];
      const first=await save(),message=document.getElementById('status').textContent,n=written;
      const second=await save();r.portal=old;
      return {first,n,second,written,message};
    });
    assert.deepEqual([saves.first,saves.n,saves.second,saves.written],[false,0,true,1]);
    assert.match(saves.message,/Комната 1: портал стоит в стене/);
    assert.deepEqual(errors,[]);
    console.log('PASS · title, input, portal, timing, rooms, boss, saves, upgrades, death, editor');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
