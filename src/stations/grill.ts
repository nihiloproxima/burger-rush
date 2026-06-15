import { getS, G, grillSide, grillChar, burnLimit } from "../core/state";
import { $ } from "../core/util";
import { ICONS } from "../assets/icons";
import { sfx } from "../audio/audio";
import { beginInteraction } from "../input/dnd";

// ---- grill : on/off, steak posé depuis le bac, à retourner, 2 faces, peut brûler ----
export function buildGrill(){
  const S=getS();
  const st=$('#grillStation');
  // Route 66 retro-diner chrome dressing : tout est purement décoratif (aria-hidden,
  // jamais de handler) et entoure le markup fonctionnel inchangé
  // (.shead/#grillPower, #grillSlots/.slot, .knobs, #steakCounter).
  st.innerHTML=`<div class="shead">🔥 Grill <span class="cap" id="cap-grill"></span><button class="power" id="grillPower">éteint</button></div>
    <div class="machineBody grillBody">`+
      `<div class="sign" aria-hidden="true"><span class="signPlate">Grill</span></div>`+
      `<div class="plateRim">`+
        `<div class="slots grillplate" id="grillSlots" data-drop="grillplate">`+
          `<span class="screw screw-tl" aria-hidden="true"></span><span class="screw screw-tr" aria-hidden="true"></span>`+
          `<span class="screw screw-bl" aria-hidden="true"></span><span class="screw screw-br" aria-hidden="true"></span>`+
        `</div>`+
      `</div>`+
      `<div class="knobs" aria-hidden="true"><span class="knob"></span><span class="knob"></span><span class="knob"></span><span class="knob power"></span></div>`+
    `</div>`+
    (G.up.steakCounter>0 ? `<div class="cwrap scwrap"><span class="clabel">🥩 prêts</span><div class="slots cslots" id="steakCounter"></div></div>` : '');
  $('#cap-grill').textContent='x'+G.up.grill;
  $('#grillPower').addEventListener('click',()=>{ S.grillOn=!S.grillOn; if(S.grillOn)sfx.cook(); updateGrillPower(); });
  const fs=$('#grillSlots');
  for(let i=0;i<S.grill.length;i++){ const el=document.createElement('div'); el.className='slot'; el.id='grill-'+i;
    el.innerHTML='<span class="plus"></span><div class="bar"><i></i></div><span class="flip">↻</span>';
    el.addEventListener('pointerdown',e=>{ const s=S.grill[i];
      if(s&&s.phase==='ready'){ e.preventDefault(); beginInteraction(e,{dragKind:'steak',source:{type:'grill',i},el}); }
      else beginInteraction(e,{tap:()=>grillTap(i)}); });
    fs.appendChild(el); }
  updateGrillPower();
  for(let i=0;i<S.grill.length;i++) updateGrillSlot(i);
  const sc=$('#steakCounter');
  if(sc){ for(let i=0;i<S.steakCounter.length;i++){ const el=document.createElement('div'); el.className='slot cslot scslot'; el.id='scount-'+i;
      el.dataset.drop='steakcounter'; el.dataset.idx=String(i); el.innerHTML='<span class="plus"></span>';
      el.addEventListener('pointerdown',e=>{ if(S.steakCounter[i]){ e.preventDefault(); beginInteraction(e,{dragKind:'steak',source:{type:'scount',i},el}); } });
      sc.appendChild(el); }
    for(let i=0;i<S.steakCounter.length;i++) updateSteakCounterSlot(i);
  }
}
export function updateGrillPower(){ const S=getS(); const pw=$('#grillPower'),st=$('#grillStation'); if(!pw)return;
  pw.textContent=S.grillOn?'allumé':'éteint'; pw.classList.toggle('on',S.grillOn);
  if(st)st.classList.toggle('gril-on',S.grillOn); }
export function grillTap(i){
  const S=getS();
  if(!S.running)return; const s=S.grill[i]; if(!s)return;
  if(s.phase==='burnt'){ S.grill[i]=null; updateGrillSlot(i); return; }
  if(s.phase==='A' && s.t>=grillSide()){ s.phase='B'; s.t=0; sfx.cook(); updateGrillSlot(i); }  // retourner
}
export function updateGrillSlot(i){
  const S=getS();
  const el=$('#grill-'+i); if(!el)return; const s=S.grill[i];
  el.className='slot'+(s?' full':'');
  const bar=el.querySelector('.bar'),fill=bar.querySelector('i'),plus=el.querySelector('.plus'),flip=el.querySelector('.flip');
  let em=el.querySelector('.em'); flip.style.display='none';
  if(!s){ if(em)em.remove(); plus.style.display=''; bar.classList.remove('on'); return; }
  plus.style.display='none';
  if(!em){ em=document.createElement('span'); em.className='em'; el.insertBefore(em,bar); }
  const SI=grillSide();
  if(s.phase==='A'){ em.innerHTML=ICONS.pattyRaw;
    if(s.t<SI){ bar.classList.add('on'); fill.style.width=(s.t/SI*100)+'%'; fill.style.background='var(--green)'; }
    else { bar.classList.remove('on'); flip.style.display=''; el.classList.add('warn'); } }   // face cuite → retourner
  else if(s.phase==='B'){ em.innerHTML=ICONS.pattyCooked; bar.classList.add('on'); fill.style.width=(s.t/SI*100)+'%'; fill.style.background='var(--green)'; }
  else if(s.phase==='ready'){ em.innerHTML=ICONS.pattyCooked; const d=s.readyT/burnLimit();
    if(d>0.55){ el.classList.add('warn'); bar.classList.add('on'); fill.style.width=((1-d)*100)+'%'; fill.style.background='var(--yellow-d)'; }
    else { el.classList.add('ready'); bar.classList.remove('on'); } }
  else { em.innerHTML=ICONS.pattyBurnt; el.classList.add('burnt'); bar.classList.remove('on'); }
}
export function updateSteakCounterSlot(i){ const S=getS(); const el=$('#scount-'+i); if(!el)return; const has=S.steakCounter[i];
  el.className='slot cslot scslot'+(has?' full ready':''); let em=el.querySelector('.em');
  if(!has){ if(em)em.remove(); return; }
  if(!em){ em=document.createElement('span'); em.className='em'; el.appendChild(em); }
  em.innerHTML=ICONS.pattyCooked;
}
export function updateSideSlot(type,i){
  const S=getS();
  const el=$('#'+type+'-'+i); if(!el)return; const s=S[type][i];
  el.className='slot'+(s?' full':'');
  const bar=el.querySelector('.bar'),fill=bar.querySelector('i'),plus=el.querySelector('.plus');
  let em=el.querySelector('.em');
  if(!s){ if(em)em.remove(); plus.style.display=''; bar.classList.remove('on'); return; }
  plus.style.display='none';
  if(!em){ em=document.createElement('span'); em.className='em'; el.insertBefore(em,bar); }
  em.innerHTML=ICONS.fries; bar.classList.add('on'); fill.style.width=(s.t/s.dur*100)+'%'; fill.style.background='var(--green)';
}
