// Готовит листы для игры: кадры 128×128 в art/sprites128. Оригиналы в art/sprites только читает.
// node art/source/to-128.js && node web-prototype/build-sprites.js
// Опорная точка сдвигается так, чтобы рисунок поместился целиком: одна на анимацию (pivot),
// а если размах больше 128, то своя у каждого кадра (pivots). Потеря даже одного пикселя — ошибка.
const {PNG}=require('pngjs');
const fs=require('fs'),path=require('path');
const from=path.resolve(__dirname,'../sprites'),to=path.resolve(__dirname,'../sprites128'),F=128;
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const read=f=>PNG.sync.read(fs.readFileSync(f));
for(const name of fs.readdirSync(from)){
  const src=path.join(from,name),dst=path.join(to,name);
  if(!fs.existsSync(path.join(src,'sheet.json')))continue;
  fs.mkdirSync(dst,{recursive:true});
  const def=json(path.join(src,'sheet.json')),images={};
  // Переносит кадры из клеток w×h в клетки W×128 и возвращает опорные точки.
  function convert(file,a,[w,h],W,pivot,firstRow){
    const png=images[file]||={src:read(path.join(src,file))};
    const s=png.src,per=a.frames_per_row||8;
    png.out||=new PNG({width:s.width/w*W,height:s.height/h*F});
    const cells=Array.from({length:a.frames},(_,i)=>[(a.col||0)+i%per,firstRow+Math.floor(i/per)]);
    const pixels=(cells,fn)=>{for(const [cx,cy] of cells)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const p=4*((cy*h+y)*s.width+cx*w+x);if(s.data[p+3])fn(x,y,p,cx,cy)}};
    const move=cells=>{
      let l=w,t=h,r=-1,b=-1;
      pixels(cells,(x,y)=>{l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)});
      if(r<0)return pivot;
      if(r-l>=W||b-t>=F)return null;
      const fit=(lo,hi,size,p)=>Math.min(lo,Math.max(hi-size+1,p-size/2));
      const dx=W===w?0:fit(l,r,W,pivot[0]),dy=fit(t,b,F,pivot[1]);
      pixels(cells,(x,y,p,cx,cy)=>s.data.copy(png.out.data,4*((cy*F+y-dy)*png.out.width+cx*W+x-dx),p,p+4));
      return [pivot[0]-dx,pivot[1]-dy];
    };
    const one=move(cells);
    if(one)return {pivot:one};
    const each=cells.map(c=>move([c]));
    if(each.includes(null))throw Error(name+'/'+file+': кадр не помещается в 128×128');
    return {pivots:each};
  }
  const size=def.frame_size;
  for(const a of Object.values(def.animations)){
    Object.assign(a,convert('sheet.png',a,size,F,def.pivot,a.row));
    if(a.wide_sheet){
      const {pivot}=convert(a.wide_sheet,a,a.wide_frame_size,a.wide_frame_size[0],a.wide_pivot,0);
      a.wide_pivot=pivot;a.wide_frame_size=[a.wide_frame_size[0],F];
    }
  }
  if(fs.existsSync(path.join(src,'extra.json'))){
    const extra=json(path.join(src,'extra.json'));
    for(const a of Object.values(extra.animations)){
      if(a.frame_size)fs.copyFileSync(path.join(src,a.image),path.join(dst,a.image)); // маленький снаряд остаётся как есть
      else Object.assign(a,convert(a.image,a,size,F,def.pivot,a.row));
    }
    fs.writeFileSync(path.join(dst,'extra.json'),JSON.stringify(extra,null,2)+'\n');
  }
  def.frame_size=[F,F];def.pivot=[F/2,F/2];
  for(const [file,{out}] of Object.entries(images))fs.writeFileSync(path.join(dst,file),PNG.sync.write(out));
  fs.writeFileSync(path.join(dst,'sheet.json'),JSON.stringify(def,null,2)+'\n');
  console.log('✓ '+name+': '+Object.keys(images).join(', '));
}
