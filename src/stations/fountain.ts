import { getS } from "../core/state";
import { $ } from "../core/util";
import { FLAVORS } from "../config/data";
import { drinkSvg, cupSvg, lidSvg, cupStackSvg, lidStackSvg } from "../assets/icons";
import { unlockedFlavors } from "../game/economy";
import { useStock, flashStock, stockHas } from "../game/stock";
import { sfx } from "../audio/audio";
import { beginInteraction } from "../input/dnd";

// ---- fountain : gobelet → verser (parfum) → chapeau → client ----
export function buildFountain(){
  const S=getS();
  const spouts=unlockedFlavors().map(f=>`<button class="spout" data-f="${f}" style="--fc:${FLAVORS[f].c}">${FLAVORS[f].n}</button>`).join('');
  $('#fountain').innerHTML=
   `<div class="fountTop">
      <div class="srcs">
        <div class="cupSrc" id="cupSrc" title="glisse un gobelet sous la machine"><span class="srcStack">${cupStackSvg()}</span><span>gobelets</span></div>
        <div class="lidSrc" id="lidSrc" title="glisse un chapeau sur la boisson"><span class="srcStack">${lidStackSvg()}</span><span>chapeaux</span></div>
      </div>
      <div class="dispenser">
        <div class="dispTop" aria-hidden="true"><span class="dispBrand">SODA</span></div>
        <div class="spouts">${spouts}</div>
        <span class="nozzle" aria-hidden="true"></span>
      </div>
    </div>
    <div class="holder" id="cupHolder" data-drop="cupholder"></div>
    <div class="sauces" aria-hidden="true"><span class="bottle kup"></span><span class="bottle must"></span><span class="bottle mayo"></span></div>`;
  $('#cupSrc').addEventListener('pointerdown',e=>{ e.preventDefault(); beginInteraction(e,{dragKind:'cup',source:{type:'cupsrc'},el:$('#cupSrc')}); });
  $('#lidSrc').addEventListener('pointerdown',e=>{ e.preventDefault(); beginInteraction(e,{dragKind:'lid',source:{type:'lidsrc'},el:$('#lidSrc')}); });
  $('#fountain').querySelectorAll('.spout').forEach(b=>b.addEventListener('click',e=>{ e.stopPropagation(); spoutTap(b.dataset.f); }));
  const holder=$('#cupHolder');
  holder.addEventListener('pointerdown',e=>{ const cup=S&&S.fount.cup; if(!cup)return;
    if(cup.state==='capped'){ e.preventDefault(); beginInteraction(e,{dragKind:'drink',flavor:cup.flavor,source:{type:'holder'},el:holder}); }
  });
  updateFountain();
}
export function placeCup(){ const S=getS(); if(S.fount.cup)return false; if(!stockHas('soda')){ flashStock('soda'); return false; }
  useStock('soda'); S.fount.cup={state:'empty',flavor:null,fill:0}; sfx.pop(); updateFountain(); return true; }
export function spoutTap(flavor){ const S=getS(); if(!S.running)return; const cup=S.fount.cup;
  if(cup&&cup.state==='empty'){ cup.state='filling'; cup.flavor=flavor; cup.fill=0; sfx.cook(); updateFountain(); } }
export function capCup(){ const S=getS(); const cup=S.fount.cup; if(cup&&cup.state==='filled'){ cup.state='capped'; sfx.pop(); updateFountain(); } }
export function updateFountain(){
  const S=getS();
  const holder=$('#cupHolder'); if(!holder)return; const cup=S.fount.cup;
  if(!cup){ holder.className='holder'; holder.innerHTML='<span class="hint">glisse un gobelet ici</span>'; return; }
  holder.className='holder full'+(cup.state==='capped'?' capped':'')+(cup.state==='filled'?' ready':'');
  if(cup.state==='filling'){
    const liq=(FLAVORS[cup.flavor]||FLAVORS.cola).liq;
    holder.innerHTML=`<div class="pour" style="--liq:${liq}"></div><div class="cupwrap">${drinkSvg(cup.flavor,{fill:cup.fill,capped:false})}</div>`+
      `<div class="fbar"><i style="width:${Math.round(cup.fill*100)}%"></i></div>`;
    return;
  }
  const ic = cup.state==='empty'? cupSvg() : drinkSvg(cup.flavor||'cola',{fill:1,capped:cup.state==='capped'});
  let extra='';
  if(cup.state==='empty')  extra='<span class="ftag">choisis un parfum ↑</span>';
  if(cup.state==='filled') extra='<span class="ftag">glisse un chapeau →</span>';
  if(cup.state==='capped') extra='<span class="ftag">glisse vers le client →</span>';
  holder.innerHTML=`<div class="cupwrap">${ic}</div>${extra}`;
}
