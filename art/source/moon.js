// Лунный странник. Рисование непосредственно на пиксельной сетке.
// node art/source/moon.js && node web-prototype/build-sprites.js
// Вид вбок лежит в sheet.png. Остальные ракурсы той же функцией рисует art/source/turn/moon.js.
const {PNG}=require('pngjs');
const fs=require('fs'),path=require('path');
const out=path.resolve(__dirname,'../sprites/moon');
const clips={idle:102,fly:65,cut:33,blink:39,orbit:60,eclipse:65,hurt:36,spawn:62,death:72,watch:110};
const {sin,cos,PI,round,abs,min,max}=Math, tau=2*PI;
const ink=0x09081b,black=0x02040e,shade=0x272048,purple=0x57467f,slate=0x6963ac,
  silver=0xbabbfc,white=0xfffbee,ice=0x82fcf5,gold=0xffcc7e;
const loops=['idle','fly','watch'];
function build(){
  const sheet=new PNG({width:144*15,height:Object.keys(clips).length*144});
  const def={frame_size:[144,144],pivot:[72,72],animations:{}};
  let row=0;
  for(const [name,ms] of Object.entries(clips)){
    def.animations[name]={row,frames:15,frames_per_row:15,frame_ms:ms,loop:loops.includes(name)};
    for(let i=0;i<15;i++)draw(name,i,(x,y,col)=>sheet.data.writeUInt32BE(col*256+255,4*((row*144+72+y)*sheet.width+i*144+72+x)));
    row++;
  }
  fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'sheet.png'),PNG.sync.write(sheet));
  fs.writeFileSync(path.join(out,'sheet.json'),JSON.stringify(def,null,2)+'\n');
}

// Ракурс: c — доля движения вбок, d — к зрителю, turn — куда смотрит (радианы), rest — где висит серп,
// void — сдвиг тьмы под капюшоном, eye — глаза
const SIDE={c:1,d:0,turn:0,rest:.62,void:4,eye:7};
const VIEWS={
  down:{c:0,d:1,turn:PI/2,rest:1.02,void:0,eye:0},downright:{c:.72,d:.7,turn:PI/4,rest:.8,void:2,eye:4},
  upright:{c:.72,d:-.7,turn:-PI/4,rest:.42,back:true,moon:-3},up:{c:0,d:-1,turn:-PI/2,rest:.5,back:true,moon:0}
};
// set(x,y,цвет) ставит точку, начало координат в опорной точке
function draw(name,i,set,V=SIDE){
  const a=tau*i/15, t=i/14, b=sin(t*PI),cut=name==='cut',fly=name==='fly',
    orbit=name==='orbit',blink=name==='blink',ult=name==='eclipse',watch=name==='watch';
  const fade=name==='spawn'?1-t:name==='death'?t:blink?b**5*.94:0;
  function px(x,y,col,fx=false){
    x=round(x);y=round(y);
    if(!fx&&fade>0){
      if(fade>=1||Math.abs(sin(x*21+y*73))<fade)return;
      x+=round(19*fade*sin(y*.52+a));y-=round(fade*16);
      if(fade>.35)col=silver;
    }
    if(x< -72||x>=72||y< -72||y>=72)return;
    set(x,y,col);
  }
  function line(x,y,X,Y,c){
    const n=Math.ceil(Math.hypot(X-x,Y-y))||1;
    for(let j=0;j<=n;j++)px(x+(X-x)*j/n,y+(Y-y)*j/n,c);
  }
  function oval(x,y,w,h,c){
    for(let u=-w;u<=w;u++)for(let v=-h;v<=h;v++)if((u/w)**2+(v/h)**2<=1)px(x+u,y+v,c);
  }
  const push=fly?6:cut?6*sin(t*tau-2)*b:name==='hurt'?-6*b:0,side=V===SIDE;
  const x=round(push*V.c),y=round(2*sin(a)-(ult||orbit?b*9:0)-6+push*V.d*.6);
  const ribbons=()=>{ // спереди и сзади ленты расходятся в стороны и в полёте тянутся назад
    const ty=.62-V.d*(fly?1.35:V.back?.18:.42);
    for(const back of [true,false])for(let k=0;k<2;k++)for(let u=0;u<27;u+=.4){
      const s=k?1:-1,wide=V.c?.35:.75,wave=sin(u*.22-a+k*2)*u/7;
      const xx=x+s*(V.back?6:9)-u*(fly?1.1:.75)*V.c+s*u*wide*(fly?.5:.8)+(abs(ty)>.6?wave:0),v=y+5+k*3+u*ty+(abs(ty)>.6?0:wave),w=1.6-u/20;
      if(back){oval(xx,v,round(w+1),round(w+1),ink);continue}
      for(let q=-w;q<=w;q++)px(xx+q,v+(abs(ty)>.6?0:1),k?purple:slate);
      px(xx-w,v,k?silver:ice);
    }
  };
  // The two ribbons follow different phases behind the hood.
  if(!side&&!V.back)ribbons();
  if(side)for(let k=0;k<2;k++)for(let u=0;u<31;u++){
    const v=y+4+k*6+u*.46+sin(u*.22-a+k)*u/5;
    const xx=x-u*(fly?1.65:1.1);
    line(xx,v,xx,v+5-u/6,ink);
    line(xx,v+1,xx,v+3-u/10,k?purple:slate);
    px(xx,v+1,k?silver:ice);
  }
  const theta=blade();
  if(V.back&&sin(theta)<.55)sickle();
  for(let u=-10;u<=9;u++){
    const len=round(26+6*sin(u*1.91)+2*cos(a+u));
    for(let v=3;v<len;v++){
      const sway=sin(v*.18+a)*v*.13;
      const xx=x+u*(1-v/45)+sway-(fly?.7:.22)*v*V.c;
      px(xx,y+v,u%3===0?slate:u%2?ink:shade);
    }
  }
  // Asymmetrical split cowl and the ivory crescent around the black void.
  oval(x,y-3,16,17,ink);oval(x,y-4,15,16,shade);oval(x+(side?1:V.back?-1:V.void/3),y-5,13,15,purple);
  if(V.back)hoodBack();
  else{oval(x+V.void,y-2,11,14,ink);oval(x+V.void*1.25,y-1,10,13,black)}
  if(!side&&!V.back)hoodFront();
  if(side)for(let j=0;j<4;j++)for(let v=0;v<22;v++){
    px(x-13+j*3+v*.25+sin(v*.2+a),y-8+v,j===0?slate:shade);
  }
  if(side)for(let v=-17;v<=15;v++){
    const u=x-15+v*v*.047;
    line(u,y+v-5,u+Math.max(0,4-Math.abs(v)*.23),y+v-5,silver);
    px(u,y+v-5,white);
  }
  if(V.back){line(x-9,y+10,x,y+13,gold);line(x,y+13,x+9,y+10,gold);ribbons()}
  else{
    const e=x+V.eye,g=x+round(V.void*(side?0:.8));
    for(let v=-6;v<=7;v++){
      const w=Math.max(0,4-Math.abs(v)*.62);
      line(e-w,y+v-2,e+w,y+v-2,white);
    }
    line(e,y-5,e,y,ink);px(e,y-2,ice);
    line(x-8,y+8,g,y+14,gold);line(g,y+14,x+9,y+(side?9:8),gold);
    oval(g,y+14,2,3,ink);oval(g,y+14,1,2,ice);
  }
  if(!V.back||sin(theta)>=.55)sickle();
  // The outer edge of the sickle traces the same arc as the strike.
  function blade(){
    const w=min(1,i/2,(14-i)/3); // замах начинается из стойки и в неё возвращается
    if(cut){const q=[-.3,-.7,-1.3,-1.75,-1.9,-1.65,-1.1,-.57,0,.47,.94,1.25,1.11,.85,.58][i];return side?q:V.rest+(q+V.turn-V.rest)*w}
    return orbit?2*a:watch?a:ult?V.rest-(side?.02:0)-2.1*b:V.rest+.17*cos(a);
  }
  // Капюшон спереди: складки по обе стороны, свет слева
  function hoodFront(){
    for(let j=0;j<2;j++)for(let v=0;v<20;v++){
      px(x-13+j*2+v*.2+sin(v*.2+a),y-7+v,j===0?slate:shade);
      px(x+13-j*2-v*.2-sin(v*.2+a)+V.void*.4,y-7+v,shade);
    }
    for(let v=-17;v<=15;v++){
      const u=x-15+v*v*.047;
      line(u,y+v-5,u+max(0,(V.c?3.2:2.4)-abs(v)*.2),y+v-5,silver);px(u,y+v-5,white);
    }
  }
  // Капюшон сзади: складки сходятся к вороту, на спине полумесяц
  function hoodBack(){
    for(let j=-4;j<=4;j++)for(let v=0;v<24;v++){
      const k=v/24,q=j*3.1*(1-.35*k*k)+V.moon*(1-abs(j)/5)+sin(v*.2+a+j)*.5;
      if(abs(q)<13-k*3)px(x+q,y-12+v+abs(j),j<-2?slate:j%2?shade:ink);
    }
    for(let v=-9;v<=9;v++){ // полумесяц рогами вправо
      const o=Math.sqrt(max(0,90-v*v)),n=v*v<52?Math.sqrt(52-v*v)-3.4:-99,l=x+V.moon-o*(V.c?.86:1),r=n<-90?l+2:x+V.moon-n*(V.c?.86:1);
      line(l,y+v-5,min(r,x+V.moon+5),y+v-5,silver);px(l,y+v-5,white);
    }
    for(let v=-17;v<=8;v++)px(x-15+v*v*.047,y+v-5,v<-2?white:silver);
  }
  function sickle(){
  const reach=orbit?48:cut?21+22*b:watch?30:21;
  const sx=x+cos(theta)*reach,sy=y+8+sin(theta)*reach;
  if(cut&&i>=6&&i<=11)for(let j=0;j<80;j++)px(x+cos(theta-j*.018)*53,y+8+sin(theta-j*.018)*53,j%3?ice:purple);
  if(!orbit&&!watch){
    line(x+3,y+10,sx,sy,ink);line(x+4,y+11,sx,sy+1,slate);
  }
  for(let j=-21;j<=21;j++){
    const angle=theta+j*.087;
    for(let w=0;w<=4-Math.abs(j)*.18;w++){
      px(sx+cos(angle)*(12-w),sy+sin(angle)*(12-w),w===0?white:w===1?ice:slate);
    }
  }
  oval(sx,sy,2,2,ink);px(sx,sy,gold);
  }
  for(let j=0;j<(fade||ult?34:6);j++){
    const angle=j*2.4+a, r=21+j%7+fade*23+(ult?26*b:0);
    px(x+cos(angle)*r,y+sin(angle)*r,j%2?silver:ice,true);
  }
}
if(require.main===module)build();
module.exports={clips,loops,draw,VIEWS};
