import { G } from "../core/state";
import { $, fmt, clamp } from "../core/util";
import { UPGRADES } from "../config/data";
import { repInfo, repLevel, stars, saveGame } from "../core/save";
import { updateMoney } from "./economy";
import { sfx } from "../audio/audio";

const upLvl=u=>u.grp==='staff'?G.staff[u.id]:G.up[u.id];
let buyMode='x1';
export function doBuy(u){
  if(buyMode==='max'){
    let bought=0;
    while(!(u.max&&upLvl(u)>=u.max) && G.money>=u.cost()){ G.money-=u.cost(); u.buy(); bought++; }
    if(bought){ sfx.coin(); saveGame(); buildShop(); return true; }
    return false;
  }
  const c=u.cost(); if(G.money<c) return false;
  G.money-=c; u.buy(); sfx.coin(); saveGame(); buildShop(); return true;
}
export function buildShop(){
  updateMoney();
  // réputation (niveau + barre d'XP) + prestige en tête
  const rep=$('#shopRep'); if(rep){ const r=repInfo(), pct=clamp(r.cur/r.need*100,0,100);
    rep.innerHTML=`<div class="repline"><b>Réputation niv ${r.level}</b> ${'⭐'.repeat(stars())}`+
      (G.prestige>0?` · ✨${G.prestige} <span style="color:var(--green-d)">(+${G.prestige*25}%💰)</span>`:'')+`</div>`+
      `<div class="xpbar"><i style="width:${pct}%"></i><span>${fmt(r.cur)} / ${fmt(r.need)} XP</span></div>`; }
  const bm=$('#buyModeBtn'); if(bm) bm.textContent='Achat : '+(buyMode==='max'?'MAX':'x1');
  const list=$('#upgradeList'); list.innerHTML='';
  const RL=repLevel();
  const sorted=[...UPGRADES].sort((a,b)=>(RL<(a.req||1)?1:0)-(RL<(b.req||1)?1:0));
  sorted.forEach(u=>{
    const req=u.req||1, locked=RL<req;
    const lvl=upLvl(u), maxed=u.max&&lvl>=u.max, cost=u.cost();
    const el=document.createElement('div'); el.className='upgrade'+(u.grp==='staff'?' staff':'')+(locked?' locked':'');
    el.innerHTML=`<div class="uico">${locked?'🔒':u.ico}</div><div class="uinfo">
      <div class="uname">${u.name} <span class="ulvl">${locked?'':u.lvl()}</span></div>
      <div class="udesc">${locked?('Débloqué à la réputation niv '+req):u.desc()}</div></div>`;
    const btn=document.createElement('button'); btn.className='buybtn';
    if(locked){ btn.classList.add('cant'); btn.textContent='🔒 Niv '+req; }
    else if(maxed){ btn.classList.add('max'); btn.textContent='MAX'; }
    else{ btn.textContent=fmt(cost)+'💰'; if(G.money<cost)btn.classList.add('cant');
      btn.addEventListener('click',()=>{ if(!doBuy(u)){ btn.animate&&btn.animate([{transform:'translateX(0)'},{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'translateX(0)'}],{duration:200}); } }); }
    el.appendChild(btn); list.appendChild(el);
  });
  // prestige (rénovation) — dispo à partir du service 8
  const pr=$('#prestigeBox'); if(pr){
    if(G.level>=8){ pr.style.display=''; pr.querySelector('#renoBtn').textContent=`✨ Rénover (+25% permanent) — repart au service 1`; }
    else pr.style.display='none';
  }
}
export function toggleBuyMode(){ buyMode = buyMode==='max'?'x1':'max'; buildShop(); }
