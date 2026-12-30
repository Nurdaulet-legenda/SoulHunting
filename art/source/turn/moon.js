// Лунный странник: ракурсы рисует та же функция, что и вид вбок (art/source/moon.js).
const G=require('../guardians.js'),M=require('../moon.js');
const sheet=()=>{
  const out={};
  for(const [view,V] of Object.entries(M.VIEWS))for(const [name,ms] of Object.entries(M.clips)){
    if(name==='watch')continue; // в зале странник всегда стоит боком
    const frames=Array.from({length:15},(_,i)=>{const m=G.image(144,144);M.draw(name,i,(x,y,c)=>G.put(m,x+72,y+72,[c>>16,c>>8&255,c&255]),V);return m});
    out[name+'_'+view]={frames,pivot:[72,72],frame_ms:ms,loop:M.loops.includes(name)};
  }
  return out;
};
module.exports={kind:'moon',sheet};
