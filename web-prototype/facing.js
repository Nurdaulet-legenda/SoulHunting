'use strict';
// Куда смотрит персонаж. Пять нарисованных сторон от «вверх» до «вниз», влево отражаем.
// Пустая строка — авторский вид вбок. Ракурсы называются idle_up, run_downright и так далее:
// Мирона рисует art/source/alchemist.js, остальных art/source/turn.js.
const SIDES=['up','upright','','downright','down'];
const LOOK={up:[0,-1],upright:[Math.SQRT1_2,-Math.SQRT1_2],'':[1,0],downright:[Math.SQRT1_2,Math.SQRT1_2],down:[0,1]};
function turnTo(a,dx,dy){
  if(!a.def.animations.idle_down){if(dx)a.flip=dx<0;return} // ракурсов нет, только влево и вправо
  if(Math.hypot(dx,dy)<.5)return;
  if(dx)a.flip=dx<0;
  const turn=Math.atan2(dy,Math.abs(dx))/(Math.PI/4)+2;
  // Небольшой запас, чтобы герой не дрожал на границе двух сторон
  if(Math.abs(turn-SIDES.indexOf(a.side||''))>.6)a.side=SIDES[Math.round(turn)];
}
const sideAnim=(a,name=a.anim.name)=>a.side&&a.def.animations[name+'_'+a.side]?name+'_'+a.side:name;
// Анфас и со спины рисунок не отражаем: меч, лупа и цепь остаются в своей руке
const mirrored=a=>a.side==='up'||a.side==='down'?false:a.flip;
// Удары идут туда, куда повёрнут рисунок: единичный вектор взгляда и точка впереди на расстоянии ox
function facing(a){const [x,y]=LOOK[a.side||''];return [a.flip?-x:x,y]}
function ahead(a,ox,oy=0){const [x,y]=facing(a);return [a.x+x*ox*a.scale,a.y+(y*ox+oy)*a.scale]}
// Насколько цель в стороне от линии взгляда. Сзади — бесконечно далеко.
function offLine(a,dx,dy){const [x,y]=facing(a);return dx*x+dy*y>0?Math.abs(dy*x-dx*y):Infinity}
// Предупреждение на полу: место, куда придётся удар
function drawStrikeSign(c,a){
  const s=a.scale,[x,y]=ahead(a,32,FOOT),down=Math.abs(facing(a)[1]);
  c.strokeStyle='#ff926b';c.lineWidth=1;
  c.beginPath();c.ellipse(x,y,(38-8*down)*s,(12+14*down)*s,0,0,7);c.stroke();
}
