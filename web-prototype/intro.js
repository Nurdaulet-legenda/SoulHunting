'use strict';
// Заставка студии при каждом запуске. Видео автора art/intro/datadir.mp4 без звука, звуки к нему рассчитывает synth.js.
// Пропускается клавишей, мышью или касанием. Если видео не открылось или застряло, сразу появляется меню.
// По адресу с параметрами (?room=, ?hero=, ?nointro) заставки нет: такие адреса нужны для проверки.
const intro={on:!location.search,t:0,skip(){}};
// [секунда видео, звук intro.*, полутоны]
const INTRO_SOUNDS=[[.52,'drop'],[.9,'rustle'],[1.38,'open'],[1.68,'peek'],[3.2,'jump'],[3.63,'hoof'],
  ...[-12,-8,-5,0,4,7,12].map((n,i)=>[3.86+i*.07,'letter',n]),[4.65,'logo']];

// Обещание выполняется, когда пора показать меню
function playIntro(){
  if(!intro.on)return;
  const video=document.createElement('video'),view=document.createElement('canvas'),c=view.getContext('2d');
  view.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;background:#000;cursor:none;transition:opacity .4s';
  document.body.append(view);
  video.muted=video.playsInline=true;
  return new Promise(done=>{
    const inputs=['keydown','mousedown','touchstart'];
    let url='',last=performance.now(),still=0,next=0;
    const end=()=>{
      if(!intro.on)return;
      intro.on=false;video.pause();
      for(const name of inputs)removeEventListener(name,press,true);
      view.style.pointerEvents='none';view.style.opacity=0;
      setTimeout(()=>{view.remove();URL.revokeObjectURL(url)},450);
      done();
    };
    // Нажатие только пропускает заставку, до кнопок меню оно не доходит
    const press=e=>{
      if(/^(F\d|Alt|Shift|Control|Meta|Audio|Media)/.test(e.key))return; // полный экран, громкость, переключение окон
      e.preventDefault();e.stopImmediatePropagation();end();
    };
    for(const name of inputs)addEventListener(name,press,{capture:true,passive:false});
    intro.skip=end;

    const draw=()=>{
      const dpr=devicePixelRatio||1,W=Math.round(innerWidth*dpr),H=Math.round(innerHeight*dpr);
      if(view.width!==W||view.height!==H){view.width=W;view.height=H}
      const vw=video.videoWidth,vh=video.videoHeight,k=Math.min(W/vw,H/vh);
      const w=Math.round(vw*k),h=Math.round(vh*k),x=W-w>>1,y=H-h>>1;
      // Поля вокруг видео продолжают его крайние точки, иначе на длинном экране виден шов
      if(x){c.drawImage(video,1,0,1,vh,0,0,x+1,H);c.drawImage(video,vw-2,0,1,vh,x+w-1,0,W-x-w+1,H)}
      if(y){c.drawImage(video,0,1,vw,1,0,0,W,y+1);c.drawImage(video,0,vh-2,vw,1,0,y+h-1,W,H-y-h+1)}
      c.drawImage(video,x,y,w,h);
      const a=clamp(intro.t-.9,0,1)*clamp(3.6-intro.t,0,1)*.5;
      if(!a)return;
      c.globalAlpha=a;c.fillStyle='#e6e1f5';c.textAlign='right';c.font=Math.round(H/40)+'px "Segoe UI", system-ui, sans-serif';
      c.fillText(touch.on?tr('Коснись, чтобы пропустить','Tap to skip'):tr('Любая клавиша — пропустить','Press any key to skip'),W-H/24,H-H/24);
      c.globalAlpha=1;
    };
    const tick=now=>{
      if(!intro.on)return;
      still=video.currentTime===intro.t?still+Math.min(.1,(now-last)/1000):0;
      last=now;intro.t=video.currentTime;
      if(video.ended||still>3)return end();
      if(video.readyState>1)draw();
      for(;next<INTRO_SOUNDS.length&&INTRO_SOUNDS[next][0]<=intro.t;next++){
        const [,name,n=0]=INTRO_SOUNDS[next];
        sfx('intro.'+name,{rate:2**(n/12),drift:0});
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    // Приложения отдают файлы без перемотки, поэтому видео сначала целиком читается в память. С диска браузер открывает его сам.
    const file='../art/intro/datadir.mp4';
    (location.protocol==='file:'?Promise.resolve(file):fetch(file).then(r=>{
      if(!r.ok)throw Error('Нет видео заставки');
      return r.arrayBuffer();
    }).then(data=>url=URL.createObjectURL(new Blob([data],{type:'video/mp4'}))))
      .then(src=>{
        video.src=src;
        // Там, где звук разрешён сразу, даём первому удару рассчитаться, но не дольше секунды
        const until=performance.now()+900;
        return new Promise(ready=>{
          const look=()=>!sound.mix||sound.bank['intro.drop#0']||performance.now()>until?ready():setTimeout(look,20);
          look();
        });
      }).then(()=>intro.on&&video.play()).catch(end);
  });
}
