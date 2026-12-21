import type { BiomeId, RegionId } from "./biomes.ts";
import type { TypeId } from "./pokemon-types.ts";

export interface Pokemon {
  id: number;
  /** French name */
  name: string;
  /** One or two, main type first */
  types: TypeId[];
  /** Base HP stat */
  hp: number;
  /** Best base stat between Attack and Special Attack */
  attack: number;
  /** From 1 (hardest) to 255 (easiest) */
  captureRate: number;
  region: RegionId;
  biome: BiomeId;
  /** Legendary or mythical */
  legendary: boolean;
  /** Id of the species it evolves from, missing for a base form */
  evolvesFrom?: number;
}

/** Texts and figures that no rule of the game uses, kept in a separate file */
export interface PokemonDetails {
  id: number;
  /** In French, without the word "Pokémon": "Souris" for Pikachu */
  category: string;
  /** In decimeters */
  height: number;
  /** In hectograms */
  weight: number;
  /** French Pokédex entry of the most recent game that has one */
  description: string;
}

/** Trainer of a card */
export interface Trainer {
  /** Also the name of the image file. The save uses it, so it never changes. */
  id: string;
  /** French name */
  name: string;
  region: RegionId;
  /** In French */
  role: string;
  /** Only for the background of the card */
  type: TypeId;
  /** Shown instead of the artwork if it is missing */
  pokemon: Pokemon;
  /** File name on Poképédia, for the script that downloads the artworks */
  artwork: string;
}

/** Object on sale in one zone. It can be used as a zone. */
export interface Souvenir {
  /** Region and biome. The save uses it, so it never changes. */
  id: string;
  region: RegionId;
  biome: BiomeId;
  /** French name */
  name: string;
  /** In French */
  description: string;
}

export interface WildPokemon {
  pokemon: Pokemon;
  shiny: boolean;
  /** Last Pokémon of a run: more HP and a better reward */
  boss: boolean;
  maxHp: number;
}

/** Optional constraint of a run, rewarded with more shinies. Never saved. */
export type Challenge = { kind: "giantBoss" } | { kind: "singleType"; type: TypeId };

export interface Upgrades {
  clickLevel: number;
}

/** Stock of paid balls. The Poké Ball is free and unlimited, so it is not stored. */
export interface BallStock {
  superBall: number;
  hyperBall: number;
  masterBall: number;
}

export type PaidBall = keyof BallStock;
export type Ball = "pokeBall" | PaidBall;

/** Number of copies caught for one Pokémon */
export interface CaptureCount {
  normal: number;
  shiny: number;
}

/** Indexed by Pokémon id. A missing entry means the Pokémon was never caught. */
export type Collection = Partial<Record<number, CaptureCount>>;

/** Number of copies of each card, by trainer id. A missing entry means that there is none. */
export type Cards = Partial<Record<string, number>>;

/**
 * What the player chose for their own card. What is unlocked is computed, and never saved. A null,
 * or an empty name, is the default choice.
 */
export interface Profile {
  name: string;
  /** Id of a Pokémon */
  favorite: number | null;
  /** Id of the trainer whose card unlocks the title */
  title: string | null;
  /** Id of the trainer whose card unlocks the backdrop */
  backdrop: string | null;
  /** Id of a badge */
  frame: string | null;
  /** Ids of trainers, in order: at most SHOWCASE_SIZE, without duplicates */
  showcase: string[];
  /** Id of a souvenir */
  souvenir: string | null;
}

export interface SaveData {
  version: number;
  money: number;
  upgrades: Upgrades;
  balls: BallStock;
  collection: Collection;
  /** Ids of the Pokémon of the team, in order: at most TEAM_SIZE, caught, without duplicates */
  team: number[];
  cards: Cards;
  /** Ids of the souvenirs bought, without duplicates */
  souvenirs: string[];
  profile: Profile;
}
