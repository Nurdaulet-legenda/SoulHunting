// Pixie. Вырезает персонажа из авторской гифки art/source/pixie.gif и собирает лист 128×128.
// node art/source/pixie.js && node art/source/to-128.js && node web-prototype/build-sprites.js
// Рисунок в гифке 160×104, увеличен втрое. Фон и ореол отбрасываем по цвету, пиксели персонажа не меняем.
const {PNG}=require('pngjs');
const fs=require('fs'),path=require('path');
const gif=require('./gif.js')(fs.readFileSync(path.join(__dirname,'pixie.gif')));
const out=path.resolve(__dirname,'../sprites/pixie');
const W=160,H=104,F=128,PX=64,PY=64,HOVER=50; // HOVER: строка гифки, которая попадает на опорную точку
const solid=new Set([0xffffff,0xb8e7ff,0xe4f8ff,0x10132c,0x577aba,0x65fff5,0x334072,0x31c9d5,0xb6ffff,0x218cba,0x83b9e5]);
const GEM=0x31c9d5;
const frames=gif.frames.map(f=>Uint32Array.from({length:W*H},(_,i)=>
  f.rgba.readUInt32BE(4*((Math.floor(i/W)*3+1)*gif.w+i%W*3+1))>>>8));
// Непрозрачный пиксель как есть, гаснущие звёзды и кольцо полупрозрачные, остальное фон.
function rgba(c){
  if(solid.has(c))return (c<<8|255)>>>0;
  const r=c>>16,g=c>>8&255;
  return g<0x52||g<r+8?0:g>0x80?0xbefffa80:0xbefffa40;
}
// В полёте персонаж движется по экрану. Кристалл на груди держит его на месте.
function centre(f){
  if(f<32||f>55)return 80;
  let n=0,s=0;frames[f].forEach((c,i)=>{if(c===GEM){n++;s+=i%W}});
  return Math.round(s/n)-14;
}
const span=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const clips={
  idle:[span(16,31),110,true],        // парение, один раз моргает
  fly:[span(32,39),90,true],          // полёт вправо, влево его отражает игра
  spawn:[span(0,15),80],
  death:[span(72,87),70],
  // Приёмы собраны из тех же авторских кадров
  hurt:[[74,75,74,28],70],
  spark:[[14,12,11,11,11,12,13,14],45],
  comet:[span(32,39),45],
  nova:[[76,77,78,79,80,81,82,83,84,85,7,8,9,10,11,12],50],
  shine:[[72,73,74,75,75,74,73,72],70],
};
const columns=16,names=Object.keys(clips);
const sheet=new PNG({width:F*columns,height:F*names.length});
const def={frame_size:[F,F],pivot:[PX,PY],animations:{}};
names.forEach((name,row)=>{
  const [list,ms,loop=false]=clips[name];
  def.animations[name]={row,frames:list.length,frames_per_row:columns,frame_ms:ms,loop};
  list.forEach((f,col)=>{
    const cx=centre(f);
    frames[f].forEach((c,i)=>{
      const v=rgba(c);if(!v)return;
      const x=i%W-cx+PX,y=Math.floor(i/W)-HOVER+PY;
      if(x<0||x>=F||y<0||y>=F)throw Error(`${name}: пиксель за кадром, кадр гифки ${f}`);
      sheet.data.writeUInt32BE(v,4*((row*F+y)*sheet.width+col*F+x));
    });
  });
});
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'sheet.png'),PNG.sync.write(sheet));
fs.writeFileSync(path.join(out,'sheet.json'),JSON.stringify(def,null,2)+'\n');
console.log('✓ pixie: '+names.length+' анимаций, кадр '+F+'×'+F);
