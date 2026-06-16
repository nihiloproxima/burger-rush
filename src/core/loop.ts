import { getS, G, staffCookInterval, staffServerInterval, grillSide, grillChar, burnLimit, maxQueue, pourRate, cookT, spawnBase, targetCustomers } from "../core/state";
import { $, clamp } from "../core/util";
import { SERVICE_TIME, COMBO_WINDOW } from "../config/defaults";
import { sfx, setSteakSizzle, setFriesSizzle } from "../audio/audio";
import { updateGrillSlot, grillTap, updateSteakCounterSlot } from "../stations/grill";
import { updateFryerSlot, updateCounterSlot } from "../stations/fryer";
import { useStock, stockHas } from "../game/stock";
import { updateFountain, placeCup } from "../stations/fountain";
import { updateMontagePlate } from "../stations/montage";
import { spawnCustomer, autoServe, customerMood, customerFaceSvg } from "../game/customers";
import { updateCombo, floatText } from "../game/economy";
import { endService } from "../ui/screens";

// ===================================================================
//  LOOP
// ===================================================================
let last=0,raf: number|null=null;
export function tick(dt){
  const S=getS();
  // grill : 2 faces (à retourner), ne cuit que si allumé, peut brûler
  for(let i=0;i<S.grill.length;i++){ const s=S.grill[i]; if(!s)continue;
    const SI=grillSide();
    if(s.phase==='A'){ if(S.grillOn) s.t+=dt;
      if(G.up.autoflip && s.t>=SI){ s.phase='B'; s.t=0; }                               // 🔄 retournement auto
      else if(!G.up.noburn && s.t>=SI+grillChar()){ s.phase='burnt'; sfx.burn(); }       // 🧊 anti-cramage
      updateGrillSlot(i); }
    else if(s.phase==='B'){ if(S.grillOn) s.t+=dt; if(s.t>=SI){ s.phase='ready'; s.readyT=0; } updateGrillSlot(i); }
    else if(s.phase==='ready'){ s.readyT+=dt; if(!G.up.noburn && s.readyT>=burnLimit()){ s.phase='burnt'; sfx.burn(); } updateGrillSlot(i); }
  }
  // 🍔 dressage auto des steaks : un steak cuit se pose tout seul sur une assiette qui a un pain (sans steak)
  if(G.up.autoplate){
    for(let i=0;i<S.grill.length;i++){ const s=S.grill[i]; if(s&&s.phase==='ready'){
      const p=S.montage.findIndex(m=>m&&m.bun&&!m.steak);
      if(p>=0){ S.montage[p].steak=true; S.grill[i]=null; updateGrillSlot(i); updateMontagePlate(p); sfx.pop(); } } }
  }
  // 🤖 tapis à steaks : les steaks prêts filent au comptoir tout seuls
  if(G.up.autosteak && S.steakCounter.length){
    for(let i=0;i<S.grill.length;i++){ const s=S.grill[i]; if(s&&s.phase==='ready'){
      const slot=S.steakCounter.findIndex(x=>x==null);
      if(slot>=0){ S.steakCounter[slot]=true; S.grill[i]=null; updateGrillSlot(i); updateSteakCounterSlot(slot); } } }
  }
  // friteuse : ne cuit que si elle est allumée
  for(let i=0;i<S.fryer.length;i++){ const b=S.fryer[i]; if(!b||b.state!=='cooking')continue;
    if(S.fryerOn){ b.t+=dt; if(b.t>=b.dur){ b.state='cooked'; sfx.pop();
      const slot=S.fryCounter.findIndex(x=>x==null);          // frites cuites -> direct au comptoir si place
      if(slot>=0){ S.fryCounter[slot]=true; S.fryer[i]=null; updateCounterSlot(slot); }
    } }
    updateFryerSlot(i);
  }
  // 🍟 friteuse auto : remplit les paniers vides tant qu'il y a du stock
  if(G.up.autofry && S.fryerOn){
    for(let i=0;i<S.fryer.length;i++){ if(!S.fryer[i] && stockHas('fries')){ useStock('fries'); S.fryer[i]={state:'cooking',t:0,dur:cookT('fries')}; updateFryerSlot(i); } }
  }
  // 🍞 dressage auto des pains : pose un pain sur une assiette vide tant qu'un burger est attendu
  // (borné par la demande pour ne pas gâcher de stock ; le steak & garnitures restent à poser).
  if(G.up.autobun){
    const need=S.customers.reduce((a,c)=>a+c.filledB.filter(x=>!x).length,0);
    const inProgress=S.montage.filter(m=>m&&m.bun).length + S.pass.filter(c=>c.kind==='burger').length;
    const free=S.montage.findIndex(x=>!x);
    if(need>inProgress && free>=0 && stockHas('bun')){ useStock('bun');
      S.montage[free]={bun:true,steak:false,cheese:false,salad:false,tomato:false,onion:false}; updateMontagePlate(free); }
  }
  // fountain : remplissage auto jusqu'à plein
  for(let i=0;i<S.fount.cups.length;i++){ const cup=S.fount.cups[i]; if(!cup||cup.state!=='filling')continue;
    cup.fill+=dt*pourRate();
    if(cup.fill>=1){ cup.fill=1; cup.state='filled'; sfx.pop(); if(G.up.autocap) cup.state='capped'; }   // 🧢 capsule auto
    updateFountain(i);
  }
  // 🥤 distributeur auto : place un gobelet vide dans un emplacement libre tant qu'une boisson est attendue
  if(G.up.autocup){
    const need=S.customers.reduce((a,c)=>{const sodaN=c.order.sodaN||(c.order.soda?1:0);return a+Math.max(0,sodaN-c.filledS);},0);
    const inProgress=S.fount.cups.filter(x=>x).length + S.pass.filter(c=>c.kind==='drink').length;
    if(need>inProgress){ const free=S.fount.cups.findIndex(x=>x==null); if(free>=0) placeCup(free); }
  }
  // combo timer
  if(S.combo>0){ S.comboT+=dt; if(S.comboT>COMBO_WINDOW){ S.combo=0; updateCombo(); } }
  // --- staff (assiste le joueur, ne le remplace pas) ---
  // 🧑‍🍳 commis : comme la friteuse auto, il pose des steaks crus sur les foyers libres
  // ET les fait cuire (il retourne les faces tout seul) tant que le grill est allumé.
  if(G.staff.cook>0 && S.grillOn){ S.cookT-=dt; if(S.cookT<=0){ S.cookT=staffCookInterval();
    // 1) priorité : retourner une face cuite pour ne pas la laisser cramer
    const flip=S.grill.findIndex(s=>s&&s.phase==='A'&&s.t>=grillSide());
    if(flip>=0){ grillTap(flip); }
    else { // 2) sinon : lancer un steak cru sur un foyer libre (consomme le stock)
      const need=S.customers.some(c=>!c.filledB.every(Boolean));
      const free=S.grill.findIndex(x=>!x);
      if(need && free>=0 && stockHas('steak')){ useStock('steak'); S.grill[free]={phase:'A',t:0,readyT:0}; sfx.cook(); updateGrillSlot(free); }
    } } }
  if(G.staff.server>0){ S.serverT-=dt; if(S.serverT<=0){ S.serverT=staffServerInterval(); autoServe(); } }
  // spawn : on s'arrête une fois la cible de clients atteinte (6, 10, 14, … selon le niveau)
  S.spawnT-=dt;
  if(S.spawnT<=0 && S.spawned<targetCustomers() && S.customers.length<maxQueue() && S.time>8){
    spawnCustomer(); S.spawned++;
    S.spawnT=clamp(spawnBase()*(0.85+Math.random()*0.3),6,30);   // gaps 15-30s au début, plus serrés ensuite
  }
  // patience
  for(let i=S.customers.length-1;i>=0;i--){ const c=S.customers[i]; c.patience-=dt;
    const el=$('#cust-'+c.id);
    if(el){ const p=clamp(c.patience/c.maxP,0,1), bar=el.querySelector('.patience');
      bar.style.transform='scaleY('+p+')';
      bar.style.background=p>.5?'var(--green)':p>.25?'var(--yellow)':'var(--red)';
      // urgent state when about to leave (pulse + red glow) — toggle only on change
      el.classList.toggle('urgent', p<0.25);
      // micro-expression: re-render face only when the mood threshold changes
      const m=customerMood(p);
      if(m!==c.mood){
        // impatience sfx only when the mood WORSENS into worried (2) or angry (3)
        if(m>c.mood){ if(m===3) sfx.impatient(true); else if(m===2) sfx.impatient(false); }
        c.mood=m; const face=el.querySelector('.face');
        if(face){ face.innerHTML=customerFaceSvg(c,m);
          face.classList.remove('pop'); void face.offsetWidth; face.classList.add('pop'); } }
    }
    if(c.patience<=0){ S.lost++;
      if(el){ el.classList.add('leaving'); floatText(el,'😡','var(--red)'); setTimeout(()=>el.remove(),400); }
      S.customers.splice(i,1);
    }
  }
  // 🔊 continuous sizzle — idempotent setters (no restart unless the boolean changes)
  setSteakSizzle(S.grillOn && S.grill.some(s=>s && (s.phase==='A' || s.phase==='B')));
  setFriesSizzle(S.fryerOn && S.fryer.some(b=>b && b.state==='cooking'));
}
export function loop(ts){
  const S=getS();
  if(!S||!S.running){ raf=null; return; }
  if(!last)last=ts;
  let dt=(ts-last)/1000; last=ts; if(dt>0.1)dt=0.1;
  S.time-=dt;
  if(S.time<=0){ S.time=0; endService(); return; }
  $('#timerVal').textContent=Math.ceil(S.time);
  $('#timerBar').style.transform='scaleX('+(S.time/SERVICE_TIME)+')';
  tick(dt);
  raf=requestAnimationFrame(loop);
}
export function startLoop(){ last=0; raf=requestAnimationFrame(loop); }
export function stopLoop(){ if(raf)cancelAnimationFrame(raf); raf=null; }
