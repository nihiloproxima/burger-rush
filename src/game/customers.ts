import { getS, G, patienceMax, maxQueue } from "../core/state";
import { $, clamp } from "../core/util";
import { ICONS, compMarks, drinkSvg, OUT } from "../assets/icons";
import { TOPPINGS } from "../config/data";
import { COMBO_WINDOW } from "../config/defaults";
import { orderValue, makeOrder, updateCombo, dropCoin, floatText, burstParticles, checkGoals, compEq, unlockedFlavors } from "./economy";
import { sfx } from "../audio/audio";
import { beginInteraction } from "../input/dnd";
import { repLevel } from "../core/save";
import { showBanner, updateStars, buildDecor } from "../ui/screens";
import { updateCounterSlot } from "../stations/fryer";

const BODY_COLORS=[['#6ab0e8','#4a90d0'],['#e88fb0','#d06a90'],['#8fd99a','#5fb877'],['#f3c66b','#e0a23a'],['#b89ae8','#9a72d0'],['#7ad0c8','#4aaaa0']];

// ===================================================================
//  DRAWN CARTOON FACES (replace emoji)  — variety from c.id, expression from mood
// ===================================================================
// small deterministic palettes; chosen look is stored on c.look at spawn so
// re-rendering for a mood change keeps the SAME character (only expression changes).
const SKINS=['#ffe0bd','#f1c27d','#e0ac69','#c68642','#8d5524','#ffdbac'];
const EYE_STYLES=['round','oval','wide'];       // pupil/eye shaping
const MOUTH_STYLES=[0,1];                        // subtle mouth-line variants
const HAIR_HUES=[28,42,200,330,275,12,60];       // a few hair colours

// number of distinct hairstyles (see .hair.hair-0..N in scene.css)
const HAIRSTYLES=6; // 0 short, 1 side-part, 2 spiky, 3 long, 4 ponytail, 5 bun
export function pickLook(id){
  const i=Math.abs(id);
  return {
    skin:SKINS[i%SKINS.length],
    eye:EYE_STYLES[(i*3)%EYE_STYLES.length],
    mouth:MOUTH_STYLES[(i*5)%MOUTH_STYLES.length],
    hairHue:HAIR_HUES[(i*7)%HAIR_HUES.length],
    hair:i%HAIRSTYLES,            // deterministic hairstyle from the customer id
  };
}

// mood from patience ratio p (0..1). 0 happy → 3 angry.
export function customerMood(p){
  if(p>0.6) return 0;
  if(p>0.35) return 1;
  if(p>0.15) return 2;
  return 3;
}

// returns an inline SVG cartoon face. viewBox 0..56, fills the .face box.
export function customerFaceSvg(c,mood){
  const look=(c&&c.look)||pickLook((c&&c.id)||0);
  const skin=look.skin;
  // eye geometry per style
  const eye=look.eye;
  const erx = eye==='wide'?6.2:eye==='oval'?4.4:5.2;
  const ery = eye==='oval'?5.6:eye==='wide'?4.4:5.2;
  // per-mood deltas
  // mood 0 happy, 1 neutral, 2 worried, 3 angry
  const eyeScaleY = mood===3?0.62 : mood===2?0.82 : mood===0?1.08 : 1;
  const pupY = mood===3?1.2 : mood===2?-0.6 : 0;
  const ery2 = ery*eyeScaleY;
  // brows
  let browL, browR;
  if(mood===0){ browL='M14 16 Q19 13 24 16'; browR='M32 16 Q37 13 42 16'; }
  else if(mood===1){ browL='M14 17 L24 17'; browR='M32 17 L42 17'; }
  else if(mood===2){ browL='M14 14 Q19 18 24 17'; browR='M32 17 Q37 18 42 14'; } // up-inner
  else { browL='M14 18 Q19 14 24 16'; browR='M32 16 Q37 14 42 18'; }            // down-inner furrow
  // mouth
  let mouth;
  if(mood===0){ // open smile
    mouth = look.mouth===0
      ? '<path d="M20 36 Q28 46 36 36 Q28 40 20 36Z" fill="#b5403a"/><path d="M22 37 Q28 40 34 37" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
      : '<path d="M21 36 Q28 44 35 36" stroke="#7a3530" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
  } else if(mood===1){ mouth='<path d="M22 38 Q28 40 34 38" stroke="#7a3530" stroke-width="2.4" fill="none" stroke-linecap="round"/>'; }
  else if(mood===2){ mouth='<path d="M22 40 Q28 36 34 40" stroke="#7a3530" stroke-width="2.4" fill="none" stroke-linecap="round"/>'; }
  else { mouth='<path d="M21 41 Q28 35 35 41" stroke="#7a3530" stroke-width="2.8" fill="none" stroke-linecap="round"/>'; }
  // pupils: shrink when angry/worried
  const pr = mood>=2?1.7:2.2;
  const pupil=(cx,cy)=>`<circle cx="${cx}" cy="${cy+pupY}" r="${pr}" fill="#23303a"/><circle cx="${cx-0.9}" cy="${cy+pupY-0.9}" r="0.8" fill="#fff"/>`;
  // an eye (sclera + pupil)
  const eyeEl=(cx,cy)=>`<ellipse cx="${cx}" cy="${cy}" rx="${erx}" ry="${ery2}" fill="#fff" stroke="#d9cbb8" stroke-width="0.7"/>${pupil(cx,cy)}`;
  const lx=19, rx=37, ey=24;
  // extras: sweat drop (worried), anger mark (angry)
  const sweat = mood===2?'<path d="M44 20 Q47 26 44 28 Q41 26 44 20Z" fill="#7fd0ff" opacity=".9"/>':'';
  const anger = mood===3?'<g stroke="#e23b2e" stroke-width="2" stroke-linecap="round"><path d="M42 9 L48 13"/><path d="M48 9 L42 13"/><path d="M45 7 L45 15"/></g>':'';
  const nose = `<path d="M27 26 Q26 31 28 32" stroke="${shade(skin,-22)}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  const cheeks = mood===0?`<circle cx="14" cy="33" r="3.4" fill="#ff9a9a" opacity=".45"/><circle cx="42" cy="33" r="3.4" fill="#ff9a9a" opacity=".45"/>`:'';
  return `<svg viewBox="0 0 56 56" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">`
    +`<path d="${browL}" stroke="${shade(skin,-40)}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
    +`<path d="${browR}" stroke="${shade(skin,-40)}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
    +eyeEl(lx,ey)+eyeEl(rx,ey)+nose+cheeks+mouth+sweat+anger
    +`</svg>`;
}
// darken/lighten a hex colour by amt (-100..100)
function shade(hex,amt){
  const m=/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if(!m) return hex;
  const f=(h)=>{ let v=parseInt(h,16)+Math.round(255*amt/100); v=Math.max(0,Math.min(255,v)); return v.toString(16).padStart(2,'0'); };
  return '#'+f(m[1])+f(m[2])+f(m[3]);
}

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
// row of legible topping chips for a burger (extra ingredients requested).
// keeps the small overlaid .marks too (other CSS references it); this adds a clear,
// readable row of labelled icons under the burger so the order is obvious.
function toppingChips(b){
  let row='';
  TOPPINGS.forEach(t=>{ if(b&&b[t.k]) row+=`<span class="top" title="${t.name}">${t.ico}</span>`; });
  return row?`<span class="tops">${row}</span>`:'';
}
export function spawnCustomer(){
  const S=getS();
  const type=pickType();
  let order=makeOrder();
  if(type==='big'){ // grosse commande : 2 burgers + accompagnements
    order=makeOrder(); while(order.burgers.length<2) order.burgers.push({cheese:Math.random()<.5,salad:Math.random()<.5,tomato:G.level>=4&&Math.random()<.4});
    const fl=unlockedFlavors();
    order.fries=2; order.soda=fl[Math.floor(Math.random()*fl.length)]; order.sodaN=1;
  }
  let value=orderValue(order), pmul=1;
  if(type==='vip'){ value=Math.round(value*1.9); }
  else if(type==='hurry'){ value=Math.round(value*1.2); pmul=0.55; }
  else if(type==='big'){ value=Math.round(value*1.15); pmul=1.3; }
  const col=BODY_COLORS[Math.floor(Math.random()*BODY_COLORS.length)];
  // FIXED SLOTS: assign the first free slot (0..N-1) from the currently-present
  // customers; the customer keeps this slot for its whole life so nobody reflows.
  const N=maxQueue();
  const used=new Set(S.customers.map(c=>c.slot));
  let slot=0; while(used.has(slot)) slot++;
  const c={id:++S.cid,order,value,type,slot,
    filledB:order.burgers.map(()=>false), filledF:0, filledS:0,
    maxP:patienceMax()*pmul,patience:patienceMax()*pmul,
    look:null,mood:0,col};
  c.look=pickLook(c.id); c.mood=0;
  S.customers.push(c);
  const hint=$('#emptyHint'); if(hint)hint.style.display='none';
  const el=document.createElement('div'); el.className='cust'+(type!=='normal'?' '+type:''); el.id='cust-'+c.id;
  el.dataset.drop='cust'; el.dataset.cid=c.id;
  // position absolutely at the slot's centre; CSS translateX(-50%) centres it.
  el.style.left=(((slot+0.5)/N)*100)+'%';
  // card on the LEFT for right-half slots so it never runs off-screen.
  if(slot>=N/2) el.classList.add('cardleft');
  let tickets='';
  order.burgers.forEach((b,i)=>{ tickets+=`<div class="tkt${toppingChips(b)?' hasTops':''}" data-b="${i}">${ICONS.burger}${compMarks(b)}${toppingChips(b)}</div>`; });
  for(let i=0;i<order.fries;i++) tickets+=`<div class="tkt" data-k="fries" data-i="${i}">${ICONS.fries}</div>`;
  const sodaN=order.sodaN||(order.soda?1:0);
  for(let i=0;i<sodaN;i++) tickets+=`<div class="tkt" data-k="soda" data-i="${i}">${drinkSvg(order.soda)}</div>`;
  const badge = type!=='normal'?`<div class="badge">${TYPE_BADGE[type]}</div>`:'';
  // friendly cartoon avatar: head (skin + hair + face), shoulders/torso, patience bar.
  // NOTE: keep classes .bubble .tkt .body .head .patience .badge — other code relies on them.
  const hairHue=c.look.hairHue;
  el.innerHTML=`<div class="bubble">${tickets}<i class="ptrack"></i><div class="patience"></div></div>
    <div class="body" style="--bc:${c.col[0]};--bc2:${c.col[1]};--hair:hsl(${hairHue} 38% 32%);--skin:${c.look.skin}">${badge}<div class="collar"></div><div class="head"><div class="hair hair-${c.look.hair}"></div><div class="face">${customerFaceSvg(c,0)}</div></div></div>`;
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
  const sodaN=c.order.sodaN||(c.order.soda?1:0);
  if(c.order.soda && c.filledS<sodaN && c.order.soda===flavor){ c.filledS++; consume(); afterDeliver(c,'🥤'); return; }
  rejectCust(c);
}
export function isComplete(c){
  const sodaN=c.order.sodaN||(c.order.soda?1:0);
  return c.filledB.every(Boolean) && c.filledF>=c.order.fries && c.filledS>=sodaN;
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
        const sodaN=c.order.sodaN||(c.order.soda?1:0);
        if(c.order.soda&&c.filledS<sodaN&&c.order.soda===chip.flavor){ deliverDrink(c,chip.flavor,()=>removeChip(chip.id)); return; }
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
    else if(t.dataset.k==='fries'){ t.classList.toggle('ok',+t.dataset.i<c.filledF); }
    else if(t.dataset.k==='soda'){ t.classList.toggle('ok',+t.dataset.i<c.filledS); }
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
  if(el){ el.classList.add('served'); el.classList.remove('urgent');
    c.mood=0; const f=el.querySelector('.face'); if(f) f.innerHTML=customerFaceSvg(c,0);   // big happy face on serve
    burstParticles(el, S.combo>1?'⭐':'💰', 6+Math.min(8,S.combo));
    dropCoin(el,total,tip); }
  setTimeout(()=>el&&el.remove(),450);
  S.customers=S.customers.filter(x=>x!==c);
}
