# Mode Ferme / Potager — Design

> Date : 2026-06-16 · Statut : validé, prêt pour plan d'implémentation
> Jeu : Burger Rush (TS + Vite, scène 2D « diner bois chaud »)

## 1. Concept

Entre deux services, le joueur cultive un **potager** : il achète/plante des graines
(tomate, salade, oignon), arrose, et après 1 à 2 services récolte des **légumes frais**.
C'est une source d'ingrédients **bien moins chère que l'achat** au comptoir d'appro, qui
**débloque des commandes plus rémunératrices** (burgers garnis).

Inspiration : les bassins d'élevage de Dave the Diver — un système annexe optionnel et
gratifiant, jamais une corvée obligatoire.

## 2. Décisions de design (verrouillées)

| Sujet | Décision |
|---|---|
| Rôle économique | **Économie parallèle** : on peut toujours tout acheter ; cultiver est plus lent mais ~5-6× moins cher. Jamais bloquant. |
| Périmètre v1 | **Légumes seuls** : tomate, salade, oignon. (Patates/frites et blé→pain = plus tard.) |
| Modèle de temps | **Rythmé par les services** : 1 service joué = 1 « jour » de pousse. Pas de temps réel. |
| Demande pilotée par le stock | **Un client ne demande une garniture que si elle est en stock.** Pas de stock = pas de demande = aucune perte. |
| Fromage | **Reste gratuit et toujours disponible** (garniture « de base », pas du frais). |
| Punition | **Aucune.** Rien ne meurt, rien ne se gâte. Négliger la ferme = simplement moins de gains. |

## 3. La règle d'or : demande pilotée par le stock

Les 3 légumes deviennent des **ressources consommées** (comme pains/frites), avec un stock
dans `G.stock`. Conséquences :

- Stock du légume à 0 → `makeOrder` ne tire jamais ce légume → aucune commande ne le réclame.
- Stock > 0 → certaines commandes l'incluent (selon la proba existante par niveau), le burger
  **vaut sa valeur de garniture en plus**, et la livraison **consomme 1 unité** du stock.
- Le fromage échappe à cette règle (toujours dispo, gratuit, non stocké).

→ La ferme n'est jamais une contrainte : c'est un **levier de gain** (plus de frais =
commandes plus chères débloquées).

## 4. La boucle de la graine

- **Graines offertes au départ** : à l'ouverture du potager, le joueur reçoit gratuitement
  **2 graines de chaque légume débloqué** pour démarrer sans payer.
- **Planter** consomme 1 graine et occupe une parcelle.
- **Récolter** donne `N` légumes **et rend 60% de graine** (en moyenne 0,6 graine récupérée
  par récolte) → la ferme s'auto-alimente presque ; on rachète des graines rarement.
- Les **40% perdus** sont un petit puits d'argent : la ferme n'est jamais 100% gratuite.

## 5. Croissance & arrosage

- Une plante a besoin de **2 points de pousse** pour mûrir.
- Chaque service joué ajoute **+1 point** à toutes les plantes en cours.
- **Arroser** une plante avant de lancer le service ajoute **+1 point bonus** ce tour-ci.
  - Arrosée à chaque fois → **mûre en 1 service**.
  - Jamais arrosée → **mûre en 2 services**.
- Arroser est **gratuit** (un geste), et donne **+1 légume de rendement** à la récolte.
- **Rien ne meurt jamais**, quel que soit l'oubli d'arrosage.

États d'une parcelle : `vide → jeune pousse → (arrosée) → mûre (à récolter)`.

## 6. Améliorations de ferme (boutique)

Mêmes conventions que les upgrades existants (déblocage par niveau de réputation `req`,
coût croissant `cost()`, plafond `max`, groupe visuel) :

| Amélioration | Effet | Type |
|---|---|---|
| 🌱 Parcelle de potager | +1 emplacement (**début 3 → max 6**) | niveaux, coût ↑ |
| 💧 Goutte-à-goutte | toutes les parcelles s'arrosent seules à chaque service | one-shot |
| 🌿 Engrais | réduit les points de pousse nécessaires (mûr plus vite) | niveaux |
| 🧺 Récolte auto | les parcelles mûres se récoltent seules au début du service | one-shot |
| 🌰 Graines sélectionnées | +1 légume de rendement par récolte | niveaux |

Au maximum, la ferme tourne quasi seule : on lance le service, le frais arrive sans
micro-gestion — même courbe « je galère → j'automatise » que le reste du jeu.

## 7. Équilibrage (valeurs de départ, à affiner en playtest)

Objectif : **cultiver ≈ 5-6× moins cher** que l'achat de secours.

- **Valeur de garniture sur le burger** (existant, inchangé) : 🧀 +3 · 🥬 +3 · 🧅 +4 · 🍅 +5
- **Achat de secours (cher, dépannage)** par unité : 🥬 2💰 · 🧅 2💰 · 🍅 3💰
- **Graine** : 🥬 3💰 · 🧅 3💰 · 🍅 4💰
- **Récolte** : ~3 légumes/plant (+1 si arrosé, +1 par niveau de « Graines sélectionnées »)
  **+ 60% de graine rendue**
- Coût réel d'une tomate cultivée ≈ **0,5💰** vs **3💰** à l'achat → cultiver vaut clairement
  le coup ; le « prix » réel de la ferme = les parcelles, l'attente et l'attention.

Les déblocages de graines suivent les niveaux de garniture existants
(`TOPPINGS[].at` : salade niv 2, oignon niv 3, tomate niv 4). L'onglet Ferme apparaît dès que
le système de stock est actif (niveau 2).

## 8. Intégration technique

- **État (`src/core/state.ts`, `src/config/defaults.ts`)**
  - `G.stock` gagne `tomato`, `salad`, `onion`.
  - Nouveau `G.farm = { plots: Plot[], seeds: { tomato, salad, onion } }`
    où `Plot = { crop: string|null, growth: number, watered: boolean }`.
  - Nouveaux champs `G.up` pour les upgrades ferme (ex. `plots`, `drip`, `fertilizer`,
    `autoharvest`, `seedQuality`).
  - `resetGameState` réinitialise ferme + nouveaux stocks. Octroi des graines de départ.
- **Nouveau module `src/game/farm.ts`** (sur le modèle de `stock.ts`) : rendu de la scène,
  planter / arroser / récolter, avance de la pousse, achat de graines, octroi initial.
- **Nouveau `styles/farm.css`** : la scène 2D potager (ciel, parcelles-bacs, plants en CSS,
  étagère à graines) — palette `--wood/--crate/--soil`, boutons bombés, dans le style du jeu.
  Maquette de référence : `docs/superpowers/specs/2026-06-16-farming-potager-mockup.html`.
- **Écran d'appro (`stock.ts` / `screens.ts`)** : onglets `🛒 Acheter` | `🌱 Ferme`.
- **Avance de pousse** : déclenchée au lancement d'un service (`startService`), avec
  goutte-à-goutte / récolte auto appliqués selon les upgrades.
- **`makeOrder` (`economy.ts`)** : une garniture n'est tirée que si `G.stock[topping] > 0`
  (le fromage reste exempté).
- **Livraison** : consomme du stock les garnitures du burger livré.
- **`orderValue`** : déjà compatible (somme des valeurs de garnitures), inchangé.
- **`UPGRADES` (`config/data.ts`)** : ajout des lignes ferme (groupe à part).
- **Sauvegarde (`core/save.ts`)** : `G.farm` et nouveaux stocks persistés.
- **Tests (`test/`)** : pousse/récolte (60% graines, +1 arrosé), gating de `makeOrder` par le
  stock, consommation à la livraison, octroi des graines de départ, économie (coût cultivé <
  coût acheté).

## 9. Hors périmètre (plus tard)

- Patates → frites ; blé → farine → pain (scope C, chaîne de transformation).
- Temps réel / idle, météo, saisons.
- Écran ferme plein écran dédié (on reste sur l'onglet dans l'appro).

## 10. Plan de livraison par paliers

1. **Socle** : légumes en stock + gating `makeOrder` + consommation à la livraison
   (achetables au comptoir, sans ferme). Le jeu reste jouable.
2. **Ferme** : onglet potager, parcelles, planter/arroser/récolter, pousse par service,
   graines de départ, 60% rendues.
3. **Visuel** : `farm.css`, scène 2D complète.
4. **Améliorations** : les 5 upgrades de ferme dans la boutique.
5. **Équilibrage** : passe de tuning en playtest.
