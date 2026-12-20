import type { Ball, PaidBall } from "./types.ts";

// Difficulty: 1 for a new game, then grows with each new species caught.
export const DIFFICULTY_PER_SPECIES = 0.5;

// Fight
/** Time between a knockout and the next fight */
export const NEXT_FIGHT_DELAY_MS = 1000;
/** Longest time one frame can count for, so that a paused tab earns nothing */
export const MAX_FRAME_SECONDS = 0.25;

// Wild Pokémon
export const HP_PER_BASE_HP = 0.5;
/** Share of encounters reserved for Pokémon not caught yet */
export const MISSING_ENCOUNTER_RATE = 0.5;
export const SHINY_RATE = 1 / 100;

// Money
export const MONEY_PER_HP = 0.2;

// Click damage
export const BASE_CLICK_DAMAGE = 1;
export const CLICK_DAMAGE_PER_LEVEL = 1;
export const CLICK_UPGRADE_BASE_COST = 10;
export const CLICK_UPGRADE_COST_GROWTH = 1.25;

// Team DPS
export const DPS_PER_ATTACK = 0.01;
/** A shiny counts as this many normal copies. */
export const SHINY_COPIES = 10;

// Capture
export const MAX_CAPTURE_RATE = 255;
/** Applied before the ball multiplier */
export const MIN_CAPTURE_CHANCE = 0.05;
export const BALL_MULTIPLIERS: Record<Ball, number> = {
  pokeBall: 1,
  superBall: 1.5,
  hyperBall: 2,
};
/** Multiplied by the difficulty */
export const BALL_BASE_PRICES: Record<PaidBall, number> = {
  superBall: 15,
  hyperBall: 30,
};
