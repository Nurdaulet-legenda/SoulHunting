// Заставка студии: играет до конца, звуки по кадрам, пропуск, сломанное видео, тестовые адреса, путь приложений, длинный экран.
// node web-prototype/tests/intro.cjs [msedge|chrome] [папка для снимков]
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'../..'),url=pathToFileURL(path.join(root,'web-prototype/index.html')).href;
const ORIGIN='https://game.soul-hunting.invalid/',dir=process.argv[3],done=[];
const check=(ok,msg)=>{assert.ok(ok,msg);done.push(msg)};
(async()=>{
  const browser=await chromium.launch({channel:process.argv[2]||'msedge',args:['--autoplay-policy=no-user-gesture-required']});
  try{
    const errors=[];
    const open=async({to=url,broken,...context}={})=>{
      const c=await browser.newContext({viewport:{width:960,height:540},...context}),p=await c.newPage();
      p.setDefaultTimeout(30000);
      p.on('pageerror',e=>errors.push(e.message));
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
      if(broken)await p.addInitScript(broken);
      // Приложения отдают файлы игры с этого адреса
      if(to.startsWith(ORIGIN))await c.route('**/*',r=>{
        const file=path.join(root,decodeURIComponent(new URL(r.request().url()).pathname));
        return r.fulfill({contentType:{'.png':'image/png','.js':'text/javascript','.html':'text/html','.mp4':'video/mp4'}[path.extname(file)],body:fs.readFileSync(file)});
      });
      await p.goto(to,{waitUntil:'commit'});await p.waitForFunction(()=>typeof G==='object'&&!!G.state);
      return p;
    };
    const at=(p,t)=>p.waitForFunction(t=>intro.t>=t,t),menu=p=>p.waitForFunction(()=>G.state==='title');
    const shot=(p,name)=>dir&&p.screenshot({path:path.join(dir,name+'.png')});
    if(dir)fs.mkdirSync(dir,{recursive:true});

    const whole=async to=>{ // весь ролик: с диска, как в браузере, и с адреса приложений
      const p=await open({to}),app=to.startsWith(ORIGIN),name=app?'app':'file';
      if(app)await p.waitForFunction(()=>sound.mix?.ctx.state==='running');
      await at(p,1.5);
      assert.deepEqual(await p.evaluate(()=>[G.state,page,sound.deck,document.querySelectorAll('canvas').length]),['loading',null,null,3]);
      await shot(p,name+'-hint');await at(p,5.2);await shot(p,name+'-logo');
      await menu(p);
      const r=await p.evaluate(()=>[intro.t,Object.entries(sound.played).filter(([k])=>k.startsWith('intro.')).map(([k,n])=>k.slice(6)+n).join()]);
      assert.ok(r[0]>6.7,'ролик оборвался на '+r[0]);
      assert.equal(r[1],'drop1,rustle1,open1,peek1,jump1,hoof1,letter7,logo1');
      await p.waitForFunction(()=>document.querySelectorAll('canvas').length===2);
      if(app)await p.waitForFunction(()=>sound.deck?.name==='title');
      await p.waitForTimeout(700);await shot(p,name+'-menu');
      check(true,app?'в приложениях ролик идёт до конца, после него вступает музыка меню':'с диска ролик идёт до конца, звуки по кадрам, затем меню');
    };
    const skip=async()=>{
      const p=await open();await at(p,.4);
      await p.keyboard.press('Shift');await p.keyboard.press('AudioVolumeUp');
      assert.ok(await p.evaluate(()=>intro.on),'громкость и Shift не пропускают');
      await p.keyboard.press('Enter');await menu(p);await p.waitForTimeout(600);
      assert.deepEqual(await p.evaluate(()=>[G.state,page.index,page.back,intro.t<3,!!sound.mix]),['title',1,null,true,true]);
      await p.keyboard.press('ArrowDown');assert.equal(await p.evaluate(()=>page.index),2);
      check(true,'клавиша пропускает ролик и не нажимает кнопку меню');
      const m=await open();await at(m,.4);await m.mouse.click(195,331);await menu(m); // на этом месте строка «Настройки»
      await m.waitForTimeout(600);assert.deepEqual(await m.evaluate(()=>[G.state,page.title]),['title','']);
      await m.mouse.click(195,331);assert.equal(await m.evaluate(()=>page.title),'Настройки');
      check(true,'клик пропускает ролик, следующий клик работает в меню');
    };
    const phone=async()=>{
      const p=await open({viewport:{width:915,height:412},deviceScaleFactor:2.625,isMobile:true,hasTouch:true});
      await at(p,5);await shot(p,'phone-logo');
      await p.touchscreen.tap(150,300);await menu(p);await p.waitForTimeout(600);
      assert.deepEqual(await p.evaluate(()=>[G.state,page.title,fingers.size]),['title','',0]);
      const q=await open({viewport:{width:915,height:412},isMobile:true,hasTouch:true});await at(q,.4);
      assert.equal(await q.evaluate(()=>backButton()),true);await menu(q);
      check(true,'на телефоне ролик пропускают касание и кнопка «Назад»');
    };
    const trouble=async()=>{
      const [a,b]=await Promise.all([
        open({broken:()=>{HTMLMediaElement.prototype.play=()=>Promise.reject(new Error('нет кодека'))}}),
        open({broken:()=>{HTMLMediaElement.prototype.play=()=>Promise.resolve()}})]);
      await Promise.all([menu(a),menu(b)]);
      check(true,'сломанное или застрявшее видео не мешает попасть в меню');
      for(const [q,state] of [['?nointro','title'],['?room=1','select'],['?hero=fire_reaper&room=5&demo','play']]){
        await a.goto(url+q);await a.waitForFunction(s=>G.state===s,state);
        assert.deepEqual(await a.evaluate(()=>[intro.on,document.querySelectorAll('canvas').length]),[false,2]);
      }
      check(true,'по тестовым адресам заставки нет');
    };
    await Promise.all([whole(url),whole(ORIGIN+'web-prototype/index.html')]);
    await Promise.all([skip(),phone(),trouble()]);
    assert.deepEqual(errors,[]);
    console.log('PASS · заставка\n'+done.map(s=>'  '+s).join('\n'));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
