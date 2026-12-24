'use strict';
const SAVE_KEY = 'soul-hunting.unit.1';
const defaults = { detail:true, shake:true, particles:2, fps:false, resolution:0, en:false, bindings:{} };
const fresh = () => ({ hero:'swamp_spirit', bank:0, wins:0, runs:0, ranks:{}, hearth:0, checkpoint:false });
let profile = null, options = {...defaults}, saveWarning = '';

try {
  const data = JSON.parse(localStorage.getItem(SAVE_KEY));
  if (data) {
    if (data.version !== 1 || !data.options || (data.profile &&
        (!['swamp_spirit','fire_reaper','moon'].includes(data.profile.hero) ||
         !Number.isSafeInteger(data.profile.bank) || !data.profile.ranks))) throw Error();
    const {particles,resolution,bindings}=data.options;
    const isRecord=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
    const count=n=>Number.isSafeInteger(n)&&n>=0;
    if(![0,1,2].includes(particles)||![0,1,2].includes(resolution)||
       !isRecord(bindings)||!Object.values(bindings).every(k=>typeof k==='string'))throw Error();
    const p=data.profile;
    if(p&&(![p.bank,p.wins,p.runs,p.hearth].every(count)||!isRecord(p.ranks)||
       !Object.values(p.ranks).every(k=>count(k)&&k<=5)||
       (p.blades&&(!isRecord(p.blades)||!Object.values(p.blades).every(k=>count(k)&&k<=3)))))throw Error();
    profile = data.profile;
    options = {...defaults, ...data.options};
  }
} catch { saveWarning = 'Сохранение недоступно. Игра работает в памяти.'; }
function save() {
  if (saveWarning) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ version:1, profile, options })); }
  catch { saveWarning = 'Не удалось записать прогресс в браузер.'; }
}
const tr = (ru,en) => options.en ? en : ru;
const controls = {
  KeyW:['Вверх','Up'],KeyS:['Вниз','Down'],KeyA:['Влево','Left'],KeyD:['Вправо','Right'],
  KeyF:['Действие','Interact'],Space:['Особая атака','Special'],KeyE:['Сила','Power'],
  ShiftLeft:['Рывок','Dash'],KeyR:['Лечение','Heal'],KeyM:['Карта','Map'],KeyI:['Инвентарь','Inventory']
};
const binding = code => options.bindings[code] || code;
const keyName = code => binding(code).replace(/^Key|^Digit/,'').replace('ShiftLeft','Shift');
const actionCode = code => Object.keys(controls).find(k=>binding(k)===code) ||
  (controls[code] ? '' : code);
