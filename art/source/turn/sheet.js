// Чтение любого кадра авторского листа по его sheet.json: опорная точка переносится в [64,64].
const {PNG}=require('pngjs');
const fs=require('fs'),path=require('path');
const G=require('../guardians.js'),R=require('./rig.js');
const root=path.resolve(__dirname,'../../sprites128');
module.exports=kind=>{
  const read=f=>JSON.parse(fs.readFileSync(path.join(root,kind,f),'utf8').replace(/^\uFEFF/,'')),def=read('sheet.json'),pics={};
  if(fs.existsSync(path.join(root,kind,'extra.json')))Object.assign(def.animations,read('extra.json').animations);
  // Полупрозрачность сохраняется. Холст общий с остальными ракурсами, опорная точка в R.AT.
  const frame=(name,i,wide)=>{
    const a=def.animations[name],file=wide?a.wide_sheet:a.image||'sheet.png',png=pics[file]||=PNG.sync.read(fs.readFileSync(path.join(root,kind,file)));
    const [w,h]=wide?a.wide_frame_size:a.frame_size||def.frame_size,per=a.frames_per_row||8,[px,py]=wide?a.wide_pivot:a.pivots?a.pivots[i]:a.pivot||def.pivot;
    const sx=((wide?0:a.col||0)+i%per)*w,sy=((wide?0:a.row)+Math.floor(i/per))*h,m=G.image(...R.SIZE);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const p=4*((sy+y)*png.width+sx+x),u=R.AT[0]-px+x,v=R.AT[1]-py+y;
      if(png.data[p+3]&&u>=0&&v>=0&&u<m.w&&v<m.h)m.d.set(png.data.subarray(p,p+4),4*(v*m.w+u));
    }
    return m;
  };
  return {def,frame};
};
