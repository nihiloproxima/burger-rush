import { ICONS } from "../assets/icons-base";

// burger garnitures débloquées par niveau de service (at) + valeur $$
export const TOPPINGS=[{k:'cheese',ico:ICONS.cheese,val:3,at:2,name:'Fromage'},{k:'salad',ico:ICONS.lettuce,val:3,at:2,name:'Salade'},{k:'tomato',ico:ICONS.tomato,val:5,at:4,name:'Tomate'},{k:'onion',ico:ICONS.onion,val:4,at:3,name:'Oignon'}];
export const UNLOCK_MSG={2:'🧀🥬 Fromage & salade débloqués !',4:'🍅 Tomates débloquées — burgers +5💰 !'};
// --- boissons : parfums (cola par défaut, ice tea & fanta débloquables) ---
export const FLAVORS={cola:{n:'Cola',c:'#6b4636',liq:'#3a2218'},icetea:{n:'Ice Tea',c:'#c8862f',liq:'#a8651a'},fanta:{n:'Orange',c:'#ff8c1a',liq:'#ef7a10'}};
export const SERVICE_TIME=300;                   // service de 5 minutes
export const DEFAULT_UP={grill:1,fryer:1,friesCounter:1,montage:1,fountain:0,speed:0,chef:0,queue:0,patience:0,price:0,icetea:0,fanta:0};
export const DEFAULT_STAFF={cook:0,server:0};
export const DEFAULT_STOCK={steak:0,bun:0,fries:0,soda:0};
export const SAVE_KEY='burgerRush.save.v1';
export const INGREDIENTS=[
  {k:'steak',ico:ICONS.pattyRaw,name:'Steaks',price:2},
  {k:'bun',  ico:ICONS.bunBot,  name:'Pains', price:1},
  {k:'fries',ico:ICONS.fries,   name:'Frites',price:2},
  {k:'soda', ico:ICONS.soda,    name:'Sodas', price:1}
];
// NOTE: UPGRADES closures reference G (game state). G will be injected via setG() before use.
let _G: any = null;
export const setG = (g: any) => { _G = g; };
export const UPGRADES=[
  {id:'grill',ico:'🔥',name:'Grill plus grand',req:1,desc:()=>`Cuire ${_G.up.grill+1} steaks à la fois`,
    cost:()=>Math.round(60*Math.pow(1.7,_G.up.grill-1)),max:4,lvl:()=>'x'+_G.up.grill,buy:()=>_G.up.grill++},
  {id:'fryer',ico:'🍟',name:'Panier de friteuse',req:1,desc:()=>`Cuire ${_G.up.fryer+1} paniers de frites à la fois`,
    cost:()=>Math.round(45*Math.pow(1.65,_G.up.fryer-1)),max:5,lvl:()=>'x'+_G.up.fryer,buy:()=>_G.up.fryer++},
  {id:'friesCounter',ico:'🍟',name:'Comptoir à frites',req:2,desc:()=>`Garder ${_G.up.friesCounter+1} portions prêtes au comptoir`,
    cost:()=>Math.round(70*Math.pow(1.7,_G.up.friesCounter-1)),max:4,lvl:()=>'x'+_G.up.friesCounter,buy:()=>_G.up.friesCounter++},
  {id:'speed',ico:'⚡',name:'Cuisson rapide',req:1,desc:()=>`Grill & friteuse plus rapides`,
    cost:()=>Math.round(70*Math.pow(1.7,_G.up.speed)),max:10,lvl:()=>'niv '+_G.up.speed,buy:()=>_G.up.speed++},
  {id:'patience',ico:'🛋',name:'Déco cosy',req:1,desc:()=>`Clients plus patients (+6 s)`,
    cost:()=>Math.round(80*Math.pow(1.65,_G.up.patience)),max:8,lvl:()=>'niv '+_G.up.patience,buy:()=>_G.up.patience++},
  {id:'price',ico:'💰',name:'Marketing',req:2,desc:()=>`Commandes mieux payées (+20%)`,
    cost:()=>Math.round(110*Math.pow(1.8,_G.up.price)),max:8,lvl:()=>'+'+Math.round(_G.up.price*20)+'%',buy:()=>_G.up.price++},
  {id:'montage',ico:'🍔',name:'Plan de montage',req:2,desc:()=>`Monter ${_G.up.montage+1} burgers en parallèle`,
    cost:()=>Math.round(120*Math.pow(1.9,_G.up.montage-1)),max:3,lvl:()=>'x'+_G.up.montage,buy:()=>_G.up.montage++},
  {id:'fountain',ico:'🥤',name:'Fontaine pro',req:3,desc:()=>`Remplissage plus rapide`,
    cost:()=>Math.round(50*Math.pow(1.6,_G.up.fountain)),max:8,lvl:()=>'niv '+_G.up.fountain,buy:()=>_G.up.fountain++},
  {id:'chef',ico:'👨‍🍳',name:'Chef expérimenté',req:3,desc:()=>`Les steaks crament moins vite`,
    cost:()=>Math.round(60*Math.pow(1.6,_G.up.chef)),max:8,lvl:()=>(4.8+_G.up.chef*1.1).toFixed(1)+'s',buy:()=>_G.up.chef++},
  {id:'cook',ico:'🧑‍🍳',name:'Commis de cuisine',req:4,grp:'staff',desc:()=>`Lance des steaks tout seul (lentement) — tu restes aux commandes`,
    cost:()=>Math.round(140*Math.pow(1.7,_G.staff.cook)),max:5,lvl:()=>_G.staff.cook?'niv '+_G.staff.cook:'—',buy:()=>_G.staff.cook++},
  {id:'queue',ico:'🪑',name:'Plus de places',req:4,desc:()=>`Accueillir ${3+_G.up.queue+1} clients`,
    cost:()=>Math.round(90*Math.pow(1.8,_G.up.queue)),max:6,lvl:()=>(3+_G.up.queue)+' places',buy:()=>_G.up.queue++},
  {id:'server',ico:'🛎️',name:'Serveur',req:5,grp:'staff',desc:()=>`Livre un plat prêt de temps en temps`,
    cost:()=>Math.round(160*Math.pow(1.7,_G.staff.server)),max:5,lvl:()=>_G.staff.server?'niv '+_G.staff.server:'—',buy:()=>_G.staff.server++},
  {id:'icetea',ico:'🧋',name:'Parfum Ice Tea',req:3,desc:()=>`Débloque l'Ice Tea à la fontaine`,
    cost:()=>180,max:1,lvl:()=>_G.up.icetea?'✓':'—',buy:()=>_G.up.icetea=1},
  {id:'fanta',ico:'🍊',name:'Parfum Orange',req:5,desc:()=>`Débloque le soda orange à la fontaine`,
    cost:()=>240,max:1,lvl:()=>_G.up.fanta?'✓':'—',buy:()=>_G.up.fanta=1}
];
