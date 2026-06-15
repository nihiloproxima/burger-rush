import { getS } from "../core/state";
import { $ } from "../core/util";
import { FLAVORS } from "../config/data";
import { drinkSvg, cupStackSvg } from "../assets/icons";
import { unlockedFlavors } from "../game/economy";
import { useStock, flashStock, stockHas } from "../game/stock";
import { sfx } from "../audio/audio";
import { beginInteraction } from "../input/dnd";

// ---- fountain : flux HYBRIDE « glisse-gobelet », multi-emplacements ----
//
// Comme la friteuse, la fontaine est une VRAIE machine 2D skeuomorphe
// ("Soda Bar — Route 66") : une illustration SVG inline (corps chrome bombé,
// bandeau émaillé rouge + plaque crème, colonne distributrice de gobelets,
// becs de cygne chromés, plateau-égouttoir) sert d'« asset » purement
// décoratif (aria-hidden, jamais de handler). Les éléments de jeu fonctionnels
// (ids/classes/handlers inchangés) sont posés EN OVERLAY (%-based) par-dessus.
//
// Boucle de jeu : glisser un gobelet du distributeur (#cupSrc, source infinie)
// sur un emplacement (.holder) y pose un gobelet VIDE (consomme 1 soda) ; taper
// un parfum (.spout) remplit le 1er gobelet vide ; le remplissage se termine
// (tap pour fermer / capsule auto) ; on glisse la boisson fermée vers le client.

const VB_W = 300, VB_H = 360; // viewBox de l'asset SVG

// Construit l'illustration SVG du corps de la machine pour N emplacements (1..4).
function fountSvg(nSlots:number):string{
  // Zone utile des becs/alcôves (à droite de la colonne distributrice).
  const trayL = 92, trayR = 282;
  const usable = trayR - trayL;
  const slotW = usable / nSlots;
  // becs de cygne + petits jets décoratifs centrés sur chaque alcôve
  let spoutsArt = '';
  for(let i=0;i<nSlots;i++){
    const cx = trayL + slotW*(i+0.5);
    spoutsArt += `
      <path d="M${cx} 196 q0 -16 0 -16" fill="none" stroke="#9aa3aa" stroke-width="6" stroke-linecap="round"/>
      <circle cx="${cx.toFixed(1)}" cy="196" r="4" fill="#cdd5db" stroke="#7f888f"/>`;
  }
  return `<svg class="fountArt" viewBox="0 0 ${VB_W} ${VB_H}" preserveAspectRatio="xMidYMid meet" role="img" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="fo-chrome" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#8d959c"/><stop offset="0.2" stop-color="#f4f7f9"/>
      <stop offset="0.42" stop-color="#aeb7be"/><stop offset="0.55" stop-color="#e9eef1"/>
      <stop offset="0.72" stop-color="#7f888f"/><stop offset="0.88" stop-color="#d3dade"/>
      <stop offset="1" stop-color="#6a727a"/>
    </linearGradient>
    <linearGradient id="fo-chrome-v" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e9eef1"/><stop offset="0.5" stop-color="#aeb7be"/><stop offset="1" stop-color="#6a727a"/>
    </linearGradient>
    <linearGradient id="fo-red" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e0444a"/><stop offset="1" stop-color="#a91d28"/>
    </linearGradient>
    <linearGradient id="fo-cream" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fdf3df"/><stop offset="1" stop-color="#f0dcb0"/>
    </linearGradient>
    <linearGradient id="fo-tray" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b9c0c6"/><stop offset="0.5" stop-color="#e9eef1"/><stop offset="1" stop-color="#7f888f"/>
    </linearGradient>
    <radialGradient id="fo-shadow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="rgba(0,0,0,0.42)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/>
    </radialGradient>
  </defs>

  <ellipse cx="150" cy="344" rx="128" ry="14" fill="url(#fo-shadow)"/>

  <!-- ===== CORPS CHROME bombé qui coiffe les leviers + becs ===== -->
  <path d="M44 300 L44 120 Q44 50 150 50 Q256 50 256 120 L256 300 Z"
        fill="url(#fo-chrome)" stroke="#5e666d" stroke-width="2"/>
  <rect x="66" y="86" width="6" height="206" rx="3" fill="rgba(255,255,255,0.65)"/>
  <rect x="224" y="86" width="4" height="206" rx="2" fill="rgba(0,0,0,0.16)"/>

  <!-- bandeau émaillé rouge + plaque crème « Soda Bar » -->
  <path d="M44 120 Q44 50 150 50 Q256 50 256 120 Z" fill="url(#fo-red)" stroke="#7e1620" stroke-width="2"/>
  <path d="M58 104 Q58 62 150 62 Q242 62 242 104 Z" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="2"/>
  <ellipse cx="120" cy="76" rx="50" ry="9" fill="rgba(255,255,255,0.28)"/>
  <rect x="86" y="80" width="128" height="32" rx="7" fill="url(#fo-cream)" stroke="#c9a85c" stroke-width="1.5"/>
  <text x="150" y="103" text-anchor="middle" font-size="18" font-weight="800" fill="#b3242c"
        font-family="Georgia, 'Times New Roman', serif" letter-spacing="1" font-style="italic">Soda Bar</text>

  <!-- ===== COLONNE DISTRIBUTRICE DE GOBELETS (chrome) à gauche ===== -->
  <rect x="48" y="126" width="40" height="170" rx="9" fill="url(#fo-chrome-v)" stroke="#5e666d" stroke-width="1.5"/>
  <rect x="55" y="132" width="4" height="158" rx="2" fill="rgba(255,255,255,0.7)"/>
  <rect x="51" y="130" width="34" height="14" rx="5" fill="url(#fo-red)" stroke="#7e1620"/>
  <text x="68" y="140" text-anchor="middle" font-size="7" font-weight="800" fill="#fdf3df" letter-spacing="1"
        font-family="Georgia, serif" font-style="italic">CUPS</text>
  <!-- fente de sortie en bas de la colonne -->
  <rect x="53" y="282" width="30" height="8" rx="3" fill="#2a3036" opacity="0.5"/>

  <!-- ===== TÊTE DISTRIBUTRICE CHROME au-dessus des alcôves ===== -->
  <rect x="92" y="148" width="190" height="44" rx="10" fill="url(#fo-chrome)" stroke="#5e666d"/>
  <rect x="100" y="156" width="174" height="4" rx="2" fill="rgba(255,255,255,0.7)"/>
  ${spoutsArt}

  <!-- ===== PLATEAU-ÉGOUTTOIR CHROME SUR PIEDS, sous les becs ===== -->
  <rect x="90" y="290" width="192" height="18" rx="6" fill="url(#fo-tray)" stroke="#5e666d"/>
  <g stroke="#9aa3aa" stroke-width="1">
    <line x1="104" y1="295" x2="268" y2="295"/>
    <line x1="104" y1="300" x2="268" y2="300"/>
  </g>
  <rect x="110" y="306" width="12" height="10" rx="3" fill="url(#fo-chrome-v)" stroke="#5e666d"/>
  <rect x="250" y="306" width="12" height="10" rx="3" fill="url(#fo-chrome-v)" stroke="#5e666d"/>
</svg>`;
}

export function buildFountain(){
  const S=getS();
  const nSlots=S.fount.cups.length;
  const spouts=unlockedFlavors().map(f=>`<button class="spout" data-f="${f}" style="--fc:${FLAVORS[f].c}"><span class="pip"></span><span class="lvl">${FLAVORS[f].n}</span></button>`).join('');
  $('#fountain').innerHTML=
   `<div class="fountAsset">
      ${fountSvg(nSlots)}
      <!-- OVERLAYS fonctionnels posés sur l'asset (ids/classes/handlers inchangés) -->
      <button class="cupSrc" id="cupSrc" title="glisse un gobelet sur un emplacement" aria-label="distributeur de gobelets">
        <span class="cupStack" aria-hidden="true">${cupStackSvg()}</span>
        <span class="srcLbl">gobelets</span>
      </button>
      <div class="spouts">${spouts}</div>
      <div class="cupRow" id="cupRow"></div>
    </div>`;
  $('#cupSrc').addEventListener('pointerdown',e=>{ e.preventDefault(); beginInteraction(e,{dragKind:'cup',source:{type:'cupsrc'},el:$('#cupSrc')}); });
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

// Glisser un gobelet du distributeur -> pose un gobelet VIDE dans l'emplacement i
// (le soda est consommé À LA POSE désormais). Distributeur = source infinie.
export function placeCup(i){ const S=getS(); if(!S||!S.running)return;
  const cup=S.fount.cups[i]; if(cup)return;                       // déjà occupé
  if(!stockHas('soda')){ flashStock('soda'); return; }
  useStock('soda'); S.fount.cups[i]={state:'empty',flavor:null,fill:0}; sfx.pop(); updateFountain(i);
}

// Taper un parfum -> remplit le 1er gobelet VIDE posé (n'en pose plus, ne consomme plus de soda).
export function spoutTap(flavor){ const S=getS(); if(!S.running)return;
  const i=S.fount.cups.findIndex(c=>c&&c.state==='empty');
  if(i<0){ flashStock('soda'); return; }                          // aucun gobelet vide : indice (flash + err)
  S.fount.cups[i]={state:'filling',flavor,fill:0}; sfx.cook(); updateFountain(i);
}

export function capCup(i){ const S=getS(); const cup=S.fount.cups[i]; if(cup&&cup.state==='filled'){ cup.state='capped'; sfx.pop(); updateFountain(i); } }

export function updateFountain(i?){
  const S=getS();
  if(i===undefined){ for(let k=0;k<((S&&S.fount.cups)||[]).length;k++) updateFountain(k); return; }
  const holder=$('#cup-'+i); if(!holder)return; const cup=S.fount.cups[i];
  if(!cup){ holder.className='holder'; holder.innerHTML='<span class="hint">glisse un gobelet</span>'; return; }
  if(cup.state==='empty'){
    holder.className='holder full empty';
    holder.innerHTML=`<div class="cupwrap">${drinkSvg(cup.flavor||'cola',{fill:0,capped:false})}</div><span class="ftag hint">parfum ↑</span>`;
    return;
  }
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
