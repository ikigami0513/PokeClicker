// Rules of the current fight. Nothing here touches the DOM or the storage.
import { MAX_FRAME_SECONDS } from "./balance.ts";
import type { WildPokemon } from "./types.ts";

export interface Combat {
  wild: WildPokemon;
  /** Remaining HP. Can be decimal because of the team DPS. */
  hp: number;
}

export function startCombat(wild: WildPokemon): Combat {
  return { wild, hp: wild.maxHp };
}

export function isOver(combat: Combat): boolean {
  return combat.hp <= 0;
}

/** Returns true only for the blow that knocks the Pokémon out. Later blows do nothing. */
export function dealDamage(combat: Combat, damage: number): boolean {
  if (isOver(combat)) return false;
  combat.hp = Math.max(0, combat.hp - damage);
  return isOver(combat);
}

/** Damage dealt by the team since the previous frame */
export function getPassiveDamage(dps: number, elapsedSeconds: number): number {
  // The first frame can be dated slightly before the loop started.
  return dps * Math.min(Math.max(elapsedSeconds, 0), MAX_FRAME_SECONDS);
}
