import { G, getS, priceMult } from "../core/state";
import { $, fmt, clamp } from "../core/util";
import { TOPPINGS, FLAVORS } from "../config/data";
import { sfx } from "../audio/audio";
import { ICONS, compMarks } from "../assets/icons";

export const unlockedToppings=()=>TOPPINGS.filter(t=>G.level>=t.at);
export const unlockedFlavors=()=>['cola'].concat(G.up.icetea?['icetea']:[], G.up.fanta?['fanta']:[]);
export const compEq=(a,b)=>TOPPINGS.every(t=>!!a[t.k]===!!b[t.k]);
export const compOf=m=>({cheese:!!m.cheese,salad:!!m.salad,tomato:!!m.tomato,onion:!!m.onion});

// ---- objectifs du service ----
export function makeGoals(){
  const L=G.level, pool=[
    ()=>({type:'serve',n:6+L,  reward:30+L*8, txt:n=>`Servir ${n} clients`}),
    ()=>({type:'earn', n:120+L*40,reward:40+L*10,txt:n=>`Gagner ${fmt(n)}💰`}),
    ()=>({type:'combo',n:Math.min(8,3+Math.floor(L/2)),reward:35+L*9,txt:n=>`Atteindre un combo x${n}`})
  ];
  const picks=pool.sort(()=>Math.random()-0.5).slice(0,2).map(f=>{const g=f();g.done=false;return g;});
  return picks;
}
export function checkGoals(){
  const S=getS();
  if(!S||!S.goals)return;
  S.goals.forEach(g=>{ if(g.done)return;
    let v = g.type==='serve'?S.served : g.type==='earn'?S.earned : S.maxCombo;
    if(v>=g.n){ g.done=true; G.money+=g.reward; updateMoney();
      sfx.coin(); const gp=$('#goal-'+g.type);
      if(gp){ gp.classList.add('done'); floatText(gp,'+'+g.reward+'💰','var(--green-d)'); } }
  });
  renderGoals();
}
export function renderGoals(){
  const S=getS();
  const box=$('#goals'); if(!box||!S)return;
  box.innerHTML=S.goals.map(g=>{
    let v = g.type==='serve'?S.served : g.type==='earn'?S.earned : S.maxCombo;
    return `<div class="goal${g.done?' done':''}" id="goal-${g.type}">${g.done?'✅':'🎯'} ${g.txt(g.n)} `+
      `<b>${g.done?'+'+g.reward+'💰':'('+fmt(Math.min(v,g.n))+'/'+fmt(g.n)+')'}</b></div>`;
  }).join('');
}

// ---- orders ----
export function makeOrder(){
  const L=G.level, ut=unlockedToppings();
  const burgers=[];
  let n=1+(Math.random()<clamp(0.06*L,0,0.4)?1:0);
  for(let i=0;i<n;i++){ const b={cheese:false,salad:false,tomato:false};
    ut.forEach(t=>{ b[t.k]=Math.random()<clamp(0.12*(L-t.at+1),0.1,0.55); });
    burgers.push(b); }
  let soda=0;
  if(Math.random()<clamp(.2+.07*L,0,.8)){ const fl=unlockedFlavors(); soda=fl[Math.floor(Math.random()*fl.length)]; }
  const o={ burgers, fries:Math.random()<clamp(.3+.07*L,0,.85)?1:0, soda };  // soda = parfum ('cola'…) ou 0
  return o;
}
export function orderValue(o){
  let v=0,kinds=0;
  o.burgers.forEach(b=>{ let bv=13; TOPPINGS.forEach(t=>{ if(b[t.k])bv+=t.val; }); v+=bv; }); if(o.burgers.length)kinds++;
  if(o.fries){ v+=8; kinds++; }
  if(o.soda){ v+=6; kinds++; }
  if(kinds===3) v+=12;
  return Math.round(v*priceMult());
}

export function updateCombo(){
  const S=getS();
  const pill=$('#combo'); if(!pill)return;
  if(S.combo>1){ pill.classList.add('show'); $('#comboVal').textContent=S.combo; }
  else pill.classList.remove('show');
}
export function updateMoney(){ $('#moneyVal').textContent=fmt(G.money); }

// l'argent reste sur le comptoir : cliquer pour le ramasser
export function dropCoin(anchor,total,tip){
  const S=getS();
  const ca=$('#counterArea'); if(!ca)return; const car=ca.getBoundingClientRect(), r=anchor.getBoundingClientRect();
  const coin=document.createElement('div'); coin.className='coin'; coin.dataset.amt=total;
  coin.innerHTML='💰<span class="amt">+'+total+(tip>0?'<i>💸</i>':'')+'</span>';
  coin.style.left=clamp(r.left-car.left+r.width/2-16,2,car.width-34)+'px';
  coin.style.top=clamp(r.top-car.top+r.height-18,2,car.height-30)+'px';
  coin.addEventListener('pointerdown',e=>{ e.stopPropagation(); e.preventDefault(); collectCoin(coin); });
  ca.appendChild(coin); S.coins.push(coin);
  setTimeout(()=>{ if(coin.parentNode) collectCoin(coin); }, 450);   // récolte auto (plus besoin de cliquer)
}
export function collectCoin(coin){
  const S=getS();
  if(!coin.parentNode)return;
  G.money+=(+coin.dataset.amt||0); updateMoney(); sfx.coin(); burstParticles(coin,'💰',4);
  coin.remove(); S.coins=S.coins.filter(c=>c!==coin);
}

export function floatText(anchor,txt,color){
  const r=anchor.getBoundingClientRect(), g=$('#game').getBoundingClientRect();
  const f=document.createElement('div'); f.className='floaty'; f.textContent=txt; f.style.color=color||'var(--green-d)';
  f.style.left=(r.left-g.left+r.width/2-16)+'px'; f.style.top=(r.top-g.top+4)+'px';
  $('#game').appendChild(f); setTimeout(()=>f.remove(),1100);
}
export function burstParticles(anchor,emoji,n){
  const r=anchor.getBoundingClientRect();
  const cx=r.left+r.width/2, cy=r.top+r.height/2;
  for(let i=0;i<n;i++){
    const p=document.createElement('div'); p.className='particle'; p.textContent=emoji;
    p.style.left=cx+'px'; p.style.top=cy+'px';
    const ang=Math.random()*Math.PI*2, dist=40+Math.random()*60, dur=600+Math.random()*400;
    document.body.appendChild(p);
    p.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:1},
      {transform:`translate(calc(-50% + ${Math.cos(ang)*dist}px),calc(-50% + ${Math.sin(ang)*dist-30}px)) scale(.4)`,opacity:0}],
      {duration:dur,easing:'ease-out'});
    setTimeout(()=>p.remove(),dur);
  }
}
