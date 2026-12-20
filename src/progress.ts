// Rules that change the save: end of a fight and purchases. Nothing here touches the DOM
// or the storage.
import type { Zone } from "./biomes.ts";
import { getBallPrice, getClickUpgradeCost, getReward, rollCapture } from "./game.ts";
import type { Random } from "./game.ts";
import type { Ball, BallStock, PaidBall, SaveData, WildPokemon } from "./types.ts";

export interface CombatResult {
  captured: boolean;
  reward: number;
}

export type ShopItem = "clickUpgrade" | PaidBall;

/** Falls back to the free Poké Ball when the selected ball is out of stock. */
export function getUsableBall(balls: BallStock, selected: Ball): Ball {
  return selected === "pokeBall" || balls[selected] > 0 ? selected : "pokeBall";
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
  if (captured) {
    const count = save.collection[wild.pokemon.id] ?? { normal: 0, shiny: 0 };
    count[wild.shiny ? "shiny" : "normal"]++;
    save.collection[wild.pokemon.id] = count;
  }
  return { captured, reward };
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
