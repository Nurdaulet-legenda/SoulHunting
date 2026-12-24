// Лунный странник. Рисование непосредственно на пиксельной сетке.
// node art/source/moon.js && node web-prototype/build-sprites.js
const {PNG}=require('pngjs');
const fs=require('fs'),path=require('path');
const out=path.resolve(__dirname,'../sprites/moon');
fs.mkdirSync(out,{recursive:true});
const clips={idle:102,fly:65,cut:33,blink:39,orbit:60,eclipse:65,hurt:36,spawn:62,death:72,watch:110};
const sheet=new PNG({width:144*15,height:Object.keys(clips).length*144});
const def={frame_size:[144,144],pivot:[72,72],animations:{}};
const {sin,cos,PI,round}=Math, tau=2*PI;
const ink=0x09081b,black=0x02040e,shade=0x272048,purple=0x57467f,slate=0x6963ac,
  silver=0xbabbfc,white=0xfffbee,ice=0x82fcf5,gold=0xffcc7e;
let row=0;
for(const [name,ms] of Object.entries(clips)){
  def.animations[name]={row,frames:15,frames_per_row:15,frame_ms:ms,loop:['idle','fly','watch'].includes(name)};
  for(let i=0;i<15;i++)draw(name,i);
  row++;
}
fs.writeFileSync(path.join(out,'sheet.png'),PNG.sync.write(sheet));
fs.writeFileSync(path.join(out,'sheet.json'),JSON.stringify(def,null,2)+'\n');

function draw(name,i){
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
    sheet.data.writeUInt32BE(col*256+255,4*((row*144+72+y)*sheet.width+i*144+72+x));
  }
  function line(x,y,X,Y,c){
    const n=Math.ceil(Math.hypot(X-x,Y-y))||1;
    for(let j=0;j<=n;j++)px(x+(X-x)*j/n,y+(Y-y)*j/n,c);
  }
  function oval(x,y,w,h,c){
    for(let u=-w;u<=w;u++)for(let v=-h;v<=h;v++)if((u/w)**2+(v/h)**2<=1)px(x+u,y+v,c);
  }
  const x=round(fly?6:cut?6*sin(t*tau-2)*b:name==='hurt'?-6*b:0);
  const y=round(2*sin(a)-(ult||orbit?b*9:0)-6);
  // The two ribbons follow different phases behind the hood.
  for(let k=0;k<2;k++)for(let u=0;u<31;u++){
    const v=y+4+k*6+u*.46+sin(u*.22-a+k)*u/5;
    const xx=x-u*(fly?1.65:1.1);
    line(xx,v,xx,v+5-u/6,ink);
    line(xx,v+1,xx,v+3-u/10,k?purple:slate);
    px(xx,v+1,k?silver:ice);
  }
  for(let u=-10;u<=9;u++){
    const len=round(26+6*sin(u*1.91)+2*cos(a+u));
    for(let v=3;v<len;v++){
      const side=sin(v*.18+a)*v*.13;
      const xx=x+u*(1-v/45)+side-(fly?.7:.22)*v;
      px(xx,y+v,u%3===0?slate:u%2?ink:shade);
    }
  }
  // Asymmetrical split cowl and the ivory crescent around the black void.
  oval(x,y-3,16,17,ink);oval(x,y-4,15,16,shade);oval(x+1,y-5,13,15,purple);
  oval(x+4,y-2,11,14,ink);oval(x+5,y-1,10,13,black);
  for(let j=0;j<4;j++)for(let v=0;v<22;v++){
    px(x-13+j*3+v*.25+sin(v*.2+a),y-8+v,j===0?slate:shade);
  }
  for(let v=-17;v<=15;v++){
    const u=x-15+v*v*.047;
    line(u,y+v-5,u+Math.max(0,4-Math.abs(v)*.23),y+v-5,silver);
    px(u,y+v-5,white);
  }
  for(let v=-6;v<=7;v++){
    const w=Math.max(0,4-Math.abs(v)*.62);
    line(x+7-w,y+v-2,x+7+w,y+v-2,white);
  }
  line(x+7,y-5,x+7,y,ink);px(x+7,y-2,ice);
  line(x-8,y+8,x,y+14,gold);line(x,y+14,x+9,y+9,gold);
  oval(x,y+14,2,3,ink);oval(x,y+14,1,2,ice);
  // The outer edge of the sickle traces the same arc as the strike.
  const theta=cut?[-.3,-.7,-1.3,-1.75,-1.9,-1.65,-1.1,-.57,0,.47,.94,1.25,1.11,.85,.58][i]:
    orbit?2*a:watch?a:ult?.6-2.1*b:.62+.17*cos(a);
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
  for(let j=0;j<(fade||ult?34:6);j++){
    const angle=j*2.4+a, r=21+j%7+fade*23+(ult?26*b:0);
    px(x+cos(angle)*r,y+sin(angle)*r,j%2?silver:ice,true);
  }
}
