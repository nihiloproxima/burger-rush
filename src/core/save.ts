import { G, resetGameState } from "./state";
import { SAVE_KEY, DEFAULT_UP, DEFAULT_STAFF, DEFAULT_STOCK } from "../config/defaults";
import { clamp } from "./util";

export function saveGame(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(
  {money:G.money,level:G.level,xp:G.xp,prestige:G.prestige,totalServed:G.totalServed,music:G.music,up:G.up,staff:G.staff,stock:G.stock})); }catch(e){} }
export function loadGame(){ try{ const d=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');
  if(d&&typeof d.level==='number'){ G.money=d.money||0; G.level=d.level||1; G.xp=d.xp||0; G.prestige=d.prestige||0;
    G.totalServed=d.totalServed||0; G.music=!!d.music; G.up={...DEFAULT_UP,...(d.up||{})}; G.staff={...DEFAULT_STAFF,...(d.staff||{})};
    G.stock={...DEFAULT_STOCK,...(d.stock||{})}; return true; } }catch(e){} return false; }
export function resetSave(){ try{ localStorage.removeItem(SAVE_KEY); }catch(e){} G.money=0; G.level=1; G.xp=0; G.prestige=0; G.totalServed=0; G.up={...DEFAULT_UP}; G.staff={...DEFAULT_STAFF}; G.stock={...DEFAULT_STOCK}; }
export function renovate(){ G.prestige++; G.level=1; G.money=0; G.up={...DEFAULT_UP}; G.staff={...DEFAULT_STAFF}; G.stock={...DEFAULT_STOCK}; saveGame(); } // la réputation (XP) est conservée
export const repNeed=(L: number)=>Math.round(60*Math.pow(1.4,L-1));
export function repInfo(){ let lvl=1, rem=G.xp, need=repNeed(1);
  while(rem>=need){ rem-=need; lvl++; need=repNeed(lvl); } return {level:lvl,cur:rem,need}; }
export const repLevel=()=>repInfo().level;
export const stars=()=>clamp(1+Math.floor((repLevel()-1)/2),1,5);
