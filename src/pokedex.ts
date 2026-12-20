// Every Pokémon, from the generated data.
import { isBiomeId, isRegionId } from "./biomes.ts";
import data from "./data/pokemon.json" with { type: "json" };
import type { Pokemon } from "./types.ts";

// TypeScript reads the regions and biomes of the JSON file as plain strings, so they are
// checked here.
export const allPokemon: readonly Pokemon[] = data.map((entry) => {
  const { region, biome } = entry;
  if (!isRegionId(region)) throw new Error(`Unknown region "${region}" for Pokémon ${entry.id}`);
  if (!isBiomeId(biome)) throw new Error(`Unknown biome "${biome}" for Pokémon ${entry.id}`);
  return { ...entry, region, biome };
});

/** Pokémon of the game: only Kanto, until PC-11 adds the other regions to the world menu. */
export const pokedex: readonly Pokemon[] = allPokemon.filter(({ region }) => region === "kanto");
