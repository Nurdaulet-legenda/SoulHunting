// node web-prototype/tests/guardians.cjs [msedge|chrome] [папка для снимков]
// Набор Guardians-128: рисунки автора на месте, приёмы Ратмира, атаки четырёх монстров, выбор в зале, походы автопилота.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs');
(async()=>{
  const browser=await chromium.launch({channel:process.argv[2]||'msedge'});
  try{
    const url=pathToFileURL(path.resolve(__dirname,'../index.html')).href,dir=process.argv[3],errors=[],log=[];
    if(dir)fs.mkdirSync(dir,{recursive:true});
    const open=async(query='?nointro',state='title')=>{
      const p=await (await browser.newContext({viewport:{width:1152,height:648}})).newPage();
      p.setDefaultTimeout(30000);
      p.on('pageerror',e=>errors.push(e.message));
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
      await p.goto(url+query);await p.waitForFunction(s=>G.state===s,state);
      return p;
    };
    // Арена без волн: монстр стоит там, где поставлен, и бьёт по команде
    const helpers=()=>{
      window.run=(kind='pixie',difficulty=1)=>{
        closePage();G.fade=G.fadeDir=0;G.stop=0;keys.clear();profile=fresh();profile.hero=kind;
        G.run={route:0,difficulty,vow:0,gear:0,end:5,rooms:{},kills:0,types:{},fragments:[],visited:[],cleared:[]};
        startGame(kind);
      };
      window.arena=(hero,...foes)=>{
        const tiles=Array.from({length:16},(_,y)=>Array.from({length:24},(_,x)=>y<2||y===15||!x||x===23?17:0));
        MAPS[1]={player:[8,8],portal:[12,3],tiles};
        run(hero);G.waves=[[]];G.waveTimer=1e9;G.run.tide=1e9;
        const p=G.player;p.spawning=false;p.action=null;
        G.enemies=foes.map(([kind,dx,dy=0])=>Object.assign(makeActor(kind,p.x+dx,p.y+dy,{...mobStats(kind,1),hp:40}),{cd:1e9,cd2:0,speed:0,flip:dx>0,strafe:1}));
        for(const e of G.enemies)play(e,'idle');
        p.aim={x:p.x+100,y:p.y};mouse.sx=p.x+100-G.cam.x;mouse.sy=bodyY(p)-G.cam.y;p.flip=false;
        return G.enemies;
      };
      window.step=(n,each)=>{for(let i=0;i<n;i++){G.player.chain=0;update(1/60);each?.(i)}}; // без критов за серию
      window.strikeNow=e=>{const p=G.player,d=dist(e.x,e.y,p.x,p.y);return castOf(e).attack(e,p,d,p.x-e.x,p.y-e.y)};
    };

    const moves=async()=>{
      const p=await open();await p.evaluate(helpers);
      log.push(...await p.evaluate(()=>{
        const out=[],check=(x,msg)=>{if(!x)throw Error(msg);out.push(msg)};
        const lost=e=>Math.round((40-e.hp)*10)/10,rnd=Math.random;
        const K='crown_knight',S=SKILLS[K];
        for(const kind of [K,...Object.keys(MOBS)])for(const n of ['idle','run','hurt','death','spawn'])if(!SPR[kind].animations[n])throw Error(kind+' без '+n);
        check(Object.keys(MOBS).length===4&&!Object.keys(MOBS).some(k=>HERO_KINDS.includes(k))&&HERO_KINDS.includes(K),'четыре монстра, Ратмир — герой');
        const met=new Set(Array.from({length:40},()=>Array.from({length:5},(_,i)=>encounter(i+1))).flat(3).map(m=>m.kind));
        check(Object.keys(MOBS).every(k=>met.has(k)),'все четверо встречаются в походе');
        Math.random=()=>.5; // без случайных критических ударов
        // ---------- Ратмир ----------
        let [e,far]=arena(K,['night_hook',55],['night_hook',150]);
        S.primary(G.player);step(8);check(!lost(e),'меч не ранит до кадра удара');
        step(30);check(lost(e)===2.8&&!lost(far),'рубка ранит рядом на 2,8 и не достаёт дальних');
        const first=G.player.anim.name;G.player.action=null;S.primary(G.player);check(G.player.anim.name!==first,'удары сверху и снизу чередуются');
        [e]=arena(K,['night_hook',70]);const x=G.player.x;
        S.secondary(G.player);step(45);check(lost(e)===4&&G.player.x-x>70,'прорыв проносит сквозь врага и ранит один раз');
        arena(K);G.player.x=700;S.secondary(G.player);step(45);check(!hitsWall(G.player.x,G.player.y+FOOT,8),'прорыв останавливается у стены');
        let left,right;[left,right]=arena(K,['night_hook',-50],['night_hook',50]);
        S.special(G.player);step(60,()=>{for(const f of [left,right])f.kbx=f.kby=0});
        check(lost(left)===5.6&&lost(right)===5.6,'жернов дважды ранит всех вокруг: '+lost(left)+' и '+lost(right));
        [e]=arena(K,['night_hook',55]);G.player.hp=G.player.maxHp/2;
        S.primary(G.player);step(38);check(lost(e)===3.4,'раны делают удар сильнее: '+lost(e));
        [e]=arena(K,['night_hook',55]);S.super(G.player);step(60);
        check(G.player.rage>5,'ярость включается');
        G.player.hp=7;const before=lost(e);e.x=G.player.x+55;e.y=G.player.y;S.primary(G.player);step(38);
        check(lost(e)-before>4.5&&G.player.hp>7,'в ярости удар ещё сильнее и лечит');
        step(460);check(!(G.player.rage>0),'ярость проходит');
        arena(K);const q=G.player,ground=actorY(q)+HEROES[K].feet*sizeOf(q);
        check(sizeOf(q)<1&&Math.abs(ground-(q.y+FOOT))<.01,'Ратмир меньше остальных, ступни стоят на точке столкновения');
        const x0=q.x;keys.add('KeyD');step(60);keys.clear();
        check(Math.abs(q.x-x0-HEROES[K].speed)<4&&HERO_KINDS.every(k=>k===K||HEROES[k].speed>HEROES[K].speed),'и ходит медленнее всех героев: '+Math.round(q.x-x0)+' пикселей в секунду');
        // ---------- Монстры ----------
        const hero='pixie';
        [e]=arena(hero,['night_hook',140]);let hp=G.player.hp;
        check(strikeNow(e)&&e.anim.name==='cast','Ловец бросает крюк издали');
        step(75);const pulled=140-dist(e.x,e.y,G.player.x,G.player.y);
        check(G.player.hp===hp-1&&pulled>35,'крюк ранит на 1 и подтягивает: '+Math.round(pulled)+' пикселей');
        step(60);check(!G.projectiles.length,'крюк возвращается');
        [e]=arena(hero,['night_hook',140]);hp=G.player.hp;strikeNow(e);step(20);G.player.y+=70;step(80);
        check(G.player.hp===hp,'от крюка можно уйти в сторону');
        [e]=arena(hero,['night_hook',40]);hp=G.player.hp;strikeNow(e);step(6);check(G.player.hp===hp,'когти дают время отступить');
        step(30);check(G.player.hp===hp-1,'вблизи Ловец бьёт когтями');
        [e]=arena(hero,['scarlet_bell',160]);strikeNow(e);let waves=0;
        step(60,()=>{waves=Math.max(waves,G.projectiles.length)});check(waves===3,'Алый звонарь посылает три волны');
        [e]=arena(hero,['grave_moth',120]);hp=G.player.hp;const mx=e.x;strikeNow(e);step(70);
        check(G.player.hp===hp-1&&mx-e.x>140,'моль пролетает сквозь игрока и ранит один раз');
        [e]=arena(hero,['root_maw',50]);hp=G.player.hp;strikeNow(e);step(45);check(G.player.hp===hp-2,'укус Корнееда отнимает 2');
        [e]=arena(hero,['root_maw',160]);hp=G.player.hp;strikeNow(e);let signs=0;
        step(30,()=>{signs=Math.max(signs,G.projectiles.length)});check(signs===3&&G.player.hp===hp,'корни сначала отмечены на полу');
        step(60);check(G.player.hp===hp-1&&!G.projectiles.length,'корни ранят того, кто не ушёл');
        [e]=arena(hero,['root_maw',160]);hp=G.player.hp;strikeNow(e);step(30);G.player.y+=90;step(60);check(G.player.hp===hp,'от корней можно уйти');
        // Гибель каждого монстра во время атаки ничего не ломает
        for(const kind of Object.keys(MOBS)){
          const [m]=arena(hero,[kind,kind==='root_maw'?160:130]);strikeNow(m);step(24);kill(m);step(150);
          if(G.enemies.length||G.projectiles.length)throw Error(kind+' не исчез после гибели');
        }
        out.push('монстры исчезают после гибели, их снаряды гаснут');
        Math.random=rnd;
        return out;
      }));
    };

    const inHall=async()=>{
      const p=await open();
      const key=k=>p.keyboard.press(k),state=s=>p.waitForFunction(v=>G.state===v,s);
      await key('Enter');await state('hall');
      const at=await p.evaluate(()=>{const n=hall.residents.find(a=>a.kind==='crown_knight');hall.p.x=n.x-26;hall.p.y=n.y;return !n.locked});
      assert.equal(at,true);
      await p.waitForFunction(()=>hallTarget()?.kind==='crown_knight');
      if(dir)await p.screenshot({path:path.join(dir,'guardians-hall.png')});
      await key('f');if(dir)await p.screenshot({path:path.join(dir,'guardians-talk.png')});
      await key('Enter');await p.waitForFunction(()=>profile.hero==='crown_knight'&&!hall.phase);
      await p.reload();await state('title');
      assert.deepEqual(await p.evaluate(()=>[profile.hero,saveWarning]),['crown_knight','']);
      log.push('Ратмир доступен сразу, выбор сохраняется');
      // Старый режим: он среди карточек, монстры приходят в волнах
      await p.goto(url+'?room=1');await state('select');
      if(dir)await p.screenshot({path:path.join(dir,'guardians-select.png')});
      await key('4');await state('play');
      assert.equal(await p.evaluate(()=>G.hero),'crown_knight');
      const kinds=await p.evaluate(()=>[...new Set(Array.from({length:30},(_,i)=>buildWaves(1+i%6)).flat(2).map(o=>typeof o==='string'?o:o.kind||o[0]))]);
      assert.ok(['night_hook','scarlet_bell','grave_moth','root_maw'].some(k=>kinds.includes(k)),'в старом режиме новых монстров нет: '+kinds);
      log.push('старый режим знает и героя, и монстров');
    };

    const table=[];
    const trip=async(kind,difficulty)=>{
      const q=await open();await q.evaluate(helpers);
      table.push(await q.evaluate(([kind,difficulty])=>{
        for(const k in MAPS)delete MAPS[k]; // случайные раскладки
        render=()=>{};
        let wins=0,stuck=0,rooms=0;const N=10,fell={};
        for(let g=0;g<N;g++){
          run(kind,difficulty);G.run.route=g%2;G.demo=true;
          for(let n=1;n<=5;n++){
            for(let f=0;f<7200&&!G.portal.active&&G.state==='play';f++){
              if(page)page.rows[0][1]();
              if(G.player.hp<G.player.maxHp-3&&G.player.energy>=3)heal();
              update(1/60);
            }
            if(G.state!=='play'){fell[n]=(fell[n]||0)+1;break}
            if(!G.portal.active){stuck++;break}
            rooms++;closePage();
            if(n===5)wins++;else startRoom(n+1);
          }
        }
        return {text:`${kind}, сложность ${difficulty}: побед ${wins} из ${N}, комнат ${rooms}, гибель по комнатам ${JSON.stringify(fell)}, застрял ${stuck}`,wins,stuck,difficulty};
      },[kind,difficulty]));
      await q.context().close();
    };
    await Promise.all([moves(),inHall()]);
    await Promise.all([['crown_knight',0],['crown_knight',1],['crown_knight',2],['pixie',1]].map(a=>trip(...a)));
    console.log(log.map(s=>'✓ '+s).join('\n'));console.log(table.map(t=>t.text).sort().join('\n'));
    assert.deepEqual(errors,[]);
    assert.ok(table.every(t=>!t.stuck),'автопилот застрял');
    console.log('PASS · Стражи, проверок: '+log.length);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
