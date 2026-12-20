import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getBallPrice,
  getCaptureChance,
  getClickDamage,
  getClickUpgradeCost,
  getCurrentBiome,
  getMaxHp,
  getPokedexProgress,
  getReward,
  getTeamDps,
  pickWildPokemon,
  rollCapture,
} from "../src/game.ts";
import type { Random } from "../src/game.ts";
import type { Pokemon } from "../src/types.ts";

const common: Pokemon = {
  id: 1,
  name: "Common",
  hp: 40,
  attack: 100,
  captureRate: 255,
  biome: "meadow",
  legendary: false,
};
const medium: Pokemon = { ...common, id: 2, name: "Medium", hp: 60, attack: 50, captureRate: 51 };
const legendary: Pokemon = {
  id: 3,
  name: "Legendary",
  hp: 106,
  attack: 154,
  captureRate: 3,
  biome: "sea",
  legendary: true,
};
const pokedex = [common, medium, legendary];
const caught = { normal: 1, shiny: 0 };

/** Returns the given values in order, and fails if more are requested. */
function sequence(...values: number[]): Random {
  return () => {
    const value = values.shift();
    if (value === undefined) throw new Error("Unexpected random call");
    return value;
  };
}

function assertClose(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} should be close to ${expected}`);
}

test("the current biome is the first one with a missing Pokémon", () => {
  assert.equal(getCurrentBiome(pokedex, {}), "meadow");
  assert.equal(getCurrentBiome(pokedex, { 1: caught, 3: caught }), "meadow");
  assert.equal(getCurrentBiome(pokedex, { 1: caught, 2: { normal: 0, shiny: 0 } }), "meadow");
  assert.equal(getCurrentBiome(pokedex, { 1: caught, 2: { normal: 0, shiny: 1 } }), "sea");
});

test("a complete collection stays in the last biome", () => {
  assert.equal(getCurrentBiome(pokedex, { 1: caught, 2: caught, 3: caught }), "sea");
});

test("progress counts species and ignores Pokémon outside the Pokédex", () => {
  assert.deepEqual(getPokedexProgress(pokedex, {}), { caught: 0, shiny: 0, total: 3 });
  const collection = {
    1: { normal: 5, shiny: 0 },
    2: { normal: 0, shiny: 2 },
    3: { normal: 0, shiny: 0 },
    1025: { normal: 1, shiny: 1 },
  };
  assert.deepEqual(getPokedexProgress(pokedex, collection), { caught: 2, shiny: 1, total: 3 });
});

test("HP and rewards grow with the difficulty of the biome", () => {
  assert.equal(getMaxHp(common), 40);
  assert.equal(getMaxHp({ ...common, biome: "forest" }), 300);
  assert.equal(getReward(20), 4);
  assert.equal(getReward(1), 1);
});

test("click upgrades add damage and cost more each time", () => {
  assert.equal(getClickDamage({ clickLevel: 0 }), 1);
  assert.equal(getClickDamage({ clickLevel: 3 }), 4);
  assert.equal(getClickUpgradeCost({ clickLevel: 0 }), 10);
  assert.equal(getClickUpgradeCost({ clickLevel: 1 }), 13);
});

test("copies and shinies strengthen the team", () => {
  assert.equal(getTeamDps(pokedex, {}), 0);
  assertClose(getTeamDps(pokedex, { 1: { normal: 1, shiny: 0 } }), 1);
  assertClose(getTeamDps(pokedex, { 1: { normal: 4, shiny: 0 } }), 2);
  assertClose(getTeamDps(pokedex, { 1: { normal: 0, shiny: 1 } }), Math.sqrt(10));
  assertClose(
    getTeamDps(pokedex, { 1: { normal: 1, shiny: 0 }, 2: { normal: 1, shiny: 0 } }),
    1.5,
  );
});

test("ball prices follow the difficulty of the biome", () => {
  assert.equal(getBallPrice("superBall", "meadow"), 30);
  assert.equal(getBallPrice("hyperBall", "forest"), 450);
});

test("capture chance has a minimum and a maximum", () => {
  assertClose(getCaptureChance(medium, "pokeBall"), 0.2);
  assertClose(getCaptureChance(medium, "superBall"), 0.3);
  assertClose(getCaptureChance(legendary, "pokeBall"), 0.05);
  assertClose(getCaptureChance(legendary, "hyperBall"), 0.1);
  assert.equal(getCaptureChance(common, "hyperBall"), 1);
});

test("capture succeeds only below the chance", () => {
  assert.equal(rollCapture(medium, "pokeBall", sequence(0.19)), true);
  assert.equal(rollCapture(medium, "pokeBall", sequence(0.21)), false);
  assert.equal(rollCapture(common, "pokeBall", sequence(0.999)), true);
});

// Random calls: missing or not, then index, then shiny.
test("half of the encounters are reserved for the missing Pokémon of the biome", () => {
  const collection = { 1: caught };
  const pick = (...values: number[]): Pokemon =>
    pickWildPokemon(pokedex, "meadow", collection, sequence(...values)).pokemon;
  // Index 0.99 is the last candidate: never the legendary, missing but in another biome.
  assert.equal(pick(0.49, 0, 0.5), medium);
  assert.equal(pick(0.49, 0.99, 0.5), medium);
  assert.equal(pick(0.5, 0, 0.5), common);
  assert.equal(pick(0.5, 0.99, 0.5), medium);
});

test("a complete biome still gives encounters", () => {
  const wild = pickWildPokemon(pokedex, "sea", { 3: caught }, sequence(0.99, 0.5));
  assert.deepEqual(wild, { pokemon: legendary, shiny: false, maxHp: 5300 });
});

test("one encounter out of 100 is shiny", () => {
  assert.equal(pickWildPokemon(pokedex, "meadow", {}, sequence(0, 0, 0.009)).shiny, true);
  assert.equal(pickWildPokemon(pokedex, "meadow", {}, sequence(0, 0, 0.01)).shiny, false);
});
