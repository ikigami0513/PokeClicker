// Rules of the current fight. Nothing here touches the DOM or the storage.
import type { WildPokemon } from "./types.ts";

export interface Combat {
  wild: WildPokemon;
  /** Remaining HP. Only the taps lower it. */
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
