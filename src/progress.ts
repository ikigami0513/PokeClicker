// Rules that change the save: end of a fight, evolutions, shiny lab, purchases, lures,
// trainer cards and souvenirs. Nothing here touches the DOM or the storage.
import { EVOLUTION_COST, MAX_BALLS_PER_PURCHASE, SHINY_COPIES, TEAM_SIZE } from "./balance.ts";
import type { RegionId, Zone } from "./biomes.ts";
import {
  canConvertToShiny,
  getBallPrice,
  getCardPackPrice,
  getCardPackState,
  getClickUpgradeCost,
  getLurePrice,
  getPackCards,
  getReward,
  getShinyPrice,
  getSouvenirPrice,
  getSouvenirState,
  hasEvolutionCopies,
  hasLegendary,
  isCaught,
  isZoneOpen,
  matchesChallenge,
  rollCapture,
} from "./game.ts";
import type { Random } from "./game.ts";
import type {
  Ball,
  BallStock,
  Challenge,
  PaidBall,
  Pokemon,
  SaveData,
  Souvenir,
  Trainer,
  WildPokemon,
} from "./types.ts";

export interface CombatResult {
  captured: boolean;
  reward: number;
}

export type ShopItem = "clickUpgrade" | PaidBall;
/** Quantity chosen in the shop */
export type Quantity = 1 | 10 | "max";

/** Falls back to the free Poké Ball when the selected ball is out of stock. */
export function getUsableBall(balls: BallStock, selected: Ball): Ball {
  return selected === "pokeBall" || balls[selected] > 0 ? selected : "pokeBall";
}

/**
 * Ball for the next fight. A Master Ball is chosen for one fight only: the ball chosen before it
 * comes back, even if the Master Ball was not used.
 */
export function getNextBall(balls: BallStock, selected: Ball, previous: Ball): Ball {
  return getUsableBall(balls, selected === "masterBall" ? previous : selected);
}

/**
 * A new species takes a free place in the team, even during a run, unless the challenge of the
 * run refuses it.
 */
function addCopy(
  save: SaveData,
  pokemon: Pokemon,
  shiny: boolean,
  challenge: Challenge | null,
): void {
  const { id } = pokemon;
  const joins = !isCaught(save.collection, id) && matchesChallenge(pokemon, challenge);
  if (joins && save.team.length < TEAM_SIZE) save.team.push(id);
  const count = save.collection[id] ?? { normal: 0, shiny: 0 };
  count[shiny ? "shiny" : "normal"]++;
  save.collection[id] = count;
}

/** Gives the reward, uses the ball and tries the capture. Call it once per knockout. */
export function finishCombat(
  save: SaveData,
  wild: WildPokemon,
  selectedBall: Ball,
  random: Random = Math.random,
  challenge: Challenge | null = null,
): CombatResult {
  const reward = getReward(wild, challenge);
  save.money += reward;

  const ball = getUsableBall(save.balls, selectedBall);
  if (ball !== "pokeBall") save.balls[ball]--;

  const captured = rollCapture(wild.pokemon, ball, random);
  if (captured) addCopy(save, wild.pokemon, wild.shiny, challenge);
  return { captured, reward };
}

/**
 * Spends normal copies of the base form for one normal copy of the evolved form, caught like
 * any other Pokémon. Returns false, and changes nothing, if the base form has too few copies or
 * if the zone of the evolved form is not open. The challenge is the one of the run in progress.
 */
export function evolve(
  save: SaveData,
  pokedex: readonly Pokemon[],
  target: Pokemon,
  challenge: Challenge | null = null,
): boolean {
  const baseId = target.evolvesFrom;
  const base = baseId === undefined ? undefined : save.collection[baseId];
  if (baseId === undefined || base === undefined) return false;
  if (!hasEvolutionCopies(save.collection, target)) return false;
  if (!isZoneOpen(pokedex, save.collection, target)) return false;
  save.collection[baseId] = { ...base, normal: base.normal - EVOLUTION_COST };
  addCopy(save, target, false, challenge);
  return true;
}

/**
 * Spends normal copies and money for one shiny copy of the same species. The team power stays the
 * same. No normal copy has to stay: the shiny one keeps the species caught. Returns false, and
 * changes nothing, without enough copies or money.
 */
export function convertToShiny(save: SaveData, pokemon: Pokemon): boolean {
  const count = save.collection[pokemon.id];
  if (count === undefined || !canConvertToShiny(save, pokemon)) return false;
  save.money -= getShinyPrice(pokemon);
  save.collection[pokemon.id] = { normal: count.normal - SHINY_COPIES, shiny: count.shiny + 1 };
  return true;
}

/**
 * Total price of the given number of items: the sum of the prices one by one. The price of the
 * balls depends on the given zone: the furthest open one.
 */
export function getPrice(save: SaveData, item: ShopItem, zone: Zone, count = 1): number {
  if (item !== "clickUpgrade") return getBallPrice(item, zone) * count;
  let price = 0;
  for (let i = 0; i < count; i++) {
    price += getClickUpgradeCost({ clickLevel: save.upgrades.clickLevel + i });
  }
  return price;
}

/**
 * Number of items for the chosen quantity. "max" is what the money can buy, with a limit for the
 * balls, and at least 1, so that there is always a price to show. The Master Balls are bought one
 * by one, whatever the quantity, so that a mistake does not cost everything.
 */
export function getPurchaseCount(
  save: SaveData,
  item: ShopItem,
  zone: Zone,
  quantity: Quantity,
): number {
  if (item === "masterBall") return 1;
  if (quantity !== "max") return quantity;
  const limit = item === "clickUpgrade" ? Infinity : MAX_BALLS_PER_PURCHASE;
  let count = 1;
  while (count < limit && getPrice(save, item, zone, count + 1) <= save.money) count++;
  return count;
}

/** Buys all the items or none: returns false, and changes nothing, without enough money. */
export function buy(save: SaveData, item: ShopItem, zone: Zone, count = 1): boolean {
  const price = getPrice(save, item, zone, count);
  if (save.money < price) return false;
  save.money -= price;
  if (item === "clickUpgrade") save.upgrades.clickLevel += count;
  else save.balls[item] += count;
  return true;
}

/**
 * Pays for the lure of one run, which is not saved. Returns false, and changes nothing, without
 * enough money or in a zone without a legendary Pokémon.
 */
export function buyLure(save: SaveData, pokedex: readonly Pokemon[], zone: Zone): boolean {
  const price = getLurePrice(zone);
  if (!hasLegendary(pokedex, zone) || save.money < price) return false;
  save.money -= price;
  return true;
}

/**
 * Buys a pack of the region and adds its card, with the same chance for each one that is not
 * shiny yet. Returns null, and changes nothing, if no pack is on sale or without enough money.
 */
export function buyCardPack(
  save: SaveData,
  pokedex: readonly Pokemon[],
  trainers: readonly Trainer[],
  region: RegionId,
  random: Random = Math.random,
): Trainer | null {
  if (getCardPackState(save, pokedex, trainers, region) !== "available") return null;
  const candidates = getPackCards(trainers, save.cards, region);
  const trainer = candidates[Math.floor(random() * candidates.length)];
  save.money -= getCardPackPrice(region);
  save.cards[trainer.id] = (save.cards[trainer.id] ?? 0) + 1;
  return trainer;
}

/**
 * Returns false, and changes nothing, if the souvenir is already owned, if its zone is not open or
 * without enough money.
 */
export function buySouvenir(
  save: SaveData,
  pokedex: readonly Pokemon[],
  souvenir: Souvenir,
): boolean {
  if (getSouvenirState(save, pokedex, souvenir) !== "available") return false;
  save.money -= getSouvenirPrice(souvenir);
  save.souvenirs.push(souvenir.id);
  return true;
}

/**
 * The starter is caught like any other Pokémon: it counts in the Pokédex and to open its zone.
 * Only for a collection without any capture.
 */
export function chooseStarter(save: SaveData, id: number): void {
  save.collection[id] = { normal: 1, shiny: 0 };
  save.team = [id];
}
