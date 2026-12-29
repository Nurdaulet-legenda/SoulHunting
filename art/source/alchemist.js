// Мирон Медник: ракурсы, которых нет на авторском листе. Анфас, вполоборота к нам, вполоборота от нас, со спины.
// node art/source/alchemist.js && node web-prototype/build-sprites.js
// Авторский sheet.png только читаем: из него взяты волосы, лупа, трубки, пар, пробирка и палитра.
// Вид вбок остаётся авторским. Движения, число кадров и интервалы те же, меняется только сторона.
const {PNG}=require('pngjs');
const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'../sprites128/alchemist'),out=process.argv[2]||dir;
const src=PNG.sync.read(fs.readFileSync(path.join(dir,'sheet.png')));
const base=JSON.parse(fs.readFileSync(path.join(dir,'sheet.json'),'utf8')).animations;
const F=128,COLS=16;
const {sin,cos,PI,round,abs,min,max,hypot,floor,ceil}=Math;
const palette={
  '#':0x130f20,m:0x662f36,o:0xd85a24,O:0xff9337,z:0xffcf66,b:0x583136,n:0x94502f,t:0xc67b39,y:0xf7b84f,Y:0xfff1a5,
  c:0xfff6db,g:0xc5c9d4,V:0x8186a5,v:0x535579,p:0x433045,d:0x123448,e:0x195566,k:0x178889,a:0x22d3ba,A:0x77fff0,
  G:0x6bff96,L:0xbcff90,s:0xffa66e,S:0xffd59a,q:0xd87a54,r:0xa5564c,W:0xffffff
};
const letters=Object.fromEntries(Object.entries(palette).map(([k,v])=>[v,k]));

// ---------- Кадр и кисти ----------
let img; // RGBA одного кадра
const put=(x,y,rgba)=>{x=round(x);y=round(y);if(x>=0&&x<F&&y>=0&&y<F)img[y*F+x]=rgba>>>0;
  else throw Error('пиксель за кадром '+x+','+y)};
const dot=(x,y,ch)=>put(x,y,palette[ch]*256+255);
const stamp=(rows,x,y,mirror=false)=>rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
  if(ch!=='.'&&ch!==' ')dot(x+(mirror?row.length-1-i:i),y+j,ch)}));
// Непрозрачные пиксели авторского кадра буквами палитры
function cut(frame,x,y,w,h){
  const ox=frame%8*F,oy=floor(frame/8)*F;
  return Array.from({length:h},(_,j)=>Array.from({length:w},(_,i)=>{
    const p=4*((oy+y+j)*src.width+ox+x+i);
    return src.data[p+3]<255?'.':letters[src.data.readUInt32BE(p)>>>8]||'.';
  }).join(''));
}
// Трапеция с контуром: одежда. shade получает долю ширины 0..1 и строку.
function trap(y0,y1,l0,r0,l1,r1,shade){
  for(let y=y0;y<=y1;y++){
    const k=(y-y0)/max(1,y1-y0),l=round(l0+(l1-l0)*k),r=round(r0+(r1-r0)*k);
    for(let x=l;x<=r;x++)dot(x,y,x===l||x===r||y===y1?'#':shade((x-l)/(r-l),y));
  }
}
// Ломаная толщиной 2r с контуром. Свет слева сверху.
function limb(points,r,shade){
  const near=(x,y)=>{
    let best=[99];
    for(let i=1;i<points.length;i++){
      const [ax,ay]=points[i-1],[bx,by]=points[i],dx=bx-ax,dy=by-ay;
      const u=min(1,max(0,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
      const px=x-ax-dx*u,py=y-ay-dy*u,d=hypot(px,py);
      if(d<best[0])best=[d,px,py];
    }
    return best;
  };
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  for(let y=floor(min(...ys)-r-2);y<=max(...ys)+r+2;y++)for(let x=floor(min(...xs)-r-2);x<=max(...xs)+r+2;x++){
    const [d,px,py]=near(x,y);
    if(d<=r)dot(x,y,shade(-(px+py*.6)/r));else if(d<=r+1.05)dot(x,y,'#');
  }
}
const sleeve=k=>k>.05?'c':k>-.75?'g':'V';
const sleeveFar=k=>k>.3?'g':k>-.6?'V':'v';
const trousers=()=>'p';

// ---------- Детали с авторского листа ----------
const HAIR=cut(0,49,27,37,15);               // строки 27–41
const LENS=[...cut(0,57,43,13,13)].map((row,j)=>[...row].map((ch,i)=>hypot(i-6,j-6)<6.7?ch:'.').join(''));
const PIPE=cut(0,40,48,10,10).map((r,j)=>j<4?r:r.slice(0,9)+'.');
const vials=Array.from({length:8},(_,i)=>cut(base.vial.row*8+i,48,48,32,32));
const noStreak=(rows,keep)=>rows.map(r=>[...r].map((ch,i)=>!'cg'.includes(ch)||keep(i)?ch:ch==='c'?'O':'o').join('')).map((r,j)=>j<13?r:r[0]+r.slice(1,-1).replace(/(?<=[a-zA-Z])#+(?=[a-zA-Z])/g,m=>'o'.repeat(m.length))+r.at(-1));
const mirrored=rows=>rows.map(r=>[...r].reverse().join(''));

const GLOVE=['..###..','.#bbb#.','#tttYy#','#nnnnyb','#nnnnyb','#bbbbb#','.#bbb#.','..###..'];
const BOOT={
  side:['#nyyynn#...','#nnnnnn#...','#bbbbbb#...','#bbbbbb#...','##bbbbtttb#','##bbbbbbbg#','###########','.##########'],
  down:['.#nyyyn#.','.#nnnnn#.','.#bbbbb#.','.#bbbbb#.','#bbtttbb#','#bbbbbgb#','#########','.#######.'],
  up:['.#nyyyn#.','.#nnnnn#.','.#bbbbb#.','.#bbbbb#.','.#bbbbb#.','.#bmmmb#.','.#######.','.#######.']
};
// Головы ниже чёлки. Левый край x=46, первая строка y=42 (со спины 42, вполоборота 43).
const FACE={
  down:[
    '..##mmooooooomooooggcgmooommmmm###...',
    '...#mmoomooommmoo#ggg#mommomommm#....',
    '...#mmmoSmoSSsmoSs#g#sSmoSsmommm#....',
    '...#mmm#SSSSSSSSSSs#sSSSsSSsm#mm#....',
    '...#mm##SSSSSSSSSSSSSmmmmmSSs##m#....',
    '...#mm#sSSSSSSSSSSSSSmmmmmSSs##m#....',
    '...##m#sSSSSSSSSSSSSS#####SSs#m##....',
    '....##rsSSSSSSSSSSSSSW#W#WSSsr##.....',
    '....#srsSSSSSSSSSSSSSW###WSSsrs#.....',
    '....#ssrSSSSSSSSSSSSSWe#eWSSrss#.....',
    '....#sYrSSSSSSSSSSSSSSWaWSSSrss#.....',
    '....##ssSSSSSSSSSSSSSSSSSSSSss##.....',
    '......##sSSSSSSSSSqqSSSSSSSs##.......',
    '.......##sSSSSSSSbSSSbSSSSs##........',
    '........##ssSSSSSSbbbSSSss##.........',
    '.........###rssssssssssr##...........',
    '...........#####rrrr####.............'],
  downright:[
    '..####oooooooooooooggcgmooommmm###...',
    '..##tty#omooooooooooo#ggg#mommmmm##..',
    '..#nnbyt#mmSSSSSSSSoo#g#SSssmmmm#....',
    '..##nntt#SSSSSSSSSSSSs#SSSSSssmm#....',
    '...##mm##SSSSSSSSSSSSSSSmmmmmss##....',
    '...#mmm#SSSSSSSSSSSSSSSSmmmmmsr#.....',
    '...#mm##SSSSSSSSSSSSSSSS#####sr#.....',
    '....#m#rSSSSSSSSSSSSSSSSW##W#sr#.....',
    '....##srSSSSSSSSSSSSSSSSW####sr#.....',
    '....#sssSSSSSSSSSSSSSSSSWWee#ss#.....',
    '....#sYsSSSSSSSSSSSSSSSSSWaeSss#.....',
    '....##ssSSSSSSSSSSSSSSSSSSSSSsr#.....',
    '......##sSSSSSSSSSSSSSSqqSSSSs#......',
    '.......#rssSSSSSSSSSSSbSSSbsS##......',
    '........##rssSSSSSSSSSSbbbSss#.......',
    '..........##rrssssssssssssr##........',
    '............####rrsssrrr###..........'],
  upright:[
    '..###mooooooooooooooooooooommmmm##...',
    '..##ooooooooooooooooooooooommmmm##...',
    '..#mooOOOoooooooooooooooommmmm###....',
    '..##tttt#yyyy#ttttttttt##YYy##m#.....',
    '..#nnttt#y##y#tttttttt##y##yy##.....',
    '..##nnnnn#yyyy#nnnnnnn#t#de#y#.......',
    '..#mmooom####moooooom#t#ea#y#.......',
    '...#mooOOoooooooooomm#rt#ke#t#.......',
    '...#mmooOOooomoooomm#sst#dd#t#.......',
    '...#mmmoooommmoooomm#ssst##t#........',
    '....#mmmooomm#moomm##rssstt#.........',
    '....#mmmmoom#mmmom#m#rssss#..........',
    '.....##mmmm##mmm#mm###rss#...........',
    '.......##mm#.##m#.##.####............',
    '.........##....#.....................'],
  up:[
    '...##mmooooooooooooooooooooooomm##...',
    '...#mmoooOOOoooooooooooOOooooommm#...',
    '...#mmooOOOOooooooooooOOooooommmm#...',
    '...##tttttttttt#yyyy#tttttttttttt#...',
    '...#nnttttttttt#y##y#ttttttttttnn#...',
    '...##nnnnnnnnnn#yyyy#nnnnnnnnnnnn#...',
    '...#mmooooooooom####moooooooooomm#...',
    '....#mmoooOoooooooooooOoooooommm#....',
    '....#mmmooOOoomooooomoOoooommmmm#....',
    '.....#mmmoooommooooommoooommmmm#.....',
    '.....#mmmmooomm#oom#mmooommmmm#......',
    '......#mmmmom#m#mom#m#moommmm#.......',
    '.......##mmmm##m#m#m##mmmmm##........',
    '.........##mm#.##m##.#mmm##..........',
    '...........##...###...###............']
};
// Зажмуренный глаз при уроне: [столбец, строки 46–52]
const SQUINT={down:[21,['mmmmm','SSSSS','#SSSS','S##SS','SSS##','S##SS','#SSSS']],
  downright:[24,['mmmmm','SSSSS','SSSS#','SS##S','##SSS','SS##S','SSSS#']]};

// ---------- Виды ----------
// hand — правая рука (в ней пробирка), off — левая. Координаты при стойке без покачивания.
const views={
  down:     {hair:-3,face:42,lens:52,pipe:[41,49],cx:64,shoulder:[53,65],offShoulder:[75,65],hip:[49,75],offHip:[79,75],feet:[[59,0],[69,0]],step:[0,5],back:false},
  downright:{hair:-2,face:42,lens:55,pipe:[41,49],cx:65,shoulder:[53,65],offShoulder:[75,65],hip:[47,75],offHip:[81,74],feet:[[59,1],[69,-1]],step:[9,3],back:false},
  upright:  {hair:-2,face:42,pipe:[42,47],cx:64,shoulder:[74,65],offShoulder:[55,65],hip:[80,75],offHip:[48,73],feet:[[67,1],[58,-1]],step:[9,-3],back:true},
  up:       {hair:0,face:42,pipe:[77,49],cx:64,shoulder:[75,65],offShoulder:[53,65],hip:[79,75],offHip:[49,75],feet:[[69,0],[59,0]],step:[0,-5],back:true}
};
const keyed=(list,i)=>{
  for(let k=1;k<list.length;k++)if(i<=list[k][0]){
    const [a,...p]=list[k-1],[b,...q]=list[k],u=(i-a)/(b-a);return p.map((v,j)=>v+(q[j]-v)*u);
  }
  return list.at(-1).slice(1);
};
// Покачивание взято с авторских кадров
const bob={
  idle:[0,0,-1,-1,-1,-1,-1,0,0,0,1,1,1,1,1,0],run:[0,-2,-3,-2,0,-2,-3,-2],
  inspect:[0,0,0,0,1,1,1,2,2,2,3,3,2,2,1,0],throw:[0,1,2,2,1,0,-2,-2,0,2,3,3,2,1,0,0],
  spray:[0,0,-1,-1,-1,-1,-1,0,0,0,1,1,1,1,1,0],hurt:[0,2,4,4,2,1,0,0]
};
// Путь руки с пробиркой: [кадр, x, y, поворот пробирки в восьмых долях круга, 1 если рука позади тела]
function handPath(view,name,i){
  const h=views[view].hip,rest=(f,turn=0)=>[f,...h,turn,0];
  if(name==='inspect'){
    const up={down:[43,54],downright:[41,54],upright:[88,55],up:[87,54]}[view];
    return keyed([rest(0),[2,h[0],h[1]-6,0,0],[4,...up,0,0],[7,up[0],up[1]-3,0,0],[11,up[0],up[1]-3,0,0],[14,h[0],h[1]-5,0,0],rest(15)],i);
  }
  const path={
    down:[rest(0),[2,43,66,-1,0],[4,41,54,-1,0],[5,43,46,-1,0],[6,48,38,0,0],[7,60,42,0,0],[8,66,58,0,0],[9,67,67,0,0],[11,64,71,0,0],[13,55,73,0,0],rest(15)],
    downright:[rest(0),[2,40,65,-1,0],[4,37,55,-1,0],[5,40,46,-1,0],[6,48,38,0,0],[7,63,42,0,0],[8,77,56,0,0],[9,79,65,0,0],[11,73,70,0,0],[13,58,73,0,0],rest(15)],
    upright:[rest(0),[2,82,69,1,0],[4,80,60,1,0],[5,82,48,1,0],[6,84,39,0,0],[7,85,41,0,1],[8,89,49,0,1],[9,89,57,0,1],[11,87,65,0,0],[13,83,72,0,0],rest(15)],
    up:[rest(0),[2,85,68,1,0],[4,87,57,1,0],[5,86,47,1,0],[6,82,38,0,0],[7,80,30,0,1],[8,83,41,0,1],[9,83,54,0,1],[11,82,66,0,0],[13,81,73,0,0],rest(15)]
  }[view];
  return keyed(path,i);
}

function arm(s,h,side,far){
  const dx=h[0]-s[0],dy=h[1]-s[1],d=hypot(dx,dy)||1,bend=d<19?Math.sqrt(90-d*d/4):0;
  const elbow=[(s[0]+h[0])/2-dy/d*bend*side*.4,(s[1]+h[1])/2+dx/d*bend*side*.4];
  limb([s,elbow,h],3,far?sleeveFar:sleeve);
}
const glove=(x,y)=>stamp(GLOVE,round(x)-3,round(y)-4);
function heldVial([x,y,turn]){
  const k=(round(turn)+8)%8,a=k*PI/4;
  stamp(vials[k],round(x+sin(a)*8)-16,round(y-cos(a)*8)-16);
}

// Ствол распылителя. u вдоль, v поперёк, конец ствола в u=len.
function nozzle(x,y,angle,len){
  const c=cos(angle),s=sin(angle),R=len+6;
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
    const u=i*c+j*s,v=-i*s+j*c;
    const flare=u>len-5.5&&u<=len,barrel=u>-4&&u<=len-5;
    const inside=flare&&abs(v)<=5||barrel&&abs(v)<=3.2;
    const edge=u>len-6.6&&u<=len+1&&abs(v)<=6||u>-5&&u<=len-5&&abs(v)<=4.3;
    if(inside)dot(x+i,y+j,flare?(v*(c<-.1?-1:1)<-2?'Y':u>len-2?'y':'t'):abs(v)>2.1&&v<0?'y':u>1&&u<len-9&&v<1?'a':'n');
    else if(edge)dot(x+i,y+j,'#');
  }
}
// Анфас ствол смотрит на нас: видно круглое сопло
const MUZZLE=[
  '....#####....','...#yyyyn#...','...#Aaakn#...','...#aaakn#...','..#########..','.#Yyyyyyytt#.',
  '#Yy#######tn#','#y##deeed##n#','#y#deekked#n#','#t##deeed##n#','#tt#######nn#','.#tttttnnnn#.','..#########..'];
const SPRAY={ // ствол, угол, обе руки
  down:{at:[64,70],angle:PI/2,hand:[56,68],off:[72,68]},
  downright:{at:[73,69],angle:PI/5,hand:[71,71],off:[77,69]},
  upright:{at:[78,62],angle:-PI/4,hand:[79,66],off:[74,63]},
  up:{at:[46,58],angle:-PI/2,hand:[73,66],off:[47,65]}
};

function torso(view,dy,sway){
  const {cx,back}=views[view],diag=view.endsWith('right')?1:0;
  const y=n=>n+dy;
  // Полы плаща
  const tail=(l0,r0,l1,r1,tone)=>trap(y(75),86,l0,r0,l1,r1,tone);
  if(back){
    tail(cx-11,cx+11,cx-14-sway-diag*2,cx+13-sway,u=>u<.2?'c':u<.62?'g':u<.85?'V':'v');
    for(let j=y(79);j<=86;j++)dot(cx+(j>83?-1:0)+diag,j,'#');
  }else{
    trap(y(75),84,cx-9,cx+10,cx-9,cx+10,()=>'d');
    tail(cx-12,cx-7,cx-15-sway-diag,cx-9,u=>u<.45?'v':u<.7?'c':'g');
    tail(cx+8,cx+12,cx+10,cx+14-sway,u=>u<.5?'g':'v');
  }
  // Спина или распахнутый плащ с жилетом
  trap(y(61),y(76),cx-13,cx+13,cx-11,cx+11,u=>u<.3?'c':u<.72?'g':'V');
  if(back)return;
  const m=cx+diag*2;
  trap(y(61),y(75),m-5,m+6,m-7,m+7,u=>u>.75?'d':'e');
  for(let j=0;j<11;j++){dot(m-5+j,y(63+j),'n');dot(m-4+j,y(63+j),'t');dot(m-6+j,y(63+j),'#')}
  for(let x=cx-11;x<=cx+11;x++){dot(x,y(73),'#');dot(x,y(74),x>cx+6?'n':'t');dot(x,y(75),'n');dot(x,y(76),'#')}
  stamp(['yyyyyy','ybbbby','ybbYby','ybbbby','yyyyyy'].map(r=>'#'+r+'#'),m-3,y(72));
  stamp(['#yy#','#oo#','#Wo#','#oo#','####'],m-11,y(76));
  stamp(['#yy#','#aa#','#Wa#','#aa#','####'],m-7,y(76));
}
function scarf(view,dy,wave){
  const {cx,back}=views[view],x=cx-14,y=(back?55:57)+dy;
  if(back){
    stamp([
      '......###############......',
      '.....#mmmmmmmmmmmmmmm#.....',
      '.....#mooOOOOOOoooommm#....',
      '....##mooOOOOOOOooomm##....',
      '...#moOOOOOoooooooommmm#...',
      '...#mmooooooooooommmmmm#...',
      '....##mmmmmmmmmmmmmmm##....'],x,y);
    return;
  }
  stamp([
    '.....#mm###########mm#.....',
    '....#moooOOOOOOOooommm#....',
    '...#mooOOOOOooooooOoomm#...',
    '...#mmooooooooOOOooommm#...',
    '...##mmmmoooooooommmmm##...',
    '.....###mmmoOOoommm###.....',
    '........##mmoomm##.........',
    '..........##mm##...........',
    '............##.............'],x+(view==='downright'?1:0),y);
}
// Концы шарфа за плечом
function scarfTail(view,dy,wave){
  const s=view==='up'?1:-1,x=views[view].cx+s*9,y=61+dy;
  // Два языка ткани разной длины, оба сужаются
  for(const [len,drop,lag,tone] of [[15,.45,1.1,'m'],[17,-.08,0,'o']]){
    for(let k=0;k<2;k++)for(let i=0;i<=len;i++){
      const w=y+i*drop+sin(i*.42-wave-lag)*1.5*i/len,h=2.6*(1-(i/len)**2)+.3;
      for(let j=-4;j<=4;j++){
        const d=abs(j)-h;
        if(!k&&d<=1.1)dot(x+s*i,w+j,'#');
        if(k&&d<=0&&i<len)dot(x+s*i,w+j,j<0&&tone==='o'?(i<9&&j<-.9?'O':'o'):'m');
      }
    }
    if(!drop)break;
  }
}
function pack(view,dy,i){
  const [l,w]=view==='up'?[54,21]:[49,18],y=62+dy,h=19;
  for(let j=0;j<h;j++)for(let k=0;k<w;k++){
    const edge=!k||k===w-1||!j||j===h-1||j===12,corner=(k<2||k>w-3)&&(!j||j===h-1);
    if(corner&&(k===0||k===w-1))continue;
    const cap=j<4,foot=j>12;
    dot(l+k,y+j,edge||j===4?'#':cap?(j===1?'Y':k>w-5?'n':'t'):foot?(j===13?(k<4?'Y':'y'):j>15?'b':'n')
      :k===1||k===w-2?'e':k===2?'A':j===11?'e':j===5?(k<w-6?'L':'a'):k>w-5?'k':'a');
  }
  // Пузырьки поднимаются в колбе и повторяются вместе с циклом
  for(const [bx,phase] of [[6,0],[10,3],[w-6,5]])dot(l+bx,y+10-(floor(i/2)+phase)%5,'W');
  // Ремни
  for(const bx of [4,w-5])for(let j=13;j<18;j++)dot(l+bx,y+j,j===15?'y':'b');
}
function pipe(view,name,i,dy){
  const [x,y]=views[view].pipe,mirror=view==='up';
  stamp(PIPE,x-1,y-1+dy,mirror);
  // Пар полупрозрачный, он в авторских кадрах поднимается от трубки
  const n=base[name].row*8+i,ox=n%8*F,oy=floor(n/8)*F;
  let sx=0,count=0,low=0;
  const cells=[];
  for(let j=0;j<62;j++)for(let k=0;k<52;k++){
    const v=src.data.readUInt32BE(4*((oy+j)*src.width+ox+k));
    if((v>>>8)===palette.A&&(v&255)<255)cells.push([k,j,v]);
  }
  for(const [k,j,v] of cells){
    const px=mirror?x+7-(k-41)-1:x+k-41,py=y+j-48;
    if(px>=0&&px<F&&py>=0&&!img[py*F+px])put(px,py,v);
  }
}
function head(view,name,i,dy,dx){
  const v=views[view],y=n=>n+dy;
  const hair=view==='up'?noStreak(mirrored(HAIR),k=>k<9):view==='upright'?noStreak(HAIR,k=>k>27):HAIR;
  stamp(hair,46+dx+(view==='upright'||view==='downright'?1:0),y(27));
  stamp(FACE[view],46+dx,y(v.face));
  if(v.back)return;
  if(name==='hurt'&&i>0&&i<6){const [c,rows]=SQUINT[view];stamp(rows,46+c+dx,y(46))}
  if(name==='idle'&&i===12)stamp(['SSSSS','SSSSS','#####','SSSSS'],46+(view==='down'?21:24)+dx,y(48));
  stamp(LENS,v.lens+dx,y(43));
}
function legs(view,name,i,dy){
  const v=views[view],run=name==='run',crouch=max(0,dy);
  const kind=view==='down'?'down':view==='up'?'up':'side';
  const list=v.feet.map(([x,fy],k)=>{
    const a=2*PI*(i/8)+(k?PI:0),go=run?cos(a):0,lift=run?max(0,-sin(a))*6:0;
    return {x:(run&&v.step[0]?v.cx-2+(x>v.cx?2:-1):x)+v.step[0]*go,y:89+fy+(run?v.step[1]*go*.6:0)-lift,k};
  }).sort((a,b)=>a.y-b.y);
  for(const f of list){
    const fx=round(f.x),fy=min(89,round(f.y));
    limb([[v.cx+(f.x<v.cx?-4:4),82+min(3,crouch)],[fx,fy]],2.6,trousers);
    stamp(BOOT[kind],fx-4,fy);
  }
}
function draw(view,name,i){
  img=new Uint32Array(F*F);
  const v=views[view],dy=bob[name][i],a=2*PI*i/base[name].frames,run=name==='run';
  const lean=name==='hurt'?[0,-2,-3,-3,-2,-1,0,0][i]*(view.endsWith('right')?1:0):run&&view.endsWith('right')?1:0;
  const sway=run?2+round(sin(a*2)):name==='throw'?[0,0,1,1,0,-1,-2,-2,-1,0,1,1,0,0,0,0][i]:round(sin(a));
  let hand=[v.hip[0],v.hip[1]+dy,0,0],off=[v.offHip[0],v.offHip[1]+dy],vial=!run;
  if(name==='inspect'||name==='throw'){
    hand=handPath(view,name,i);hand[1]+=dy;
    if(name==='throw')vial=i<base.throw.events.release||i>13;
  }
  if(name==='throw'){const u=sin(PI*min(1,i/9));off[0]+=(v.back?-1:1)*2*u;off[1]-=7*u}
  if(run){
    const s=cos(a),fwd=v.step;
    hand=[v.hip[0]-(v.back&&fwd[0]?3:0)-fwd[0]*s*.6,v.hip[1]+dy-3-abs(s)*2-(v.step[0]?fwd[1]:fwd[1]*1.3)*s,0,0];
    off=[v.offHip[0]+fwd[0]*s*.6,v.offHip[1]+dy-3-abs(s)*2+(v.step[0]?fwd[1]:fwd[1]*1.3)*s];
  }
  let gun=0;
  if(name==='spray'){
    // Достаёт ствол за четыре кадра и убирает за два последних
    gun=min(1,i/4,(15-i)/2+.25);vial=false;
    const g=SPRAY[view];
    hand=[v.hip[0]+(g.hand[0]-v.hip[0])*gun,v.hip[1]+(g.hand[1]-v.hip[1])*gun+dy,0,v.back?1:0];
    off=[v.offHip[0]+(g.off[0]-v.offHip[0])*gun,v.offHip[1]+(g.off[1]-v.offHip[1])*gun+dy];
  }
  const barrel=()=>{
    if(gun<.4)return;
    const g=SPRAY[view],kick=i>=4&&i<=13&&i%2?1:0;
    if(view==='down')return stamp(MUZZLE,g.at[0]-6,round((hand[1]+off[1])/2)-5-kick);
    const [grip,rest]=view==='up'?[off,g.off]:[hand,g.hand]; // со спины ствол у левого плеча, справа трубка ранца
    nozzle(round(grip[0]+g.at[0]-rest[0]-cos(g.angle)*kick),round(grip[1]+g.at[1]-rest[1]-sin(g.angle)*kick),g.angle,19);
  };
  const right=()=>{arm([v.shoulder[0],v.shoulder[1]+dy],hand,v.shoulder[0]<64?1:-1,false);if(vial)heldVial(hand);glove(hand[0],hand[1])};
  const left=()=>{arm([v.offShoulder[0],v.offShoulder[1]+dy],off,v.offShoulder[0]<64?1:-1,view==='upright'||view==='downright');glove(off[0],off[1])};
  const behind=hand[3]>.5;
  if(v.back){
    if(gun){barrel()}
    if(behind)right();
    scarfTail(view,dy,a+(run?1:0));
    left();
    legs(view,name,i,dy);
    torso(view,dy,sway);
    if(!behind)right();
    pack(view,dy,i);
    pipe(view,name,i,dy);
    scarf(view,dy);
    head(view,name,i,dy,lean);
    // Поднятая рука ближе к нам, чем волосы
    if(!behind&&hand[1]<60)right();
  }else{
    pipe(view,name,i,dy);
    scarfTail(view,dy,a+(run?1:0));
    if(view==='downright')left();
    legs(view,name,i,dy);
    torso(view,dy,sway);
    if(view==='down')left();
    const over=hand[1]<62||name==='throw';
    if(!over&&!gun)right();
    scarf(view,dy);
    head(view,name,i,dy,lean);
    if(gun){if(view==='downright')left();barrel();right()}
    else if(over)right();
  }
  if(name==='hurt')stampSparks(i);
}
function stampSparks(i){
  const n=base.hurt.row*8+i,ox=n%8*F,oy=floor(n/8)*F;
  for(let j=0;j<F;j++)for(let k=0;k<F;k++){
    const v=src.data.readUInt32BE(4*((oy+j)*src.width+ox+k));
    if((v>>>8)===palette.z&&(j<30||k<46||k>82)&&!img[j*F+k])put(k,j,v);
  }
}

// ---------- Лист: пять строк на ракурс, бег и урон делят одну ----------
const place={idle:[0,0],run:[1,0],hurt:[1,8],inspect:[2,0],throw:[3,0],spray:[4,0]};
const names=Object.keys(views),sheet=new PNG({width:F*COLS,height:F*5*names.length}),extra={animations:{}};
names.forEach((view,n)=>{
  for(const [name,[line,col]] of Object.entries(place)){
    const {frames,frame_ms,loop,events}=base[name],row=n*5+line;
    extra.animations[name+'_'+view]={image:'turn.png',row,col,frames,frames_per_row:COLS,frame_ms,loop,...(events&&{events})};
    for(let i=0;i<frames;i++){
      try{draw(view,name,i)}catch(e){throw Error(`${name}_${view}, кадр ${i}: ${e.message}`)}
      if(img.reduce((n,v)=>n+(v>0),0)<1500)throw Error(`${name}_${view}, кадр ${i}: рисунок неполный`);
      img.forEach((v,p)=>{if(v)sheet.data.writeUInt32BE(v,4*((row*F+floor(p/F))*sheet.width+(col+i)*F+p%F))});
    }
  }
});
fs.writeFileSync(path.join(out,'turn.png'),PNG.sync.write(sheet));
fs.writeFileSync(path.join(out,'extra.json'),JSON.stringify(extra,null,2)+'\n');
console.log('✓ alchemist: '+names.length+' ракурса, '+Object.keys(extra.animations).length+' анимаций');
