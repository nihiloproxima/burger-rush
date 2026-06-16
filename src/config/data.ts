import { ICONS } from "../assets/icons-base";
import { G, burnLimit, maxQueue } from "../core/state";
export { SERVICE_TIME, SAVE_KEY, DEFAULT_UP, DEFAULT_STAFF, DEFAULT_STOCK } from "./defaults";

// burger garnitures débloquées par niveau de service (at) + valeur $$
export const TOPPINGS=[{k:'cheese',ico:ICONS.cheese,val:3,at:2,name:'Fromage'},{k:'salad',ico:ICONS.lettuce,val:3,at:2,name:'Salade'},{k:'tomato',ico:ICONS.tomato,val:5,at:4,name:'Tomate'},{k:'onion',ico:ICONS.onion,val:4,at:3,name:'Oignon'}];
export const UNLOCK_MSG={2:'🧀🥬 Fromage & salade débloqués !',4:'🍅 Tomates débloquées — burgers +5💰 !'};
// --- boissons : parfums (cola par défaut, ice tea & fanta débloquables) ---
export const FLAVORS={cola:{n:'Cola',c:'#6b4636',liq:'#3a2218'},icetea:{n:'Ice Tea',c:'#c8862f',liq:'#a8651a'},fanta:{n:'Orange',c:'#ff8c1a',liq:'#ef7a10'}};
export const INGREDIENTS=[
  {k:'steak',ico:ICONS.pattyRaw,name:'Steaks',price:2},
  {k:'bun',  ico:ICONS.bunBot,  name:'Pains', price:1},
  {k:'fries',ico:ICONS.fries,   name:'Frites',price:2},
  {k:'soda', ico:ICONS.soda,    name:'Sodas', price:1}
];
export const UPGRADES=[
  {id:'grill',ico:'🔥',name:'Grill plus grand',req:1,desc:()=>`Cuire ${G.up.grill+1} steaks à la fois`,
    cost:()=>Math.round(60*Math.pow(1.7,G.up.grill-1)),max:3,lvl:()=>'x'+G.up.grill,buy:()=>G.up.grill++},
  {id:'fryer',ico:'🍟',name:'Panier de friteuse',req:1,desc:()=>`Cuire ${G.up.fryer+1} paniers de frites à la fois`,
    cost:()=>Math.round(45*Math.pow(1.65,G.up.fryer-1)),max:3,lvl:()=>'x'+G.up.fryer,buy:()=>G.up.fryer++},
  {id:'friesCounter',ico:'🍟',name:'Comptoir à frites',req:2,desc:()=>`Garder ${G.up.friesCounter+1} portions prêtes au comptoir`,
    cost:()=>Math.round(70*Math.pow(1.7,G.up.friesCounter-1)),max:4,lvl:()=>'x'+G.up.friesCounter,buy:()=>G.up.friesCounter++},
  {id:'speed',ico:'⚡',name:'Cuisson rapide',req:1,desc:()=>`Grill & friteuse plus rapides`,
    cost:()=>Math.round(70*Math.pow(1.7,G.up.speed)),max:10,lvl:()=>'niv '+G.up.speed,buy:()=>G.up.speed++},
  {id:'patience',ico:'🛋',name:'Déco cosy',req:1,desc:()=>`Clients plus patients (+6 s)`,
    cost:()=>Math.round(80*Math.pow(1.65,G.up.patience)),max:8,lvl:()=>'niv '+G.up.patience,buy:()=>G.up.patience++},
  {id:'price',ico:'💰',name:'Marketing',req:2,desc:()=>`Commandes mieux payées (+20%)`,
    cost:()=>Math.round(110*Math.pow(1.8,G.up.price)),max:8,lvl:()=>'+'+Math.round(G.up.price*20)+'%',buy:()=>G.up.price++},
  {id:'montage',ico:'🍔',name:'Plan de montage',req:2,desc:()=>`Monter ${G.up.montage+1} burgers en parallèle`,
    cost:()=>Math.round(120*Math.pow(1.9,G.up.montage-1)),max:3,lvl:()=>'x'+G.up.montage,buy:()=>G.up.montage++},
  {id:'fountain',ico:'🥤',name:'Fontaine pro',req:3,desc:()=>`Remplissage plus rapide`,
    cost:()=>Math.round(50*Math.pow(1.6,G.up.fountain)),max:8,lvl:()=>'niv '+G.up.fountain,buy:()=>G.up.fountain++},
  {id:'chef',ico:'👨‍🍳',name:'Chef expérimenté',req:3,desc:()=>`Les steaks crament moins vite`,
    cost:()=>Math.round(60*Math.pow(1.6,G.up.chef)),max:8,lvl:()=>burnLimit().toFixed(1)+'s',buy:()=>G.up.chef++},
  {id:'autoflip',ico:'🔄',name:'Retournement auto',req:3,desc:()=>`Les steaks se retournent tout seuls`,
    cost:()=>220,max:1,lvl:()=>G.up.autoflip?'✓':'—',buy:()=>G.up.autoflip=1},
  {id:'noburn',ico:'🧊',name:'Anti-cramage',req:4,desc:()=>`Les steaks ne crament plus jamais`,
    cost:()=>340,max:1,lvl:()=>G.up.noburn?'✓':'—',buy:()=>G.up.noburn=1},
  {id:'autofry',ico:'🍟',name:'Friteuse auto',req:4,desc:()=>`Les paniers se relancent tout seuls (consomme du stock)`,
    cost:()=>280,max:1,lvl:()=>G.up.autofry?'✓':'—',buy:()=>G.up.autofry=1},
  {id:'autobun',ico:'🍞',name:'Dressage auto des pains',req:4,desc:()=>`Les pains se posent tout seuls sur le plan de montage (consomme du stock)`,
    cost:()=>300,max:1,lvl:()=>G.up.autobun?'✓':'—',buy:()=>G.up.autobun=1},
  {id:'steakcounter',ico:'🥩',name:'Comptoir à steaks',req:2,desc:()=>G.up.steakCounter?`Garder ${G.up.steakCounter+1} steaks cuits prêts`:`Débloque un comptoir à steaks cuits`,
    cost:()=>Math.round(80*Math.pow(1.7,G.up.steakCounter)),max:4,lvl:()=>G.up.steakCounter?'x'+G.up.steakCounter:'—',buy:()=>G.up.steakCounter++},
  {id:'autosteak',ico:'🤖',name:'Tapis à steaks',req:4,desc:()=>`Les steaks cuits filent au comptoir tout seuls`,
    cost:()=>360,max:1,lvl:()=>G.up.autosteak?'✓':'—',buy:()=>G.up.autosteak=1},
  {id:'cupslots',ico:'🥤',name:'Bec supplémentaire',req:3,desc:()=>`Préparer ${G.up.cupslots+1} boissons en parallèle`,
    cost:()=>Math.round(90*Math.pow(1.7,G.up.cupslots-1)),max:3,lvl:()=>'x'+G.up.cupslots,buy:()=>G.up.cupslots++},
  {id:'autocap',ico:'🧢',name:'Capsuleuse auto',req:3,desc:()=>`Ferme les gobelets pleins tout seul`,
    cost:()=>240,max:1,lvl:()=>G.up.autocap?'✓':'—',buy:()=>G.up.autocap=1},
  {id:'autocup',ico:'🥤',name:'Distributeur auto',req:3,desc:()=>`Des gobelets se placent tout seuls sous la fontaine (consomme du stock)`,
    cost:()=>260,max:1,lvl:()=>G.up.autocup?'✓':'—',buy:()=>G.up.autocup=1},
  {id:'autoplate',ico:'🍔',name:'Dressage auto des steaks',req:5,desc:()=>`Les steaks cuits se posent tout seuls sur un pain prêt`,
    cost:()=>360,max:1,lvl:()=>G.up.autoplate?'✓':'—',buy:()=>G.up.autoplate=1},
  {id:'cook',ico:'🧑‍🍳',name:'Commis de cuisine',req:4,grp:'staff',desc:()=>`Lance des steaks tout seul (lentement) — tu restes aux commandes`,
    cost:()=>Math.round(140*Math.pow(1.7,G.staff.cook)),max:5,lvl:()=>G.staff.cook?'niv '+G.staff.cook:'—',buy:()=>G.staff.cook++},
  {id:'queue',ico:'🪑',name:'Plus de places',req:4,desc:()=>`Accueillir ${maxQueue()+1} clients`,
    cost:()=>Math.round(90*Math.pow(1.8,G.up.queue)),max:6,lvl:()=>maxQueue()+' places',buy:()=>G.up.queue++},
  {id:'server',ico:'🛎️',name:'Serveur',req:5,grp:'staff',desc:()=>`Livre un plat prêt de temps en temps`,
    cost:()=>Math.round(160*Math.pow(1.7,G.staff.server)),max:5,lvl:()=>G.staff.server?'niv '+G.staff.server:'—',buy:()=>G.staff.server++},
  {id:'icetea',ico:'🧋',name:'Parfum Ice Tea',req:3,desc:()=>`Débloque l'Ice Tea à la fontaine`,
    cost:()=>180,max:1,lvl:()=>G.up.icetea?'✓':'—',buy:()=>G.up.icetea=1},
  {id:'fanta',ico:'🍊',name:'Parfum Orange',req:5,desc:()=>`Débloque le soda orange à la fontaine`,
    cost:()=>240,max:1,lvl:()=>G.up.fanta?'✓':'—',buy:()=>G.up.fanta=1}
];
