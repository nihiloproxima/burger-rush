import { getS } from "../core/state";
import { $ } from "../core/util";
import { FLAVORS } from "../config/data";
import { drinkSvg } from "../assets/icons";
import { unlockedFlavors } from "../game/economy";
import { useStock, flashStock, stockHas } from "../game/stock";
import { sfx } from "../audio/audio";
import { beginInteraction } from "../input/dnd";

// ---- fountain : taper un parfum -> gobelet se remplit -> fermer -> client ----
export function buildFountain(){
  const S=getS();
  const spouts=unlockedFlavors().map(f=>`<button class="spout" data-f="${f}" style="--fc:${FLAVORS[f].c}"><span class="pip"></span><span class="lvl">${FLAVORS[f].n}</span></button>`).join('');
  // Route 66 retro-diner chrome dressing : tout est purement décoratif (aria-hidden,
  // jamais de handler) et entoure le markup fonctionnel inchangé (.spouts/.spout + #cupRow/.holder).
  $('#fountain').innerHTML=
   `<div class="machineBody">
      <div class="sign" aria-hidden="true"><span class="signPlate">Soda Bar</span></div>
      <div class="spouts">${spouts}</div>
      <div class="spoutNeck" aria-hidden="true"><i></i><i></i><i></i></div>
    </div>
    <div class="tray" aria-hidden="true"></div>
    <div class="cupRow" id="cupRow"></div>`;
  $('#fountain').querySelectorAll('.spout').forEach(b=>b.addEventListener('click',e=>{ e.stopPropagation(); spoutTap((b as HTMLElement).dataset.f); }));
  const row=$('#cupRow');
  for(let i=0;i<S.fount.cups.length;i++){
    const el=document.createElement('div'); el.className='holder'; el.id='cup-'+i; el.dataset.drop='cupholder'; el.dataset.idx=String(i);
    el.addEventListener('pointerdown',e=>{ const cup=S.fount.cups[i]; if(!cup)return;
      if(cup.state==='capped'){ e.preventDefault(); beginInteraction(e,{dragKind:'drink',flavor:cup.flavor,source:{type:'holder',i},el}); }
      else if(cup.state==='filled'){ e.preventDefault(); beginInteraction(e,{tap:()=>capCup(i)}); } });
    row.appendChild(el);
  }
  updateFountain();
}
// tap d'un parfum -> place un gobelet dans le 1er emplacement libre et le remplit
export function spoutTap(flavor){ const S=getS(); if(!S.running)return;
  const i=S.fount.cups.findIndex(c=>!c); if(i<0)return;                  // pas d'emplacement libre
  if(!stockHas('soda')){ flashStock('soda'); return; }
  useStock('soda'); S.fount.cups[i]={state:'filling',flavor,fill:0}; sfx.cook(); updateFountain(i);
}
export function capCup(i){ const S=getS(); const cup=S.fount.cups[i]; if(cup&&cup.state==='filled'){ cup.state='capped'; sfx.pop(); updateFountain(i); } }
export function updateFountain(i?){
  const S=getS();
  if(i===undefined){ for(let k=0;k<((S&&S.fount.cups)||[]).length;k++) updateFountain(k); return; }
  const holder=$('#cup-'+i); if(!holder)return; const cup=S.fount.cups[i];
  if(!cup){ holder.className='holder'; holder.innerHTML='<span class="hint">parfum ↑</span>'; return; }
  holder.className='holder full'+(cup.state==='capped'?' capped':'')+(cup.state==='filled'?' ready':'');
  if(cup.state==='filling'){
    const liq=(FLAVORS[cup.flavor]||FLAVORS.cola).liq;
    holder.innerHTML=`<div class="pour" style="--liq:${liq}"></div><div class="cupwrap">${drinkSvg(cup.flavor,{fill:cup.fill,capped:false})}</div>`+
      `<div class="fbar"><i style="width:${Math.round(cup.fill*100)}%"></i></div>`;
    return;
  }
  const ic=drinkSvg(cup.flavor||'cola',{fill:1,capped:cup.state==='capped'});
  let extra='';
  if(cup.state==='filled') extra='<span class="ftag">tape pour fermer</span>';
  if(cup.state==='capped') extra='<span class="ftag">→ client</span>';
  holder.innerHTML=`<div class="cupwrap">${ic}</div>${extra}`;
}
