import assert from "node:assert/strict";
import { test } from "node:test";
import { BIOME_IDS, REGION_IDS } from "../src/biomes.ts";
import type { BiomeId } from "../src/biomes.ts";
import { allPokemon, pokedex } from "../src/pokedex.ts";

test("the data holds the 1,025 Pokémon, in order", () => {
  assert.deepEqual(
    allPokemon.map(({ id }) => id),
    Array.from({ length: 1025 }, (_, index) => index + 1),
  );
});

test("every region has its Pokémon", () => {
  const counts = REGION_IDS.map(
    (region) => allPokemon.filter((pokemon) => pokemon.region === region).length,
  );
  assert.deepEqual(counts, [151, 100, 135, 107, 156, 72, 88, 96, 120]);
});

test("the game only uses Kanto for now", () => {
  assert.deepEqual(pokedex, allPokemon.slice(0, 151));
});

test("every biome has at least 8 species and at most 3 legendary Pokémon", () => {
  for (const region of REGION_IDS) {
    for (const biome of BIOME_IDS) {
      const inhabitants = allPokemon.filter(
        (pokemon) => pokemon.region === region && pokemon.biome === biome,
      );
      // Only Kanto separates the sea from the shore.
      if (biome === "sea" && region !== "kanto") {
        assert.equal(inhabitants.length, 0, region);
        continue;
      }
      const legendaries = inhabitants.filter(({ legendary }) => legendary).length;
      assert.ok(inhabitants.length - legendaries >= 8, `${region}, ${biome}: too few species`);
      assert.ok(legendaries <= 3, `${region}, ${biome}: too many legendary Pokémon`);
    }
  }
});

test("the Pokémon of Kanto are spread over the biomes as planned", () => {
  const counts = BIOME_IDS.map((biome) => pokedex.filter((pokemon) => pokemon.biome === biome).length);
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
  const legendaries = pokedex.filter(({ legendary }) => legendary);
  assert.deepEqual(
    legendaries.map(({ id, biome }) => [id, biome]),
    expected,
  );
});
