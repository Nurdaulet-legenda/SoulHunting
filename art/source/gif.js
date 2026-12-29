// Разбор GIF без зависимостей: decode(buffer) → { w, h, frames:[{ delay, rgba }] }, кадры уже наложены друг на друга.
module.exports=b=>{const w=b.readUInt16LE(6),h=b.readUInt16LE(8);let p=13,g=null;const f=b[10];
 if(f&128){const n=2<<(f&7);g=b.subarray(p,p+3*n);p+=3*n}
 const cv=Buffer.alloc(w*h*4),frames=[];let gce={d:0,t:-1,disp:0};
 while(p<b.length){const c=b[p++];if(c===0x3b)break;
  if(c===0x21){const l=b[p++];if(l===0xf9){const s=b[p],k=b[p+1];gce={disp:(k>>2)&7,d:b.readUInt16LE(p+2)*10,t:k&1?b[p+4]:-1}}while(b[p])p+=b[p]+1;p++;continue}
  if(c!==0x2c)throw Error('block '+c+' at '+p);
  const x=b.readUInt16LE(p),y=b.readUInt16LE(p+2),W=b.readUInt16LE(p+4),H=b.readUInt16LE(p+6),k=b[p+8];p+=9;let pal=g;
  if(k&128){const n=2<<(k&7);pal=b.subarray(p,p+3*n);p+=3*n}
  const min=b[p++],parts=[];while(b[p]){parts.push(b.subarray(p+1,p+1+b[p]));p+=b[p]+1}p++;const d=Buffer.concat(parts);
  const clr=1<<min,eoi=clr+1,out=new Uint8Array(W*H);let size=min+1,o=0,bits=0,nb=0,q=0,prev=null,dict=[];
  const reset=()=>{dict=[];for(let i=0;i<clr;i++)dict.push([i]);dict.push(null,null);size=min+1};reset();
  while(o<out.length){while(nb<size&&q<d.length){bits|=d[q++]<<nb;nb+=8}if(nb<size)break;const code=bits&((1<<size)-1);bits>>>=size;nb-=size;
   if(code===clr){reset();prev=null;continue}if(code===eoi)break;
   const e=code<dict.length?dict[code]:[...prev,prev[0]];for(const v of e)out[o++]=v;
   if(prev&&dict.length<4096){dict.push([...prev,e[0]]);if(dict.length===1<<size&&size<12)size++}prev=e}
  const save=gce.disp===3?Buffer.from(cv):null;const il=k&64;let rows=[...Array(H).keys()];
  if(il)rows=[...rows.filter(r=>r%8===0),...rows.filter(r=>r%8===4),...rows.filter(r=>r%4===2),...rows.filter(r=>r%2===1)];
  for(let r=0;r<H;r++)for(let i=0;i<W;i++){const v=out[r*W+i];if(v===gce.t)continue;const a=4*((y+rows[r])*w+x+i);cv[a]=pal[3*v];cv[a+1]=pal[3*v+1];cv[a+2]=pal[3*v+2];cv[a+3]=255}
  frames.push({delay:gce.d,rgba:Buffer.from(cv),disp:gce.disp,t:gce.t,box:[x,y,W,H]});
  if(gce.disp===2)for(let r=0;r<H;r++)cv.fill(0,4*((y+r)*w+x),4*((y+r)*w+x+W));if(save)save.copy(cv)}
 return {w,h,frames}};
