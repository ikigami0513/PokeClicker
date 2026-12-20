// Every Pokémon, from the generated data.
import { isBiomeId, isRegionId } from "./biomes.ts";
import data from "./data/pokemon.json" with { type: "json" };
import { isTypeId } from "./pokemon-types.ts";
import type { Pokemon } from "./types.ts";

// TypeScript reads the regions, biomes and types of the JSON file as plain strings, so they are
// checked here.
export const pokedex: readonly Pokemon[] = data.map((entry) => {
  const { region, biome, types } = entry;
  if (!isRegionId(region)) throw new Error(`Unknown region "${region}" for Pokémon ${entry.id}`);
  if (!isBiomeId(biome)) throw new Error(`Unknown biome "${biome}" for Pokémon ${entry.id}`);
  if (!types.every(isTypeId)) throw new Error(`Unknown type for Pokémon ${entry.id}`);
  return { ...entry, region, biome, types };
});
