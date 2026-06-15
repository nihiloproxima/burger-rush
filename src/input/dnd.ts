import { getS, cookT } from "../core/state";
import { DRAG_THRESH } from "../config/defaults";
import { TOPPINGS } from "../config/data";
import { ICONS, compMarks, drinkSvg, cupSvg, lidSvg, OUT } from "../assets/icons";
import { sfx } from "../audio/audio";
import { stockHas, useStock, flashStock } from "../game/stock";
import { updateGrillSlot, updateSteakCounterSlot } from "../stations/grill";
import { updateMontagePlate } from "../stations/montage";
import { updateFountain, placeCup } from "../stations/fountain";
import { updateFryerSlot, updateCounterSlot } from "../stations/fryer";
import { deliverBurger, deliverSide, deliverDrink, addChip, removeChip } from "../game/customers";

// ===================================================================
//  DRAG & DROP (pointer events)
// ===================================================================
let drag: any=null, hoverEl: any=null;
export function beginInteraction(e,opts){
  if(drag) return;
  drag={dragKind:opts.dragKind||null,source:opts.source||null,comp:opts.comp||null,flavor:opts.flavor||null,tap:opts.tap||null,
        el:opts.el||null,startX:e.clientX,startY:e.clientY,active:false,ghost:null};
  window.addEventListener('pointermove',onMove);
  window.addEventListener('pointerup',onUp);
  window.addEventListener('pointercancel',onUp);
}
export function onMove(e){
  if(!drag)return;
  if(!drag.active){
    if(!drag.dragKind)return;
    if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<DRAG_THRESH)return;
    drag.active=true; makeGhost(); if(drag.el)drag.el.classList.add('dragging');
  }
  e.preventDefault();
  drag.ghost.style.left=e.clientX+'px'; drag.ghost.style.top=e.clientY+'px';
  hoverHi(e.clientX,e.clientY);
}
export function onUp(e){
  window.removeEventListener('pointermove',onMove);
  window.removeEventListener('pointerup',onUp);
  window.removeEventListener('pointercancel',onUp);
  clearHover();
  const d=drag; drag=null;
  if(!d)return;
  if(d.el)d.el.classList.remove('dragging');
  if(d.ghost)d.ghost.remove();
  if(d.active) handleDrop(d,dropAt(e.clientX,e.clientY,d.dragKind));
  else if(d.tap) d.tap();
}
export function makeGhost(){
  const g=document.createElement('div'); g.className='ghost ghost-'+drag.dragKind;
  const K=drag.dragKind, topI=k=>{const t=TOPPINGS.find(x=>x.k===k);return t?t.ico:'';};
  g.innerHTML = K==='steak' ? ICONS.pattyCooked
    : K==='rawsteak' ? ICONS.pattyRaw
    : K==='bun' ? ICONS.bunBot
    : (K==='cheese'||K==='salad'||K==='tomato'||K==='onion') ? topI(K)
    : K==='cup' ? cupSvg()
    : K==='lid' ? lidSvg()
    : K==='drink' ? drinkSvg(drag.flavor)
    : K==='rawfries' ? ICONS.friesRaw
    : K==='cookedfries' ? ICONS.friesCooked
    : OUT[K]+(K==='burger'?compMarks(drag.comp):'');
  g.style.left=drag.startX+'px'; g.style.top=drag.startY+'px';
  document.body.appendChild(g); drag.ghost=g;
}
// ── est-ce que ce type de drop accepte le dragKind courant ? (règles de validité inchangées)
export function dropKindValid(dragKind,kind){
  const K=dragKind;
  if(K==='steak') return (kind==='montage'||kind==='trash'||kind==='steakcounter');
  if(K==='bun'||K==='cheese'||K==='salad'||K==='tomato'||K==='onion') return kind==='montage';
  if(K==='rawsteak') return kind==='grillplate';
  if(K==='burger') return (kind==='cust'||kind==='pass'||kind==='trash');
  if(K==='cup') return kind==='cupholder';
  if(K==='rawfries') return kind==='fryer';
  if(K==='cookedfries') return (kind==='frycounter'||kind==='trash');
  if(K==='drink'||K==='fries') return (kind==='cust'||kind==='pass'||kind==='trash'); // servir, stocker, jeter
  return kind==='cust';
}
function targetInfo(t){
  return {kind:(t as any).dataset.drop,cid:(t as any).dataset.cid?+(t as any).dataset.cid:null,idx:(t as any).dataset.idx?+(t as any).dataset.idx:null,el:t};
}
// hitboxes tolérantes : si le pointeur n'est pas pile sur une cible VALIDE, on cherche la
// cible valide la plus proche dont le rect gonflé (~28px) contient le point, sinon le centre
// valide le plus proche dans ~70px. Snap facile, sans jamais accepter une cible invalide.
const INFLATE=28, NEAR=70;
export function dropAt(x,y,dragKind?){
  const dk = dragKind===undefined ? (drag?drag.dragKind:null) : dragKind;
  // 1) cible directement sous le pointeur
  const el=document.elementFromPoint(x,y);
  if(el){ const t=el.closest('[data-drop]');
    if(t && (dk==null || dropKindValid(dk,(t as any).dataset.drop))) return targetInfo(t); }
  // pas de dragKind connu → comportement strict d'origine (pas de snap)
  if(dk==null) return null;
  // 2) parmi toutes les cibles VALIDES, prendre la meilleure : rect gonflé contenant le point,
  //    sinon le centre le plus proche dans NEAR px ; en cas d'égalité, le centre le plus proche.
  let best=null, bestInflated=false, bestD=Infinity;
  const nodes=document.querySelectorAll('[data-drop]');
  for(let i=0;i<nodes.length;i++){ const node=nodes[i] as HTMLElement;
    if(!dropKindValid(dk,node.dataset.drop)) continue;
    const r=node.getBoundingClientRect(); if(r.width===0&&r.height===0) continue;
    const cx=r.left+r.width/2, cy=r.top+r.height/2;
    const d=Math.hypot(x-cx,y-cy);
    const inflated=(x>=r.left-INFLATE&&x<=r.right+INFLATE&&y>=r.top-INFLATE&&y<=r.bottom+INFLATE);
    if(inflated){
      if(!bestInflated || d<bestD){ best=node; bestInflated=true; bestD=d; }
    } else if(!bestInflated && d<=NEAR && d<bestD){ best=node; bestD=d; }
  }
  return best?targetInfo(best):null;
}
export function hoverHi(x,y){
  const t=dropAt(x,y), el=t?t.el:null;
  if(hoverEl&&hoverEl!==el)hoverEl.classList.remove('hover');
  if(el){ el.classList.add('hover'); hoverEl=el; } else hoverEl=null;
}
export function clearHover(){ if(hoverEl)hoverEl.classList.remove('hover'); hoverEl=null; }

export function handleDrop(d,target){
  const S=getS();
  if(!S||!S.running)return;
  if(target&&target.kind==='trash'){     // 🗑️ jeter une commande ratée / un steak cramé
    if(d.dragKind==='burger') consumeBurger(d.source);
    else if(d.dragKind==='steak'){ if(d.source.type==='grill'){ S.grill[d.source.i]=null; updateGrillSlot(d.source.i); } else if(d.source.type==='scount'){ S.steakCounter[d.source.i]=null; updateSteakCounterSlot(d.source.i); } }
    else if(d.dragKind==='cookedfries'&&d.source.type==='basket'){ S.fryer[d.source.i]=null; updateFryerSlot(d.source.i); }
    else if(d.dragKind==='fries'||d.dragKind==='drink') consumeSide(d.source);
    sfx.err(); return;
  }
  if(d.dragKind==='steak'){              // steak cuit -> assiette (avec pain) OU comptoir à steaks
    if(target&&target.kind==='montage'){
      const p=target.idx, m=S.montage[p];
      if(m&&m.bun&&!m.steak){
        if(d.source.type==='grill'){ const s=S.grill[d.source.i];
          if(s&&s.phase==='ready'){ m.steak=true; S.grill[d.source.i]=null; updateGrillSlot(d.source.i); updateMontagePlate(p); sfx.pop(); } }
        else if(d.source.type==='scount'){ if(S.steakCounter[d.source.i]){ m.steak=true; S.steakCounter[d.source.i]=null; updateSteakCounterSlot(d.source.i); updateMontagePlate(p); sfx.pop(); } }
      }
    } else if(target&&target.kind==='steakcounter'){
      if(d.source.type==='grill'){ const s=S.grill[d.source.i];
        if(s&&s.phase==='ready'){ let slot=S.steakCounter[target.idx]==null?target.idx:S.steakCounter.findIndex(x=>x==null);
          if(slot>=0){ S.steakCounter[slot]=true; S.grill[d.source.i]=null; updateGrillSlot(d.source.i); updateSteakCounterSlot(slot); sfx.pop(); } } }
    }
  } else if(d.dragKind==='rawsteak'){    // bac steaks → grill
    if(target&&target.kind==='grillplate'){
      const idx=S.grill.findIndex(x=>!x);
      if(idx>=0){ if(!stockHas('steak')){ flashStock('steak'); return; } useStock('steak');
        S.grill[idx]={phase:'A',t:0,readyT:0}; sfx.cook(); updateGrillSlot(idx); } }
  } else if(d.dragKind==='bun'){         // bac pains → assiette (base du burger)
    if(target&&target.kind==='montage'){
      const p=target.idx;
      if(!S.montage[p]){ if(!stockHas('bun')){ flashStock('bun'); return; } useStock('bun');
        S.montage[p]={bun:true,steak:false,cheese:false,salad:false,tomato:false,onion:false}; updateMontagePlate(p); sfx.pop(); } }
  } else if(d.dragKind==='cheese'||d.dragKind==='salad'||d.dragKind==='tomato'||d.dragKind==='onion'){
    if(target&&target.kind==='montage'){ const m=S.montage[target.idx];
      if(m&&m.bun){ m[d.dragKind]=true; sfx.pop(); updateMontagePlate(target.idx); } }
  } else if(d.dragKind==='burger'){
    if(target&&target.kind==='cust'){
      const c=S.customers.find(x=>x.id===target.cid);
      if(c) deliverBurger(c,d.comp,()=>consumeBurger(d.source));
    } else if(target&&target.kind==='pass'){
      if(d.source.type==='montage'){ addChip('burger',S.montage[d.source.i]); S.montage[d.source.i]=null; updateMontagePlate(d.source.i); }
    }
  } else if(d.dragKind==='drink'){
    if(target&&target.kind==='cust'){
      const c=S.customers.find(x=>x.id===target.cid);
      if(c) deliverDrink(c,d.flavor,()=>consumeSide(d.source));
    } else if(target&&target.kind==='pass'&&d.source.type!=='pass'){
      addChip('drink',d.flavor); consumeSide(d.source);
    }
  } else if(d.dragKind==='cup'){                 // distributeur → emplacement : pose un gobelet vide
    if(target&&target.kind==='cupholder') placeCup(target.idx); // source infinie : pas de consumeSide
  } else if(d.dragKind==='rawfries'){            // bac → panier de friteuse
    if(target&&target.kind==='fryer'){
      const idx=S.fryer.findIndex(x=>!x);
      if(idx>=0){ if(!stockHas('fries')){ flashStock('fries'); return; } useStock('fries');
        S.fryer[idx]={state:'cooking',t:0,dur:cookT('fries')}; sfx.cook(); updateFryerSlot(idx); } }
  } else if(d.dragKind==='cookedfries'){         // panier cuit → récipient (comptoir)
    if(target&&target.kind==='frycounter'){
      const b=S.fryer[d.source.i]; if(!b||b.state!=='cooked')return;
      let slot = S.fryCounter[target.idx]==null? target.idx : S.fryCounter.findIndex(x=>x==null);
      if(slot>=0){ S.fryCounter[slot]=true; S.fryer[d.source.i]=null; sfx.pop(); updateFryerSlot(d.source.i); updateCounterSlot(slot); } }
  } else if(d.dragKind==='fries'){               // portion prête → client OU passe (stockage)
    if(target&&target.kind==='cust'){
      const c=S.customers.find(x=>x.id===target.cid);
      if(c) deliverSide(c,'fries',()=>consumeSide(d.source));
    } else if(target&&target.kind==='pass'&&d.source.type!=='pass'){
      addChip('fries'); consumeSide(d.source);
    }
  }
}
export function consumeBurger(src){
  const S=getS();
  if(src.type==='montage'){ S.montage[src.i]=null; updateMontagePlate(src.i); }
  else if(src.type==='pass'){ removeChip(src.id); }
}
// frites/boissons : d'où vient l'item qu'on vient de poser/servir
export function consumeSide(src){
  const S=getS();
  if(!src) return;
  if(src.type==='pass') removeChip(src.id);
  else if(src.type==='fcount'){ S.fryCounter[src.i]=null; updateCounterSlot(src.i); }
  else if(src.type==='holder'){ S.fount.cups[src.i]=null; updateFountain(src.i); }
}
