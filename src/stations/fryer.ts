import { getS, G } from "../core/state";
import { $ } from "../core/util";
import { ICONS } from "../assets/icons";
import { sfx } from "../audio/audio";
import { beginInteraction } from "../input/dnd";

// ---- friteuse : on/off, frites crues → panier → récipient (comptoir) → client ----
export function buildFryer(){
  const S=getS();
  const st=$('#fryStation');
  // Route 66 retro-diner chrome dressing ("Fryer B — Twin Vats") : tout le décor
  // est purement décoratif (aria-hidden, jamais de handler) et entoure le markup
  // fonctionnel inchangé (.shead/#fryPower, #rawFriesBin, #fryerSlots/.fbasket,
  // #friesCounter/.cslot). Le bol de frites crues est suspendu à un rail chromé,
  // les paniers deviennent des cuves chromées jumelles, et le comptoir un bac de
  // maintien au chaud chromé.
  st.innerHTML=`<div class="shead">🍟 Friteuse <span class="stk" id="stk-fries" style="display:none"></span>
      <span class="cap" id="cap-fryer"></span><button class="power" id="fryPower">éteinte</button></div>
    <div class="machineBody fryerBody">
      <div class="sign" aria-hidden="true"><span class="signPlate">Fryer</span></div>
      <div class="fryRail" aria-hidden="true">
        <span class="railBar" aria-hidden="true"></span>
        <span class="railPost railPost-l" aria-hidden="true"></span>
        <span class="railPost railPost-r" aria-hidden="true"></span>
        <span class="railHanger" aria-hidden="true"></span>
      </div>
      <div class="fryrow">
        <div class="rawbin" id="rawFriesBin" title="glisse des frites crues dans le panier"><span class="binShine" aria-hidden="true"></span><span class="rawHeap">${ICONS.friesRaw}${ICONS.friesRaw}${ICONS.friesRaw}</span><span>crues</span></div>
        <div class="vat" aria-hidden="false"><span class="oilSurface" aria-hidden="true"></span><div class="slots fbaskets" id="fryerSlots" data-drop="fryer"></div></div>
      </div>
    </div>
    <div class="cwrap"><span class="clabel">comptoir</span><div class="slots cslots" id="friesCounter"></div></div>`;
  $('#cap-fryer').textContent='x'+G.up.fryer;
  $('#fryPower').addEventListener('click',()=>{ S.fryerOn=!S.fryerOn; if(S.fryerOn)sfx.cook(); updatePower(); });
  $('#rawFriesBin').addEventListener('pointerdown',e=>{ e.preventDefault(); beginInteraction(e,{dragKind:'rawfries',source:{type:'rawbin'},el:$('#rawFriesBin')}); });
  const fs=$('#fryerSlots');
  for(let i=0;i<S.fryer.length;i++){ const el=document.createElement('div'); el.className='slot fbasket'; el.id='fryer-'+i;
    el.innerHTML='<span class="plus"></span><div class="bar"><i></i></div>';
    el.addEventListener('pointerdown',e=>{ const b=S.fryer[i];
      if(b&&b.state==='cooked'){ e.preventDefault(); beginInteraction(e,{dragKind:'cookedfries',source:{type:'basket',i},el}); } });
    fs.appendChild(el); }
  const cs=$('#friesCounter');
  for(let i=0;i<S.fryCounter.length;i++){ const el=document.createElement('div'); el.className='slot cslot'; el.id='fcount-'+i;
    el.dataset.drop='frycounter'; el.dataset.idx=i; el.innerHTML='<span class="plus"></span>';
    el.addEventListener('pointerdown',e=>{ if(S.fryCounter[i]){ e.preventDefault(); beginInteraction(e,{dragKind:'fries',source:{type:'fcount',i},el}); } });
    cs.appendChild(el); }
  updatePower();
  for(let i=0;i<S.fryer.length;i++) updateFryerSlot(i);
  for(let i=0;i<S.fryCounter.length;i++) updateCounterSlot(i);
}
export function updatePower(){ const S=getS(); const pw=$('#fryPower'), st=$('#fryStation'); if(!pw)return;
  pw.textContent=S.fryerOn?'allumée':'éteinte'; pw.classList.toggle('on',S.fryerOn);
  if(st) st.classList.toggle('fryon',S.fryerOn); }
export function updateFryerSlot(i){ const S=getS(); const el=$('#fryer-'+i); if(!el)return; const b=S.fryer[i];
  el.className='slot fbasket'+(b?' full':''); const bar=el.querySelector('.bar'),fill=bar.querySelector('i');
  let em=el.querySelector('.em');
  if(!b){ if(em)em.remove(); bar.classList.remove('on'); return; }
  if(!em){ em=document.createElement('span'); em.className='em'; el.insertBefore(em,bar); }
  if(b.state==='cooking'){ em.innerHTML=ICONS.friesRaw; bar.classList.add('on'); fill.style.width=(b.t/b.dur*100)+'%';
    fill.style.background=S.fryerOn?'var(--green)':'#b9c6cf'; el.classList.toggle('paused',!S.fryerOn); }
  else { em.innerHTML=ICONS.friesCooked; el.classList.add('ready'); bar.classList.remove('on'); }
}
export function updateCounterSlot(i){ const S=getS(); const el=$('#fcount-'+i); if(!el)return; const has=S.fryCounter[i];
  el.className='slot cslot'+(has?' full ready':''); let em=el.querySelector('.em');
  if(!has){ if(em)em.remove(); return; }
  if(!em){ em=document.createElement('span'); em.className='em'; el.appendChild(em); }
  em.innerHTML=ICONS.fries;
}
