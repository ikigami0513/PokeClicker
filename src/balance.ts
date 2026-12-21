import type { BiomeId } from "./biomes.ts";
import type { Ball, PaidBall } from "./types.ts";

// Difficulty of a zone: multiplies the HP, and therefore the rewards, and the price of the balls
export const KANTO_DIFFICULTIES: Record<BiomeId, number> = {
  meadow: 2,
  forest: 15,
  shore: 30,
  city: 45,
  cave: 60,
  mountain: 70,
  sea: 100,
};
/** After Kanto, the difficulty rises by the same amount from each zone to the next. */
export const FIRST_DIFFICULTY_AFTER_KANTO = 110;
export const LAST_DIFFICULTY = 600;

// World
/** Share of the species of a zone to catch to open the next one, without the legendary ones */
export const UNLOCK_RATE = 0.6;

// Start
/** Offered at the start of a new game: Bulbizarre, Salamèche and Carapuce */
export const STARTER_IDS: readonly number[] = [1, 4, 7];

// Fight
/** Time between a knockout and the next fight */
export const NEXT_FIGHT_DELAY_MS = 1000;

// Run
/** Number of fights, boss included */
export const RUN_LENGTH = 10;
/** Chance that the boss is the legendary Pokémon of the zone, if there is one */
export const LEGENDARY_BOSS_RATE = 0.25;
/** The same chance in a run started with a lure */
export const LURE_LEGENDARY_BOSS_RATE = 0.75;
/** Price of a lure, multiplied by the difficulty of the zone: about half of what a run earns */
export const LURE_BASE_PRICE = 60;
export const BOSS_HP_MULTIPLIER = 5;
/** Applied on top of the reward for the extra HP */
export const BOSS_REWARD_MULTIPLIER = 1.5;

// Challenge of a run
/** Applied to the shiny rate of the whole run, on top of the star of the zone */
export const CHALLENGE_SHINY_MULTIPLIER = 2;
/** Compared with a normal boss */
export const GIANT_BOSS_HP_MULTIPLIER = 3;
/** Compared with a normal boss. Below the HP, so that the normal run earns more per hour. */
export const GIANT_BOSS_REWARD_MULTIPLIER = 2;

// Wild Pokémon
export const HP_PER_BASE_HP = 0.5;
/** Share of encounters reserved for the Pokémon of the zone not caught yet */
export const MISSING_ENCOUNTER_RATE = 0.5;
export const SHINY_RATE = 1 / 100;
/** In a zone where every non-legendary species is caught, boss included */
export const STAR_SHINY_RATE = 2 / 100;

// Stars of a zone
/** Species to own as a shiny, legendary ones included */
export const SHINY_STAR_SPECIES = 5;

// Money
export const MONEY_PER_HP = 0.2;

// Click damage: the only damage. Each tap deals a share of the team power against the opponent, so
// the types count.
export const BASE_CLICK_DAMAGE = 1;
/** Share of the team power dealt by each tap, before the upgrades */
export const CLICK_TEAM_POWER_SHARE = 0.25;
/** Added to that share by each click upgrade */
export const CLICK_SHARE_PER_LEVEL = 0.01;
export const CLICK_UPGRADE_BASE_COST = 10;
export const CLICK_UPGRADE_COST_GROWTH = 1.25;

// Team power: it only makes the taps stronger
/** Most Pokémon in a team */
export const TEAM_SIZE = 6;
/** Applied to what the members of the team bring */
export const TEAM_POWER_MULTIPLIER = 2.68;
/** Added to the team power for each species caught, in the team or not, legendary ones included */
export const COLLECTION_BONUS_PER_SPECIES = 0.01;
export const POWER_PER_ATTACK = 0.01;
/** A shiny counts as this many normal copies. */
export const SHINY_COPIES = 10;

// Evolution
/** Normal copies of the base form spent by an evolution. The base form always keeps a copy. */
export const EVOLUTION_COST = 3;

// Shiny lab: turns SHINY_COPIES normal copies into a shiny, so the team power stays the same
/** Multiplied by the difficulty of the zone of the species */
export const SHINY_BASE_PRICE = 200;

// Trainer cards
/**
 * Price of a pack, multiplied by the difficulty of the last zone of the region. A complete album
 * costs about 16 M₽, and 17 M₽ with every card shiny.
 */
export const CARD_PACK_BASE_PRICE = 100;
/** Copies that make a card shiny. It then leaves the packs. */
export const SHINY_CARD_COPIES = 2;

// Souvenirs
/** Multiplied by the difficulty of the zone: about 5 M₽ for all of them */
export const SOUVENIR_BASE_PRICE = 300;

// Badges
/** Species to catch, before the last badge for the complete Pokédex */
export const POKEDEX_BADGE_TIERS: readonly number[] = [50, 150, 300, 600];
/** Species to own as a shiny */
export const SHINY_BADGE_TIERS: readonly number[] = [1, 5, 20, 75, 250];
/** Legendary species to catch, before the last badge for all of them */
export const LEGENDARY_BADGE_TIERS: readonly number[] = [1, 5, 20, 50];
/** Stars to earn, before the last badge for all of them */
export const STAR_BADGE_TIERS: readonly number[] = [1, 25, 55, 100];

// Player's own card
/** In characters */
export const PROFILE_NAME_MAX_LENGTH = 12;
/** Most trainer cards on display */
export const SHOWCASE_SIZE = 3;

// Types: damage of one attacking type against one defending type. They count for the taps.
export const SUPER_EFFECTIVE_MULTIPLIER = 2;
export const NOT_VERY_EFFECTIVE_MULTIPLIER = 0.5;
/** No damage in the games. Reduced instead, so that no opponent is out of reach. */
export const NO_EFFECT_MULTIPLIER = 0.25;

// Capture
export const MAX_CAPTURE_RATE = 255;
/** Applied before the ball multiplier */
export const MIN_CAPTURE_CHANCE = 0.05;
export const BALL_MULTIPLIERS: Record<Ball, number> = {
  pokeBall: 1,
  superBall: 1.5,
  hyperBall: 2,
  /** Never fails, whatever the Pokémon */
  masterBall: Infinity,
};
/** Multiplied by the difficulty of the zone */
export const BALL_BASE_PRICES: Record<Exclude<PaidBall, "masterBall">, number> = {
  superBall: 15,
  hyperBall: 30,
};
/**
 * The same in every zone, so that a stock bought early is not cheaper. A little more than the
 * Hyper Balls spent on average for a legendary Pokémon at the end of the game.
 */
export const MASTER_BALL_PRICE = 200_000;

// Shop
/** Most balls bought at once with the "Max" quantity, so that a mistake does not cost everything */
export const MAX_BALLS_PER_PURCHASE = 100;
