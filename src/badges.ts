// Badges: long-term goals, computed from the save. Nothing here touches the DOM or the storage.
import {
  LEGENDARY_BADGE_TIERS,
  POKEDEX_BADGE_TIERS,
  SHINY_BADGE_TIERS,
  STAR_BADGE_TIERS,
} from "./balance.ts";
import { REGION_IDS, REGION_NAMES, ZONES } from "./biomes.ts";
import { getCardProgress, getPokedexProgress, getZoneStars } from "./game.ts";
import { TYPE_IDS, TYPE_NAMES } from "./pokemon-types.ts";
import type { TypeId } from "./pokemon-types.ts";
import type { Pokemon, SaveData, Trainer } from "./types.ts";

/** In the order of display */
export const BADGE_FAMILIES = [
  "pokedex",
  "region",
  "type",
  "shiny",
  "legendary",
  "star",
  "album",
] as const;

export type BadgeFamily = (typeof BADGE_FAMILIES)[number];

export interface Badge {
  /** Never changes, so that a save can refer to it */
  id: string;
  family: BadgeFamily;
  /** In French, clear without the name of the family */
  name: string;
  /** Place in the family, from 1 */
  level: number;
  /** Only for the family of the types */
  type?: TypeId;
  /** Never above what is required */
  count: number;
  required: number;
  earned: boolean;
}

function createBadge(
  id: string,
  family: BadgeFamily,
  name: string,
  level: number,
  count: number,
  required: number,
): Badge {
  const earned = count >= required;
  return { id, family, name, level, count: Math.min(count, required), required, earned };
}

function createTierBadges(
  family: BadgeFamily,
  tiers: readonly number[],
  count: number,
  getName: (tier: number) => string,
): Badge[] {
  return tiers.map((tier, index) =>
    createBadge(`${family}-${tier}`, family, getName(tier), index + 1, count, tier),
  );
}

/** Last badge of a family with tiers. Its goal follows the data, so its id has no number. */
function createTotalBadge(
  family: BadgeFamily,
  name: string,
  tiers: readonly number[],
  count: number,
  total: number,
): Badge {
  return createBadge(`${family}-all`, family, name, tiers.length + 1, count, total);
}

/**
 * Every badge, earned or not, family by family. Caught species, shinies and cards are never lost,
 * so an earned badge is not either.
 */
export function getBadges(
  pokedex: readonly Pokemon[],
  trainers: readonly Trainer[],
  { collection, cards }: SaveData,
): Badge[] {
  const all = getPokedexProgress(pokedex, collection);
  const legendaries = getPokedexProgress(
    pokedex.filter(({ legendary }) => legendary),
    collection,
  );
  const stars = ZONES.flatMap((zone) => getZoneStars(pokedex, collection, zone));
  const earnedStars = stars.filter(({ earned }) => earned).length;
  const album = getCardProgress(trainers, cards);

  return [
    ...createTierBadges("pokedex", POKEDEX_BADGE_TIERS, all.caught, (tier) => `${tier} espèces`),
    createTotalBadge("pokedex", "Pokédex complet", POKEDEX_BADGE_TIERS, all.caught, all.total),
    ...REGION_IDS.map((region, index) => {
      const species = pokedex.filter(
        (pokemon) => pokemon.region === region && !pokemon.legendary,
      );
      const { caught, total } = getPokedexProgress(species, collection);
      const name = `Région ${REGION_NAMES[region]}`;
      return createBadge(`region-${region}`, "region", name, index + 1, caught, total);
    }),
    ...TYPE_IDS.map((type, index) => {
      const species = pokedex.filter(({ types }) => types.includes(type));
      const { caught, total } = getPokedexProgress(species, collection);
      const name = `Type ${TYPE_NAMES[type]}`;
      return { ...createBadge(`type-${type}`, "type", name, index + 1, caught, total), type };
    }),
    ...createTierBadges("shiny", SHINY_BADGE_TIERS, all.shiny, (tier) => `${tier} shiny`),
    ...createTierBadges("legendary", LEGENDARY_BADGE_TIERS, legendaries.caught, (tier) =>
      tier > 1 ? `${tier} légendaires` : "1 légendaire",
    ),
    createTotalBadge(
      "legendary",
      "Tous les légendaires",
      LEGENDARY_BADGE_TIERS,
      legendaries.caught,
      legendaries.total,
    ),
    ...createTierBadges("star", STAR_BADGE_TIERS, earnedStars, (tier) =>
      tier > 1 ? `${tier} étoiles` : "1 étoile",
    ),
    createTotalBadge(
      "star",
      "Toutes les étoiles",
      STAR_BADGE_TIERS,
      earnedStars,
      stars.length,
    ),
    ...REGION_IDS.map((region, index) => {
      const inRegion = trainers.filter((trainer) => trainer.region === region);
      const { owned, total } = getCardProgress(inRegion, cards);
      const name = `Album ${REGION_NAMES[region]}`;
      return createBadge(`album-${region}`, "album", name, index + 1, owned, total);
    }),
    createBadge(
      "album-shiny",
      "album",
      "Album brillant",
      REGION_IDS.length + 1,
      album.shiny,
      album.total,
    ),
  ];
}

/** Badges earned now that were not among the given ones */
export function getNewBadges(previous: readonly Badge[], current: readonly Badge[]): Badge[] {
  const known = new Set(previous.filter(({ earned }) => earned).map(({ id }) => id));
  return current.filter(({ id, earned }) => earned && !known.has(id));
}
