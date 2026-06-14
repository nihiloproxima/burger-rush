import { getS } from "../core/state";
import { $ } from "../core/util";
import { ICONS } from "../assets/icons";
import { TOPPINGS } from "../config/data";
import { unlockedToppings, compOf } from "../game/economy";
import { beginInteraction } from "../input/dnd";

// ---- montage : pain d'abord, puis steak & garnitures (glissés depuis les bacs) ----
export function buildMontage(){
  const S=getS();
  const wrap=$('#montageRow'); wrap.innerHTML='';
  for(let i=0;i<S.montage.length;i++){
    const p=document.createElement('div'); p.className='plate'; p.id='plate-'+i;
    p.dataset.drop='montage'; p.dataset.idx=i;
    p.innerHTML=`<div class="stack"></div><div class="ph">glisse un<br>pain ici</div>`;
    p.addEventListener('pointerdown',e=>{ const m=S.montage[i];
      if(m&&m.bun&&m.steak){ e.preventDefault(); beginInteraction(e,{dragKind:'burger',source:{type:'montage',i},comp:compOf(m),el:p}); }
    });
    wrap.appendChild(p);
  }
}
export function updateMontagePlate(i){
  const S=getS();
  const p=$('#plate-'+i); if(!p)return; const m=S.montage[i];
  const stack=p.querySelector('.stack'), ph=p.querySelector('.ph');
  p.classList.toggle('has',!!m);
  p.classList.toggle('ready', !!(m&&m.bun&&m.steak));
  if(!m){ stack.innerHTML=''; ph.style.display=''; return; }
  ph.style.display='none';
  let html='';
  if(m.bun) html+='<span>'+ICONS.bunBot+'</span>';
  if(m.steak) html+='<span>'+ICONS.pattyCooked+'</span>';
  TOPPINGS.forEach(t=>{ if(m[t.k]) html+='<span>'+t.ico+'</span>'; });
  if(m.bun&&m.steak) html+='<span>'+ICONS.bunTop+'</span>';
  stack.innerHTML=html;
}
// ---- ligne de bacs d'ingrédients devant le joueur ----
export function buildRail(){
  const r=$('#ingRail'); if(!r)return;
  let bins=[{k:'rawsteak',ic:ICONS.pattyRaw,name:'Steaks',stk:'steak'},{k:'bun',ic:ICONS.bunBot,name:'Pains',stk:'bun'}];
  unlockedToppings().forEach(t=>bins.push({k:t.k,ic:t.ico,name:t.name}));
  r.innerHTML=bins.map(b=>{
    const heap=Array.from({length:5},()=>b.ic).join('');
    return `<div class="bin" data-k="${b.k}"><div class="heap">${heap}</div><span class="bn">${b.name}</span>`+
      (b.stk?`<span class="bs" id="bin-${b.stk}" style="display:none"></span>`:'')+`</div>`;
  }).join('');
  r.querySelectorAll('.bin').forEach(el=>el.addEventListener('pointerdown',e=>{ e.preventDefault();
    beginInteraction(e,{dragKind:el.dataset.k,source:{type:'bin'},el}); }));
}
