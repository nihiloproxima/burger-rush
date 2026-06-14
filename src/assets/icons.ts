import { svg, clamp } from "../core/util";
import { FLAVORS, TOPPINGS } from "../config/data";
import { ICONS } from "./icons-base";
export { ICONS } from "./icons-base";

export const OUT={burger:ICONS.burger,fries:ICONS.fries,soda:ICONS.soda};
export const cupSvg=()=>svg(`<path d="M10 9 L22 9 L20.5 28 Q20.4 29 19.4 29 L12.6 29 Q11.6 29 11.5 28Z" fill="#fff" opacity=".55" stroke="#bcc7cf" stroke-width="1.4"/>`);
export const lidSvg=()=>svg(`<rect x="6" y="14" width="20" height="5.5" rx="2.6" fill="#eef2f5" stroke="#cdd7de" stroke-width="1"/><path d="M9 14.5 Q16 8.5 23 14.5Z" fill="#f5f8fa" stroke="#cdd7de" stroke-width="1"/><rect x="17" y="3.5" width="2.4" height="12" rx="1.2" fill="#ff5a5a" transform="rotate(12 18 9)"/>`);

export function drinkSvg(flavor,opts){ opts=opts||{}; const f=FLAVORS[flavor]||FLAVORS.cola;
  const fill=opts.fill==null?1:clamp(opts.fill,0,1), capped=opts.capped!==false, top=(11+(1-fill)*16.4).toFixed(1);
  let s=`<path d="M10 9 L22 9 L20.5 28 Q20.4 29 19.4 29 L12.6 29 Q11.6 29 11.5 28Z" fill="#fff" opacity=".5"/>`;
  if(fill>0) s+=`<path d="M11.7 ${top} L20.3 ${top} L19.5 27.6 L12.5 27.6Z" fill="${f.liq}"/>`;
  s+=`<path d="M10 9 L22 9 L20.5 28 Q20.4 29 19.4 29 L12.6 29 Q11.6 29 11.5 28Z" fill="none" stroke="#bcc7cf" stroke-width="1.4"/>`;
  if(capped) s+=`<rect x="9" y="6.3" width="14" height="3.4" rx="1.5" fill="${f.c}"/><path d="M11 7.1 Q16 3.3 21 7.1Z" fill="${f.c}"/><rect x="17.2" y="1.6" width="1.8" height="6.4" rx=".9" fill="#fff" transform="rotate(12 18 4)"/>`;
  return svg(s);
}

export const compMarks=comp=>{ if(!comp)return''; let s=''; TOPPINGS.forEach(t=>{ if(comp[t.k])s+=t.ico; }); return s?`<span class="marks">${s}</span>`:''; };
