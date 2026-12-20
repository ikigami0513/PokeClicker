// Rules that change the save: end of a fight and purchases. Nothing here touches the DOM
// or the storage.
import { EVOLUTION_COST, TEAM_SIZE } from "./balance.ts";
import type { Zone } from "./biomes.ts";
import {
  getBallPrice,
  getClickUpgradeCost,
  getReward,
  hasEvolutionCopies,
  isCaught,
  isZoneOpen,
  rollCapture,
} from "./game.ts";
import type { Random } from "./game.ts";
import type { Ball, BallStock, PaidBall, Pokemon, SaveData, WildPokemon } from "./types.ts";

export interface CombatResult {
  captured: boolean;
  reward: number;
}

export type ShopItem = "clickUpgrade" | PaidBall;

/** Falls back to the free Poké Ball when the selected ball is out of stock. */
export function getUsableBall(balls: BallStock, selected: Ball): Ball {
  return selected === "pokeBall" || balls[selected] > 0 ? selected : "pokeBall";
}

/** A new species takes a free place in the team, even during a run. */
function addCopy(save: SaveData, id: number, shiny: boolean): void {
  if (!isCaught(save.collection, id) && save.team.length < TEAM_SIZE) save.team.push(id);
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
): CombatResult {
  const reward = getReward(wild);
  save.money += reward;

  const ball = getUsableBall(save.balls, selectedBall);
  if (ball !== "pokeBall") save.balls[ball]--;

  const captured = rollCapture(wild.pokemon, ball, random);
  if (captured) addCopy(save, wild.pokemon.id, wild.shiny);
  return { captured, reward };
}

/**
 * Spends normal copies of the base form for one normal copy of the evolved form, caught like
 * any other Pokémon. Returns false, and changes nothing, if the base form has too few copies or
 * if the zone of the evolved form is not open.
 */
export function evolve(save: SaveData, pokedex: readonly Pokemon[], target: Pokemon): boolean {
  const baseId = target.evolvesFrom;
  const base = baseId === undefined ? undefined : save.collection[baseId];
  if (baseId === undefined || base === undefined) return false;
  if (!hasEvolutionCopies(save.collection, target)) return false;
  if (!isZoneOpen(pokedex, save.collection, target)) return false;
  save.collection[baseId] = { ...base, normal: base.normal - EVOLUTION_COST };
  addCopy(save, target.id, false);
  return true;
}

/** The price of the balls depends on the given zone: the furthest open one. */
export function getPrice(save: SaveData, item: ShopItem, zone: Zone): number {
  if (item === "clickUpgrade") return getClickUpgradeCost(save.upgrades);
  return getBallPrice(item, zone);
}

/** Returns false, and changes nothing, if there is not enough money. */
export function buy(save: SaveData, item: ShopItem, zone: Zone): boolean {
  const price = getPrice(save, item, zone);
  if (save.money < price) return false;
  save.money -= price;
  if (item === "clickUpgrade") save.upgrades.clickLevel++;
  else save.balls[item]++;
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
