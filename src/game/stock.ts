import { G, spawnBase } from "../core/state";
import { $, fmt, clamp } from "../core/util";
import { INGREDIENTS } from "../config/data";
import { SERVICE_TIME } from "../config/defaults";
import { sfx } from "../audio/audio";
import { saveGame } from "../core/save";

export const stockOn=()=>G.level>=2;
export function forecast(){
  const L=G.level, base=spawnBase(), avgInt=base*1.1;
  const estClients=clamp(Math.round((SERVICE_TIME-8)/avgInt)+2,4,40);
  // certains clients ne prennent pas de burger (commandes d'accompagnements) ; les frites
  // et boissons peuvent venir par 2 -> on en tient compte dans la prévision.
  const pSO=clamp(.30-.012*L,.12,.30), pF=clamp(.3+.07*L,0,.85), pS=clamp(.2+.07*L,0,.8);
  const avgBurg=(1-pSO)*(1+Math.min(.4,.06*L));
  const avgFries=(1-pSO)*pF*1.15 + pSO*0.70;
  const avgSoda =(1-pSO)*pS*1.15 + pSO*0.70;
  const b=Math.ceil(estClients*avgBurg);
  return { estClients, need:{ steak:b, bun:b, fries:Math.ceil(estClients*avgFries), soda:Math.ceil(estClients*avgSoda) } };
}
let stockF: any=null;
export function stockHas(k: string){ return !stockOn() || G.stock[k]>0; }
export function useStock(k: string){ if(stockOn()){ G.stock[k]=Math.max(0,G.stock[k]-1); updateStockHUD(); } }
export function flashStock(k: string){ const e=$('#stk-'+k); if(e){ e.classList.remove('out'); void e.offsetWidth; e.classList.add('out'); } sfx.err(); }
export function updateStockHUD(){ const on=stockOn();
  INGREDIENTS.forEach(ing=>{ ['#stk-','#bin-'].forEach(pre=>{ const e=$(pre+ing.k); if(e){ e.style.display=on?'':'none'; if(on) e.textContent='×'+G.stock[ing.k]; } }); }); }
// écran d'approvisionnement
export function buildStockScreen(){
  stockF=forecast();
  $('#stockMoney').textContent=fmt(G.money);
  $('#stockForecast').innerHTML=`<b>Service ${G.level}</b> · ≈ ${stockF.estClients} clients attendus<br>`+
    `<span class="fcline">prévision : ~${stockF.need.steak} 🍔 &nbsp;·&nbsp; ~${stockF.need.fries} 🍟 &nbsp;·&nbsp; ~${stockF.need.soda} 🥤</span>`;
  renderStockList();
}
export function renderStockList(){
  const f=stockF, list=$('#stockList'); list.innerHTML='';
  INGREDIENTS.forEach(ing=>{
    const need=f.need[ing.k], have=G.stock[ing.k], deficit=Math.max(0,need-have);
    const row=document.createElement('div'); row.className='stockrow';
    row.innerHTML=`<div class="sico">${ing.ico}</div>
      <div class="sinfo"><div class="sname">${ing.name} <span class="sprice">${ing.price}💰/u</span></div>
      <div class="sstk">stock : <b id="have-${ing.k}">${have}</b> &nbsp;·&nbsp; besoin ≈ ${need} ${deficit>0?`<span class="def">(−${deficit})</span>`:'<span class="okk">✅</span>'}</div></div>`;
    [1,10].forEach(q=>{ const b=document.createElement('button'); b.className='sbtn'; b.textContent='+'+q;
      if(G.money<q*ing.price) b.classList.add('cant');
      b.addEventListener('click',()=>buyStock(ing.k,q)); row.appendChild(b); });
    list.appendChild(row);
  });
  const tot=INGREDIENTS.reduce((s,ing)=>s+Math.max(0,f.need[ing.k]-G.stock[ing.k])*ing.price,0);
  const mb=$('#buyReco');
  if(tot>0){ mb.textContent=`Acheter le conseillé (${fmt(tot)}💰)`; mb.classList.toggle('cant',G.money<tot); }
  else { mb.textContent='Stock conseillé atteint ✅'; mb.classList.add('cant'); }
}
export function buyStock(k: string,q: number){ const ing=INGREDIENTS.find(i=>i.k===k), cost=q*ing.price;
  if(G.money<cost){ sfx.err(); return; }
  G.money-=cost; G.stock[k]+=q; sfx.coin(); saveGame();
  $('#stockMoney').textContent=fmt(G.money); renderStockList(); }
export function buyReco(){ const f=stockF;
  INGREDIENTS.forEach(ing=>{ let d=Math.max(0,f.need[ing.k]-G.stock[ing.k]);
    while(d>0 && G.money>=ing.price){ G.money-=ing.price; G.stock[ing.k]++; d--; } });
  sfx.coin(); saveGame(); $('#stockMoney').textContent=fmt(G.money); renderStockList(); }
