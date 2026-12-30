// Звонарь: ракурсы рисует та же функция, что и вид вбок (art/source/bell.js).
const G=require('../guardians.js'),M=require('../bell.js');
const sheet=()=>{
  const out={};
  for(const [view,V] of Object.entries(M.VIEWS))for(const [name,[,broken]] of Object.entries(M.clips)){
    const {frames:n,...info}=M.about(name),base=name.replace('broken_','');
    const frames=Array.from({length:n},(_,i)=>{const m=G.image(144,144);M.draw(base,i,!!broken,(x,y,c)=>G.put(m,x,y,[c>>16,c>>8&255,c&255]),V);return m});
    out[name+'_'+view]={frames,pivot:[72,72],...info};
  }
  return out;
};
module.exports={kind:'bell_ringer',sheet};
