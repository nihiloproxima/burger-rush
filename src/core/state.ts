import { DEFAULT_UP, DEFAULT_STAFF, DEFAULT_STOCK, SERVICE_TIME } from "../config/defaults";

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

export const burnLimit=()=>4.8+G.up.chef*1.1;
export const maxQueue=()=>3+G.up.queue;
export const staffCookInterval=()=>Math.max(3.2,7.5-G.staff.cook*0.9);
export const staffServerInterval=()=>Math.max(2.6,6.5-G.staff.server*0.8);
export const priceMult=()=>(1+G.up.price*0.2)*(1+G.prestige*0.25);

export function createService(): any {
  return {
    time: SERVICE_TIME, spawnT: 1.6,
    grill: new Array(G.up.grill).fill(null), grillOn: false,
    fryer: new Array(G.up.fryer).fill(null), fryerOn: false,
    fryCounter: new Array(G.up.friesCounter).fill(null),
    montage: new Array(G.up.montage).fill(null),
    fount: {cup: null}, coins: [],
    pass: [], chipId: 0, cid: 0,
    customers: [], served: 0, lost: 0, earned: 0, tips: 0,
    combo: 0, comboT: 0, maxCombo: 0, cookT: staffCookInterval(), serverT: staffServerInterval(),
    goals: null, running: true,
  };
}

let _S: any = null;
export function getS(): any { return _S; }
export function setS(s: any) { _S = s; }
