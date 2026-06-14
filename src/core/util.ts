export const $=(s: string): any=>document.querySelector(s);
export const fmt=n=>{ n=Math.round(n);
  if(n>=1e6) return (n/1e6).toFixed(n>=1e7?0:1).replace('.',',').replace(',0','')+'M';
  if(n>=1e4) return (n/1e3).toFixed(n>=1e5?0:1).replace('.',',').replace(',0','')+'k';
  return n.toLocaleString('fr-FR'); };
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// --- sprites SVG maison (aucun asset externe) ---
export const svg=inner=>'<svg viewBox="0 0 32 32" style="width:1em;height:1em;vertical-align:-.16em;pointer-events:none">'+inner+'</svg>';
export const svg64=inner=>'<svg viewBox="0 0 64 64" style="width:1em;height:1em;vertical-align:-.16em;pointer-events:none">'+inner+'</svg>';
