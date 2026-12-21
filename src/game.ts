// Game rules. Nothing here touches the DOM or the storage.
import {
  BALL_BASE_PRICES,
  BALL_MULTIPLIERS,
  BASE_CLICK_DAMAGE,
  BOSS_HP_MULTIPLIER,
  BOSS_REWARD_MULTIPLIER,
  CARD_PACK_BASE_PRICE,
  CHALLENGE_SHINY_MULTIPLIER,
  CLICK_SHARE_PER_LEVEL,
  CLICK_TEAM_POWER_SHARE,
  CLICK_UPGRADE_BASE_COST,
  CLICK_UPGRADE_COST_GROWTH,
  COLLECTION_BONUS_PER_SPECIES,
  EVOLUTION_COST,
  FIRST_DIFFICULTY_AFTER_KANTO,
  GIANT_BOSS_HP_MULTIPLIER,
  GIANT_BOSS_REWARD_MULTIPLIER,
  HP_PER_BASE_HP,
  KANTO_DIFFICULTIES,
  LAST_DIFFICULTY,
  LEGENDARY_BOSS_RATE,
  LURE_BASE_PRICE,
  LURE_LEGENDARY_BOSS_RATE,
  MASTER_BALL_PRICE,
  MAX_CAPTURE_RATE,
  MIN_CAPTURE_CHANCE,
  MISSING_ENCOUNTER_RATE,
  MONEY_PER_HP,
  NO_EFFECT_MULTIPLIER,
  NOT_VERY_EFFECTIVE_MULTIPLIER,
  POWER_PER_ATTACK,
  SHINY_BASE_PRICE,
  SHINY_CARD_COPIES,
  SHINY_COPIES,
  SHINY_RATE,
  SHINY_STAR_SPECIES,
  SOUVENIR_BASE_PRICE,
  STAR_SHINY_RATE,
  SUPER_EFFECTIVE_MULTIPLIER,
  TEAM_POWER_MULTIPLIER,
  TEAM_SIZE,
  UNLOCK_RATE,
} from "./balance.ts";
import { ZONES, isSameZone } from "./biomes.ts";
import type { RegionId, Zone } from "./biomes.ts";
import { TYPE_CHART } from "./pokemon-types.ts";
import type { TypeId } from "./pokemon-types.ts";
import type {
  Ball,
  CaptureCount,
  Cards,
  Challenge,
  Collection,
  PaidBall,
  Pokemon,
  SaveData,
  Souvenir,
  Trainer,
  Upgrades,
  WildPokemon,
} from "./types.ts";

/** Returns a number from 0 (included) to 1 (excluded), like Math.random. */
export type Random = () => number;

const ZONES_AFTER_KANTO = ZONES.filter(({ region }) => region !== "kanto");

export function getDifficulty(zone: Zone): number {
  if (zone.region === "kanto") return KANTO_DIFFICULTIES[zone.biome];
  const index = ZONES_AFTER_KANTO.findIndex((other) => isSameZone(other, zone));
  const step =
    (LAST_DIFFICULTY - FIRST_DIFFICULTY_AFTER_KANTO) / (ZONES_AFTER_KANTO.length - 1);
  return Math.round(FIRST_DIFFICULTY_AFTER_KANTO + index * step);
}

export function isCaught(collection: Collection, id: number): boolean {
  const count = collection[id];
  return count !== undefined && count.normal + count.shiny > 0;
}

export function hasShinyCopy(collection: Collection, id: number): boolean {
  return (collection[id]?.shiny ?? 0) > 0;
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

export interface ZoneProgress {
  zone: Zone;
  unlocked: boolean;
  /** Species caught at least once, without the legendary ones */
  caught: number;
  /** Every species of the zone, without the legendary ones */
  total: number;
  /** Species still to catch here before the next zone can open */
  missingForNext: number;
}

/**
 * Progress of every zone, in the order of ZONES. A zone opens when the previous one is open and
 * has enough species caught, so there is never a locked zone between two open ones.
 */
export function getWorldProgress(
  pokedex: readonly Pokemon[],
  collection: Collection,
): ZoneProgress[] {
  const world: ZoneProgress[] = [];
  let unlocked = true;
  for (const zone of ZONES) {
    const inhabitants = pokedex.filter(
      (pokemon) => isSameZone(pokemon, zone) && !pokemon.legendary,
    );
    const { caught, total } = getPokedexProgress(inhabitants, collection);
    const missingForNext = Math.max(0, Math.ceil(total * UNLOCK_RATE) - caught);
    world.push({ zone, unlocked, caught, total, missingForNext });
    unlocked = unlocked && missingForNext === 0;
  }
  return world;
}

/** Last open zone. It sets the price of the balls, whatever the zone of the run. */
export function getFurthestZone(pokedex: readonly Pokemon[], collection: Collection): Zone {
  const unlocked = getWorldProgress(pokedex, collection).filter((progress) => progress.unlocked);
  return unlocked[unlocked.length - 1].zone;
}

export function isZoneOpen(
  pokedex: readonly Pokemon[],
  collection: Collection,
  zone: Zone,
): boolean {
  return getWorldProgress(pokedex, collection).some(
    (progress) => progress.unlocked && isSameZone(progress.zone, zone),
  );
}

/** One for every non-legendary species, one for every legendary, one for the shinies */
export type StarId = "species" | "legendaries" | "shiny";

export interface ZoneStar {
  id: StarId;
  /** Never above what is required */
  count: number;
  required: number;
  earned: boolean;
}

function createStar(id: StarId, count: number, required: number): ZoneStar {
  return { id, count: Math.min(count, required), required, earned: count >= required };
}

/**
 * Stars of a zone, earned or not. There are only two without a legendary Pokémon. A caught
 * species and a shiny are never lost, so an earned star is not either.
 */
export function getZoneStars(
  pokedex: readonly Pokemon[],
  collection: Collection,
  zone: Zone,
): ZoneStar[] {
  const inhabitants = pokedex.filter((pokemon) => isSameZone(pokemon, zone));
  const isLegendary = ({ legendary }: Pokemon): boolean => legendary;
  const legendaries = getPokedexProgress(inhabitants.filter(isLegendary), collection);
  const all = getPokedexProgress(inhabitants, collection);
  const stars = [
    createStar("species", all.caught - legendaries.caught, all.total - legendaries.total),
  ];
  if (legendaries.total > 0) {
    stars.push(createStar("legendaries", legendaries.caught, legendaries.total));
  }
  stars.push(createStar("shiny", all.shiny, SHINY_STAR_SPECIES));
  return stars;
}

export function getEarnedStars(
  pokedex: readonly Pokemon[],
  collection: Collection,
  zone: Zone,
): StarId[] {
  return getZoneStars(pokedex, collection, zone)
    .filter(({ earned }) => earned)
    .map(({ id }) => id);
}

/** Only the challenge of one type limits the Pokémon of the team. */
export function matchesChallenge({ types }: Pokemon, challenge: Challenge | null): boolean {
  return challenge?.kind !== "singleType" || types.includes(challenge.type);
}

/** Members of the team that the challenge refuses. The run cannot start with one of them. */
export function getRefusedMembers(
  pokedex: readonly Pokemon[],
  team: readonly number[],
  challenge: Challenge | null,
): Pokemon[] {
  return pokedex.filter(
    (pokemon) => team.includes(pokemon.id) && !matchesChallenge(pokemon, challenge),
  );
}

/**
 * Chance that a wild Pokémon of the zone is shiny. The star of the species and a challenge raise
 * it, and multiply each other.
 */
export function getShinyRate(
  pokedex: readonly Pokemon[],
  collection: Collection,
  zone: Zone,
  challenge: Challenge | null = null,
): number {
  const hasStar = getEarnedStars(pokedex, collection, zone).includes("species");
  const rate = hasStar ? STAR_SHINY_RATE : SHINY_RATE;
  return challenge === null ? rate : rate * CHALLENGE_SHINY_MULTIPLIER;
}

export function getMaxHp(
  pokemon: Pokemon,
  boss: boolean,
  challenge: Challenge | null = null,
): number {
  let multiplier = boss ? BOSS_HP_MULTIPLIER : 1;
  if (boss && challenge?.kind === "giantBoss") multiplier *= GIANT_BOSS_HP_MULTIPLIER;
  return Math.ceil(pokemon.hp * HP_PER_BASE_HP * getDifficulty(pokemon) * multiplier);
}

export function getReward(
  { maxHp, boss }: WildPokemon,
  challenge: Challenge | null = null,
): number {
  let multiplier = boss ? BOSS_REWARD_MULTIPLIER : 1;
  // The HP already include the ones of the giant.
  if (boss && challenge?.kind === "giantBoss") {
    multiplier *= GIANT_BOSS_REWARD_MULTIPLIER / GIANT_BOSS_HP_MULTIPLIER;
  }
  return Math.max(1, Math.round(maxHp * MONEY_PER_HP * multiplier));
}

/** Share of the team power dealt by each tap */
export function getClickShare(upgrades: Upgrades): number {
  return CLICK_TEAM_POWER_SHARE + upgrades.clickLevel * CLICK_SHARE_PER_LEVEL;
}

/** The team power is the one against the opponent, so the types count for the taps too. */
export function getClickDamage(upgrades: Upgrades, teamPower: number): number {
  return BASE_CLICK_DAMAGE + Math.round(teamPower * getClickShare(upgrades));
}

/** Cost of the next click upgrade */
export function getClickUpgradeCost(upgrades: Upgrades): number {
  return Math.ceil(CLICK_UPGRADE_BASE_COST * CLICK_UPGRADE_COST_GROWTH ** upgrades.clickLevel);
}

/** Non-legendary Pokémon of the zone: the ones met before the boss */
export function getZoneInhabitants(pokedex: readonly Pokemon[], zone: Zone): Pokemon[] {
  return pokedex.filter((pokemon) => isSameZone(pokemon, zone) && !pokemon.legendary);
}

/** Without one, a lure has no effect. */
export function hasLegendary(pokedex: readonly Pokemon[], zone: Zone): boolean {
  return pokedex.some((pokemon) => pokemon.legendary && isSameZone(pokemon, zone));
}

/** Damage multiplier of one attacking type against a Pokémon of the given types */
export function getTypeMultiplier(attack: TypeId, defense: readonly TypeId[]): number {
  const { superEffective, notVeryEffective, noEffect } = TYPE_CHART[attack];
  let multiplier = 1;
  for (const type of defense) {
    if (superEffective.includes(type)) multiplier *= SUPER_EFFECTIVE_MULTIPLIER;
    else if (notVeryEffective.includes(type)) multiplier *= NOT_VERY_EFFECTIVE_MULTIPLIER;
    else if (noEffect.includes(type)) multiplier *= NO_EFFECT_MULTIPLIER;
  }
  return multiplier;
}

/**
 * Damage multiplier of the attacker, on average over the given opponents, and 1 without any.
 * Each Pokémon attacks with the best of its types.
 */
export function getEffectiveness(attacker: Pokemon, opponents: readonly Pokemon[]): number {
  if (opponents.length === 0) return 1;
  let total = 0;
  for (const { types } of opponents) {
    total += Math.max(...attacker.types.map((type) => getTypeMultiplier(type, types)));
  }
  return total / opponents.length;
}

/**
 * What one species brings to the team, before the multiplier. Extra copies help less and less
 * (square root).
 */
export function getPokemonPower(pokemon: Pokemon, { normal, shiny }: CaptureCount): number {
  return pokemon.attack * POWER_PER_ATTACK * Math.sqrt(normal + shiny * SHINY_COPIES);
}

/** Applied to what each member of the team brings. Each species caught makes it bigger. */
export function getTeamMultiplier(pokedex: readonly Pokemon[], collection: Collection): number {
  const { caught } = getPokedexProgress(pokedex, collection);
  return TEAM_POWER_MULTIPLIER * (1 + caught * COLLECTION_BONUS_PER_SPECIES);
}

/**
 * Only the members of the team attack. Against the given opponents, the types count, on average
 * if there are several.
 */
export function getTeamPower(
  pokedex: readonly Pokemon[],
  collection: Collection,
  team: readonly number[],
  opponents: readonly Pokemon[] = [],
): number {
  let power = 0;
  for (const pokemon of pokedex) {
    const count = collection[pokemon.id];
    if (count !== undefined && team.includes(pokemon.id)) {
      power += getPokemonPower(pokemon, count) * getEffectiveness(pokemon, opponents);
    }
  }
  return power * getTeamMultiplier(pokedex, collection);
}

/**
 * Caught Pokémon, from the one that deals the most damage to the given opponents. Ties keep the
 * order of the Pokédex.
 */
export function getCaughtByPower(
  pokedex: readonly Pokemon[],
  collection: Collection,
  opponents: readonly Pokemon[] = [],
): Pokemon[] {
  return pokedex
    .flatMap((pokemon) => {
      const count = collection[pokemon.id];
      if (count === undefined || !isCaught(collection, pokemon.id)) return [];
      const power = getPokemonPower(pokemon, count) * getEffectiveness(pokemon, opponents);
      return [{ pokemon, power }];
    })
    .sort((a, b) => b.power - a.power)
    .map(({ pokemon }) => pokemon);
}

export function getBestTeam(
  pokedex: readonly Pokemon[],
  collection: Collection,
  opponents: readonly Pokemon[] = [],
): number[] {
  return getCaughtByPower(pokedex, collection, opponents)
    .slice(0, TEAM_SIZE)
    .map(({ id }) => id);
}

/** Forms the given Pokémon evolves into: several for a branch, like Évoli */
export function getEvolutions(pokedex: readonly Pokemon[], id: number): Pokemon[] {
  return pokedex.filter(({ evolvesFrom }) => evolvesFrom === id);
}

/**
 * Normal copies of the base form needed to evolve: the cost, and one more to keep, unless a
 * shiny copy stays. The shiny copies are never spent.
 */
export function getEvolutionRequirement({ shiny }: CaptureCount): number {
  return EVOLUTION_COST + (shiny > 0 ? 0 : 1);
}

/** The zone of the evolved form must be open too. */
export function hasEvolutionCopies(collection: Collection, target: Pokemon): boolean {
  if (target.evolvesFrom === undefined) return false;
  const base = collection[target.evolvesFrom];
  return base !== undefined && base.normal >= getEvolutionRequirement(base);
}

/** Only the Master Ball has the same price in every zone. */
export function getBallPrice(ball: PaidBall, zone: Zone): number {
  if (ball === "masterBall") return MASTER_BALL_PRICE;
  return Math.ceil(BALL_BASE_PRICES[ball] * getDifficulty(zone));
}

/** Price of a lure, for one run in the zone */
export function getLurePrice(zone: Zone): number {
  return LURE_BASE_PRICE * getDifficulty(zone);
}

/** Price of a conversion into a shiny, on top of the copies */
export function getShinyPrice(pokemon: Pokemon): number {
  return SHINY_BASE_PRICE * getDifficulty(pokemon);
}

/** Enough normal copies and enough money */
export function canConvertToShiny({ collection, money }: SaveData, pokemon: Pokemon): boolean {
  const normal = collection[pokemon.id]?.normal ?? 0;
  return normal >= SHINY_COPIES && money >= getShinyPrice(pokemon);
}

/**
 * "noShiny" is for the caught species only. "evolution" is for the ones that can evolve now into
 * a species not caught yet.
 */
export type PokedexFilter = "all" | "missing" | "noShiny" | "evolution" | "lab";

/** Pokémon that can evolve now into a species not caught yet */
function getReadyToEvolve(pokedex: readonly Pokemon[], collection: Collection): Set<number> {
  // Computed once: isZoneOpen would go through the whole Pokédex for each evolution.
  const openZones = getWorldProgress(pokedex, collection).filter(({ unlocked }) => unlocked);
  const ready = new Set<number>();
  for (const target of pokedex) {
    if (
      target.evolvesFrom !== undefined &&
      !isCaught(collection, target.id) &&
      hasEvolutionCopies(collection, target) &&
      openZones.some(({ zone }) => isSameZone(zone, target))
    ) {
      ready.add(target.evolvesFrom);
    }
  }
  return ready;
}

/** Keeps the given Pokémon that match the filter, in the same order. */
export function filterPokemons(
  pokedex: readonly Pokemon[],
  pokemons: readonly Pokemon[],
  save: SaveData,
  filter: PokedexFilter,
): Pokemon[] {
  const { collection } = save;
  switch (filter) {
    case "all":
      return [...pokemons];
    case "missing":
      return pokemons.filter(({ id }) => !isCaught(collection, id));
    case "noShiny":
      return pokemons.filter(
        ({ id }) => isCaught(collection, id) && (collection[id]?.shiny ?? 0) === 0,
      );
    case "evolution": {
      const ready = getReadyToEvolve(pokedex, collection);
      return pokemons.filter(({ id }) => ready.has(id));
    }
    case "lab":
      return pokemons.filter((pokemon) => canConvertToShiny(save, pokemon));
  }
}

export function isCardOwned(cards: Cards, { id }: Trainer): boolean {
  return (cards[id] ?? 0) > 0;
}

export function isCardShiny(cards: Cards, { id }: Trainer): boolean {
  return (cards[id] ?? 0) >= SHINY_CARD_COPIES;
}

export interface CardProgress {
  owned: number;
  shiny: number;
  total: number;
}

export function getCardProgress(trainers: readonly Trainer[], cards: Cards): CardProgress {
  return {
    owned: trainers.filter((trainer) => isCardOwned(cards, trainer)).length,
    shiny: trainers.filter((trainer) => isCardShiny(cards, trainer)).length,
    total: trainers.length,
  };
}

export function getCardPackPrice(region: RegionId): number {
  const zones = ZONES.filter((zone) => zone.region === region);
  return CARD_PACK_BASE_PRICE * getDifficulty(zones[zones.length - 1]);
}

/** Cards that a pack of the region can hold: a shiny one would be useless. */
export function getPackCards(
  trainers: readonly Trainer[],
  cards: Cards,
  region: RegionId,
): Trainer[] {
  return trainers.filter(
    (trainer) => trainer.region === region && !isCardShiny(cards, trainer),
  );
}

/** Why a pack cannot be bought: every card is shiny, no open zone, or not enough money */
export type CardPackState = "available" | "complete" | "closed" | "tooExpensive";

export function getCardPackState(
  { cards, collection, money }: SaveData,
  pokedex: readonly Pokemon[],
  trainers: readonly Trainer[],
  region: RegionId,
): CardPackState {
  if (getPackCards(trainers, cards, region).length === 0) return "complete";
  // The zones open in order, so the first open one of a region is always its first one.
  const isOpen = getWorldProgress(pokedex, collection).some(
    ({ zone, unlocked }) => unlocked && zone.region === region,
  );
  if (!isOpen) return "closed";
  return money < getCardPackPrice(region) ? "tooExpensive" : "available";
}

export function getSouvenirPrice(zone: Zone): number {
  return SOUVENIR_BASE_PRICE * getDifficulty(zone);
}

export function isSouvenirOwned({ souvenirs }: SaveData, { id }: Souvenir): boolean {
  return souvenirs.includes(id);
}

/** Why a souvenir cannot be bought: already owned, zone not open, or not enough money */
export type SouvenirState = "available" | "owned" | "closed" | "tooExpensive";

export function getSouvenirState(
  save: SaveData,
  pokedex: readonly Pokemon[],
  souvenir: Souvenir,
): SouvenirState {
  if (isSouvenirOwned(save, souvenir)) return "owned";
  if (!isZoneOpen(pokedex, save.collection, souvenir)) return "closed";
  return save.money < getSouvenirPrice(souvenir) ? "tooExpensive" : "available";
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

function createWild(
  pokemon: Pokemon,
  boss: boolean,
  shinyRate: number,
  random: Random,
  challenge: Challenge | null,
): WildPokemon {
  const maxHp = getMaxHp(pokemon, boss, challenge);
  return { pokemon, shiny: random() < shinyRate, boss, maxHp };
}

/** Picks a Pokémon living in the given zone. The legendary ones only appear as a boss. */
export function pickWildPokemon(
  pokedex: readonly Pokemon[],
  zone: Zone,
  collection: Collection,
  random: Random = Math.random,
  challenge: Challenge | null = null,
): WildPokemon {
  const inhabitants = pokedex.filter(
    (pokemon) => isSameZone(pokemon, zone) && !pokemon.legendary,
  );
  const missing = inhabitants.filter((pokemon) => !isCaught(collection, pokemon.id));
  const pickMissing = missing.length > 0 && random() < MISSING_ENCOUNTER_RATE;
  const candidates = pickMissing ? missing : inhabitants;
  const shinyRate = getShinyRate(pokedex, collection, zone, challenge);
  const pokemon = candidates[Math.floor(random() * candidates.length)];
  return createWild(pokemon, false, shinyRate, random, challenge);
}

/**
 * Picks the boss of the given zone. The chance of a legendary Pokémon is the same once they are
 * all caught, but a missing one comes first. Only a lure raises this chance.
 */
export function pickBoss(
  pokedex: readonly Pokemon[],
  zone: Zone,
  collection: Collection,
  random: Random = Math.random,
  lure = false,
  challenge: Challenge | null = null,
): WildPokemon {
  const inhabitants = pokedex.filter((pokemon) => isSameZone(pokemon, zone));
  const legendaries = inhabitants.filter(({ legendary }) => legendary);
  const missing = legendaries.filter(({ id }) => !isCaught(collection, id));
  const legendaryRate = lure ? LURE_LEGENDARY_BOSS_RATE : LEGENDARY_BOSS_RATE;
  const pickLegendary = legendaries.length > 0 && random() < legendaryRate;
  let candidates = inhabitants.filter(({ legendary }) => !legendary);
  if (pickLegendary) candidates = missing.length > 0 ? missing : legendaries;
  const shinyRate = getShinyRate(pokedex, collection, zone, challenge);
  const pokemon = candidates[Math.floor(random() * candidates.length)];
  return createWild(pokemon, true, shinyRate, random, challenge);
}
