# Mode Ferme / Potager — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ajouter un potager où le joueur cultive entre les services des légumes frais (tomate, salade, oignon) — source d'ingrédients moins chère que l'achat, qui débloque des commandes mieux payées, sans jamais bloquer le jeu.

**Architecture:** On étend d'abord le système de stock existant pour que les 3 légumes deviennent des ressources consommées, avec une demande **pilotée par le stock** (un client ne réclame une garniture que si elle est en stock). Puis on ajoute un module `farm.ts` (logique parcelles/graines/pousse) sans DOM, une scène 2D `farm.css` dans un onglet de l'écran d'appro, et 5 améliorations de ferme dans la boutique. La pousse avance d'un cran à chaque fin de service.

**Tech Stack:** TypeScript, Vite, Vitest (tests node + jsdom), DOM vanilla via le helper `$`. Pas de nouvelle dépendance.

**Spec de référence:** `docs/superpowers/specs/2026-06-16-farming-potager-design.md`
**Maquette visuelle:** `docs/superpowers/specs/2026-06-16-farming-potager-mockup.html`

**Convention de test:** lancer `npm test` (= `vitest run`). Les tests de logique pure vivent dans `test/*.test.ts` et importent depuis `src/` après `resetGameState()` dans `beforeEach` (voir `test/stock.test.ts`, `test/economy.test.ts`). NE PAS toucher au DOM dans les fonctions de logique du potager (les tests de logique tournent en environnement node sans `document`).

---

## File Structure

**Modifiés:**
- `src/config/defaults.ts` — nouveaux stocks légumes, champs `up` de ferme, `DEFAULT_FARM`, constantes de ferme.
- `src/config/data.ts` — config `SEEDS`, 5 entrées `UPGRADES` de ferme.
- `src/core/state.ts` — `G.farm` dans l'état initial + `resetGameState`.
- `src/core/save.ts` — persistance de `G.farm` (save/load/reset/renovate).
- `src/game/economy.ts` — `makeOrder` : demande de légume pilotée par le stock.
- `src/game/customers.ts` — `spawnCustomer` (client `big`) : même gating par stock.
- `src/input/dnd.ts` — pose d'une garniture légume : consomme le stock (fromage gratuit).
- `src/game/stock.ts` — badges de stock sur les bacs de légumes (`updateStockHUD`).
- `src/stations/montage.ts` — `buildRail` : badge de stock sur les bacs de légumes.
- `src/ui/screens.ts` — `endService` appelle `advanceFarm()` ; onglets de l'écran d'appro.
- `src/main.ts` — câblage des boutons ferme + hooks `BRDEBUG`.
- `index.html` — onglets + panneau `#farmPanel` dans `#stockScreen`.

**Créés:**
- `src/game/farm.ts` — toute la logique + le rendu du potager.
- `styles/farm.css` — la scène 2D potager.
- `test/farm.test.ts` — tests de la logique de ferme.

---

## PHASE 1 — Les légumes deviennent des ressources (sans ferme)

> But : tomate/salade/oignon stockables, demande pilotée par le stock, consommation à la pose. Le jeu reste entièrement jouable (légumes achetables plus tard ; pour l'instant simplement gérés en stock). Tout est testable en logique pure.

### Task 1.1 : Stocks légumes dans les valeurs par défaut

**Files:**
- Modify: `src/config/defaults.ts:9`
- Test: `test/state.test.ts` (ajout)

- [ ] **Step 1: Écrire le test qui échoue**

Ajouter dans `test/state.test.ts` (créer un `describe` à la suite, garder le `beforeEach(() => resetGameState())` existant en tête de fichier ; s'il n'existe pas, l'ajouter avec `import { resetGameState, G } from "../src/core/state";`) :

```ts
import { DEFAULT_STOCK } from "../src/config/defaults";

describe("légumes en stock", () => {
  it("le stock par défaut inclut tomate, salade, oignon à 0", () => {
    expect(DEFAULT_STOCK.tomato).toBe(0);
    expect(DEFAULT_STOCK.salad).toBe(0);
    expect(DEFAULT_STOCK.onion).toBe(0);
  });
});
```

- [ ] **Step 2: Lancer le test — il échoue**

Run: `npm test -- test/state.test.ts`
Expected: FAIL (`DEFAULT_STOCK.tomato` est `undefined`).

- [ ] **Step 3: Implémenter**

Dans `src/config/defaults.ts`, remplacer la ligne `DEFAULT_STOCK` :

```ts
export const DEFAULT_STOCK={steak:0,bun:0,fries:0,soda:0,tomato:0,salad:0,onion:0};
```

- [ ] **Step 4: Lancer le test — il passe**

Run: `npm test -- test/state.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/config/defaults.ts test/state.test.ts
git commit -m "feat(farm): tomate/salade/oignon ajoutés au stock par défaut"
```

### Task 1.2 : `makeOrder` ne réclame un légume que s'il est en stock

**Files:**
- Modify: `src/game/economy.ts:48-61`
- Test: `test/economy.test.ts` (ajout)

Règle : le **fromage** reste toujours demandable (gratuit, non stocké). Les 3 légumes ne sont tirés dans une commande que si `G.stock[k] > 0`.

- [ ] **Step 1: Écrire les tests qui échouent**

Ajouter dans `test/economy.test.ts` :

```ts
describe("demande pilotée par le stock", () => {
  it("aucun légume demandé quand le stock est à 0 (sur 300 commandes)", () => {
    G.level = 6;                 // toutes les garnitures débloquées
    G.stock.tomato = 0; G.stock.salad = 0; G.stock.onion = 0;
    for (let i = 0; i < 300; i++) {
      const o = makeOrder();
      o.burgers.forEach((b: any) => {
        expect(!!b.tomato).toBe(false);
        expect(!!b.salad).toBe(false);
        expect(!!b.onion).toBe(false);
      });
    }
  });

  it("le fromage reste demandé même sans stock légume", () => {
    G.level = 6;
    G.stock.tomato = 0; G.stock.salad = 0; G.stock.onion = 0;
    let cheeseSeen = false;
    for (let i = 0; i < 400 && !cheeseSeen; i++) {
      makeOrder().burgers.forEach((b: any) => { if (b.cheese) cheeseSeen = true; });
    }
    expect(cheeseSeen).toBe(true);
  });

  it("la tomate redevient demandée quand on en a en stock", () => {
    G.level = 6;
    G.stock.tomato = 99; G.stock.salad = 0; G.stock.onion = 0;
    let tomatoSeen = false;
    for (let i = 0; i < 400 && !tomatoSeen; i++) {
      makeOrder().burgers.forEach((b: any) => { if (b.tomato) tomatoSeen = true; });
    }
    expect(tomatoSeen).toBe(true);
  });
});
```

- [ ] **Step 2: Lancer les tests — ils échouent**

Run: `npm test -- test/economy.test.ts`
Expected: FAIL (le 1er test échoue : des légumes sont demandés sans stock).

- [ ] **Step 3: Implémenter le gating**

Dans `src/game/economy.ts`, dans `makeOrder`, remplacer la boucle de construction des burgers (lignes ~57-60) par :

```ts
    const n=1+(Math.random()<clamp(0.06*L,0,0.4)?1:0);
    for(let i=0;i<n;i++){ const b={cheese:false,salad:false,tomato:false,onion:false};
      ut.forEach(t=>{
        // le fromage est toujours possible ; les légumes seulement si on en a en stock
        if(t.k!=='cheese' && G.stock[t.k]<=0) return;
        b[t.k]=Math.random()<clamp(0.12*(L-t.at+1),0.1,0.55);
      });
      burgers.push(b); }
```

- [ ] **Step 4: Lancer les tests — ils passent**

Run: `npm test -- test/economy.test.ts`
Expected: PASS (tous, dont les anciens tests `orderValue`/`makeOrder`).

- [ ] **Step 5: Commit**

```bash
git add src/game/economy.ts test/economy.test.ts
git commit -m "feat(farm): la demande de légumes est pilotée par le stock (fromage exempté)"
```

### Task 1.3 : Le client `big` respecte aussi le gating par stock

**Files:**
- Modify: `src/game/customers.ts:146-150`

Le chemin `big` dans `spawnCustomer` force des garnitures sans passer par `makeOrder`. On le rend cohérent avec la règle.

- [ ] **Step 1: Écrire le test qui échoue**

Ajouter dans `test/economy.test.ts` (importe `spawnCustomer` via BRDEBUG est lourd ; on teste plutôt la fonction utilitaire extraite). On extrait d'abord une fonction pure. Dans `src/game/customers.ts`, ajouter près du haut (après les imports) :

```ts
// un légume n'est mis sur un burger "big" que s'il est en stock ; le fromage est libre.
export function freshOk(k:string){ return k==='cheese' || G.stock[k]>0; }
```

Puis dans `test/economy.test.ts` :

```ts
import { freshOk } from "../src/game/customers";

describe("freshOk (gating big)", () => {
  it("fromage toujours ok", () => { G.stock.tomato=0; expect(freshOk('cheese')).toBe(true); });
  it("tomate ko sans stock, ok avec stock", () => {
    G.stock.tomato=0; expect(freshOk('tomato')).toBe(false);
    G.stock.tomato=3; expect(freshOk('tomato')).toBe(true);
  });
});
```

- [ ] **Step 2: Lancer — échoue**

Run: `npm test -- test/economy.test.ts`
Expected: FAIL (`freshOk` non exporté tant que le fichier n'est pas sauvegardé) — si l'ajout du Step 1 est déjà fait, le test passe ; sinon ajouter la fonction. (Garder l'ordre TDD : si vous préférez, commentez la fonction, voyez l'échec « freshOk is not a function », puis décommentez.)

- [ ] **Step 3: Utiliser `freshOk` dans le chemin `big`**

Dans `src/game/customers.ts`, remplacer la ligne du `while` du bloc `big` (≈147) par :

```ts
    order=makeOrder(); while(order.burgers.length<2) order.burgers.push({
      cheese:Math.random()<.5,
      salad:freshOk('salad')&&Math.random()<.5,
      tomato:freshOk('tomato')&&G.level>=4&&Math.random()<.4,
      onion:false});
```

- [ ] **Step 4: Lancer — passe**

Run: `npm test -- test/economy.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/game/customers.ts test/economy.test.ts
git commit -m "feat(farm): client 'big' respecte le gating légumes par stock"
```

### Task 1.4 : Poser un légume consomme le stock (fromage gratuit)

**Files:**
- Modify: `src/input/dnd.ts:148-150`
- Test: `test/farm.test.ts` (créé ici)

La pose d'un fromage reste libre. La pose de tomate/salade/oignon vérifie `stockHas` et appelle `useStock`. `useStock` ne décrémente que si `stockOn()` (niveau ≥ 2), donc inoffensif aux premiers niveaux.

- [ ] **Step 1: Écrire le test qui échoue**

Créer `test/farm.test.ts` :

```ts
import { describe, it, expect, beforeEach } from "vitest";
import { resetGameState, G } from "../src/core/state";
import { stockHas, useStock } from "../src/game/stock";

beforeEach(() => resetGameState());

describe("consommation de stock légume", () => {
  it("useStock décrémente la tomate quand le stock est suivi (niv ≥ 2)", () => {
    G.level = 3; G.stock.tomato = 2;
    expect(stockHas("tomato")).toBe(true);
    useStock("tomato");
    expect(G.stock.tomato).toBe(1);
  });
  it("stockHas('tomato') est faux quand le stock est à 0 et suivi", () => {
    G.level = 3; G.stock.tomato = 0;
    expect(stockHas("tomato")).toBe(false);
  });
});
```

- [ ] **Step 2: Lancer — vérifier l'état**

Run: `npm test -- test/farm.test.ts`
Expected: PASS déjà (la logique `stockHas/useStock` est générique et fonctionne sur n'importe quelle clé de `G.stock`). Ce test verrouille le comportement avant de brancher le DnD. Si FAIL, c'est que `DEFAULT_STOCK` n'a pas les légumes (Task 1.1).

- [ ] **Step 3: Brancher la consommation dans le DnD**

Dans `src/input/dnd.ts`, remplacer le bloc garnitures (≈148-150) par :

```ts
  } else if(d.dragKind==='cheese'||d.dragKind==='salad'||d.dragKind==='tomato'||d.dragKind==='onion'){
    if(target&&target.kind==='montage'){ const m=S.montage[target.idx];
      if(m&&m.bun){
        if(d.dragKind!=='cheese'){                       // légumes = ressource ; fromage gratuit
          if(!stockHas(d.dragKind)){ flashStock(d.dragKind); return; }
          useStock(d.dragKind);
        }
        m[d.dragKind]=true; sfx.pop(); updateMontagePlate(target.idx); } }
```

- [ ] **Step 4: Lancer toute la suite — vert**

Run: `npm test`
Expected: PASS (toute la suite).

- [ ] **Step 5: Commit**

```bash
git add src/input/dnd.ts test/farm.test.ts
git commit -m "feat(farm): poser un légume consomme le stock (fromage reste gratuit)"
```

### Task 1.5 : Badges de stock sur les bacs de légumes

**Files:**
- Modify: `src/stations/montage.ts:38-49` (`buildRail`)
- Modify: `src/game/stock.ts:24-25` (`updateStockHUD`)

Pour que le joueur voie combien de légumes frais il lui reste, on ajoute un badge `#bin-<k>` sur les bacs de légumes (pas le fromage), comme les badges existants steak/bun.

- [ ] **Step 1: Ajouter le badge dans `buildRail`**

Dans `src/stations/montage.ts`, dans `buildRail`, remplacer la construction des bins :

```ts
  unlockedToppings().forEach(t=>bins.push({k:t.k,ic:t.ico,name:t.name,stk:(t.k!=='cheese'?t.k:undefined)}));
  r.innerHTML=bins.map(b=>{
    const heap=Array.from({length:5},()=>b.ic).join('');
    return `<div class="bin" data-k="${b.k}"><div class="heap">${heap}</div><span class="bn">${b.name}</span>`+
      (b.stk?`<span class="bs" id="bin-${b.stk}" style="display:none"></span>`:'')+`</div>`;
  }).join('');
```

(La 1ère ligne ci-dessus remplace `unlockedToppings().forEach(t=>bins.push({k:t.k,ic:t.ico,name:t.name}));`.)

- [ ] **Step 2: Étendre `updateStockHUD` aux légumes**

Dans `src/game/stock.ts`, remplacer `updateStockHUD` par :

```ts
export function updateStockHUD(){ const on=stockOn();
  const keys=['steak','bun','fries','soda','tomato','salad','onion'];
  keys.forEach(k=>{ ['#stk-','#bin-'].forEach(pre=>{ const e=$(pre+k); if(e){ e.style.display=on?'':'none'; if(on) e.textContent='×'+(G.stock[k]||0); } }); }); }
```

- [ ] **Step 3: Vérifier le build**

Run: `npm run build`
Expected: build OK (pas d'erreur TS).

- [ ] **Step 4: Vérifier la suite**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/stations/montage.ts src/game/stock.ts
git commit -m "feat(farm): badges de stock sur les bacs de légumes"
```

---

## PHASE 2 — Logique du potager (sans UI)

> But : `G.farm`, graines, parcelles, planter/arroser/récolter, avance de pousse par service, graines offertes, 60% rendues. Tout en logique pure (zéro DOM), entièrement testé.

### Task 2.1 : État `G.farm`, champs `up`, constantes

**Files:**
- Modify: `src/config/defaults.ts`
- Modify: `src/core/state.ts:3-13`
- Test: `test/farm.test.ts`

Modèle :
- `Plot = { crop: string|null, growth: number, watered: boolean, boosted: boolean }`
- `G.farm = { plots: Plot[], seeds: {tomato,salad,onion}, seedBank: {tomato,salad,onion}, gifted: {tomato,salad,onion} }`
- `seedBank` = accumulateur fractionnaire pour rendre 60% de graine **de façon déterministe** : chaque récolte ajoute `0.6` ; dès que ≥ 1, on convertit en 1 graine entière.

- [ ] **Step 1: Écrire le test qui échoue**

Ajouter dans `test/farm.test.ts` :

```ts
import { FARM_BASE_PLOTS, DEFAULT_FARM } from "../src/config/defaults";
import { DEFAULT_UP } from "../src/config/defaults";

describe("état ferme par défaut", () => {
  it("G.farm est initialisé après reset", () => {
    expect(G.farm).toBeTruthy();
    expect(G.farm.seeds).toEqual({ tomato: 0, salad: 0, onion: 0 });
    expect(G.farm.seedBank).toEqual({ tomato: 0, salad: 0, onion: 0 });
    expect(G.farm.gifted).toEqual({ tomato: false, salad: false, onion: false });
    expect(Array.isArray(G.farm.plots)).toBe(true);
  });
  it("les champs d'upgrade ferme existent et valent 0", () => {
    expect(DEFAULT_UP.farmPlots).toBe(0);
    expect(DEFAULT_UP.drip).toBe(0);
    expect(DEFAULT_UP.fertilizer).toBe(0);
    expect(DEFAULT_UP.autoharvest).toBe(0);
    expect(DEFAULT_UP.seedQuality).toBe(0);
  });
  it("FARM_BASE_PLOTS = 3", () => { expect(FARM_BASE_PLOTS).toBe(3); });
});
```

- [ ] **Step 2: Lancer — échoue**

Run: `npm test -- test/farm.test.ts`
Expected: FAIL (`G.farm` undefined, constantes absentes).

- [ ] **Step 3: Implémenter les défauts + constantes**

Dans `src/config/defaults.ts`, mettre à jour `DEFAULT_UP` et ajouter en bas :

```ts
export const DEFAULT_UP={grill:1,fryer:1,friesCounter:1,montage:1,fountain:0,speed:0,chef:0,queue:0,patience:0,price:0,icetea:0,fanta:0,autoflip:0,noburn:0,autofry:0,steakCounter:0,autosteak:0,cupslots:1,autocap:0,autobun:0,farmPlots:0,drip:0,fertilizer:0,autoharvest:0,seedQuality:0};

// --- ferme / potager ---
export const FARM_BASE_PLOTS=3;          // parcelles de départ
export const FARM_GROWTH_NEED=2;         // points de pousse pour mûrir
export const FARM_BASE_YIELD=3;          // légumes par récolte (avant bonus)
export const FARM_SEED_RETURN=0.6;       // fraction de graine rendue par récolte
export const DEFAULT_FARM={plots:[] as any[],seeds:{tomato:0,salad:0,onion:0},seedBank:{tomato:0,salad:0,onion:0},gifted:{tomato:false,salad:false,onion:false}};
```

- [ ] **Step 4: Câbler `G.farm` dans l'état**

Dans `src/core/state.ts`, mettre à jour l'import et l'état initial :

```ts
import { DEFAULT_UP, DEFAULT_STAFF, DEFAULT_STOCK, DEFAULT_FARM, SERVICE_TIME, BASE_COOK, POUR_RATE_BASE } from "../config/defaults";

export const G: any = {
  money: 0, level: 1, xp: 0, prestige: 0, totalServed: 0, music: false,
  up: { ...DEFAULT_UP }, staff: { ...DEFAULT_STAFF }, stock: { ...DEFAULT_STOCK },
  farm: structuredClone(DEFAULT_FARM),
};

export function resetGameState() {
  Object.assign(G, {
    money: 0, level: 1, xp: 0, prestige: 0, totalServed: 0, music: false,
    up: { ...DEFAULT_UP }, staff: { ...DEFAULT_STAFF }, stock: { ...DEFAULT_STOCK },
    farm: structuredClone(DEFAULT_FARM),
  });
}
```

(`structuredClone` est dispo en Node 18+ et navigateurs modernes ; il garantit une copie profonde de `plots/seeds/seedBank/gifted`.)

- [ ] **Step 5: Lancer — passe**

Run: `npm test -- test/farm.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/config/defaults.ts src/core/state.ts test/farm.test.ts
git commit -m "feat(farm): état G.farm, champs d'upgrade et constantes de ferme"
```

### Task 2.2 : Config des graines (`SEEDS`)

**Files:**
- Modify: `src/config/data.ts:1-15`
- Test: `test/farm.test.ts`

- [ ] **Step 1: Écrire le test qui échoue**

Ajouter dans `test/farm.test.ts` :

```ts
import { SEEDS } from "../src/config/data";

describe("config SEEDS", () => {
  it("3 graines, prix graine < prix achat de secours, ordre par niveau de déblocage", () => {
    expect(SEEDS.map(s => s.k)).toEqual(["salad", "onion", "tomato"]);
    SEEDS.forEach(s => {
      expect(s.seed).toBeGreaterThan(0);
      expect(s.buy).toBeGreaterThan(0);
      expect(typeof s.at).toBe("number");
    });
    const tomato = SEEDS.find(s => s.k === "tomato")!;
    expect(tomato.at).toBe(4);
    expect(tomato.seed).toBe(4);
    expect(tomato.buy).toBe(3);
  });
});
```

- [ ] **Step 2: Lancer — échoue**

Run: `npm test -- test/farm.test.ts`
Expected: FAIL (`SEEDS` non exporté).

- [ ] **Step 3: Implémenter**

Dans `src/config/data.ts`, après la déclaration `TOPPINGS` (ligne ~6), ajouter :

```ts
// graines cultivables (mêmes niveaux de déblocage que les garnitures correspondantes).
// seed = prix d'une graine · buy = prix d'achat de secours d'un légume frais (cher).
export const SEEDS=[
  {k:'salad', name:'Salade', ico:ICONS.lettuce, at:2, seed:3, buy:2},
  {k:'onion', name:'Oignon', ico:ICONS.onion,   at:3, seed:3, buy:2},
  {k:'tomato',name:'Tomate', ico:ICONS.tomato,  at:4, seed:4, buy:3},
];
```

- [ ] **Step 4: Lancer — passe**

Run: `npm test -- test/farm.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/config/data.ts test/farm.test.ts
git commit -m "feat(farm): config SEEDS (graines + prix d'achat de secours)"
```

### Task 2.3 : Module `farm.ts` — helpers de base (plots, graines débloquées, octroi)

**Files:**
- Create: `src/game/farm.ts`
- Test: `test/farm.test.ts`

- [ ] **Step 1: Écrire les tests qui échouent**

Ajouter dans `test/farm.test.ts` :

```ts
import {
  plotCount, ensurePlots, unlockedSeeds, grantStarterSeeds,
} from "../src/game/farm";

describe("ferme : plots & graines débloquées", () => {
  it("plotCount = 3 de base, +1 par farmPlots", () => {
    expect(plotCount()).toBe(3);
    G.up.farmPlots = 2; expect(plotCount()).toBe(5);
  });
  it("ensurePlots dimensionne G.farm.plots à plotCount()", () => {
    G.up.farmPlots = 1; ensurePlots();
    expect(G.farm.plots.length).toBe(4);
    expect(G.farm.plots[0]).toEqual({ crop: null, growth: 0, watered: false, boosted: false });
  });
  it("unlockedSeeds suit le niveau", () => {
    G.level = 2; expect(unlockedSeeds().map((s:any)=>s.k)).toEqual(["salad"]);
    G.level = 4; expect(unlockedSeeds().map((s:any)=>s.k)).toEqual(["salad","onion","tomato"]);
  });
  it("grantStarterSeeds offre 2 graines par légume débloqué, une seule fois", () => {
    G.level = 2; grantStarterSeeds();
    expect(G.farm.seeds.salad).toBe(2);
    expect(G.farm.seeds.tomato).toBe(0);   // pas encore débloqué
    grantStarterSeeds();                    // 2e appel : pas de double don
    expect(G.farm.seeds.salad).toBe(2);
    G.level = 4; grantStarterSeeds();        // tomate vient de se débloquer
    expect(G.farm.seeds.tomato).toBe(2);
  });
});
```

- [ ] **Step 2: Lancer — échoue**

Run: `npm test -- test/farm.test.ts`
Expected: FAIL (module `farm.ts` absent).

- [ ] **Step 3: Créer `src/game/farm.ts` (helpers)**

```ts
import { G } from "../core/state";
import { SEEDS } from "../config/data";
import { FARM_BASE_PLOTS } from "../config/defaults";
import { stockOn } from "./stock";

export type Plot = { crop: string|null, growth: number, watered: boolean, boosted: boolean };

export const farmOn=()=>stockOn();                       // dispo dès le niveau 2
export const plotCount=()=>FARM_BASE_PLOTS+(G.up.farmPlots||0);
export const unlockedSeeds=()=>SEEDS.filter(s=>G.level>=s.at);

// garantit que G.farm.plots a exactement plotCount() parcelles (complète par des vides)
export function ensurePlots(){
  const n=plotCount();
  while(G.farm.plots.length<n) G.farm.plots.push({crop:null,growth:0,watered:false,boosted:false});
  if(G.farm.plots.length>n) G.farm.plots.length=n;       // ne tronque que des parcelles vides en pratique
}

// offre 2 graines de chaque légume au moment où il se débloque (une seule fois par légume)
export function grantStarterSeeds(){
  unlockedSeeds().forEach(s=>{ if(!G.farm.gifted[s.k]){ G.farm.seeds[s.k]+=2; G.farm.gifted[s.k]=true; } });
}
```

- [ ] **Step 4: Lancer — passe**

Run: `npm test -- test/farm.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/game/farm.ts test/farm.test.ts
git commit -m "feat(farm): helpers ferme (plotCount, ensurePlots, unlockedSeeds, graines offertes)"
```

### Task 2.4 : Acheter graines / légumes de secours, planter, arroser

**Files:**
- Modify: `src/game/farm.ts`
- Test: `test/farm.test.ts`

- [ ] **Step 1: Écrire les tests qui échouent**

Ajouter dans `test/farm.test.ts` :

```ts
import { buySeed, buyFresh, plantPlot, waterPlot, waterAll } from "../src/game/farm";
import { SEEDS as SEEDCFG } from "../src/config/data";

describe("ferme : achat / plantation / arrosage", () => {
  it("buySeed dépense l'argent et ajoute une graine", () => {
    G.level=4; G.money=100; ensurePlots();
    const price=SEEDCFG.find(s=>s.k==="tomato")!.seed;
    expect(buySeed("tomato")).toBe(true);
    expect(G.farm.seeds.tomato).toBe(1);
    expect(G.money).toBe(100-price);
  });
  it("buySeed échoue sans argent", () => {
    G.level=4; G.money=0;
    expect(buySeed("tomato")).toBe(false);
    expect(G.farm.seeds.tomato).toBe(0);
  });
  it("buyFresh ajoute 1 légume au stock au prix d'achat de secours", () => {
    G.level=4; G.money=100;
    const price=SEEDCFG.find(s=>s.k==="tomato")!.buy;
    expect(buyFresh("tomato")).toBe(true);
    expect(G.stock.tomato).toBe(1);
    expect(G.money).toBe(100-price);
  });
  it("plantPlot consomme une graine et occupe la parcelle", () => {
    G.level=4; ensurePlots(); G.farm.seeds.tomato=1;
    expect(plantPlot(0,"tomato")).toBe(true);
    expect(G.farm.seeds.tomato).toBe(0);
    expect(G.farm.plots[0].crop).toBe("tomato");
    expect(G.farm.plots[0].growth).toBe(0);
  });
  it("plantPlot échoue sans graine ou sur parcelle occupée", () => {
    G.level=4; ensurePlots();
    expect(plantPlot(0,"tomato")).toBe(false);          // pas de graine
    G.farm.seeds.tomato=2; plantPlot(0,"tomato");
    expect(plantPlot(0,"tomato")).toBe(false);          // déjà occupée
  });
  it("waterPlot marque watered + boosted sur une parcelle plantée non mûre", () => {
    G.level=4; ensurePlots(); G.farm.seeds.tomato=1; plantPlot(0,"tomato");
    expect(waterPlot(0)).toBe(true);
    expect(G.farm.plots[0].watered).toBe(true);
    expect(G.farm.plots[0].boosted).toBe(true);
    expect(waterPlot(1)).toBe(false);                   // parcelle vide
  });
  it("waterAll arrose toutes les parcelles plantées", () => {
    G.level=4; ensurePlots(); G.farm.seeds.salad=2;
    plantPlot(0,"salad"); plantPlot(1,"salad"); waterAll();
    expect(G.farm.plots[0].watered).toBe(true);
    expect(G.farm.plots[1].watered).toBe(true);
  });
});
```

- [ ] **Step 2: Lancer — échoue**

Run: `npm test -- test/farm.test.ts`
Expected: FAIL (fonctions absentes).

- [ ] **Step 3: Implémenter dans `src/game/farm.ts`**

Ajouter les imports en tête (compléter la ligne d'import existante) et les fonctions :

```ts
import { saveGame } from "../core/save";
import { FARM_GROWTH_NEED } from "../config/defaults";
```

```ts
const seedCfg=(k:string)=>SEEDS.find(s=>s.k===k);

export function buySeed(k:string){ const s=seedCfg(k); if(!s||G.money<s.seed) return false;
  G.money-=s.seed; G.farm.seeds[k]++; saveGame(); return true; }

export function buyFresh(k:string){ const s=seedCfg(k); if(!s||G.money<s.buy) return false;
  G.money-=s.buy; G.stock[k]=(G.stock[k]||0)+1; saveGame(); return true; }

export function plantPlot(i:number,crop:string){ ensurePlots();
  const p=G.farm.plots[i]; if(!p||p.crop||(G.farm.seeds[crop]||0)<=0) return false;
  G.farm.seeds[crop]--; p.crop=crop; p.growth=0; p.watered=false; p.boosted=false; saveGame(); return true; }

export const isRipe=(p:Plot)=>!!p.crop && p.growth>=FARM_GROWTH_NEED;

export function waterPlot(i:number){ const p=G.farm.plots[i];
  if(!p||!p.crop||isRipe(p)) return false; p.watered=true; p.boosted=true; saveGame(); return true; }

export function waterAll(){ G.farm.plots.forEach((_p:Plot,i:number)=>waterPlot(i)); }
```

- [ ] **Step 4: Lancer — passe**

Run: `npm test -- test/farm.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/game/farm.ts test/farm.test.ts
git commit -m "feat(farm): acheter graines/légumes, planter, arroser"
```

### Task 2.5 : Récolte (rendement + 60% de graine rendue) et avance de pousse

**Files:**
- Modify: `src/game/farm.ts`
- Test: `test/farm.test.ts`

Règles :
- `harvestPlot(i)` (parcelle mûre) : rendement `FARM_BASE_YIELD + (boosted?1:0) + seedQuality` → ajouté à `G.stock[crop]`. Rend la graine via l'accumulateur : `seedBank[crop] += FARM_SEED_RETURN` ; tant que `seedBank ≥ 1`, `seeds[crop]++` et `seedBank -= 1`. Vide la parcelle.
- `advanceFarm()` (appelé en fin de service) : pour chaque parcelle plantée non mûre, `gain = 1 + ((watered||drip)?1:0) + (fertilizer?1:0)` ; si `drip`, `boosted=true` ; `growth = min(GROWTH_NEED, growth+gain)` ; `watered=false`. Puis si `autoharvest`, récolte toutes les parcelles mûres.

- [ ] **Step 1: Écrire les tests qui échouent**

Ajouter dans `test/farm.test.ts` :

```ts
import { harvestPlot, advanceFarm, isRipe } from "../src/game/farm";
import { FARM_BASE_YIELD } from "../src/config/defaults";

describe("ferme : récolte & pousse", () => {
  it("non arrosée : mûre en 2 services ; arrosée : mûre en 1", () => {
    G.level=4; ensurePlots(); G.farm.seeds.tomato=2;
    plantPlot(0,"tomato"); plantPlot(1,"tomato"); waterPlot(1);
    advanceFarm();
    expect(isRipe(G.farm.plots[0])).toBe(false);  // +1 → growth 1
    expect(isRipe(G.farm.plots[1])).toBe(true);   // +2 → growth 2
    advanceFarm();
    expect(isRipe(G.farm.plots[0])).toBe(true);   // +1 → growth 2
  });
  it("arroser remet watered à false après une avance", () => {
    G.level=4; ensurePlots(); G.farm.seeds.tomato=1; plantPlot(0,"tomato"); waterPlot(0);
    advanceFarm();
    expect(G.farm.plots[0].watered).toBe(false);
  });
  it("récolte : rendement de base + 1 si boosté, et vide la parcelle", () => {
    G.level=4; ensurePlots(); G.farm.seeds.tomato=1; plantPlot(0,"tomato"); waterPlot(0);
    advanceFarm();                                  // mûre, boosted=true
    const got=harvestPlot(0);
    expect(got).toBe(FARM_BASE_YIELD+1);
    expect(G.stock.tomato).toBe(FARM_BASE_YIELD+1);
    expect(G.farm.plots[0].crop).toBe(null);
  });
  it("récolte sur parcelle non mûre renvoie 0", () => {
    G.level=4; ensurePlots(); G.farm.seeds.tomato=1; plantPlot(0,"tomato");
    expect(harvestPlot(0)).toBe(0);
  });
  it("60% de graine rendue : 5 récoltes → 3 graines récupérées (accumulateur)", () => {
    G.level=4; ensurePlots();
    let refunded=0;
    for(let r=0;r<5;r++){
      G.farm.seeds.tomato=1; plantPlot(0,"tomato"); advanceFarm(); advanceFarm(); // mûre
      const before=G.farm.seeds.tomato;             // 0 (graine consommée à la plantation)
      harvestPlot(0);
      refunded+=G.farm.seeds.tomato-before;
    }
    expect(refunded).toBe(3);                        // floor(0.6*5)=3
  });
  it("seedQuality augmente le rendement", () => {
    G.level=4; G.up.seedQuality=2; ensurePlots(); G.farm.seeds.tomato=1;
    plantPlot(0,"tomato"); advanceFarm(); advanceFarm();
    expect(harvestPlot(0)).toBe(FARM_BASE_YIELD+2);  // pas arrosée → pas de +1 boost
  });
  it("autoharvest récolte les parcelles mûres en fin d'avance", () => {
    G.level=4; G.up.autoharvest=1; ensurePlots(); G.farm.seeds.salad=1;
    plantPlot(0,"salad"); waterPlot(0);
    advanceFarm();                                   // mûre puis auto-récoltée
    expect(G.farm.plots[0].crop).toBe(null);
    expect(G.stock.salad).toBeGreaterThanOrEqual(FARM_BASE_YIELD);
  });
  it("drip arrose automatiquement (mûre en 1 sans arrosage manuel)", () => {
    G.level=4; G.up.drip=1; ensurePlots(); G.farm.seeds.salad=1;
    plantPlot(0,"salad"); advanceFarm();
    expect(isRipe(G.farm.plots[0])).toBe(true);
  });
});
```

- [ ] **Step 2: Lancer — échoue**

Run: `npm test -- test/farm.test.ts`
Expected: FAIL (fonctions absentes).

- [ ] **Step 3: Implémenter dans `src/game/farm.ts`**

```ts
import { FARM_BASE_YIELD, FARM_SEED_RETURN } from "../config/defaults";  // compléter l'import existant
```

```ts
export function harvestPlot(i:number){ const p=G.farm.plots[i];
  if(!p||!isRipe(p)) return 0;
  const crop=p.crop as string;
  const yld=FARM_BASE_YIELD+(p.boosted?1:0)+(G.up.seedQuality||0);
  G.stock[crop]=(G.stock[crop]||0)+yld;
  // 60% de graine rendue, accumulateur déterministe
  G.farm.seedBank[crop]+=FARM_SEED_RETURN;
  while(G.farm.seedBank[crop]>=1){ G.farm.seeds[crop]++; G.farm.seedBank[crop]-=1; }
  p.crop=null; p.growth=0; p.watered=false; p.boosted=false; saveGame();
  return yld;
}

export function advanceFarm(){ ensurePlots();
  G.farm.plots.forEach((p:Plot)=>{
    if(!p.crop || isRipe(p)) return;
    if(G.up.drip) p.boosted=true;
    const gain=1+((p.watered||G.up.drip)?1:0)+(G.up.fertilizer?1:0);
    p.growth=Math.min(FARM_GROWTH_NEED,p.growth+gain);
    p.watered=false;
  });
  if(G.up.autoharvest){ G.farm.plots.forEach((_p:Plot,i:number)=>{ if(isRipe(G.farm.plots[i])) harvestPlot(i); }); }
  saveGame();
}
```

- [ ] **Step 4: Lancer — passe**

Run: `npm test -- test/farm.test.ts`
Expected: PASS (toute la suite ferme).

- [ ] **Step 5: Commit**

```bash
git add src/game/farm.ts test/farm.test.ts
git commit -m "feat(farm): récolte (rendement + 60% graine rendue) et avance de pousse"
```

### Task 2.6 : Persistance de `G.farm` (save/load/reset/renovate)

**Files:**
- Modify: `src/core/save.ts`
- Test: `test/save.test.ts` (ajout)

- [ ] **Step 1: Écrire le test qui échoue**

Ajouter dans `test/save.test.ts` (qui utilise déjà localStorage en jsdom ; vérifier l'entête `// @vitest-environment jsdom` — sinon ce test doit stubber localStorage comme `smoke.test.ts`). Si le fichier n'a pas jsdom, ajouter en tête : `// @vitest-environment jsdom`.

```ts
import { saveGame, loadGame } from "../src/core/save";
// resetGameState + G importés en tête du fichier existant

describe("persistance ferme", () => {
  it("sauvegarde et recharge G.farm", () => {
    resetGameState();
    G.level=4; G.farm.seeds.tomato=3; G.farm.plots=[{crop:"tomato",growth:1,watered:true,boosted:true}];
    saveGame();
    resetGameState();
    expect(G.farm.seeds.tomato).toBe(0);   // reset
    loadGame();
    expect(G.farm.seeds.tomato).toBe(3);
    expect(G.farm.plots[0].crop).toBe("tomato");
  });
});
```

- [ ] **Step 2: Lancer — échoue**

Run: `npm test -- test/save.test.ts`
Expected: FAIL (`G.farm` non persisté).

- [ ] **Step 3: Implémenter**

Dans `src/core/save.ts` :

1. Import : ajouter `DEFAULT_FARM` à la ligne d'import depuis defaults :
```ts
import { SAVE_KEY, DEFAULT_UP, DEFAULT_STAFF, DEFAULT_STOCK, DEFAULT_FARM } from "../config/defaults";
```

2. `saveGame` — ajouter `farm:G.farm` au payload :
```ts
export function saveGame(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(
  {money:G.money,level:G.level,xp:G.xp,prestige:G.prestige,totalServed:G.totalServed,music:G.music,up:G.up,staff:G.staff,stock:G.stock,farm:G.farm})); }catch(e){} }
```

3. `loadGame` — restaurer `farm` avec fusion profonde des sous-objets (compatibilité anciennes sauvegardes) ; ajouter avant le `return true;` :
```ts
    const f=d.farm||{}; G.farm={
      plots:Array.isArray(f.plots)?f.plots:[],
      seeds:{...DEFAULT_FARM.seeds,...(f.seeds||{})},
      seedBank:{...DEFAULT_FARM.seedBank,...(f.seedBank||{})},
      gifted:{...DEFAULT_FARM.gifted,...(f.gifted||{})},
    };
```

4. `resetSave` et `renovate` — réinitialiser la ferme. Ajouter `G.farm=structuredClone(DEFAULT_FARM);` dans chacune (après la remise à zéro de `G.stock`). Importer rien de plus (`structuredClone` global).

- [ ] **Step 4: Lancer — passe**

Run: `npm test -- test/save.test.ts`
Expected: PASS.

- [ ] **Step 5: Vérifier toute la suite + build**

Run: `npm test && npm run build`
Expected: PASS + build OK.

- [ ] **Step 6: Commit**

```bash
git add src/core/save.ts test/save.test.ts
git commit -m "feat(farm): persistance de G.farm (save/load/reset/renovate)"
```

### Task 2.7 : Avancer la pousse en fin de service

**Files:**
- Modify: `src/ui/screens.ts:74-86` (`endService`)

- [ ] **Step 1: Importer `advanceFarm`**

Dans `src/ui/screens.ts`, compléter l'import depuis `farm` (créé au Step 3) — ajouter cette ligne aux imports en tête :
```ts
import { advanceFarm } from "../game/farm";
```

- [ ] **Step 2: Appeler `advanceFarm()` en fin de service**

Dans `endService`, juste après `S.running=false; stopLoop();` ajouter :
```ts
  advanceFarm();        // un "jour" passe à la ferme : la pousse avance d'un cran
```

- [ ] **Step 3: Vérifier build + suite**

Run: `npm run build && npm test`
Expected: build OK + PASS.

- [ ] **Step 4: Commit**

```bash
git add src/ui/screens.ts
git commit -m "feat(farm): la pousse avance d'un cran à chaque fin de service"
```

---

## PHASE 3 — UI : scène 2D du potager dans l'écran d'appro

> But : un onglet `🌱 Ferme` dans l'écran d'appro affiche la scène 2D (parcelles + étagère de graines + dépannage + tout arroser), branchée sur la logique de Phase 2.

### Task 3.1 : Onglets + panneau ferme dans le HTML

**Files:**
- Modify: `index.html:95-107`
- Modify: `styles/stock.css` (styles d'onglets — ajout en bas)

- [ ] **Step 1: Restructurer `#stockScreen` avec onglets**

Dans `index.html`, remplacer le contenu de `#stockWrap` (entre `<div id="stockWrap">` et son `</div>` fermant, avant `</section>`) par :

```html
    <div class="shophead2">
      <h2>📦 Approvisionnement</h2>
      <div id="stockMoneyPill" class="pill">💰 <span id="stockMoney">0</span></div>
    </div>
    <div id="approTabs" class="approtabs">
      <button id="tabBuy" class="approtab active" data-tab="buy">🛒 Acheter</button>
      <button id="tabFarm" class="approtab" data-tab="farm" style="display:none">🌱 Ferme</button>
    </div>
    <div id="buyPanel">
      <div id="stockForecast" class="forecast"></div>
      <div id="stockList"></div>
      <button id="buyReco" class="recoBtn">Acheter le conseillé</button>
      <p class="stocknote">L'invendu est conservé pour les prochains services. Si tu manques d'un ingrédient, la machine correspondante ne pourra plus produire.</p>
    </div>
    <div id="farmPanel" style="display:none"></div>
    <div class="shopfoot"><button class="bigbtn" id="stockStart">Commencer le service ▶</button></div>
```

- [ ] **Step 2: Styles d'onglets**

Ajouter en bas de `styles/stock.css` :

```css
.approtabs{display:flex;gap:8px;padding:0 14px 8px}
.approtab{flex:1;border:none;border-radius:12px 12px 0 0;padding:10px;font-weight:bold;font-size:15px;cursor:pointer;
  color:#7a4e12;background:linear-gradient(180deg,#f0dcb6,#e3c690);box-shadow:inset 0 -3px 6px rgba(0,0,0,.12)}
.approtab.active{background:linear-gradient(180deg,#fff,#ffe9b8);box-shadow:0 -2px 6px rgba(0,0,0,.12)}
```

- [ ] **Step 3: Vérifier le build**

Run: `npm run build`
Expected: build OK.

- [ ] **Step 4: Commit**

```bash
git add index.html styles/stock.css
git commit -m "feat(farm): onglets Acheter/Ferme + panneau dans l'écran d'appro"
```

### Task 3.2 : Feuille de style de la scène 2D

**Files:**
- Create: `styles/farm.css`
- Modify: `index.html:12` (lier la feuille)

Reprendre fidèlement la maquette validée `docs/superpowers/specs/2026-06-16-farming-potager-mockup.html` (palette `--wood/--crate/--soil`, ciel/soleil/barrière, bacs de terre, plants CSS, étagère de graines). Les variables `--wood*`, `--crate*` sont déjà dans `base.css` ; ajouter localement `--soil*`.

- [ ] **Step 1: Lier la feuille**

Dans `index.html`, après la ligne `<link rel="stylesheet" href="/styles/stock.css" />`, ajouter :
```html
  <link rel="stylesheet" href="/styles/farm.css" />
```

- [ ] **Step 2: Créer `styles/farm.css`**

Adapter la partie `<style>` de la maquette en préfixant tout par `#farmPanel` (pour ne styler que le panneau). Bloc complet :

```css
#farmPanel{--soil:#6b4a2e;--soil-d:#4e3420;--soil-l:#7e5836;padding:0 14px 8px}
#farmPanel .scene{position:relative;height:300px;border-radius:14px;overflow:hidden;
  background:linear-gradient(180deg,#bfe6f2 0%,#d9f0ea 42%,#cdeec0 60%,#bfe1a8 62%,#a9d489 100%);
  box-shadow:inset 0 2px 8px rgba(0,0,0,.15)}
#farmPanel .sun{position:absolute;top:16px;right:30px;width:48px;height:48px;border-radius:50%;
  background:radial-gradient(circle at 40% 40%,#fff3b0,#ffd23d 60%,#f9b417);box-shadow:0 0 30px 8px rgba(255,210,80,.5)}
#farmPanel .ground{position:absolute;left:0;right:0;bottom:0;height:150px;
  background:linear-gradient(180deg,#a9d489 0,#8cbf6c 14%,#7d5a39 15%,#6b4a2e 100%)}
#farmPanel .beds{position:absolute;left:0;right:0;bottom:18px;display:flex;justify-content:center;gap:14px;padding:0 16px;z-index:2;flex-wrap:wrap}
#farmPanel .bed{width:130px}
#farmPanel .plotbox{position:relative;height:96px;border-radius:12px;
  background:linear-gradient(180deg,var(--soil-l),var(--soil) 45%,var(--soil-d));border:4px solid var(--crate-d);
  box-shadow:inset 0 5px 10px rgba(0,0,0,.35),0 6px 12px rgba(0,0,0,.25);
  display:flex;align-items:flex-end;justify-content:center;overflow:hidden;cursor:pointer}
#farmPanel .plotbox::before{content:"";position:absolute;inset:0;border-radius:8px;pointer-events:none;
  background:repeating-linear-gradient(90deg,transparent 0 16px,rgba(0,0,0,.10) 16px 20px)}
#farmPanel .sign{margin-top:6px;text-align:center;font-weight:bold;font-size:12px;color:#5b3c18}
#farmPanel .act{position:absolute;bottom:6px;left:50%;transform:translateX(-50%);white-space:nowrap;z-index:5;
  border:none;border-radius:10px;padding:6px 12px;font-weight:bold;font-size:12px;color:#fff;cursor:pointer;
  box-shadow:0 3px 0 rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.4)}
#farmPanel .act.plant{background:linear-gradient(180deg,#9c6f43,#7c5430)}
#farmPanel .act.water{background:linear-gradient(180deg,#4ab2e8,#2e8fcf);box-shadow:0 3px 0 #2675ad}
#farmPanel .act.harvest{background:linear-gradient(180deg,#62d487,#33a456);box-shadow:0 3px 0 #2c8d49;animation:farmbob 1.1s ease-in-out infinite}
@keyframes farmbob{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(-3px)}}
#farmPanel .status{position:absolute;top:6px;left:50%;transform:translateX(-50%);font-size:10px;font-weight:bold;
  color:#fff;background:rgba(0,0,0,.32);padding:2px 8px;border-radius:999px;white-space:nowrap}
#farmPanel .status.ripe{background:#e8453c}
#farmPanel .plant{position:relative;margin-bottom:20px;filter:drop-shadow(0 3px 3px rgba(0,0,0,.3))}
#farmPanel .stem{position:absolute;left:50%;bottom:0;width:5px;transform:translateX(-50%);background:linear-gradient(180deg,#5aa54a,#3d7e35);border-radius:4px}
#farmPanel .leaf{position:absolute;width:18px;height:13px;background:linear-gradient(180deg,#6fc35a,#4d9b3f);border-radius:0 80% 0 80%}
#farmPanel .bush{width:56px;height:44px;border-radius:50% 50% 46% 46%;background:radial-gradient(circle at 38% 32%,#7fce63,#4f9f40 70%);box-shadow:inset 0 2px 0 rgba(255,255,255,.25)}
#farmPanel .berry{position:absolute;width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 36% 30%,#ff8a6a,#e8453c 65%);box-shadow:0 2px 3px rgba(0,0,0,.25)}
#farmPanel .ripe-glow{position:absolute;inset:-12px;border-radius:50%;z-index:-1;background:radial-gradient(circle,rgba(255,224,130,.85),transparent 65%);animation:farmpulse 1.6s ease-in-out infinite}
@keyframes farmpulse{0%,100%{opacity:.5;transform:scale(.9)}50%{opacity:1;transform:scale(1.08)}}
#farmPanel .shelf{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 4px 4px}
#farmPanel .shelf .label{font-weight:bold;color:#5b3c18;font-size:13px}
#farmPanel .seed{background:linear-gradient(180deg,#fff,#fff2d4);border:2px solid #e6c98b;border-radius:12px;padding:7px 11px;font-weight:bold;font-size:13px;color:#6b4a16;cursor:pointer;display:flex;align-items:center;gap:6px;box-shadow:0 3px 0 #d8b878}
#farmPanel .seed.cant{opacity:.5}
#farmPanel .seed .price{background:var(--yellow);color:#7a4e12;border-radius:999px;padding:1px 7px;font-size:12px}
#farmPanel .seed .count{background:#46c06b;color:#fff;border-radius:999px;padding:1px 7px;font-size:12px}
#farmPanel .waterall{margin-left:auto;background:linear-gradient(180deg,#4ab2e8,#2e8fcf);color:#fff;border:none;border-radius:12px;padding:9px 14px;font-weight:bold;font-size:13px;cursor:pointer;box-shadow:0 3px 0 #2675ad}
#farmPanel .plant-menu{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:6px;background:rgba(0,0,0,.35);z-index:8}
#farmPanel .plant-menu button{border:none;border-radius:10px;width:40px;height:40px;font-size:20px;cursor:pointer;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.3)}
```

- [ ] **Step 3: Vérifier le build**

Run: `npm run build`
Expected: build OK.

- [ ] **Step 4: Commit**

```bash
git add styles/farm.css index.html
git commit -m "feat(farm): feuille de style de la scène 2D potager"
```

### Task 3.3 : Rendu de la scène (`buildFarmScreen`/`renderFarm`)

**Files:**
- Modify: `src/game/farm.ts`
- Test: `test/farm.test.ts` (test jsdom de rendu)

Le rendu lit `G.farm.plots` et produit la scène. **Toutes les actions passent par délégation d'événements câblée dans `main.ts`** (Task 3.4) ; ici on ne fait que générer le HTML avec des `data-*`.

États d'une parcelle dans le HTML :
- vide → bouton `.act.plant` (`data-plot=i data-act=plant`)
- planté non mûr → plant CSS + bouton `.act.water` (`data-act=water`) sauf si déjà `watered` (alors statut « arrosé ✓ »)
- mûr → plant + tomates + `.status.ripe` + bouton `.act.harvest` (`data-act=harvest`)

- [ ] **Step 1: Écrire le test (jsdom)**

Dans `test/farm.test.ts`, ajouter en TÊTE du fichier la directive d'environnement et un util d'injection (le DOM n'est requis que pour ces tests-ci ; les autres tests du fichier n'utilisent pas `document`, ce qui reste compatible) :

```ts
// @vitest-environment jsdom
```

Puis ajouter ce describe :

```ts
import { buildFarmScreen } from "../src/game/farm";

describe("rendu du potager", () => {
  beforeEach(() => { document.body.innerHTML = '<div id="farmPanel"></div>'; resetGameState(); });
  it("affiche un bouton planter par parcelle vide", () => {
    G.level = 4; buildFarmScreen();
    const plant = document.querySelectorAll('#farmPanel .act.plant');
    expect(plant.length).toBe(3);                       // 3 parcelles de base
  });
  it("affiche un bouton récolter sur une parcelle mûre", () => {
    G.level = 4; G.farm.seeds.tomato = 1;
    // plantPlot/advanceFarm sont déjà importés en tête du fichier (Tasks 2.4/2.5)
    plantPlot(0, "tomato"); advanceFarm(); advanceFarm();
    buildFarmScreen();
    expect(document.querySelectorAll('#farmPanel .act.harvest').length).toBe(1);
  });
});
```

- [ ] **Step 2: Lancer — échoue**

Run: `npm test -- test/farm.test.ts`
Expected: FAIL (`buildFarmScreen` absent).

- [ ] **Step 3: Implémenter le rendu dans `src/game/farm.ts`**

Ajouter en tête l'import du helper DOM (les configs `SEEDS`/`FARM_GROWTH_NEED` sont déjà importées dans `farm.ts`) :
```ts
import { $ } from "../core/util";
```

Puis :

```ts
const plantArt=(crop:string,ripe:boolean)=>{
  if(!ripe) return `<div class="plant"><div class="stem" style="height:22px"></div>`+
    `<div class="leaf" style="left:0;bottom:12px;transform:rotate(-20deg)"></div>`+
    `<div class="leaf" style="right:0;bottom:12px;transform:scaleX(-1) rotate(-20deg)"></div></div>`;
  // mûr : buisson + 3 fruits (couleur indicative)
  return `<div class="plant"><div class="ripe-glow"></div><div class="stem" style="height:26px"></div>`+
    `<div class="bush"></div>`+
    `<div class="berry" style="left:6px;bottom:6px"></div><div class="berry" style="right:6px;bottom:12px"></div>`+
    `<div class="berry" style="left:50%;bottom:0;transform:translateX(-50%)"></div></div>`;
};

export function buildFarmScreen(){
  ensurePlots(); grantStarterSeeds();
  const panel=$('#farmPanel'); if(!panel) return;
  const beds=G.farm.plots.map((p:Plot,i:number)=>{
    let inner='', sign='Parcelle vide', menu='';
    if(!p.crop){
      inner=`<button class="act plant" data-plot="${i}" data-act="plant">+ planter</button>`;
      // menu de choix de graine (caché par défaut, ouvert au clic — géré en main.ts)
      menu=`<div class="plant-menu" data-plot="${i}" style="display:none">`+
        unlockedSeeds().map((s:any)=>`<button data-plot="${i}" data-seed="${s.k}" ${G.farm.seeds[s.k]>0?'':'disabled'}>${s.ico}</button>`).join('')+`</div>`;
    } else {
      const cfg=SEEDS.find(s=>s.k===p.crop)!; sign=`${cfg.ico} ${cfg.name}`;
      const ripe=isRipe(p);
      inner=plantArt(p.crop,ripe);
      if(ripe){ inner=`<span class="status ripe">MÛR</span>`+inner+`<button class="act harvest" data-plot="${i}" data-act="harvest">🧺 récolter</button>`; }
      else if(p.watered){ inner=`<span class="status">arrosé ✓ · prêt bientôt</span>`+inner; }
      else { inner=`<span class="status">jeune pousse</span>`+inner+`<button class="act water" data-plot="${i}" data-act="water">💧 arroser</button>`; }
    }
    return `<div class="bed"><div class="plotbox">${inner}${menu}</div><div class="sign">${sign}</div></div>`;
  }).join('');
  const shelf=`<div class="shelf"><span class="label">Graines :</span>`+
    unlockedSeeds().map((s:any)=>`<button class="seed${G.money<s.seed?' cant':''}" data-buyseed="${s.k}">${s.ico} <span class="price">${s.seed}💰</span> <span class="count">×${G.farm.seeds[s.k]}</span></button>`).join('')+
    `<button class="waterall" data-waterall="1">💧 Tout arroser</button></div>`+
    `<div class="shelf"><span class="label">Dépannage (frais cher) :</span>`+
    unlockedSeeds().map((s:any)=>`<button class="seed${G.money<s.buy?' cant':''}" data-buyfresh="${s.k}">${s.ico} ${s.buy}💰 <span class="count">stock ×${G.stock[s.k]||0}</span></button>`).join('')+`</div>`;
  panel.innerHTML=`<div class="scene"><div class="sun"></div><div class="ground"></div><div class="beds">${beds}</div></div>${shelf}`;
}

export const renderFarm=buildFarmScreen;   // alias : re-render complet après chaque action
```

> NOTE: `plantArt` dessine des fruits rouges (tomate) pour tous les légumes — acceptable en v1 (forme reconnaissable + nom sous la parcelle). Une variante salade/oignon est hors périmètre (cf. spec §9).

- [ ] **Step 4: Lancer — passe**

Run: `npm test -- test/farm.test.ts`
Expected: PASS.

- [ ] **Step 5: Vérifier la suite complète + build**

Run: `npm test && npm run build`
Expected: PASS + build OK.

- [ ] **Step 6: Commit**

```bash
git add src/game/farm.ts test/farm.test.ts
git commit -m "feat(farm): rendu de la scène 2D du potager"
```

### Task 3.4 : Câblage des onglets et des actions (main.ts + screens.ts)

**Files:**
- Modify: `src/ui/screens.ts:87` (`goToService` — révéler l'onglet ferme)
- Modify: `src/main.ts`

- [ ] **Step 1: Révéler l'onglet ferme et rendre le panneau quand l'appro s'ouvre**

Dans `src/ui/screens.ts`, dans `goToService`, modifier le bloc `stockOn()` :

```ts
export function goToService(){ if(stockOn()){ buildStockScreen(); buildFarmScreen();
  const ft=$('#tabFarm'); if(ft) ft.style.display=''; show('#stockScreen'); } else startService(); }
```

Ajouter l'import en tête : `import { buildFarmScreen } from "../game/farm";` (compléter la ligne existante si déjà ajoutée en Task 2.7 — importer `advanceFarm, buildFarmScreen`).

- [ ] **Step 2: Câbler les onglets + actions dans `main.ts`**

Dans `src/main.ts`, ajouter à l'import depuis farm et le câblage. D'abord l'import :
```ts
import { buildFarmScreen, renderFarm, buySeed, buyFresh, plantPlot, waterPlot, waterAll, harvestPlot } from "./game/farm";
```

Puis après les autres `addEventListener` (avant le bloc `BRDEBUG`) :

```ts
// --- onglets appro ---
function showApproTab(tab:string){
  $('#buyPanel').style.display = tab==='buy'?'':'none';
  $('#farmPanel').style.display = tab==='farm'?'':'none';
  $('#tabBuy').classList.toggle('active',tab==='buy');
  $('#tabFarm').classList.toggle('active',tab==='farm');
  if(tab==='farm') renderFarm();
}
$('#tabBuy').addEventListener('click',()=>showApproTab('buy'));
$('#tabFarm').addEventListener('click',()=>showApproTab('farm'));

// --- actions ferme (délégation sur #farmPanel) ---
$('#farmPanel').addEventListener('click',(e:any)=>{
  const t=e.target.closest('[data-act],[data-seed],[data-buyseed],[data-buyfresh],[data-waterall]'); if(!t) return;
  if(t.dataset.waterall){ waterAll(); renderFarm(); return; }
  if(t.dataset.buyseed){ if(buySeed(t.dataset.buyseed)){ updateMoney(); renderFarm(); } return; }
  if(t.dataset.buyfresh){ if(buyFresh(t.dataset.buyfresh)){ updateMoney(); renderFarm(); } return; }
  if(t.dataset.seed!==undefined){ if(plantPlot(+t.dataset.plot,t.dataset.seed)) renderFarm(); return; }
  const i=+t.dataset.plot;
  if(t.dataset.act==='plant'){ // ouvre le menu de choix de graine de cette parcelle
    const menu=t.parentElement.querySelector('.plant-menu'); if(menu) menu.style.display='flex'; return; }
  if(t.dataset.act==='water'){ waterPlot(i); renderFarm(); return; }
  if(t.dataset.act==='harvest'){ harvestPlot(i); renderFarm(); return; }
});
```

> NOTE: `updateMoney` est déjà importé dans `main.ts`. `#stockMoney` (la pastille de l'écran appro) est rafraîchie par `buildStockScreen` ; après un achat ferme, mettre aussi à jour cette pastille : ajouter `$('#stockMoney').textContent=fmt(G.money);` — mais `fmt` n'est pas importé dans main.ts. Utiliser plutôt `renderFarm()` (qui réaffiche les prix grisés) + `updateMoney()` (HUD global), et rafraîchir la pastille appro en appelant `buildStockScreen()` après un achat. Remplacer les deux lignes d'achat par : `if(buySeed(...)){ buildStockScreen(); renderFarm(); }` et idem pour `buyFresh`. (Importer `buildStockScreen` est déjà fait dans main.ts.)

- [ ] **Step 3: Appliquer la note ci-dessus**

Dans le bloc câblé au Step 2, remplacer :
```ts
  if(t.dataset.buyseed){ if(buySeed(t.dataset.buyseed)){ updateMoney(); renderFarm(); } return; }
  if(t.dataset.buyfresh){ if(buyFresh(t.dataset.buyfresh)){ updateMoney(); renderFarm(); } return; }
```
par :
```ts
  if(t.dataset.buyseed){ if(buySeed(t.dataset.buyseed)){ updateMoney(); buildStockScreen(); renderFarm(); } return; }
  if(t.dataset.buyfresh){ if(buyFresh(t.dataset.buyfresh)){ updateMoney(); buildStockScreen(); renderFarm(); } return; }
```
Et ajouter `buildStockScreen` à l'import depuis `./game/stock` en tête de `main.ts` (la ligne importe déjà `forecast, buildStockScreen, buyStock, buyReco, stockOn` — `buildStockScreen` y est déjà : ne rien changer si présent).

- [ ] **Step 4: Vérifier build + suite**

Run: `npm run build && npm test`
Expected: build OK + PASS.

- [ ] **Step 5: Vérification manuelle**

Run: `npm run dev`, ouvrir le jeu, finir le service 1 → au service 2 l'onglet `🌱 Ferme` apparaît. Vérifier : planter (menu de graine), arroser, lancer un service, revenir → la pousse a avancé ; récolter quand mûr ; le badge de stock du légume monte ; en service, des clients demandent ce légume.

- [ ] **Step 6: Commit**

```bash
git add src/ui/screens.ts src/main.ts
git commit -m "feat(farm): câblage onglets appro + actions du potager (planter/arroser/récolter/acheter)"
```

### Task 3.5 : Hooks `BRDEBUG` pour les tests automatisés

**Files:**
- Modify: `src/main.ts:34-52`

- [ ] **Step 1: Exposer les fonctions ferme**

Dans le littéral `BRDEBUG`, ajouter ces entrées (après `forecast, buildStockScreen, buyStock, buyReco, goToService, stockOn,`) :

```ts
  buildFarmScreen, renderFarm, buySeed, buyFresh, plantPlot, waterPlot, waterAll, harvestPlot,
```

- [ ] **Step 2: Vérifier build + smoke**

Run: `npm run build && npm test -- test/smoke.test.ts`
Expected: build OK + PASS.

- [ ] **Step 3: Commit**

```bash
git add src/main.ts
git commit -m "test(farm): hooks BRDEBUG pour les fonctions du potager"
```

---

## PHASE 4 — Améliorations de ferme dans la boutique

> But : 5 entrées `UPGRADES` qui pilotent `G.up.farmPlots/drip/fertilizer/autoharvest/seedQuality` (déjà lus par la logique de Phase 2).

### Task 4.1 : Entrées d'amélioration

**Files:**
- Modify: `src/config/data.ts` (fin du tableau `UPGRADES`)
- Test: `test/farm.test.ts`

- [ ] **Step 1: Écrire le test qui échoue**

Ajouter dans `test/farm.test.ts` :

```ts
import { UPGRADES } from "../src/config/data";

describe("améliorations de ferme", () => {
  it("les 5 upgrades ferme existent et sont achetables", () => {
    const ids = ["farmPlots","drip","fertilizer","autoharvest","seedQuality"];
    ids.forEach(id => {
      const u = UPGRADES.find((x:any)=>x.id===id);
      expect(u, `upgrade ${id} manquante`).toBeTruthy();
      expect(typeof u!.cost()).toBe("number");
    });
  });
  it("acheter farmPlots augmente plotCount", () => {
    resetGameState();
    const u = UPGRADES.find((x:any)=>x.id==="farmPlots")!;
    u.buy(); expect(G.up.farmPlots).toBe(1); expect(plotCount()).toBe(4);
  });
});
```

- [ ] **Step 2: Lancer — échoue**

Run: `npm test -- test/farm.test.ts`
Expected: FAIL (upgrades absentes).

- [ ] **Step 3: Implémenter**

Dans `src/config/data.ts`, ajouter avant la fermeture `];` du tableau `UPGRADES` :

```ts
  ,{id:'farmPlots',ico:'🌱',name:'Parcelle de potager',req:2,desc:()=>`Cultiver ${3+G.up.farmPlots+1} légumes en parallèle`,
    cost:()=>Math.round(100*Math.pow(1.8,G.up.farmPlots)),max:3,lvl:()=>(3+G.up.farmPlots)+' parcelles',buy:()=>G.up.farmPlots++}
  ,{id:'fertilizer',ico:'🌿',name:'Engrais',req:3,desc:()=>`Les plants poussent plus vite (+1 pousse/service)`,
    cost:()=>180,max:1,lvl:()=>G.up.fertilizer?'✓':'—',buy:()=>G.up.fertilizer=1}
  ,{id:'seedQuality',ico:'🌰',name:'Graines sélectionnées',req:4,desc:()=>`+1 légume par récolte (actuel +${G.up.seedQuality})`,
    cost:()=>Math.round(120*Math.pow(1.7,G.up.seedQuality)),max:3,lvl:()=>'+'+G.up.seedQuality,buy:()=>G.up.seedQuality++}
  ,{id:'drip',ico:'💧',name:'Goutte-à-goutte',req:5,desc:()=>`Arrose toutes les parcelles automatiquement`,
    cost:()=>320,max:1,lvl:()=>G.up.drip?'✓':'—',buy:()=>G.up.drip=1}
  ,{id:'autoharvest',ico:'🧺',name:'Récolte auto',req:6,desc:()=>`Les parcelles mûres se récoltent toutes seules`,
    cost:()=>360,max:1,lvl:()=>G.up.autoharvest?'✓':'—',buy:()=>G.up.autoharvest=1}
```

- [ ] **Step 4: Lancer — passe**

Run: `npm test -- test/farm.test.ts`
Expected: PASS.

- [ ] **Step 5: Vérifier la suite + build + smoke**

Run: `npm test && npm run build`
Expected: PASS + build OK. (Le test `smoke.test.ts` vérifie que `UPGRADES` reste itérable dans la boutique.)

- [ ] **Step 6: Vérification manuelle de la boutique**

Run: `npm run dev` — atteindre les niveaux de réputation requis (ou via console `BRDEBUG.setXp(99999); BRDEBUG.buildShop()`), vérifier l'apparition et l'achat des 5 améliorations, puis leur effet en jeu (plus de parcelles, arrosage auto, etc.).

- [ ] **Step 7: Commit**

```bash
git add src/config/data.ts test/farm.test.ts
git commit -m "feat(farm): 5 améliorations de ferme dans la boutique"
```

---

## PHASE 5 — Équilibrage & finitions

### Task 5.1 : Test d'économie « cultiver < acheter »

**Files:**
- Modify: `test/farm.test.ts`

- [ ] **Step 1: Écrire le test (verrou d'équilibrage)**

Ajouter dans `test/farm.test.ts` :

```ts
import { FARM_SEED_RETURN } from "../src/config/defaults";

describe("équilibrage : cultiver est moins cher qu'acheter", () => {
  it("coût réel par tomate cultivée < prix d'achat de secours", () => {
    const cfg = SEEDCFG.find(s=>s.k==="tomato")!;
    const yieldPerHarvest = FARM_BASE_YIELD;                       // sans bonus
    // graines rachetées par récolte ≈ 1 - 0.6 = 0.4 ; coût = 0.4 * prix graine
    const costPerHarvest = (1 - FARM_SEED_RETURN) * cfg.seed;
    const costPerVeg = costPerHarvest / yieldPerHarvest;
    expect(costPerVeg).toBeLessThan(cfg.buy);                      // bien moins cher qu'à l'achat
    expect(costPerVeg).toBeLessThan(cfg.buy / 3);                  // au moins 3× moins cher
  });
});
```

- [ ] **Step 2: Lancer — passe (ou ajuster les chiffres)**

Run: `npm test -- test/farm.test.ts`
Expected: PASS avec les valeurs de la spec (tomate : 0.4×4/3 ≈ 0.53 < 3/3 = 1). Si vous changez les prix en playtest, ce test garde l'invariant.

- [ ] **Step 3: Commit**

```bash
git add test/farm.test.ts
git commit -m "test(farm): verrou d'équilibrage cultiver < acheter"
```

### Task 5.2 : Passe finale — suite complète, build, revue manuelle

- [ ] **Step 1: Suite complète + build**

Run: `npm test && npm run build`
Expected: tous les tests PASS, build OK.

- [ ] **Step 2: Parcours complet en jeu**

Run: `npm run dev`. Vérifier le cycle complet sur plusieurs services :
- Service 1 (niv 1) : pas d'onglet ferme (normal, stock off).
- Niv 2 : onglet `🌱 Ferme`, 2 graines de salade offertes, planter/arroser, lancer, revenir → pousse +1, récolter.
- En service : avec de la salade en stock, des clients demandent des burgers salade (valeur +3) ; stock à 0 → plus aucune demande de salade.
- Acheter une amélioration ferme → effet visible.
- Recharger la page → la ferme et les stocks sont restaurés (save/load).

- [ ] **Step 3: Demander une revue de code**

REQUIRED SUB-SKILL: utiliser `superpowers:requesting-code-review` pour valider l'ensemble avant intégration.

- [ ] **Step 4: Commit final éventuel (ajustements de revue)**

```bash
git add -A
git commit -m "polish(farm): ajustements post-revue"
```

---

## Récapitulatif de couverture (spec → tâches)

- Spec §2/§3 (économie parallèle, demande pilotée par le stock, fromage gratuit) → Tasks 1.1–1.5
- Spec §4 (graines offertes, 60% rendues) → Tasks 2.3 (offre) & 2.5 (60%)
- Spec §5 (croissance & arrosage, rien ne meurt) → Tasks 2.4–2.5, 2.7
- Spec §6 (5 améliorations) → Task 4.1 (+ effets lus en 2.1/2.5)
- Spec §7 (équilibrage) → config 2.2/4.1 + verrou 5.1
- Spec §8 (intégration technique : état, module, css, écran appro, makeOrder, livraison, upgrades, save) → réparti Phases 1–4
- Spec §9 (hors périmètre) → respecté (pas de patates/blé/temps réel/écran dédié)
- Spec §10 (livraison par paliers) → Phases 1→5
