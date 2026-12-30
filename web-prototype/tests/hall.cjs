// node web-prototype/tests/hall.cjs [msedge|chrome] [папка для снимков]
// Лобби: столкновения с рисунком, путь к каждой точке и вокруг пруда, камера, покупки, духи, вход в ворота.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({channel:process.argv[2]||'msedge'});
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720}});
    p.setDefaultTimeout(12000);
    const errors=[],dir=process.argv[3];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    const shot=async name=>{if(dir)await p.screenshot({path:path.join(dir,name+'.png')})};
    await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href+'?nointro');
    await p.waitForFunction(()=>G.state==='title');
    await p.evaluate(()=>{
      closePage();profile=fresh();profile.wins=1;profile.bank=100;save();enterHall();
      for(let i=0;i<90;i++)update(1/60);
    });
    await shot('hall-enter');
    const log=await p.evaluate(()=>{
      const out=[],check=(x,msg)=>{if(!x)throw Error(msg);out.push(msg)};
      check(hall.residents.map(n=>n.kind).join()==='moon,alchemist','в зале только герои, монстров нет');
      const place=(x,y)=>{hall.p.x=x;hall.p.y=y};
      // Все места, куда можно встать, находим самим движением: по шагу в четыре стороны.
      const steps={KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0]},seen=new Map(),queue=[[circle.x,circle.y]];
      const cell=(x,y)=>Math.round(x/5)+','+Math.round(y/5);
      seen.set(cell(...queue[0]),queue[0]);
      const homesOf=hall.residents.map(n=>[n,n.x,n.y]);
      for(const [x,y] of queue)for(const code in steps){
        place(x,y);keys.add(code);
        for(let i=0;i<3;i++)updateHall(1/60);
        keys.delete(code);
        for(const [n,nx,ny] of homesOf){n.x=nx;n.y=ny;n.timer=9;n.goal=nx}
        const id=cell(hall.p.x,hall.p.y);
        if(!seen.has(id)){seen.set(id,[hall.p.x,hall.p.y]);queue.push([hall.p.x,hall.p.y])}
      }
      const spotsSeen=[...seen.values()];
      check(spotsSeen.length>5000,'пол свободен, клеток '+spotsSeen.length);
      const e=.01; // герой может стоять ровно на линии стены
      check(spotsSeen.every(([x,y])=>x>=20-e&&x<=618+e&&y>=64-e&&y<=706+e),'герой не выходит за стены');
      check(spotsSeen.every(([x,y])=>y<=326+e||y>=404-e||(x>=290-e&&x<=349+e)),'между залом и садом только лестница');
      check(!spotsSeen.some(([x,y])=>Math.hypot((x-322)/195,(y-545)/84)<1&&!(x>=290-e&&x<=347+e&&y<=468+e)),'герой не ходит по воде');
      check(!spotsSeen.some(([x,y])=>braziers.some(([a,b])=>Math.hypot((x-a)/13,(y-b)/9)<.95)),'герой не стоит на жаровнях');
      for(const [name,x,y] of [['причал',320,464],['алтарь с книгой',556,470],['правый берег',555,560],['нижний берег',320,680],['левый берег',85,560],['водопад',80,488],['окно слева от лестницы',160,430]])
        check(spotsSeen.some(q=>Math.hypot(q[0]-x,q[1]-y)<8),'можно дойти: '+name);
      const w=VIEW_W/HALL_ZOOM,h=VIEW_H/HALL_ZOOM;
      check(spotsSeen.every(([x,y])=>{
        place(x,y);const v=hallView();
        return v.x>=0&&v.y>=0&&v.x+w<=HALL_W+e&&v.y+h<=HALL_H+e&&x-v.x>15&&v.x+w-x>15&&y-v.y>45&&v.y+h-y>8;
      }),'герой всегда в кадре, за краем рисунка пусто не видно');
      check(!spotsSeen.some(([x,y])=>(x<107&&y>293&&y<340)||(x>533&&y>289&&y<340)),'герой не заходит на мебель в углах');
      check(!spotsSeen.some(([x,y])=>candles.some(([a,b])=>Math.hypot((x-a)/13,(y-b)/9)<.95)),'герой не стоит на свечах');
      for(const s of [...spots,...hall.residents]){
        const found=spotsSeen.some(([x,y])=>{place(x,y);return hallTarget()===s});
        check(found,'доступно: '+(s.name||s.kind));
      }
      // Прямой путь вверх из круга ведёт к воротам и не застревает на свече
      place(circle.x,circle.y);keys.add('KeyW');
      let frames=0;while(hallTarget()!==gate&&frames<200){update(1/60);frames++}
      for(let i=0;i<20;i++)update(1/60);
      keys.clear();check(hallTarget()===gate&&hall.p.y<70,'вверх из круга до ворот, кадров '+frames);
      // Спуск по лестнице: камера едет за героем плавно и догоняет его
      place(circle.x,276);hall.cam=hallView();keys.add('KeyS');
      let jump=0,startY=hall.cam.y;
      for(let i=0;i<110;i++){const y=hall.cam.y;update(1/60);jump=Math.max(jump,hall.cam.y-y)}
      keys.clear();for(let i=0;i<60;i++)update(1/60);
      check(hall.p.y>460&&hall.cam.y-startY>150&&jump<4&&Math.abs(hall.cam.y-hallView().y)<1,'камера следует за героем на причал');
      // Покупки
      const buy=(name,bank)=>{
        const s=spots.find(n=>n.name===name);place(s.x,s.y);hallWalls(hall.p);
        check(hallTarget()===s,name+': F срабатывает у предмета');
        hallAction();page.rows[0][1]();closePage();
        check(profile.bank===bank,name+': осталось душ '+bank);
      };
      buy('Круг душ',96);buy('Оружейная',88);buy('Котёл',76);
      check(profile.ranks.pixie===1&&profile.blades.pixie===1&&profile.hearth===1,'ранг, закалка и котёл сохранены');
      const s=spots.find(n=>n.name==='Котёл');s.use();
      check(!page.rows[0][1]&&s.hint==='Котёл пробуждён','котёл нельзя купить дважды');closePage();
      profile.bank=0;circleMenu();check(!page.rows[0][1],'без душ улучшение закрыто');closePage();
      profile.bank=76;runes();page.back();check(!page,'руны закрываются в зал');
      return out;
    });
    const at=(x,y)=>p.evaluate(([x,y])=>{closePage();hall.p.x=x;hall.p.y=y;hall.moved=true;hall.time=9;for(let i=0;i<20;i++)update(1/60);hall.cam=hallView()},[x,y]);
    const near=kind=>p.evaluate(k=>{const n=hall.residents.find(n=>n.kind===k);return [n.x,n.y+26]},kind);
    for(const [name,x,y] of [['circle',320,180],['gate',320,66],['armory',548,76],['alchemy',96,76],['cauldron',114,300],['stairs',320,372],['dock',320,464],['altar',556,470],['pillar',604,535],['shore',320,680],['waterfall',84,490],['spirit',...await near('moon')]]){
      await at(x,y);await p.waitForTimeout(60);await shot('hall-'+name);
    }
    await p.evaluate(()=>armoryMenu());await p.waitForTimeout(300);await shot('hall-menu');
    await at(320,180);
    await p.evaluate(()=>{hall.pulse=.7});await p.waitForTimeout(30);await shot('hall-pulse');
    const ms=await p.evaluate(()=>{const t=performance.now();for(let i=0;i<120;i++)render();return (performance.now()-t)/120});
    // Смена облика и вход в портал настоящими клавишами
    await at(...await near('moon'));await p.keyboard.press('f');await p.keyboard.press('Enter');
    await p.waitForFunction(()=>profile.hero==='moon'&&!hall.phase);
    await at(320,70);await p.keyboard.press('f');
    assert.equal(await p.evaluate(()=>page.title),'Врата прилива');
    await p.evaluate(()=>page.rows[4][1]());
    await p.waitForFunction(()=>hall.travel?.t>.5);await shot('hall-travel');
    await p.waitForFunction(()=>G.state==='play'&&!G.fadeDir);
    assert.equal(await p.evaluate(()=>G.hero+G.player.scale+(G.player.energy>=3)),'moon1true');
    assert.deepEqual(errors,[]);
    console.log(log.map(s=>'✓ '+s).join('\n'));
    console.log('PASS · зал, проверок: '+log.length+', кадр зала '+ms.toFixed(1)+' мс');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
