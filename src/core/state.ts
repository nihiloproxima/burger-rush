import { DEFAULT_UP, DEFAULT_STAFF, DEFAULT_STOCK, SERVICE_TIME, BASE_COOK, POUR_RATE_BASE } from "../config/defaults";

export const G: any = {
  money: 0, level: 1, xp: 0, prestige: 0, totalServed: 0, music: false,
  up: { ...DEFAULT_UP }, staff: { ...DEFAULT_STAFF }, stock: { ...DEFAULT_STOCK },
};

export function resetGameState() {
  Object.assign(G, {
    money: 0, level: 1, xp: 0, prestige: 0, totalServed: 0, music: false,
    up: { ...DEFAULT_UP }, staff: { ...DEFAULT_STAFF }, stock: { ...DEFAULT_STOCK },
  });
}

export const cookT=k=>BASE_COOK[k]/(1+0.16*G.up.speed);
export const grillSide=()=>cookT('steak');              // cuisson d'une face (5s de base)
export const grillChar=()=>grillSide()*1.4;             // marge avant que la face crame
export const burnLimit=()=>4.8+G.up.chef*1.1;
export const pourRate=()=>POUR_RATE_BASE*(1+0.22*G.up.fountain);
export const maxQueue=()=>3+G.up.queue;
export const patienceMax=()=>40+G.up.patience*6;   // 40s de patience de base par client
// arrivée des clients : très espacée aux premiers niveaux (temps morts pour souffler),
// puis se resserre progressivement jusqu'au palier de 3.6s (≈ niveau 13).
export const spawnBase=()=>Math.max(3.6,10.0-G.level*0.5);
// délai avant le tout premier client : généreux au début, se réduit avec les niveaux.
export const firstSpawnDelay=()=>Math.max(2.0,5.0-G.level*0.5);
export const staffCookInterval=()=>Math.max(3.2,7.5-G.staff.cook*0.9);
export const staffServerInterval=()=>Math.max(2.6,6.5-G.staff.server*0.8);
export const priceMult=()=>(1+G.up.price*0.2)*(1+G.prestige*0.25);

export function createService(): any {
  return {
    time: SERVICE_TIME, spawnT: firstSpawnDelay(),
    grill: new Array(G.up.grill).fill(null), grillOn: false,
    fryer: new Array(G.up.fryer).fill(null), fryerOn: false,
    fryCounter: new Array(G.up.friesCounter).fill(null),
    steakCounter: new Array(G.up.steakCounter).fill(null),
    montage: new Array(G.up.montage).fill(null),
    fount: {cups: new Array(Math.max(1, G.up.cupslots)).fill(null)}, coins: [],
    pass: [], chipId: 0, cid: 0,
    customers: [], served: 0, lost: 0, earned: 0, tips: 0,
    combo: 0, comboT: 0, maxCombo: 0, cookT: staffCookInterval(), serverT: staffServerInterval(),
    goals: null, running: true,
  };
}

let _S: any = null;
export function getS(): any { return _S; }
export function setS(s: any) { _S = s; }
