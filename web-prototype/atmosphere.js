'use strict';
const frost = '#9affe9', pearl = '#e4eef6', dim = '#9eb1cb', gold = '#f7d6a0';
function glow(c,x,y,r,color,opacity=1) {
  c.save(); c.translate(x,y); c.globalAlpha *= opacity;
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,color); g.addColorStop(1,color+'00');
  c.fillStyle=g; c.fillRect(-r,-r,2*r,2*r); c.restore();
}
function mist(c,x,y,w,h,alpha) {
  c.save(); c.translate(x,y); c.scale(w,h); glow(c,0,0,1,'#95f3ff',alpha); c.restore();
}
function motes(c,t,w=640,h=360) {
  for(let i=0;i<options.particles*(options.detail?41:17);i++){
    const x=(i*271.3+Math.sin(t*.55+i)*12+w)%w, y=h-((i*119.43+t*(5+i%11))%h);
    const a=.52+.41*Math.sin(i+t*1.7);
    c.globalAlpha=a; c.fillStyle=i%6?frost:gold;
    if(i%8===0) glow(c,x,y,7,'#57ffe5',.7);
    c.fillRect(Math.round(x),Math.round(y),1,i%8?1:2);
  }
  c.globalAlpha=1;
}
function gem(c,x,y,r,col=frost){
  c.save(); c.translate(x,y); c.scale(.68,1); c.rotate(Math.PI/4);
  c.fillStyle=col; c.fillRect(-r/2,-r/2,r,r); c.restore();
}
function label(c,s,x,y,size=12,color=pearl,font='Georgia',align='center'){
  c.save(); c.fillStyle=color; c.font=size+'px '+font;
  c.textAlign=align; c.textBaseline='middle'; c.shadowColor='#000914'; c.shadowBlur=3*S;
  c.fillText(s,x,y); c.restore();
}
function rule(c,x,y,width){
  const g=c.createLinearGradient(x-width,y,x+width,y);
  g.addColorStop(0,'#9fffee00');g.addColorStop(.5,'#9fffee');g.addColorStop(1,'#9fffee00');
  c.fillStyle=g; c.fillRect(x-width,y,width*2,.6); gem(c,x,y,5);
  for(const side of [-1,1])gem(c,x+side*9,y,2.6);
}
function night(c){
  const t=G.time, depth=(mouse.sx-320)/100+Math.sin(t*.21);
  c.imageSmoothingEnabled=true;
  c.drawImage(G.night,-5+depth,-3,650,366);
  c.imageSmoothingEnabled=false;
  if(options.detail) {
    for(let i=0;i<8;i++) mist(c,410+Math.sin(i*5+t*.15)*107,185+13*Math.sin(t*.38+i),105,10,.18);
    for(let i=0;i<5;i++) mist(c,460+Math.sin(t*.07+i)*99,69+i*12,73,3,.22);
    glow(c,620,224,34,'#ff9028',.29+.07*Math.sin(t*12));
  }
  const x=413+depth*1.5;
  glow(c,x,216,72,'#99fffa',.39);
  mist(c,x,279,40,5,.46);
  const a=SPR.swamp_spirit.animations.idle;
  drawSprite(c,frameRect(SPR.swamp_spirit,'idle',Math.floor(t*1000/a.frame_ms)%a.frames),
    x,211+Math.sin(t*2)*3,false,1.35,1,false);
  if(options.particles) for(let i=0;i<6;i++) {
    const u=(i*.164+t*.049)%1, px=296+i*54+Math.cos(t+i)*13+depth*2, py=325-158*u;
    c.globalAlpha=Math.sin(u*Math.PI);
    glow(c,px,py,13,'#35fff4',.8);
    gem(c,px,py,4,'#ecffff');
    for(let j=1;j<=6;j++)gem(c,px+Math.sin(j*.4+t*3)*j*.5,py+j,2-j*.3);
  }
  c.globalAlpha=1; motes(c,t);
}
function wordmark(c,x,y) {
  c.save(); c.translate(x,y);
  const g=c.createLinearGradient(0,-34,0,49);
  g.addColorStop(0,'#b3e1e7');g.addColorStop(.45,'#fffef4');g.addColorStop(.7,'#dceff3');g.addColorStop(1,'#63c4c8');
  c.textAlign='center'; c.fillStyle=g; c.shadowColor='#479aa4'; c.shadowBlur=S*8;
  c.font='53px Georgia'; c.fillText('SOUL',0,4);
  c.font='36px Georgia'; c.fillText('HUNTING',0,39);
  c.shadowBlur=0;
  rule(c,0,56,101);
  for(const d of [-1,1]) {
    c.strokeStyle='#98d5d8'; c.lineWidth=.65;
    c.beginPath();c.moveTo(d*6,-40);c.quadraticCurveTo(d*24,-51,d*45,-38);
    c.quadraticCurveTo(d*28,-47,d*17,-39);c.lineTo(d*6,-40);c.stroke();
    gem(c,52*d,-36,3);
  }
  gem(c,0,-43,12); gem(c,0,-43,7,'#092437'); gem(c,0,-43,3);
  c.restore();
}
