// node web-prototype/tests/touch.cjs [msedge|chrome] [папка для снимков] [папка с игрой]
// Телефон: меню пальцем, джойстик, удары с автоприцелом, кнопки, «Назад», поворот экрана, возврат к мыши.
// Третий аргумент — распакованные assets из .apk: та же проверка на том, что попало в приложение.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs'),path=require('node:path');
const ORIGIN='https://game.soul-hunting.invalid/';
(async()=>{
  const browser=await chromium.launch({channel:process.argv[2]||'msedge'});
  const dir=process.argv[3],packed=process.argv[4],errors=[],log=[];
  const check=(x,msg)=>{if(!x)throw Error('не прошло: '+msg);log.push(msg)};
  const open=async viewport=>{
    const context=await browser.newContext({viewport,deviceScaleFactor:2.625,isMobile:true,hasTouch:true});
    const p=await context.newPage();
    p.setDefaultTimeout(15000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    if(packed)await context.route('**/*',route=>{
      const file=path.join(packed,decodeURIComponent(new URL(route.request().url()).pathname));
      if(!fs.existsSync(file)){errors.push('нет файла '+file);return route.fulfill({status:404})}
      const type={'.png':'image/png','.js':'text/javascript','.html':'text/html'}[path.extname(file)];
      return route.fulfill({contentType:type+'; charset=utf-8',body:fs.readFileSync(file)});
    });
    await p.goto((packed?ORIGIN+'web-prototype/index.html':pathToFileURL(path.resolve(__dirname,'../index.html')).href)+'?nointro');
    await p.waitForFunction(()=>G.state==='title');
    const cdp=await context.newCDPSession(p),down=new Map();
    const send=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...down].map(([id,[x,y]])=>({x,y,id}))});
    const f={
      down:(id,x,y)=>{down.set(id,[x,y]);return send('touchStart')},
      move:(id,x,y)=>{down.set(id,[x,y]);return send('touchMove')},
      up:id=>{down.delete(id);return send(down.size?'touchMove':'touchEnd')},
      tap:async(x,y)=>{await f.down(9,x,y);await p.waitForTimeout(50);await f.up(9)},
      button:async id=>{
        const b=await p.evaluate(id=>padButtons().find(b=>b.id===id),id);
        if(!b)throw Error('нет кнопки '+id);
        return [b.x,b.y];
      },
      press:async id=>f.tap(...await f.button(id)),
      row:async name=>{
        await p.waitForFunction(()=>page&&page.age>.25&&!G.fadeDir);
        const at=await p.evaluate(name=>{
          const i=page.rows.findIndex(r=>r[0].startsWith(name)),{x,y}=rowBox(i),r=canvas.getBoundingClientRect();
          return i<0?null:[r.left+x*r.width/640,r.top+y*r.height/360];
        },name);
        if(!at)throw Error('нет строки '+name);
        await f.tap(...at);
      },
      shot:async name=>{if(dir)await p.screenshot({path:path.join(dir,'touch-'+name+'.png')})}
    };
    return {p,f,context};
  };
  try{
    const {p,f}=await open({width:915,height:412});
    check(await p.evaluate(()=>touch.on),'телефон распознан сам');
    if(packed)check(await p.evaluate(()=>mobileApp),'игра знает, что запущена приложением');
    await p.waitForTimeout(500);await f.shot('menu');
    await f.row('Настройки');await p.waitForTimeout(150);await f.shot('settings');
    check(await p.evaluate(()=>!page.rows.some(r=>r[0].startsWith('Управление'))),'настройки без клавиатуры');
    await f.row('Тряска');check(await p.evaluate(()=>!options.shake),'строка настроек нажимается');
    check(await p.evaluate(()=>backButton()&&G.state==='title'&&!page.back),'«Назад» возвращает на главный экран');
    check(await p.evaluate(()=>backButton()===false),'«Назад» на главном экране закрывает приложение');
    await f.row('Новая игра');
    await p.waitForFunction(()=>G.state==='hall'&&!G.fadeDir&&!hall.p.action);
    // Зал: джойстик
    const at=()=>p.evaluate(()=>[hall.p.x,hall.p.y]);
    let a=await at();
    await f.down(1,150,300);await f.move(1,190,340);await p.waitForTimeout(500);await f.shot('hall');
    let b=await at();await f.up(1);
    check(b[0]-a[0]>20&&b[1]-a[1]>20,'джойстик ведёт героя по диагонали');
    await p.waitForTimeout(100);a=await at();await p.waitForTimeout(200);b=await at();
    check(a[0]===b[0]&&a[1]===b[1],'без пальца герой стоит');
    await p.evaluate(()=>{hall.p.x=320;hall.p.y=180});await p.waitForTimeout(80);
    await f.press('act');check(await p.evaluate(()=>page?.title==='Круг душ'),'золотая кнопка открывает круг душ');
    await p.waitForTimeout(300);await f.shot('page');await f.row('Назад');
    check(await p.evaluate(()=>!page),'меню закрывается пальцем');
    await f.press('pause');check(await p.evaluate(()=>page?.title==='Пауза'),'пауза в зале');
    await f.row('Продолжить');
    // Вход в поход
    await p.evaluate(()=>{hall.p.x=320;hall.p.y=68});await p.waitForTimeout(80);
    await f.press('act');await f.row('Трудность');
    check(await p.evaluate(()=>page.rows[1][0].includes('Кошмар')),'условие похода меняется тапом');
    await p.waitForTimeout(300);await f.shot('gate');
    await f.row('Войти в портал');
    await p.waitForFunction(()=>G.state==='play'&&!G.fadeDir&&!G.player.spawning&&G.enemies.some(alive));
    // Бой: враг в стороне, автоприцел и движение двумя пальцами сразу
    await p.evaluate(()=>{
      G.player.hp=G.player.maxHp=400;
      const e=G.enemies.find(alive);G.enemies=[e];e.hp=e.maxHp=300;
      window.foe=e;
      // стоящая мишень слева сверху от героя
      e.speed=0;e.x=G.player.x-70;e.y=G.player.y-40;
      if(hitsWall(e.x,e.y+FOOT,8)){e.x=G.player.x+70}
    });
    await f.down(1,150,300);await f.move(1,150,340);
    await f.down(2,...await f.button('primary'));
    a=await p.evaluate(()=>[G.player.y,foe.hp]);
    await p.waitForTimeout(1200);await f.shot('fight');
    b=await p.evaluate(()=>[G.player.y,foe.hp,touch.target===foe]);
    check(b[2]&&b[1]<a[1],'удар сам находит врага, снято здоровья '+(a[1]-b[1]).toFixed(1));
    check(Math.abs(b[0]-a[0])>8,'движение и удар двумя пальцами сразу');
    await f.up(1);
    const c=await f.button('primary');
    await f.move(2,c[0]+80,c[1]);await p.waitForTimeout(150);await f.shot('aim');
    check(await p.evaluate(()=>touch.aim&&G.player.aim.x>G.player.x+100&&Math.abs(G.player.aim.y-G.player.y)<20),'ручной прицел: потянул вправо, герой бьёт вправо');
    await f.up(2);await p.waitForTimeout(120);
    check(await p.evaluate(()=>!mouse.left&&!touch.aim),'палец убран, удары прекращаются');
    for(const id of ['secondary','special','super']){
      await p.waitForFunction(()=>!G.player.action);
      await p.evaluate(()=>{for(const k in G.player.cds)G.player.cds[k]=0});
      await f.press(id);
      check(await p.waitForFunction(id=>G.player.cds[id]>0,id),'кнопка умения '+id);
    }
    await p.waitForTimeout(60);await f.shot('cooldown');
    await p.waitForFunction(()=>!G.player.action&&!G.player.recover);
    await f.press('dash');check(await p.waitForFunction(()=>G.player.recover>0),'рывок');
    await p.evaluate(()=>{G.player.energy=8;G.player.hp=100});
    await f.press('heal');check(await p.evaluate(()=>G.player.energy===5&&G.player.hp>100),'лечение за 3 энергии');
    await f.press('map');check(await p.evaluate(()=>page?.title==='Болото забытых душ'),'карта');await f.row('Назад');
    await f.press('bag');check(await p.evaluate(()=>page?.title==='Память охоты'),'вещи');
    await p.waitForTimeout(300);await f.shot('bag');await f.row('Назад');
    check(await p.evaluate(()=>backButton()&&page?.title==='Пауза'),'«Назад» в бою ставит паузу');await f.row('Продолжить');
    // Удержание кнопки, когда открылось меню: ничего не выбирается и не залипает
    await f.down(2,...await f.button('primary'));
    await p.evaluate(()=>{for(const e of G.enemies)e.hp=.1;G.waves=[]});
    await p.waitForFunction(()=>page?.title==='Извлечение памяти');await f.up(2);await p.waitForTimeout(100);
    check(await p.evaluate(()=>page?.title==='Извлечение памяти'&&!mouse.left),'меню под пальцем не нажимается случайно');
    await f.row('Уйти без');
    await p.waitForFunction(()=>G.portal.active);
    await p.evaluate(()=>{G.player.x=G.portal.x;G.player.y=G.portal.y-FOOT;G.messageT=0});await p.waitForTimeout(100);await f.shot('portal');
    await f.press('act');check(await p.evaluate(()=>page?.title==='По воде'),'золотая кнопка у врат открывает путь');
    await f.row('Остаться');
    // Поворот и сворачивание
    await p.setViewportSize({width:412,height:915});await p.waitForTimeout(200);await f.shot('portrait');
    check(await p.evaluate(()=>page?.title==='Пауза'&&!padButtons().length),'вертикально игра на паузе и просит повернуть');
    await p.setViewportSize({width:915,height:412});await p.waitForTimeout(150);await f.row('Продолжить');
    // Медленный телефон
    const res=await p.evaluate(()=>{touch.limit=Infinity;resize();const was=S;G.time=10;for(let i=0;i<70;i++){fps=20;watchSpeed(.05)}return [was,S,canvas.style.imageRendering]});
    check(res[1]<res[0]&&res[1]>=1.5,'на медленном телефоне чёткость снижается сама: '+res.map(v=>v.toFixed?.(2)||v).join(' → '));
    // Мирон: реагент под ноги врагу, лечебный туман под свои
    await p.evaluate(()=>{profile.hero='alchemist';startGame('alchemist')});
    await p.waitForFunction(()=>!G.player.spawning&&!G.player.action);
    const aims=await p.evaluate(()=>{
      const e=G.enemies.find(alive)||(spawnEnemy('swamp_spirit',{}),G.enemies.at(-1));
      e.spawning=false;e.x=G.player.x+80;e.y=G.player.y;const far=touchAim(G.player);
      keys.add('Space');const own=touchAim(G.player);keys.delete('Space');
      return [far.x-e.x,own.x-G.player.x,own.y-G.player.y];
    });
    check(aims.every(v=>Math.abs(v)<1),'Мирон: реагент летит к врагу, туман под ноги');
    await f.shot('alchemist');
    // Настоящая мышь возвращает обычное управление
    await p.evaluate(()=>dispatchEvent(new MouseEvent('mousemove',{movementX:5,movementY:5})));
    await p.waitForTimeout(80);
    check(await p.evaluate(()=>!touch.on&&!padButtons().length&&pad.width===1),'с мышью кнопки исчезают');
    // Планшет 4:3 и небольшой телефон 16:9: кнопки на экране и не перекрываются
    for(const viewport of [{width:1024,height:768},{width:640,height:360},{width:844,height:390}]){
      const t=await open(viewport);
      const bad=await t.p.evaluate(async()=>{
        closePage();profile=fresh();G.run={route:0,difficulty:0,vow:0,gear:0,end:5,rooms:{},kills:0,types:{},fragments:[],visited:[],cleared:[]};
        startGame('pixie');G.fadeDir=0;
        const all=padButtons(),out=[];
        for(const b of all)if(b.x-b.r<0||b.y-b.r<0||b.x+b.r>innerWidth||b.y+b.r>innerHeight)out.push('за краем '+b.id);
        all.forEach((b,i)=>all.slice(i+1).forEach(o=>{if(Math.hypot(b.x-o.x,b.y-o.y)<b.r+o.r)out.push(b.id+' на '+o.id)}));
        if(all.length!==9)out.push('кнопок '+all.length);
        return out.join(', ');
      });
      await t.p.waitForTimeout(700);await t.f.shot(viewport.width+'x'+viewport.height);
      check(!bad,'кнопки помещаются на '+viewport.width+'×'+viewport.height+(bad?': '+bad:''));
      await t.context.close();
    }
    check(!errors.length,'ошибок в консоли нет'+errors.join('; '));
    console.log(log.map(s=>'✓ '+s).join('\n'));
    console.log('PASS · телефон, проверок: '+log.length+(packed?' (файлы из .apk)':''));
  }catch(e){console.log(log.map(s=>'✓ '+s).join('\n'));if(errors.length)console.log('Консоль:',errors);throw e}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
