import { getS, G, grillSide, grillChar, burnLimit } from "../core/state";
import { $ } from "../core/util";
import { ICONS } from "../assets/icons";
import { sfx } from "../audio/audio";
import { beginInteraction } from "../input/dnd";

const VB_W = 560, VB_H = 200; // viewBox PAYSAGE WIDE & SHALLOW de l'asset SVG (plancha large « Grill A »)

// Construit l'illustration SVG du corps de la plancha pour N foyers (1..4).
// « Grill A — Flat-Top Diner Griddle » version PAYSAGE LARGE & BASSE (~2.8:1) :
// dosseret émaillé rouge en MINCE bandeau supérieur + plaque crème « Grill »,
// surface flat-top inox/chrome BROSSÉE TRÈS LARGE (pas de poêle), liseré chrome,
// petites molettes diner et un INTERRUPTEUR À BASCULE moulé dans la carrosserie.
// Purement décoratif (aria-hidden, jamais de handler) ; les éléments de jeu sont
// posés EN OVERLAY par-dessus. Le viewBox 560x200 (~2.8:1) remplit la largeur de
// la colonne (comme le montage en dessous) tout en restant COURT en hauteur.
function grillSvg(n:number):string{
  // surface utile flat-top : TRÈS LARGE et basse, occupe la majeure partie de la largeur.
  const surfX=30, surfY=58, surfW=500, surfH=78;
  // griddle grain lines (horizontales) sur la surface utile
  let lines='';
  for(let y=surfY+14; y<surfY+surfH-6; y+=16){
    lines+=`<line x1="${surfX+8}" y1="${y}" x2="${surfX+surfW-8}" y2="${y}"/>`;
  }
  // molettes de contrôle : N + 1 (au moins 3) réparties sur le bandeau bas à gauche,
  // sous la surface (l'interrupteur occupe la zone droite via l'overlay).
  const knobN=Math.max(3,n);
  let knobs='';
  const kx0=70, kx1=240;
  for(let i=0;i<knobN;i++){
    const cx = knobN===1 ? (kx0+kx1)/2 : kx0 + (kx1-kx0)*i/(knobN-1);
    knobs+=`<circle cx="${cx.toFixed(1)}" cy="168" r="9" fill="url(#ga-knob)" stroke="#5e666d" stroke-width="1.5"/>`+
      `<rect x="${(cx-1.5).toFixed(1)}" y="162" width="3" height="7" rx="1.5" fill="#b3242c"/>`;
  }
  return `<svg class="grillArt" viewBox="0 0 ${VB_W} ${VB_H}" preserveAspectRatio="xMidYMid meet" role="img" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="ga-chrome" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#8d959c"/><stop offset="0.16" stop-color="#f4f7f9"/>
      <stop offset="0.38" stop-color="#aeb7be"/><stop offset="0.54" stop-color="#e9eef1"/>
      <stop offset="0.74" stop-color="#7f888f"/><stop offset="0.88" stop-color="#d3dade"/>
      <stop offset="1" stop-color="#6a727a"/>
    </linearGradient>
    <linearGradient id="ga-chrome-v" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e9eef1"/><stop offset="0.5" stop-color="#aeb7be"/><stop offset="1" stop-color="#6a727a"/>
    </linearGradient>
    <linearGradient id="ga-red" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e0444a"/><stop offset="1" stop-color="#a91d28"/>
    </linearGradient>
    <linearGradient id="ga-cream" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fdf3df"/><stop offset="1" stop-color="#f0dcb0"/>
    </linearGradient>
    <linearGradient id="ga-rim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e9eef1"/><stop offset="0.5" stop-color="#aeb7be"/><stop offset="1" stop-color="#6a727a"/>
    </linearGradient>
    <!-- surface flat-top : inox/chrome BROSSÉ clair (pas de fonte sombre) -->
    <linearGradient id="ga-surface" x1="0" y1="0" x2="0.12" y2="1">
      <stop offset="0" stop-color="#cdd4da"/><stop offset="0.5" stop-color="#aab2b9"/>
      <stop offset="1" stop-color="#828a91"/>
    </linearGradient>
    <radialGradient id="ga-sheen" cx="0.32" cy="0.22" r="0.65">
      <stop offset="0" stop-color="rgba(255,255,255,0.55)"/><stop offset="1" stop-color="rgba(255,255,255,0)"/>
    </radialGradient>
    <radialGradient id="ga-shadow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="rgba(0,0,0,0.4)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/>
    </radialGradient>
    <linearGradient id="ga-knob" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#eef2f4"/><stop offset="1" stop-color="#8d959c"/>
    </linearGradient>
  </defs>

  <ellipse cx="280" cy="188" rx="264" ry="10" fill="url(#ga-shadow)"/>

  <!-- ===== DOSSERET ÉMAILLÉ ROUGE (mince bandeau haut) + plaque crème « Grill » ===== -->
  <rect x="16" y="6" width="528" height="28" rx="9" fill="url(#ga-red)" stroke="#7e1620" stroke-width="2"/>
  <rect x="26" y="10" width="508" height="6" rx="3" fill="rgba(255,255,255,0.28)"/>
  <rect x="234" y="9" width="92" height="22" rx="6" fill="url(#ga-cream)" stroke="#c9a85c" stroke-width="1.5"/>
  <text x="280" y="26" text-anchor="middle" font-size="16" font-weight="800" fill="#b3242c"
        font-family="Georgia,'Times New Roman',serif" font-style="italic" letter-spacing="1">Grill</text>

  <!-- ===== CORPS / CAPOT CHROME (large & bas) ===== -->
  <rect x="10" y="40" width="540" height="142" rx="14" fill="url(#ga-chrome)" stroke="#5e666d" stroke-width="2"/>
  <rect x="22" y="48" width="6" height="126" rx="3" fill="rgba(255,255,255,0.7)"/>
  <rect x="532" y="48" width="4" height="126" rx="2" fill="rgba(0,0,0,0.16)"/>

  <!-- ===== LISERÉ CHROME autour de la surface ===== -->
  <rect x="${surfX-9}" y="${surfY-9}" width="${surfW+18}" height="${surfH+18}" rx="11" fill="url(#ga-rim)" stroke="#5e666d" stroke-width="1.5"/>
  <!-- ===== SURFACE FLAT-TOP inox/chrome brossé TRÈS LARGE (PAS de poêle) ===== -->
  <rect x="${surfX}" y="${surfY}" width="${surfW}" height="${surfH}" rx="7" fill="url(#ga-surface)" stroke="#7f888f" stroke-width="1"/>
  <!-- joints/grain de plancha (subtils) -->
  <g stroke="rgba(255,255,255,0.16)" stroke-width="1">${lines}</g>
  <!-- lustre poli statique -->
  <ellipse cx="150" cy="80" rx="150" ry="18" fill="url(#ga-sheen)"/>
  <!-- voile de chaleur chaud (ne s'allume qu'avec .gril-on, via CSS) -->
  <g class="grillHeatSheen">
    <rect x="${surfX}" y="${surfY}" width="${surfW}" height="${surfH}" rx="7"
          fill="rgba(255,150,60,0.16)"/>
  </g>

  <!-- ===== MOLETTES DE CONTRÔLE ===== -->
  ${knobs}

  <!-- ===== PIEDS CHROME ===== -->
  <rect x="40" y="182" width="16" height="10" rx="5" fill="url(#ga-chrome-v)" stroke="#5e666d"/>
  <rect x="504" y="182" width="16" height="10" rx="5" fill="url(#ga-chrome-v)" stroke="#5e666d"/>
</svg>`;
}

// ---- grill : on/off, steak posé depuis le bac, à retourner, 2 faces, peut brûler ----
//
// La plancha est rendue comme une VRAIE machine 2D skeuomorphe (« Grill A —
// Flat-Top Diner Griddle ») : une illustration SVG inline (le corps chrome, le
// dosseret rouge « Grill », la surface flat-top inox brossée, les molettes) sert
// d'« asset » visuel décoratif (aria-hidden, jamais de handler). Les éléments de
// jeu (ids/classes/handlers inchangés) sont posés EN OVERLAY, %-based, par-dessus
// l'asset : les steaks SÉCHENT DIRECTEMENT sur la surface (pas de poêle, pas de
// manche, pas d'assiette ronde), et l'ON/OFF est un INTERRUPTEUR moulé.
export function buildGrill(){
  const S=getS();
  const st=$('#grillStation');
  const n=S.grill.length;
  st.innerHTML=`<div class="shead">🔥 Grill <span class="cap" id="cap-grill"></span></div>
    <div class="grillAsset">
      ${grillSvg(n)}
      <!-- OVERLAYS fonctionnels posés sur l'asset (ids/classes/handlers inchangés) -->
      <div class="slots grillplate" id="grillSlots" data-drop="grillplate"></div>
      <button id="grillPower" aria-label="Allumer/éteindre le grill">
        <span class="grillSwLabel">éteint</span></button>
    </div>`+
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
  const lbl=pw.querySelector('.grillSwLabel');
  if(lbl) lbl.textContent=S.grillOn?'allumé':'éteint'; else pw.textContent=S.grillOn?'allumé':'éteint';
  pw.classList.toggle('on',S.grillOn);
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
