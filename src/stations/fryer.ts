import { getS, G } from "../core/state";
import { $ } from "../core/util";
import { ICONS } from "../assets/icons";
import { sfx } from "../audio/audio";
import { beginInteraction } from "../input/dnd";

// ---- friteuse : on/off, frites crues → panier → récipient (comptoir) → client ----
//
// La friteuse est rendue comme une VRAIE machine 2D skeuomorphe ("Fryer B —
// Twin Vats") : une illustration SVG inline (le corps chrome, l'enseigne rouge
// « Fryer », le rail aérien, les cuves d'huile ambrée, le bac de maintien au
// chaud, et un INTERRUPTEUR moulé dans la carrosserie) sert d'« asset » visuel,
// purement décoratif (aria-hidden, jamais de handler). Les éléments de jeu
// fonctionnels (ids/classes/handlers inchangés) sont posés EN OVERLAY, en
// position absolue/%, par-dessus l'asset, aux bons emplacements.

const VB_W = 300, VB_H = 420; // viewBox de l'asset SVG

// Construit l'illustration SVG du corps de la machine pour N cuves (1..5).
function fryerSvg(nVats:number):string{
  // Disposition des cuves : on répartit nVats cuves sur la largeur utile.
  const padX = 50, gap = 8;
  const usable = VB_W - padX*2;
  const vatW = (usable - gap*(nVats-1)) / nVats;
  const vatH = 96, vatTop = 168;
  let vats = '';
  for(let i=0;i<nVats;i++){
    const x = padX + i*(vatW+gap);
    const ix = x+6, iw = vatW-12, iy = vatTop+14, ih = vatH-26; // creux d'huile
    vats += `
      <rect x="${x.toFixed(1)}" y="${vatTop}" width="${vatW.toFixed(1)}" height="${vatH}" rx="10" fill="url(#fb-chrome-v)" stroke="#5e666d" stroke-width="1.5"/>
      <rect x="${ix.toFixed(1)}" y="${iy}" width="${iw.toFixed(1)}" height="${ih}" rx="6" fill="#2a2017" stroke="#4a4036"/>
      <rect x="${(ix+3).toFixed(1)}" y="${iy+3}" width="${(iw-6).toFixed(1)}" height="${ih-6}" rx="4" fill="url(#fb-oil)" class="oilWell"/>
      <ellipse cx="${(x+vatW/2).toFixed(1)}" cy="${iy+8}" rx="${(iw/2.4).toFixed(1)}" ry="5" fill="url(#fb-oil-glow)"/>
      <ellipse cx="${(x+vatW/2-6).toFixed(1)}" cy="${iy+6}" rx="${(iw/4).toFixed(1)}" ry="2.2" fill="rgba(255,255,255,0.5)"/>`;
  }
  return `<svg class="fryArt" viewBox="0 0 ${VB_W} ${VB_H}" preserveAspectRatio="xMidYMid meet" role="img" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="fb-chrome" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#8d959c"/><stop offset="0.16" stop-color="#f4f7f9"/>
      <stop offset="0.38" stop-color="#aeb7be"/><stop offset="0.54" stop-color="#e9eef1"/>
      <stop offset="0.74" stop-color="#7f888f"/><stop offset="0.88" stop-color="#d3dade"/>
      <stop offset="1" stop-color="#6a727a"/>
    </linearGradient>
    <linearGradient id="fb-chrome-v" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e9eef1"/><stop offset="0.5" stop-color="#aeb7be"/><stop offset="1" stop-color="#6a727a"/>
    </linearGradient>
    <linearGradient id="fb-red" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e0444a"/><stop offset="1" stop-color="#a91d28"/>
    </linearGradient>
    <linearGradient id="fb-cream" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fdf3df"/><stop offset="1" stop-color="#f0dcb0"/>
    </linearGradient>
    <linearGradient id="fb-tray" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b9c0c6"/><stop offset="0.5" stop-color="#e9eef1"/><stop offset="1" stop-color="#7f888f"/>
    </linearGradient>
    <linearGradient id="fb-oil" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffcf5e"/><stop offset="0.45" stop-color="#f0a420"/><stop offset="1" stop-color="#b96d09"/>
    </linearGradient>
    <radialGradient id="fb-oil-glow" cx="0.5" cy="0.25" r="0.8">
      <stop offset="0" stop-color="rgba(255,240,190,0.85)"/><stop offset="1" stop-color="rgba(255,240,190,0)"/>
    </radialGradient>
    <linearGradient id="fb-bowl" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#eef2f5"/><stop offset="0.5" stop-color="#bcc6cd"/><stop offset="1" stop-color="#8a939a"/>
    </linearGradient>
    <radialGradient id="fb-shadow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="rgba(0,0,0,0.42)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/>
    </radialGradient>
  </defs>

  <ellipse cx="150" cy="404" rx="124" ry="14" fill="url(#fb-shadow)"/>

  <!-- ===== RAIL CHROMÉ AÉRIEN portant le bol de frites crues ===== -->
  <rect x="52" y="60" width="9" height="80" rx="4" fill="url(#fb-chrome)" stroke="#5e666d"/>
  <rect x="239" y="60" width="9" height="80" rx="4" fill="url(#fb-chrome)" stroke="#5e666d"/>
  <rect x="48" y="54" width="204" height="12" rx="6" fill="url(#fb-chrome)" stroke="#5e666d" stroke-width="1.5"/>
  <rect x="56" y="57" width="188" height="3" rx="1.5" fill="rgba(255,255,255,0.7)"/>
  <rect x="146" y="60" width="8" height="16" rx="3" fill="url(#fb-chrome-v)" stroke="#5e666d"/>

  <!-- ===== CABINET CHROME derrière les cuves ===== -->
  <rect x="48" y="138" width="204" height="138" rx="14" fill="url(#fb-chrome)" stroke="#5e666d" stroke-width="2"/>
  <rect x="66" y="150" width="5" height="114" rx="2.5" fill="rgba(255,255,255,0.6)"/>
  <rect x="230" y="150" width="4" height="114" rx="2" fill="rgba(0,0,0,0.16)"/>

  <!-- enseigne émaillée rouge + plaque crème « Fryer » -->
  <rect x="48" y="138" width="204" height="32" rx="13" fill="url(#fb-red)" stroke="#7e1620" stroke-width="2"/>
  <ellipse cx="120" cy="148" rx="54" ry="4.5" fill="rgba(255,255,255,0.30)"/>
  <rect x="104" y="142" width="92" height="24" rx="6" fill="url(#fb-cream)" stroke="#c9a85c" stroke-width="1.5"/>
  <text x="150" y="159" text-anchor="middle" font-size="15" font-weight="800" fill="#b3242c"
        font-family="Georgia, 'Times New Roman', serif" letter-spacing="1" font-style="italic">Fryer</text>

  <!-- ===== CUVES CHROMÉES (N) avec huile ambrée ===== -->
  ${vats}

  <!-- ===== BAC DE MAINTIEN AU CHAUD CHROMÉ ===== -->
  <rect x="52" y="290" width="196" height="78" rx="12" fill="url(#fb-chrome)" stroke="#5e666d" stroke-width="2"/>
  <rect x="60" y="298" width="180" height="16" rx="5" fill="url(#fb-red)" stroke="#7e1620"/>
  <text x="150" y="310" text-anchor="middle" font-size="8" font-weight="800" fill="#fdf3df" letter-spacing="1.5"
        font-family="Georgia, serif" font-style="italic">WARMING BIN</text>
  <rect x="62" y="320" width="176" height="40" rx="6" fill="url(#fb-tray)" stroke="#5e666d"/>

  <!-- pieds chromés -->
  <rect x="66" y="366" width="14" height="12" rx="3" fill="url(#fb-chrome-v)" stroke="#5e666d"/>
  <rect x="220" y="366" width="14" height="12" rx="3" fill="url(#fb-chrome-v)" stroke="#5e666d"/>
</svg>`;
}

export function buildFryer(){
  const S=getS();
  const st=$('#fryStation');
  const nVats=S.fryer.length;
  // .shead : conservé (stock + capacité) mais visuellement discret ; l'ON/OFF
  // visible est l'interrupteur intégré (#fryPower) posé sur la carrosserie.
  st.innerHTML=`<div class="shead">🍟 Friteuse <span class="stk" id="stk-fries" style="display:none"></span>
      <span class="cap" id="cap-fryer"></span></div>
    <div class="fryAsset">
      ${fryerSvg(nVats)}
      <!-- OVERLAYS fonctionnels posés sur l'asset (ids/classes/handlers inchangés) -->
      <div class="rawbin fryOv" id="rawFriesBin" title="glisse des frites crues dans le panier">
        <span class="rawHeap" aria-hidden="true">${ICONS.friesRaw}${ICONS.friesRaw}${ICONS.friesRaw}</span><span>crues</span>
      </div>
      <div class="slots fbaskets fryOv" id="fryerSlots" data-drop="fryer"></div>
      <div class="slots cslots fryOv" id="friesCounter"></div>
      <button class="frySwitch" id="fryPower" aria-label="Allumer/éteindre la friteuse">
        <span class="frySwLabel">éteinte</span></button>
    </div>`;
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
    el.dataset.drop='frycounter'; el.dataset.idx=String(i); el.innerHTML='<span class="plus"></span>';
    el.addEventListener('pointerdown',e=>{ if(S.fryCounter[i]){ e.preventDefault(); beginInteraction(e,{dragKind:'fries',source:{type:'fcount',i},el}); } });
    cs.appendChild(el); }
  updatePower();
  for(let i=0;i<S.fryer.length;i++) updateFryerSlot(i);
  for(let i=0;i<S.fryCounter.length;i++) updateCounterSlot(i);
}
export function updatePower(){ const S=getS(); const pw=$('#fryPower'), st=$('#fryStation'); if(!pw)return;
  const lbl=pw.querySelector('.frySwLabel'); if(lbl) lbl.textContent=S.fryerOn?'allumée':'éteinte';
  pw.classList.toggle('on',S.fryerOn);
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
