// Ракурсы: вид спереди, сзади и вполоборота для всех персонажей, кроме Мирона (его рисует alchemist.js).
// node art/source/turn.js && node web-prototype/build-sprites.js
// Авторские листы только читаем, вид вбок остаётся авторским. Результат — turn.png и turn.json рядом с листом.
// node art/source/turn.js knight,moth <папка> собирает выбранных в папку для просмотра и ничего не меняет в игре.
const {PNG}=require('pngjs');
const fs=require('fs'),path=require('path');
const B=require('./brush.js');
const all=fs.readdirSync(path.join(__dirname,'turn')).map(f=>f.replace('.js','')).filter(f=>!['rig','sheet','ghost'].includes(f));
const [names,out]=process.argv.slice(2);
for(const name of names?names.split(','):all){
  const M=require('./turn/'+name+'.js'),clips=M.sheet();
  const {png,animations}=B.pack(M.kind,clips),dir=out?path.join(out,M.kind):path.join(B.root,M.kind);
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'turn.png'),PNG.sync.write(png,{filterType:0,deflateStrategy:0}));
  fs.writeFileSync(path.join(dir,'turn.json'),JSON.stringify({animations})+'\n');
  console.log('✓ '+M.kind+': '+Object.keys(animations).length+' анимаций, лист '+png.width+'×'+png.height);
}
