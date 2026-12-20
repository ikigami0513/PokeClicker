import assert from "node:assert/strict";
import { test } from "node:test";
import { BIOME_IDS, REGION_IDS, ZONES, isSameZone } from "../src/biomes.ts";
import type { BiomeId } from "../src/biomes.ts";
import { pokedex } from "../src/pokedex.ts";

const kanto = pokedex.filter(({ region }) => region === "kanto");

test("the data holds the 1,025 Pokémon, in order", () => {
  assert.deepEqual(
    pokedex.map(({ id }) => id),
    Array.from({ length: 1025 }, (_, index) => index + 1),
  );
});

test("every region has its Pokémon", () => {
  const counts = REGION_IDS.map(
    (region) => pokedex.filter((pokemon) => pokemon.region === region).length,
  );
  assert.deepEqual(counts, [151, 100, 135, 107, 156, 72, 88, 96, 120]);
});

test("every Pokémon lives in one of the 55 zones", () => {
  assert.equal(ZONES.length, 55);
  for (const pokemon of pokedex) {
    assert.ok(ZONES.some((zone) => isSameZone(pokemon, zone)), pokemon.name);
  }
});

test("every zone has at least 8 species and at most 3 legendary Pokémon", () => {
  for (const zone of ZONES) {
    const inhabitants = pokedex.filter((pokemon) => isSameZone(pokemon, zone));
    const legendaries = inhabitants.filter(({ legendary }) => legendary).length;
    const name = `${zone.region}, ${zone.biome}`;
    assert.ok(inhabitants.length - legendaries >= 8, `${name}: too few species`);
    assert.ok(legendaries <= 3, `${name}: too many legendary Pokémon`);
  }
});

test("every Pokémon has one or two different types, main type first", () => {
  for (const pokemon of pokedex) {
    const { types } = pokemon;
    assert.ok(types.length === 1 || types.length === 2, pokemon.name);
    assert.equal(new Set(types).size, types.length, pokemon.name);
  }
  assert.deepEqual(pokedex[0].types, ["grass", "poison"]);
  assert.deepEqual(pokedex[24].types, ["electric"]);
});

test("the Pokémon of Kanto are spread over the biomes as planned", () => {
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
  const legendaries = kanto.filter(({ legendary }) => legendary);
  assert.deepEqual(
    legendaries.map(({ id, biome }) => [id, biome]),
    expected,
  );
});
