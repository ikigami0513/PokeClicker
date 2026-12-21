// Rules of a run: several wild Pokémon of one zone, then a boss. Nothing here touches the
// DOM or the storage. A run is not saved: reloading the page loses it, but not its gains.
import { RUN_LENGTH } from "./balance.ts";
import type { Zone } from "./biomes.ts";
import { pickBoss, pickWildPokemon } from "./game.ts";
import type { Random } from "./game.ts";
import type { CombatResult } from "./progress.ts";
import type { Challenge, Collection, Pokemon, WildPokemon } from "./types.ts";

export interface Run {
  /** Never changes during the run */
  readonly zone: Zone;
  /** Paid at the start: raises the chance of a legendary boss */
  readonly lure: boolean;
  /** Chosen before the start, null for a normal run */
  readonly challenge: Challenge | null;
  finishedCombats: number;
  captures: WildPokemon[];
  /** Money earned in the fights of the run. Purchases are not deducted. */
  money: number;
}

export function startRun(
  zone: Zone,
  lure = false,
  challenge: Challenge | null = null,
): Run {
  return { zone, lure, challenge, finishedCombats: 0, captures: [], money: 0 };
}

export function isRunOver(run: Run): boolean {
  return run.finishedCombats >= RUN_LENGTH;
}

/** Picks the Pokémon of the next fight. The last one is the boss. */
export function pickOpponent(
  run: Run,
  pokedex: readonly Pokemon[],
  collection: Collection,
  random: Random = Math.random,
): WildPokemon {
  return run.finishedCombats === RUN_LENGTH - 1
    ? pickBoss(pokedex, run.zone, collection, random, run.lure, run.challenge)
    : pickWildPokemon(pokedex, run.zone, collection, random, run.challenge);
}

/** Adds a finished fight to the run. Call it once per knockout. */
export function recordCombat(run: Run, wild: WildPokemon, result: CombatResult): void {
  run.finishedCombats++;
  run.money += result.reward;
  if (result.captured) run.captures.push(wild);
}
