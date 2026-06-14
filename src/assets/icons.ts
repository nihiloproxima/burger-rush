import { svg, clamp } from "../core/util";
import { FLAVORS, TOPPINGS } from "../config/data";
import { ICONS } from "./icons-base";
export { ICONS } from "./icons-base";

export const OUT={burger:ICONS.burger,fries:ICONS.fries,soda:ICONS.soda};
const CUP_PATH=`M10 9 L22 9 L20.5 28 Q20.4 29 19.4 29 L12.6 29 Q11.6 29 11.5 28Z`;
export const cupSvg=()=>svg(`<defs><linearGradient id="cupG0" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset="50%" stop-color="#fff" stop-opacity=".4"/><stop offset="100%" stop-color="#d6e0e6" stop-opacity=".55"/></linearGradient></defs><path d="${CUP_PATH}" fill="url(#cupG0)" stroke="#bcc7cf" stroke-width="1.4"/><path d="M13 11 L13.6 27" stroke="#fff" stroke-width="1.4" opacity=".7" stroke-linecap="round"/>`);
export const lidSvg=()=>svg(`<rect x="6" y="14" width="20" height="5.5" rx="2.6" fill="#eef2f5" stroke="#cdd7de" stroke-width="1"/><rect x="6" y="14" width="20" height="2" rx="1" fill="#fff" opacity=".6"/><path d="M9 14.5 Q16 8.5 23 14.5Z" fill="#f5f8fa" stroke="#cdd7de" stroke-width="1"/><rect x="17" y="3.5" width="2.4" height="12" rx="1.2" fill="#ff5a5a" transform="rotate(12 18 9)"/>`);

// --- piles emboîtées pour les SOURCES de la fontaine (NE PAS utiliser dans le holder) ---
// Sleeve de gobelets papier empilés : on dessine plusieurs lèvres superposées + un gobelet de tête.
export const cupStackSvg=()=>svg(`<defs><linearGradient id="cupStkG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="50%" stop-color="#eef3f6" stop-opacity=".6"/><stop offset="100%" stop-color="#cdd8df" stop-opacity=".7"/></linearGradient></defs>`+
  // corps évasé de la pile (frusto-conique) sous les lèvres
  `<path d="M7.5 8 L24.5 8 L21 29 Q20.9 30 19.8 30 L12.2 30 Q11.1 30 11 29Z" fill="url(#cupStkG)" stroke="#bcc7cf" stroke-width="1.2"/>`+
  // lèvres empilées (chaque gobelet emboîté laisse voir un anneau)
  `<g fill="none" stroke="#c3ced6" stroke-width="1.1" opacity=".85"><path d="M7.9 11.5 H24.1"/><path d="M8.4 14.6 H23.6"/><path d="M8.9 17.7 H23.1"/><path d="M9.4 20.8 H22.6"/></g>`+
  // lèvre supérieure renforcée (gobelet de tête)
  `<path d="M6.6 8.4 Q16 5.8 25.4 8.4 L24.6 9.6 Q16 7.4 7.4 9.6Z" fill="#fff" stroke="#bcc7cf" stroke-width="1"/>`+
  `<path d="M9 9 Q16 7.4 23 9 L23 10.6 Q16 9.1 9 10.6Z" fill="#dfe7ec" opacity=".8"/>`+
  // reflet vertical
  `<path d="M11 11 L13 28" stroke="#fff" stroke-width="1.5" opacity=".7" stroke-linecap="round"/>`);

// Pile de chapeaux/couvercles empilés vue de 3/4.
export const lidStackSvg=()=>svg(`<defs><linearGradient id="lidStkG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="100%" stop-color="#d7e0e6"/></linearGradient></defs>`+
  // empilement de disques décalés vers le haut
  `<g stroke="#cdd7de" stroke-width="1">`+
    `<ellipse cx="16" cy="26" rx="11" ry="3.4" fill="url(#lidStkG)"/>`+
    `<ellipse cx="16" cy="22.5" rx="11" ry="3.4" fill="url(#lidStkG)"/>`+
    `<ellipse cx="16" cy="19" rx="11" ry="3.4" fill="url(#lidStkG)"/>`+
    `<ellipse cx="16" cy="15.5" rx="11" ry="3.4" fill="url(#lidStkG)"/>`+
  `</g>`+
  // dôme du couvercle de tête
  `<path d="M6 15.5 Q16 8 26 15.5Z" fill="#f5f8fa" stroke="#cdd7de" stroke-width="1"/>`+
  // paille plantée dans le couvercle de tête
  `<rect x="17.5" y="2.5" width="2.6" height="13" rx="1.3" fill="#ff5a5a" transform="rotate(12 18.8 9)"/>`+
  `<rect x="18" y="3" width="1" height="12" rx=".5" fill="#fff" opacity=".5" transform="rotate(12 18.8 9)"/>`);

export function drinkSvg(flavor,opts){ opts=opts||{}; const f=FLAVORS[flavor]||FLAVORS.cola;
  const fill=opts.fill==null?1:clamp(opts.fill,0,1), capped=opts.capped!==false, top=(11+(1-fill)*16.4).toFixed(1);
  const uid=`dk${flavor}`;
  let s=`<defs><linearGradient id="${uid}G" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="55%" stop-color="#fff" stop-opacity=".32"/><stop offset="100%" stop-color="#cdd8df" stop-opacity=".5"/></linearGradient>`;
  if(fill>0) s+=`<linearGradient id="${uid}L" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${f.liq}" stop-opacity=".88"/><stop offset="100%" stop-color="${f.liq}"/></linearGradient>`;
  s+=`</defs>`;
  s+=`<ellipse cx="16" cy="30" rx="6" ry="1.4" fill="#000" opacity=".15"/>`;
  s+=`<path d="${CUP_PATH}" fill="url(#${uid}G)"/>`;
  if(fill>0){ s+=`<path d="M11.7 ${top} L20.3 ${top} L19.5 27.6 L12.5 27.6Z" fill="url(#${uid}L)"/>`;
    s+=`<ellipse cx="16" cy="${top}" rx="${(8.6*(0.9+fill*0.1)/2).toFixed(2)}" ry="1" fill="#fff" opacity=".25"/>`; }
  s+=`<path d="${CUP_PATH}" fill="none" stroke="#bcc7cf" stroke-width="1.4"/>`;
  s+=`<path d="M13 11 L13.6 27" stroke="#fff" stroke-width="1.3" opacity=".65" stroke-linecap="round"/>`;
  if(capped){ s+=`<rect x="9" y="6.3" width="14" height="3.6" rx="1.6" fill="${f.c}"/><rect x="9" y="6.3" width="14" height="1.4" rx=".7" fill="#fff" opacity=".4"/><path d="M11 7.1 Q16 3.1 21 7.1Z" fill="${f.c}"/>`;
    s+=`<rect x="17.2" y="1.4" width="1.9" height="6.6" rx=".95" fill="#fff" transform="rotate(12 18 4)"/><rect x="17.2" y="1.4" width="1.9" height="6.6" rx=".95" fill="none" stroke="#ff5a5a" stroke-width=".6" transform="rotate(12 18 4)"/>`; }
  return svg(s);
}

export const compMarks=comp=>{ if(!comp)return''; let s=''; TOPPINGS.forEach(t=>{ if(comp[t.k])s+=t.ico; }); return s?`<span class="marks">${s}</span>`:''; };
