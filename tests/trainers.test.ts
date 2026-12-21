import assert from "node:assert/strict";
import { test } from "node:test";
import { REGION_IDS } from "../src/biomes.ts";
import { pokedex } from "../src/pokedex.ts";
import { trainers } from "../src/trainers.ts";

test("every region has its cards", () => {
  const counts = REGION_IDS.map(
    (region) => trainers.filter((trainer) => trainer.region === region).length,
  );
  assert.deepEqual(counts, [19, 20, 26, 25, 32, 24, 25, 24, 34]);
});

test("the ids, the names and the artworks are unique", () => {
  for (const key of ["id", "name", "artwork"] as const) {
    assert.equal(new Set(trainers.map((trainer) => trainer[key])).size, trainers.length, key);
  }
});

test("every id is a valid file name, accepted by the save", () => {
  for (const { id } of trainers) assert.match(id, /^[a-z]+(-[a-z]+)*$/);
});

test("every emblematic Pokémon is in the Pokédex", () => {
  for (const { name, pokemon } of trainers) assert.ok(pokedex.includes(pokemon), name);
});

test("every trainer has a role and an artwork", () => {
  for (const { name, role, artwork } of trainers) {
    assert.notEqual(role, "", name);
    assert.match(artwork, /\.png$/, name);
  }
});
