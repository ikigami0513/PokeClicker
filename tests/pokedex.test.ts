import assert from "node:assert/strict";
import { test } from "node:test";
import { BIOME_IDS } from "../src/biomes.ts";
import type { BiomeId } from "../src/biomes.ts";
import { pokedex } from "../src/pokedex.ts";

test("the Pokémon of Kanto are spread over the biomes as planned", () => {
  const kanto = pokedex.filter(({ id }) => id <= 151);
  const counts = BIOME_IDS.map((biome) => kanto.filter((pokemon) => pokemon.biome === biome).length);
  assert.deepEqual(counts, [35, 22, 19, 23, 17, 19, 16]);
});

test("the legendary Pokémon of Kanto live in the planned biomes", () => {
  const expected: [number, BiomeId][] = [
    [144, "sea"],
    [145, "city"],
    [146, "mountain"],
    [150, "cave"],
    [151, "forest"],
  ];
  const legendaries = pokedex.filter(({ id, legendary }) => id <= 151 && legendary);
  assert.deepEqual(
    legendaries.map(({ id, biome }) => [id, biome]),
    expected,
  );
});
