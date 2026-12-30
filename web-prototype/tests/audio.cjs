// Звук: сэмплы без брака, удар в кадр попадания, голос у каждого действия, музыка по сценам, громкость, старые сохранения.
// node web-prototype/tests/audio.cjs [msedge|chrome] [папка: туда лягут .wav всех персонажей и сцен]
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs');
const synth=require('../synth.js')();
global.window={};require('../sprites.js');
const SPR=window.SPRITES,dir=process.argv[3],done=[];
const check=(ok,msg)=>{assert.ok(ok,msg);done.push(msg)};
const CAST=['pixie','moon','alchemist','swamp_spirit','fire_reaper','irden','bell_ringer',
  'crown_knight','night_hook','scarlet_bell','grave_moth','root_maw'];

// ---------- Сэмплы ----------
const loudest=(d,rate)=>{ // середина самого громкого отрезка в 30 мс
  const w=Math.round(rate*.03);let best=0,at=0;
  for(let o=0;o+w<=d.length;o+=w>>2){let e=0;for(let i=o;i<o+w;i++)e+=d[i]*d[i];if(e>best){best=e;at=o}}
  return at/rate+.015;
};
const made={};
for(const [name,n] of Object.entries(synth.count)){
  if(!dir&&name.startsWith('inst.')&&!/drone|power|lead/.test(name))continue; // инструменты проверяет запись музыки
  made[name]=[];
  for(let v=0;v<n;v++){
    const {rate,data}=synth.render(name+'#'+v);
    let peak=0;for(const x of data){if(!(Math.abs(x)<=1))assert.fail(name+': брак в отсчётах');peak=Math.max(peak,Math.abs(x))}
    assert.ok(peak>.03,name+' слишком тихий');
    if(!/^inst\.(drone|air)$/.test(name))assert.ok(Math.abs(data.at(-1))<.01,name+' обрывается щелчком');
    made[name].push({rate,data});
  }
}
check(true,'сэмплы без брака, перегрузки и щелчков: '+Object.values(made).flat().length);
for(const who of CAST)for(const act of ['spawn','death','hurt','voice'])assert.ok(made[who+'.'+act],who+' молчит: '+act);
const prints=CAST.map(who=>made[who+'.death'][0].data.length+'/'+made[who+'.hurt'][0].data.length);
check(new Set(prints).size===CAST.length,'у '+CAST.length+' персонажей свои голоса появления, боли, гибели и речи');
// [кто, действие, звук, кадр запуска, кадр попадания]. Самое громкое место обязано совпасть с попаданием.
for(const [who,act,name,cue,hit] of [
  ['pixie','spark','spark',2,2],['pixie','nova','nova',0,7],['moon','cut','cut',4,8],['moon','blink','blink',0,7],['moon','orbit','orbit',0,11],
  ['moon','eclipse','eclipse',0,8],['alchemist','throw','throw',4,7],
  ['swamp_spirit','slash','slash',2,4],['swamp_spirit','thrust','thrust',2,4],['fire_reaper','scythe','scythe',2,4],['fire_reaper','fireball_cast','fireball_cast',1,5],
  ['fire_reaper','flame_wave','flame_wave',3,6],['irden','scythe','scythe',2,4],['irden','fireball_cast','fireball_cast',1,5],['irden','flame_wave','flame_wave',3,6],
  ['bell_ringer','swing','swing',2,8],['bell_ringer','crack','crack',0,5],
  ['crown_knight','slash','slash',2,5],['crown_knight','rise','slash',1,4],['crown_knight','breach','breach',1,3],['crown_knight','whirl','whirl',0,10],['crown_knight','rage','rage',0,5],
  ['night_hook','strike','strike',2,5],['night_hook','cast','cast',2,5],['scarlet_bell','mace','mace',2,5],['grave_moth','dive','dive',1,5],['root_maw','bite','bite',2,5],['root_maw','slam','slam',2,6]]){
  const ms=SPR[who==='irden'?'fire_reaper':who].animations[act].frame_ms;
  for(const {rate,data} of made[who+'.'+name]){
    const late=loudest(data,rate)*1000-(hit-cue)*ms;
    assert.ok(late>-75&&late<90,`${who}.${name}: звук расходится с ударом на ${Math.round(late)} мс`);
  }
}
check(true,'удары звучат в кадр попадания');

(async()=>{
  const browser=await chromium.launch({channel:process.argv[2]||'msedge'});
  try{
    const url=pathToFileURL(path.resolve(__dirname,'../index.html')).href,errors=[];
    const open=async(save)=>{
      const p=await (await browser.newContext({viewport:{width:960,height:540}})).newPage();
      p.setDefaultTimeout(60000);
      p.on('pageerror',e=>errors.push(e.message));
      p.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text())});
      if(save)await p.addInitScript(s=>localStorage.setItem('soul-hunting.unit.1',s),JSON.stringify(save));
      await p.goto(url+'?nointro');await p.waitForFunction(()=>G.state==='title');
      return p;
    };
    const wake=async p=>{await p.mouse.click(5,5);await p.waitForFunction(()=>sound.mix?.ctx.state==='running')};
    const ready=p=>p.waitForFunction(()=>sound.total&&Object.keys(sound.bank).length===sound.total);
    const helpers=()=>{
      window.run=(kind,n=1,route=0)=>{
        closePage();G.fade=G.fadeDir=0;G.stop=0;keys.clear();profile=fresh();profile.hero=kind;
        G.run={route,difficulty:0,vow:0,gear:0,end:5,rooms:{},kills:0,types:{},fragments:[],visited:[],cleared:[]};
        startGame(kind);if(n>1)startRoom(n);
        const p=G.player;p.spawning=false;p.action=null;G.enemies=[];G.waves=[[]];G.waveTimer=1e9;G.run.tide=1e9;p.aim={x:p.x+60,y:p.y};
      };
      window.foe=(kind,o={})=>{
        const e=makeActor(kind,G.player.x+40,G.player.y,{team:'enemy',hp:40,...o});
        e.cd=e.cd2=1e9;e.murmur=1e9;e.speed=0;play(e,'idle');G.enemies.push(e);return e;
      };
      window.heard=fn=>{const before={...sound.played};fn();return Object.keys(sound.played).filter(k=>sound.played[k]!==before[k])};
      window.act=(a,go)=>{a.action=null;go();for(let i=0;i<400&&a.action;i++)tickAnim(a,1/60)};
    };

    const main=async()=>{
      const p=await open();
      check(await p.evaluate(()=>!sound.mix),'до первого нажатия звук не просится');
      await wake(p);
      await p.waitForFunction(()=>sound.deck?.name==='title');check(true,'в меню играет своя музыка');
      await ready(p);await p.evaluate(helpers);
      const missing=await p.evaluate(()=>{
        const out=[],need=(who,name,list)=>{if(!list.includes(who+'.'+name))out.push(who+'.'+name+' ← '+list)};
        const rnd=Math.random;let calls=0;
        for(const kind of ['pixie','moon','alchemist','crown_knight','swamp_spirit','fire_reaper']){
          run(kind);const a=G.player;
          const names={pixie:['spark','comet','nova','shine'],moon:['cut','blink','orbit','eclipse'],alchemist:['throw','spray','throw','inspect'],crown_knight:['slash','breach','whirl','rage'],
            swamp_spirit:['slash','thrust','sword_return','vanish'],fire_reaper:['scythe','fireball_cast','flame_wave','ignite']}[kind];
          ['primary','secondary','special','super'].forEach((slot,i)=>need(kind,names[i],heard(()=>act(a,()=>SKILLS[kind][slot](a)))));
          run(kind);const b=G.player;
          need(kind,'spawn',heard(()=>act(b,()=>startAction(b,'spawn'))));
          need(kind,'hurt',heard(()=>hurt(b,1,0,0)));need(kind,'death',heard(()=>{b.action=null;kill(b);tickAnim(b,.02)}));
        }
        // Стражи: Ирден рисуется листом Жнеца, но звучит по-своему
        run('pixie',5);const king=foe('fire_reaper',{boss:true,scale:1.65});
        for(const n of ['scythe','flame_wave','fireball_cast','spawn'])need('irden',n,heard(()=>act(king,()=>startAction(king,n))));
        need('irden','hurt',heard(()=>hurt(king,1,0,0)));king.hp=5;need('irden','rage',heard(()=>swampTick(.016)));
        need('irden','death',heard(()=>{king.action=null;kill(king);tickAnim(king,.02)}));
        run('pixie',3);const bell=foe('bell_ringer',{boss:true,body:22});
        need('bell_ringer','toll',heard(()=>act(bell,()=>toll(bell))));need('bell_ringer','windup',heard(()=>act(bell,()=>toll(bell))));
        need('bell_ringer','swing',heard(()=>act(bell,()=>swingClapper(bell))));need('bell_ringer','hurt',heard(()=>hurt(bell,1,0,0)));
        bell.enraged=true;need('bell_ringer','crack',heard(()=>act(bell,()=>breakBell(bell))));
        need('bell_ringer','toll2',heard(()=>act(bell,()=>toll(bell))));
        // Мир вокруг
        run('alchemist');const m=G.player;m.hp=5;m.energy=3;
        need('world','heal',heard(heal));need('world','soul',heard(()=>takeSoul({type:0})));
        need('alchemist','shatter',heard(()=>{act(m,()=>SKILLS.alchemist.primary(m));for(let i=0;i<60;i++)updateProjectiles(1/60)}));
        need('alchemist','mist',heard(()=>{act(m,()=>SKILLS.alchemist.special(m));for(let i=0;i<60;i++)updateProjectiles(1/60)}));
        need('alchemist','dash',heard(()=>{pressedAt.ShiftLeft=clock();m.recover=0;spiritTick(m,.016,1,0)}));
        need('alchemist','step',heard(()=>{m.action=null;play(m,'run');for(let i=0;i<40;i++){m.anim.t+=17;stepTick(1/60)}}));
        need('world','warn',heard(()=>{G.run.tide=0;m.spawning=false;swampTick(.016)}));need('world','poison',heard(()=>{for(let i=0;i<100;i++)swampTick(.016)}));
        // Звук не трогает случайные числа игры
        Math.random=()=>{calls++;return rnd()};
        sfx('pixie.spark');voiceOf(G.player,'hurt');mixTick();stepTick(.5);Math.random=rnd;
        if(calls)out.push('Math.random ×'+calls);
        return out;
      });
      assert.deepEqual(missing,[]);check(true,'каждый приём, удар и гибель озвучены, случайность боя не тронута');
      // Сцены
      const deck=name=>p.waitForFunction(n=>sound.deck?.name===n,name);
      await p.evaluate(()=>{profile=fresh();profile.wins=1;closePage();G.fade=G.fadeDir=0;enterHall()});await deck('hall');
      assert.equal(await p.evaluate(()=>sound.deck.loops.length),0);
      await p.waitForFunction(()=>sound.mix.wind.gain.value<.005);
      check(await p.evaluate(()=>{ // жители тренируются молча, сам герой слышен
        const a=makeActor('moon',hall.p.x+30,hall.p.y),old=hall.p;
        const other=heard(()=>act(a,()=>startAction(a,'cut')));hall.p=a;
        const own=heard(()=>act(a,()=>startAction(a,'cut')));hall.p=old;
        return !other.length&&own.includes('moon.cut');
      }),'в лобби своя музыка без гула и чужих ударов');
      await p.evaluate(()=>run('pixie',2));await deck('battle');await p.waitForFunction(()=>sound.deck.lit.calm);
      assert.equal(await p.evaluate(()=>!!sound.deck.lit.fight),false);
      await p.evaluate(()=>{foe('swamp_spirit')});await p.waitForFunction(()=>sound.deck.lit.fight&&!sound.deck.lit.calm);
      assert.ok(await p.evaluate(()=>sound.mix.wind.gain.value<.005&&!sound.deck.loops.length&&!sound.count['inst.swampair']));
      check(true,'в бою нет фонового шума');
      check(true,'в болоте тихий перебор, с появлением врагов вступают барабаны и гитары');
      await p.evaluate(()=>{run('pixie',3);window.b=foe('bell_ringer',{boss:true,body:22})});await deck('boss');
      assert.equal(await p.evaluate(()=>!!sound.deck.lit.rage),false);
      await p.evaluate(()=>{b.enraged=true});await p.waitForFunction(()=>sound.deck.lit.rage);
      await p.evaluate(()=>{b.dead=true});await deck('battle');
      await p.evaluate(()=>{run('pixie',5);foe('fire_reaper',{boss:true,scale:1.65})});await deck('boss');
      check(true,'у стражей гитарная музыка, во второй фазе она плотнее, после победы стихает');
      await p.evaluate(()=>{run('pixie',5);finishRun(true)});await deck('won');
      await p.evaluate(()=>{run('pixie',5);finishRun(false)});await deck('lost');
      check(true,'победа и гибель звучат по-разному');
      // Свёрнутая игра молчит
      await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});
      await p.waitForFunction(()=>sound.mix.ctx.state==='suspended');
      await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});
      await p.waitForFunction(()=>sound.mix.ctx.state==='running');check(true,'свёрнутая игра молчит и продолжает после возврата');
    };

    const settingsPage=async()=>{
      // Сохранение до появления звука: настроек громкости в нём нет
      const p=await open({version:1,profile:{hero:'pixie',bank:7,wins:0,runs:0,ranks:{},hearth:0,checkpoint:false},
        options:{detail:true,shake:true,particles:2,fps:false,resolution:0,en:false,bindings:{}}});
      assert.deepEqual(await p.evaluate(()=>[saveWarning,profile.bank,options.music,options.sound]),['',7,3,3]);
      check(true,'старое сохранение читается, громкость 75%');
      await wake(p);await p.waitForFunction(()=>sound.deck);
      await p.evaluate(()=>settings(titleScreen));
      const press=async name=>{await p.evaluate(n=>page.rows.find(r=>r[0].startsWith(n))[1](),name)};
      await press('Музыка');await press('Музыка');await press('Звуки');
      assert.deepEqual(await p.evaluate(()=>[options.music,options.sound,JSON.parse(localStorage.getItem(SAVE_KEY)).options.music]),[0,4,0]);
      await p.waitForFunction(()=>!sound.deck);
      await p.evaluate(()=>{options.sound=0;window.n=sound.voices;sfx('ui.pick')});
      assert.equal(await p.evaluate(()=>sound.voices<=n),true);
      await press('Музыка');await p.waitForFunction(()=>sound.deck?.name==='title');
      check(true,'музыка и звуки выключаются по отдельности, выбор сохраняется');
      if(dir)await p.screenshot({path:path.join(dir,'settings.png')});
      await p.evaluate(()=>{bindings(titleScreen);page.back()});
      assert.match(await p.evaluate(()=>page.rows[page.index][0]),/Управление/);
    };

    // Запись музыки тем же проигрывателем, что и в игре
    const wideness={};
    const record=async(p,jobs)=>{
      for(const [name,layer,sec] of jobs){
        const b64=await p.evaluate(async([name,layer,sec])=>{
          const c=new OfflineAudioContext(2,MIX_RATE*sec,MIX_RATE),m=makeMixer(c);
          for(const g of [m.music,m.musicWet])g.gain.value=.8;
          const d=startDeck(m,name,0);if(layer)light(d,layer,true,0);
          playAhead(d,sec);
          const r=await c.startRendering(),L=r.getChannelData(0),R=r.getChannelData(1),o=new Int16Array(L.length*2);
          for(let i=0;i<L.length;i++){o[2*i]=clamp(L[i],-1,1)*32767;o[2*i+1]=clamp(R[i],-1,1)*32767}
          const u=new Uint8Array(o.buffer);let s='';
          for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));
          return btoa(s);
        },[name,layer,sec]);
        const pcm=Buffer.from(b64,'base64');
        let sum=0,peak=0;for(let i=0;i<pcm.length;i+=2){const v=pcm.readInt16LE(i)/32768;sum+=v*v;peak=Math.max(peak,Math.abs(v))}
        const db=10*Math.log10(sum/(pcm.length/2));
        assert.ok(db>-34&&db<-14&&peak<.98,`${name}: громкость ${db.toFixed(1)} дБ, пик ${peak.toFixed(2)}`);
        let mid=0,side=0;for(let i=0;i<pcm.length;i+=4){const l=pcm.readInt16LE(i),r=pcm.readInt16LE(i+2);mid+=(l+r)**2;side+=(l-r)**2}
        wideness[name]=side/mid;
        if(dir)fs.writeFileSync(path.join(dir,'music-'+name+(layer?'-'+layer:'')+'.wav'),wav(pcm,2,32000));
      }
    };
    const wav=(pcm,channels,rate)=>{
      const h=Buffer.alloc(44);
      h.write('RIFF');h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(channels,22);
      h.writeUInt32LE(rate,24);h.writeUInt32LE(rate*channels*2,28);h.writeUInt16LE(channels*2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);
      return Buffer.concat([h,pcm]);
    };
    if(dir){
      fs.mkdirSync(dir,{recursive:true});
      for(const who of [...CAST,'world']){ // все звуки персонажа подряд, через треть секунды
        const parts=Object.keys(made).filter(k=>k.startsWith(who+'.')).flatMap(k=>made[k].flatMap(({data,rate})=>[data,new Float32Array(rate/3)]));
        const pcm=Buffer.alloc(parts.reduce((n,d)=>n+d.length,0)*2);let o=0;
        for(const d of parts)for(const x of d){pcm.writeInt16LE(Math.round(x*32767),o);o+=2}
        fs.writeFileSync(path.join(dir,'voice-'+who+'.wav'),wav(pcm,1,made[who==='world'?'world.soul':who+'.hurt'][0].rate));
      }
    }
    // В папку пишем примерно по кругу каждой партитуры, для проверки хватает первых тактов
    const cut=dir?1:.3,job=(name,layer,sec)=>[name,layer,Math.round(sec*cut)];
    const studio=async()=>{
      const p=await open();await ready(p);
      await Promise.all([
        [job('title','',62),job('battle','calm',28),job('won','',32)],
        [job('hall','',118),job('boss','rage',56)],
        [job('battle','fight',28),job('boss','',56),job('lost','',38)]].map(jobs=>record(p,jobs)));
    };
    await Promise.all([main(),settingsPage(),studio()]);
    check(true,'все партитуры играют без перегрузки');
    check(wideness.hall>wideness.title*2,'музыка лобби широкая, не моно: '+wideness.hall.toFixed(2)+' против '+wideness.title.toFixed(2)+' в меню');
    assert.deepEqual(errors,[]);
    console.log('PASS · звук\n'+done.map(s=>'  '+s).join('\n'));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
