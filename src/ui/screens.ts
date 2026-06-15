import { getS, setS, createService, G } from "../core/state";
import { $, fmt } from "../core/util";
import { SERVICE_TIME } from "../config/defaults";
import { UNLOCK_MSG } from "../config/data";
import { saveGame, repLevel, stars } from "../core/save";
import { startServiceMusic, stopMusic, stopSizzles, setMusicDynamic } from "../audio/audio";
import { buildGrill } from "../stations/grill";
import { buildFryer } from "../stations/fryer";
import { buildMontage, buildRail } from "../stations/montage";
import { buildFountain } from "../stations/fountain";
import { makeGoals, renderGoals, updateMoney, updateCombo } from "../game/economy";
import { buildShop } from "../game/shop";
import { stockOn, buildStockScreen, updateStockHUD } from "../game/stock";
import { startLoop, stopLoop } from "../core/loop";

// ===================================================================
//  STATIONS
// ===================================================================
export function buildStations(){
  buildGrill(); buildFryer(); buildMontage(); buildFountain(); buildRail();
  $('#cap-montage').textContent='x'+G.up.montage;
}

// ===================================================================
//  PHASE FLOW + SHOP
// ===================================================================
export function show(id){ document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active')); $(id).classList.add('active'); }
export function newService(){ setS(createService()); getS().goals = makeGoals(); }
export function startService(){
  newService(); buildStations();
  $('#clients').innerHTML='<div id="emptyHint">Les clients arrivent…</div>';
  $('#pass').innerHTML='<div id="passHint">⬆ Le passe : glisse les plats prêts sur les clients</div><div id="trashBin" data-drop="trash" title="jeter une commande ratée">🗑️</div>';
  $('#serviceLabel').textContent='Service '+G.level;
  $('#timerVal').textContent=SERVICE_TIME; $('#timerBar').style.transform='scaleX(1)'; $('#timerPill').style.display='';
  updateMoney(); updateCombo(); updateStars(); renderGoals(); buildDecor(); updateStockHUD();
  show('#serviceScreen'); startLoop();
  if(G.music) startServiceMusic();   // energetic/danceable groove during service
  if(UNLOCK_MSG[G.level]) showBanner(UNLOCK_MSG[G.level]);
}
export function updateStars(){
  const el=$('#starsVal'); if(el) el.textContent='Niv '+repLevel();
  const p=$('#prestigePill'); if(p){ p.style.display=G.prestige>0?'':'none'; const v=$('#prestigeVal'); if(v)v.textContent=G.prestige; }
}
export function buildDecor(){
  const d=$('#decor'); if(!d)return;
  // --- arrière-plan « salle de resto » (purement décoratif, derrière les clients) ---
  // injecté une seule fois dans #counterArea pour donner de la profondeur (mur + fenêtre + lampes + banquettes)
  const ca=d.parentElement;
  if(ca && !ca.querySelector('.diningRoom')){
    const room=document.createElement('div');
    room.className='diningRoom';
    room.setAttribute('aria-hidden','true');
    room.innerHTML=
      '<div class="dr-window"><span class="dr-mullion"></span><span class="dr-sill"></span></div>'+
      '<div class="dr-lamp dr-lamp1"></div>'+
      '<div class="dr-lamp dr-lamp2"></div>'+
      '<div class="dr-lamp dr-lamp3"></div>'+
      '<div class="dr-booth dr-booth1"></div>'+
      '<div class="dr-booth dr-booth2"></div>'+
      '<div class="dr-frame dr-frame1"></div>'+
      '<div class="dr-frame dr-frame2"></div>';
    ca.insertBefore(room, ca.firstChild); // tout au fond
  }
  // --- déco murale qui grandit avec la réputation (inchangé) ---
  const n=stars(); let h='';
  const items=['🪴','🖼️','💡','🌿','🏆']; // déco qui s'ajoute avec la réputation
  for(let i=0;i<n;i++) h+=`<span style="left:${6+i*20}%">${items[i%items.length]}</span>`;
  d.innerHTML=h;
}
export function showBanner(txt){
  const b=$('#banner'); if(!b)return; b.textContent=txt; b.classList.add('show');
  clearTimeout(b._t); b._t=setTimeout(()=>b.classList.remove('show'),2800);
}
export function endService(){
  const S=getS();
  S.running=false; stopLoop();
  stopSizzles();        // kill grill/fryer sizzle when service ends
  stopMusic();          // service groove stops; menu/shop is quiet (toggle still works)
  setMusicDynamic(false); // fall back to calm if the user re-enables music on the shop screen
  // on ramasse automatiquement l'argent laissé sur le comptoir (jamais perdu)
  S.coins.forEach(coin=>{ G.money+=(+coin.dataset.amt||0); coin.remove(); }); S.coins=[]; updateMoney();
  $('#earned').textContent='+'+fmt(S.earned)+' 💰';
  $('#rServed').textContent=S.served; $('#rTips').textContent=fmt(S.tips); $('#rLost').textContent=S.lost;
  const gd=S.goals.filter(g=>g.done).length; const rg=$('#rGoals'); if(rg)rg.textContent=gd+'/'+S.goals.length;
  $('#timerPill').style.display='none'; saveGame(); buildShop(); show('#shopScreen');
}
export function goToService(){ if(stockOn()){ buildStockScreen(); show('#stockScreen'); } else startService(); }

export function refreshStart(hadSave){
  const sb=$('#startBtn'), info=$('#saveInfo'), rb=$('#resetBtn');
  if(hadSave){ sb.textContent='▶ Continuer · Service '+G.level;
    info.style.display=''; info.textContent='💰 '+fmt(G.money)+' en caisse — reprise au service '+G.level;
    rb.style.display=''; }
  else { sb.textContent='Ouvrir le resto'; info.style.display='none'; rb.style.display='none'; }
}
