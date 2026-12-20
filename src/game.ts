// Game rules. Nothing here touches the DOM or the storage.
import {
  BALL_BASE_PRICES,
  BALL_MULTIPLIERS,
  BASE_CLICK_DAMAGE,
  BIOME_DIFFICULTIES,
  CLICK_DAMAGE_PER_LEVEL,
  CLICK_UPGRADE_BASE_COST,
  CLICK_UPGRADE_COST_GROWTH,
  DPS_PER_ATTACK,
  HP_PER_BASE_HP,
  MAX_CAPTURE_RATE,
  MIN_CAPTURE_CHANCE,
  MISSING_ENCOUNTER_RATE,
  MONEY_PER_HP,
  SHINY_COPIES,
  SHINY_RATE,
} from "./balance.ts";
import { BIOME_IDS } from "./biomes.ts";
import type { BiomeId } from "./biomes.ts";
import type {
  Ball,
  Collection,
  PaidBall,
  Pokemon,
  Upgrades,
  WildPokemon,
} from "./types.ts";

/** Returns a number from 0 (included) to 1 (excluded), like Math.random. */
export type Random = () => number;

export function isCaught(collection: Collection, id: number): boolean {
  const count = collection[id];
  return count !== undefined && count.normal + count.shiny > 0;
}

export interface PokedexProgress {
  /** Species caught at least once, normal or shiny */
  caught: number;
  /** Species caught at least once as a shiny */
  shiny: number;
  total: number;
}

/** Ignores the Pokémon of the collection that are not in the given Pokédex. */
export function getPokedexProgress(
  pokedex: readonly Pokemon[],
  collection: Collection,
): PokedexProgress {
  return {
    caught: pokedex.filter(({ id }) => isCaught(collection, id)).length,
    shiny: pokedex.filter(({ id }) => (collection[id]?.shiny ?? 0) > 0).length,
    total: pokedex.length,
  };
}

/** First biome with a missing Pokémon, or the last biome once everything is caught */
export function getCurrentBiome(pokedex: readonly Pokemon[], collection: Collection): BiomeId {
  const incomplete = BIOME_IDS.find((biome) =>
    pokedex.some((pokemon) => pokemon.biome === biome && !isCaught(collection, pokemon.id)),
  );
  return incomplete ?? BIOME_IDS[BIOME_IDS.length - 1];
}

export function getMaxHp(pokemon: Pokemon): number {
  return Math.ceil(pokemon.hp * HP_PER_BASE_HP * BIOME_DIFFICULTIES[pokemon.biome]);
}

export function getReward(maxHp: number): number {
  return Math.max(1, Math.round(maxHp * MONEY_PER_HP));
}

export function getClickDamage(upgrades: Upgrades): number {
  return BASE_CLICK_DAMAGE + upgrades.clickLevel * CLICK_DAMAGE_PER_LEVEL;
}

/** Cost of the next click upgrade */
export function getClickUpgradeCost(upgrades: Upgrades): number {
  return Math.ceil(CLICK_UPGRADE_BASE_COST * CLICK_UPGRADE_COST_GROWTH ** upgrades.clickLevel);
}

/** Every species caught contributes. Extra copies help less and less (square root). */
export function getTeamDps(pokedex: readonly Pokemon[], collection: Collection): number {
  let dps = 0;
  for (const pokemon of pokedex) {
    const count = collection[pokemon.id];
    if (count === undefined) continue;
    const copies = count.normal + count.shiny * SHINY_COPIES;
    dps += pokemon.attack * DPS_PER_ATTACK * Math.sqrt(copies);
  }
  return dps;
}

export function getBallPrice(ball: PaidBall, biome: BiomeId): number {
  return Math.ceil(BALL_BASE_PRICES[ball] * BIOME_DIFFICULTIES[biome]);
}

/** Probability from 0 to 1 */
export function getCaptureChance(pokemon: Pokemon, ball: Ball): number {
  const baseChance = Math.max(MIN_CAPTURE_CHANCE, pokemon.captureRate / MAX_CAPTURE_RATE);
  return Math.min(1, baseChance * BALL_MULTIPLIERS[ball]);
}

export function rollCapture(
  pokemon: Pokemon,
  ball: Ball,
  random: Random = Math.random,
): boolean {
  return random() < getCaptureChance(pokemon, ball);
}

/** Picks a Pokémon living in the given biome. */
export function pickWildPokemon(
  pokedex: readonly Pokemon[],
  biome: BiomeId,
  collection: Collection,
  random: Random = Math.random,
): WildPokemon {
  const inhabitants = pokedex.filter((pokemon) => pokemon.biome === biome);
  const missing = inhabitants.filter((pokemon) => !isCaught(collection, pokemon.id));
  const pickMissing = missing.length > 0 && random() < MISSING_ENCOUNTER_RATE;
  const candidates = pickMissing ? missing : inhabitants;
  const pokemon = candidates[Math.floor(random() * candidates.length)];
  return {
    pokemon,
    shiny: random() < SHINY_RATE,
    maxHp: getMaxHp(pokemon),
  };
}
