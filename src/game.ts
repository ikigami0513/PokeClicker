// Game rules. Nothing here touches the DOM or the storage.
import {
  BALL_BASE_PRICES,
  BALL_MULTIPLIERS,
  BASE_CLICK_DAMAGE,
  BIOME_DIFFICULTIES,
  BOSS_HP_MULTIPLIER,
  BOSS_REWARD_MULTIPLIER,
  CLICK_DAMAGE_PER_LEVEL,
  CLICK_UPGRADE_BASE_COST,
  CLICK_UPGRADE_COST_GROWTH,
  DPS_PER_ATTACK,
  HP_PER_BASE_HP,
  LEGENDARY_BOSS_RATE,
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

/**
 * First biome with a missing Pokémon, or the last biome once everything is caught.
 * The legendary Pokémon are rare, so they only count once all the others are caught.
 */
export function getCurrentBiome(pokedex: readonly Pokemon[], collection: Collection): BiomeId {
  const missing = pokedex.filter(({ id }) => !isCaught(collection, id));
  const missingCommon = missing.filter(({ legendary }) => !legendary);
  const targets = missingCommon.length > 0 ? missingCommon : missing;
  const incomplete = BIOME_IDS.find((id) => targets.some(({ biome }) => biome === id));
  return incomplete ?? BIOME_IDS[BIOME_IDS.length - 1];
}

export function getMaxHp(pokemon: Pokemon, boss: boolean): number {
  const multiplier = boss ? BOSS_HP_MULTIPLIER : 1;
  return Math.ceil(pokemon.hp * HP_PER_BASE_HP * BIOME_DIFFICULTIES[pokemon.biome] * multiplier);
}

export function getReward({ maxHp, boss }: WildPokemon): number {
  const multiplier = boss ? BOSS_REWARD_MULTIPLIER : 1;
  return Math.max(1, Math.round(maxHp * MONEY_PER_HP * multiplier));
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

function createWild(pokemon: Pokemon, boss: boolean, random: Random): WildPokemon {
  return { pokemon, shiny: random() < SHINY_RATE, boss, maxHp: getMaxHp(pokemon, boss) };
}

/** Picks a Pokémon living in the given biome. The legendary ones only appear as a boss. */
export function pickWildPokemon(
  pokedex: readonly Pokemon[],
  biome: BiomeId,
  collection: Collection,
  random: Random = Math.random,
): WildPokemon {
  const inhabitants = pokedex.filter((pokemon) => pokemon.biome === biome && !pokemon.legendary);
  const missing = inhabitants.filter((pokemon) => !isCaught(collection, pokemon.id));
  const pickMissing = missing.length > 0 && random() < MISSING_ENCOUNTER_RATE;
  const candidates = pickMissing ? missing : inhabitants;
  return createWild(candidates[Math.floor(random() * candidates.length)], false, random);
}

/** Picks the boss of the given biome. Whether it is already caught makes no difference. */
export function pickBoss(
  pokedex: readonly Pokemon[],
  biome: BiomeId,
  random: Random = Math.random,
): WildPokemon {
  const inhabitants = pokedex.filter((pokemon) => pokemon.biome === biome);
  const hasLegendary = inhabitants.some(({ legendary }) => legendary);
  const pickLegendary = hasLegendary && random() < LEGENDARY_BOSS_RATE;
  const candidates = inhabitants.filter(({ legendary }) => legendary === pickLegendary);
  return createWild(candidates[Math.floor(random() * candidates.length)], true, random);
}
