import { getS, G, patienceMax } from "../core/state";
import { $, clamp } from "../core/util";
import { ICONS, compMarks, drinkSvg, OUT } from "../assets/icons";
import { COMBO_WINDOW } from "../config/defaults";
import { orderValue, makeOrder, updateCombo, dropCoin, floatText, burstParticles, checkGoals, compEq } from "./economy";
import { sfx } from "../audio/audio";
import { beginInteraction } from "../input/dnd";
import { repLevel } from "../core/save";
import { showBanner, updateStars, buildDecor } from "../ui/screens";
import { updateCounterSlot } from "../stations/fryer";

const FACES=['🙂','😀','😋','😎','🤓','😊','🥳','🤠','😐','🧐','😄','🙃'];
const BODY_COLORS=[['#6ab0e8','#4a90d0'],['#e88fb0','#d06a90'],['#8fd99a','#5fb877'],['#f3c66b','#e0a23a'],['#b89ae8','#9a72d0'],['#7ad0c8','#4aaaa0']];

// ===================================================================
//  PASS chips
// ===================================================================
export function addChip(kind,payload){
  const S=getS();
  const o={id:++S.chipId,kind,
    comp:(kind==='burger'&&payload)?{...payload}:null,
    flavor:kind==='drink'?(payload||'cola'):null};
  S.pass.push(o);
  const hint=$('#passHint'); if(hint)hint.style.display='none';
  const el=document.createElement('div'); el.className='chip pop '+kind; el.id='chip-'+o.id;
  el.innerHTML = kind==='burger' ? OUT.burger+compMarks(o.comp)
              : kind==='drink'  ? drinkSvg(o.flavor)
              : OUT.fries;
  el.addEventListener('pointerdown',e=>{ e.preventDefault();
    beginInteraction(e,{dragKind:kind,source:{type:'pass',id:o.id},comp:o.comp,flavor:o.flavor,el}); });
  $('#pass').appendChild(el);
}
export function removeChip(id){
  const S=getS();
  S.pass=S.pass.filter(c=>c.id!==id); const el=$('#chip-'+id); if(el)el.remove();
  if(S.pass.length===0){ const h=$('#passHint'); if(h)h.style.display=''; }
}

// ===================================================================
//  CUSTOMERS / DELIVERY
// ===================================================================
export function pickType(){
  const L=G.level, r=Math.random();
  if(L>=4 && r<0.07) return 'vip';
  if(L>=3 && r<0.18) return 'hurry';
  if(L>=5 && r<0.26) return 'big';
  return 'normal';
}
const TYPE_BADGE={vip:'⭐',hurry:'⏰',big:'🛍️'};
export function spawnCustomer(){
  const S=getS();
  const type=pickType();
  let order=makeOrder();
  if(type==='big'){ // grosse commande : 2 burgers + accompagnements
    order=makeOrder(); if(order.burgers.length<2) order.burgers.push({cheese:Math.random()<.5,salad:Math.random()<.5,tomato:G.level>=4&&Math.random()<.4});
    order.fries=1; order.soda=1;
  }
  let value=orderValue(order), pmul=1;
  if(type==='vip'){ value=Math.round(value*1.9); }
  else if(type==='hurry'){ value=Math.round(value*1.2); pmul=0.55; }
  else if(type==='big'){ value=Math.round(value*1.15); pmul=1.3; }
  const col=BODY_COLORS[Math.floor(Math.random()*BODY_COLORS.length)];
  const c={id:++S.cid,order,value,type,
    filledB:order.burgers.map(()=>false), filledF:0, filledS:0,
    maxP:patienceMax()*pmul,patience:patienceMax()*pmul,
    face:FACES[Math.floor(Math.random()*FACES.length)],col};
  S.customers.push(c);
  const hint=$('#emptyHint'); if(hint)hint.style.display='none';
  const el=document.createElement('div'); el.className='cust'+(type!=='normal'?' '+type:''); el.id='cust-'+c.id;
  el.dataset.drop='cust'; el.dataset.cid=c.id;
  let tickets='';
  order.burgers.forEach((b,i)=>{ tickets+=`<div class="tkt" data-b="${i}">${ICONS.burger}${compMarks(b)}</div>`; });
  if(order.fries) tickets+=`<div class="tkt" data-k="fries">${ICONS.fries}</div>`;
  if(order.soda)  tickets+=`<div class="tkt" data-k="soda">${drinkSvg(order.soda)}</div>`;
  const badge = type!=='normal'?`<div class="badge">${TYPE_BADGE[type]}</div>`:'';
  // friendly cartoon avatar: head (skin + hair + face), shoulders/torso, patience bar.
  // NOTE: keep classes .bubble .tkt .body .head .patience .badge — other code relies on them.
  const hairHue=(c.id*47)%360;
  el.innerHTML=`<div class="bubble">${tickets}</div>
    <div class="body" style="--bc:${c.col[0]};--bc2:${c.col[1]};--hair:hsl(${hairHue} 38% 32%)">${badge}<div class="collar"></div><div class="head"><div class="hair"></div><div class="face">${c.face}</div></div><div class="patience"></div></div>`;
  $('#clients').appendChild(el);
}
export function deliverBurger(c,comp,consume){
  let idx=-1;
  for(let i=0;i<c.order.burgers.length;i++){ if(!c.filledB[i]&&compEq(c.order.burgers[i],comp)){ idx=i; break; } }
  if(idx<0){ rejectCust(c); return; }
  c.filledB[idx]=true; consume(); afterDeliver(c,'🍔');
}
export function deliverSide(c,kind,consume){
  if(kind==='fries'){ if(c.order.fries && c.filledF<c.order.fries){ c.filledF++; consume(); afterDeliver(c,'🍟'); return; } }
  rejectCust(c);
}
export function deliverDrink(c,flavor,consume){
  if(c.order.soda && c.filledS<1 && c.order.soda===flavor){ c.filledS++; consume(); afterDeliver(c,'🥤'); return; }
  rejectCust(c);
}
export function isComplete(c){
  return c.filledB.every(Boolean) && c.filledF>=c.order.fries && (c.order.soda?c.filledS>=1:true);
}
// serveur auto : livre UN plat prêt à un client qui l'attend (assiste, lent)
export function autoServe(){
  const S=getS();
  for(const chip of S.pass){
    for(const c of S.customers){
      if(chip.kind==='burger'){
        const idx=c.order.burgers.findIndex((b,i)=>!c.filledB[i]&&compEq(b,chip.comp));
        if(idx>=0){ deliverBurger(c,chip.comp,()=>removeChip(chip.id)); return; }
      } else if(chip.kind==='fries'){
        if(c.order.fries&&c.filledF<c.order.fries){ deliverSide(c,'fries',()=>removeChip(chip.id)); return; }
      } else if(chip.kind==='drink'){
        if(c.order.soda&&c.filledS<1&&c.order.soda===chip.flavor){ deliverDrink(c,chip.flavor,()=>removeChip(chip.id)); return; }
      }
    }
  }
  // portions de frites prêtes au comptoir
  for(let i=0;i<S.fryCounter.length;i++){ if(!S.fryCounter[i])continue;
    const c=S.customers.find(x=>x.order.fries&&x.filledF<x.order.fries);
    if(c){ deliverSide(c,'fries',()=>{ S.fryCounter[i]=null; updateCounterSlot(i); }); return; }
  }
}
export function afterDeliver(c,emoji){
  updateCustomerTickets(c);
  const el=$('#cust-'+c.id);
  if(isComplete(c)){ serve(c); }
  else { // partial delivery -> refund a bit of patience
    c.patience=clamp(c.patience+c.maxP*0.22,0,c.maxP);
    if(el) floatText(el,'+⏱','var(--green-d)');
    sfx.pop();
  }
}
export function updateCustomerTickets(c){
  const el=$('#cust-'+c.id); if(!el)return;
  el.querySelectorAll('.tkt').forEach(t=>{
    if(t.dataset.b!==undefined){ if(c.filledB[+t.dataset.b]) t.classList.add('ok'); }
    else if(t.dataset.k==='fries'){ t.classList.toggle('ok',c.filledF>=c.order.fries); }
    else if(t.dataset.k==='soda'){ t.classList.toggle('ok',c.filledS>=1); }
  });
}
export function rejectCust(c){
  sfx.err();
  const el=$('#cust-'+c.id); if(el) el.animate&&el.animate(
    [{transform:'translateX(0)'},{transform:'translateX(-6px)'},{transform:'translateX(6px)'},{transform:'translateX(0)'}],{duration:220});
}
export function serve(c){
  const S=getS();
  // combo
  S.combo = (S.comboT<=COMBO_WINDOW && S.combo>0)? S.combo+1 : 1;
  S.comboT=0;
  if(S.combo>S.maxCombo) S.maxCombo=S.combo;
  const mult=Math.min(3,1+(S.combo-1)*0.25);
  const speedRatio=clamp(c.patience/c.maxP,0,1);          // served fast => more tip
  const tip=Math.round(c.value*speedRatio*0.5*mult);
  const total=c.value+tip;
  S.earned+=total; S.tips+=tip; S.served++; G.totalServed++;       // gagné ce service (l'argent se ramasse sur le comptoir)
  const rb=repLevel(); G.xp+=Math.max(4,Math.round(total*0.35)); const ra=repLevel();
  if(ra>rb){ showBanner('🌟 Réputation niveau '+ra+' !'); sfx.combo(Math.min(8,ra)); updateStars(); buildDecor(); }
  updateCombo(); checkGoals();
  sfx.serve(); if(S.combo>1) sfx.combo(S.combo);
  const el=$('#cust-'+c.id);
  if(el){ el.classList.add('served');
    burstParticles(el, S.combo>1?'⭐':'💰', 6+Math.min(8,S.combo));
    dropCoin(el,total,tip); }
  setTimeout(()=>el&&el.remove(),450);
  S.customers=S.customers.filter(x=>x!==c);
}
