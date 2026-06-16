import { getS, G } from "./core/state";
import { $ } from "./core/util";
import { ac, startMusic, stopMusic, toggleMuted, isMuted } from "./audio/audio";
import { saveGame, loadGame, resetSave, renovate, repInfo, repLevel, stars } from "./core/save";
import { makeOrder, orderValue, compEq, compOf, checkGoals, collectCoin, updateMoney } from "./game/economy";
import { forecast, buildStockScreen, buyStock, buyReco, stockOn } from "./game/stock";
import { buildShop, toggleBuyMode } from "./game/shop";
import { UPGRADES } from "./config/data";
import { unlockedFlavors } from "./game/economy";
import { grillTap, updateGrillPower } from "./stations/grill";
import { updatePower } from "./stations/fryer";
import { spoutTap, capCup } from "./stations/fountain";
import { addChip, deliverBurger, deliverSide, deliverDrink, isComplete, autoServe, spawnCustomer } from "./game/customers";
import { handleDrop } from "./input/dnd";
import { startService, updateStars, refreshStart, goToService } from "./ui/screens";
import { tick } from "./core/loop";

$('#startBtn').addEventListener('click',()=>{ ac(); goToService(); });
$('#nextBtn').addEventListener('click',()=>{ G.level++; saveGame(); goToService(); });
$('#buyReco').addEventListener('click',()=>{ if(!$('#buyReco').classList.contains('cant')) buyReco(); });
$('#stockStart').addEventListener('click',()=>{ startService(); });
$('#muteBtn').addEventListener('click',()=>{ toggleMuted(); $('#muteBtn').textContent = isMuted()?'🔇':'🔊'; });
$('#musicBtn').addEventListener('click',()=>{ ac(); G.music=!G.music; saveGame(); G.music?startMusic():stopMusic(); $('#musicBtn').classList.toggle('on',G.music); });
$('#resetBtn').addEventListener('click',()=>{ resetSave(); refreshStart(false); updateMoney(); });
$('#buyModeBtn').addEventListener('click',()=>{ toggleBuyMode(); });
$('#renoBtn').addEventListener('click',()=>{
  if(confirm('Rénover le resto ?\nTu repars au service 1 (argent et améliorations remis à zéro), mais tu gagnes +25% de revenus PERMANENTS.')){
    renovate(); buildShop(); updateStars(); }
});
const _hadSave=loadGame(); refreshStart(_hadSave); if(G.music){ $('#musicBtn').classList.add('on'); }
updateMoney();

// debug hooks for automated tests (harmless)
(window as any).BRDEBUG={ get S(){return getS();}, get G(){return G;}, tick, makeOrder, orderValue, compEq,
  grillTap,
  addChip, deliverBurger, deliverSide, isComplete, startService,
  saveGame, loadGame, resetSave, refreshStart,
  renovate, autoServe, stars, checkGoals, spawnCustomer, buildShop,
  forecast, buildStockScreen, buyStock, buyReco, goToService, stockOn,
  repInfo, repLevel, UPGRADES, unlockedFlavors,
  spoutTap, capCup, deliverDrink, collectCoin,
  toggleFryer:()=>{getS().fryerOn=!getS().fryerOn;updatePower();},
  fryDropRaw:()=>handleDrop({dragKind:'rawfries',source:{type:'rawbin'}},{kind:'fryer'}),
  fryToCounter:(bi,ci)=>handleDrop({dragKind:'cookedfries',source:{type:'basket',i:bi}},{kind:'frycounter',idx:ci}),
  fryDeliver:(ci,cid)=>handleDrop({dragKind:'fries',source:{type:'fcount',i:ci}},{kind:'cust',cid}),
  toggleGrill:()=>{getS().grillOn=!getS().grillOn;updateGrillPower();},
  dropRawSteak:()=>handleDrop({dragKind:'rawsteak',source:{type:'bin'}},{kind:'grillplate'}),
  dropBun:p=>handleDrop({dragKind:'bun',source:{type:'bin'}},{kind:'montage',idx:p}),
  dropSteakToPlate:(gi,p)=>handleDrop({dragKind:'steak',source:{type:'grill',i:gi}},{kind:'montage',idx:p}),
  dropTopping:(k,p)=>handleDrop({dragKind:k,source:{type:'bin'}},{kind:'montage',idx:p}),
  dropBurger:(p,cid)=>handleDrop({dragKind:'burger',source:{type:'montage',i:p},comp:compOf(getS().montage[p])},{kind:'cust',cid}),
  setLevel:n=>{G.level=n;}, setXp:n=>{G.xp=n;} };

// ---- responsive : on met à l'échelle la boîte de design fixe (1600x900) pour
//      remplir n'importe quel écran (uniforme, centrée par le flex du body, letterbox) ----
function fitGame(){
  const g=document.getElementById('game'); if(!g)return;
  const s=Math.min(window.innerWidth/1600, window.innerHeight/900);
  g.style.transform='scale('+s+')'; document.documentElement.style.setProperty('--gs', String(s));
}
fitGame();
window.addEventListener('resize', fitGame);
