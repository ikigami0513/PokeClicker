// Every Pokémon of the game, from the generated data.
import { isBiomeId } from "./biomes.ts";
import data from "./data/pokemon.json" with { type: "json" };
import type { Pokemon } from "./types.ts";

// TypeScript reads the biomes of the JSON file as plain strings, so they are checked here.
export const pokedex: readonly Pokemon[] = data.map((entry) => {
  const { biome } = entry;
  if (!isBiomeId(biome)) throw new Error(`Unknown biome "${biome}" for Pokémon ${entry.id}`);
  return { ...entry, biome };
});
