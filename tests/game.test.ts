import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getBallPrice,
  getCaptureChance,
  getClickDamage,
  getClickUpgradeCost,
  getDifficulty,
  getMaxHp,
  getPokedexProgress,
  getReward,
  getTeamDps,
  pickWildPokemon,
  rollCapture,
} from "../src/game.ts";
import type { Random } from "../src/game.ts";
import type { Pokemon } from "../src/types.ts";

const common: Pokemon = { id: 1, name: "Common", hp: 40, attack: 100, captureRate: 255 };
const medium: Pokemon = { id: 2, name: "Medium", hp: 60, attack: 50, captureRate: 51 };
const legendary: Pokemon = { id: 3, name: "Legendary", hp: 106, attack: 154, captureRate: 3 };
const pokedex = [common, medium, legendary];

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

test("difficulty grows with species, not with copies", () => {
  assert.equal(getDifficulty({}), 1);
  assert.equal(getDifficulty({ 1: { normal: 9, shiny: 2 } }), 1.5);
  assert.equal(getDifficulty({ 1: { normal: 1, shiny: 0 }, 2: { normal: 0, shiny: 1 } }), 2);
  assert.equal(getDifficulty({ 1: { normal: 0, shiny: 0 } }), 1);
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

test("HP and rewards grow with the difficulty", () => {
  assert.equal(getMaxHp(common, 1), 20);
  assert.equal(getMaxHp(common, 1.5), 30);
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

test("ball prices follow the difficulty", () => {
  assert.equal(getBallPrice("superBall", 1), 15);
  assert.equal(getBallPrice("hyperBall", 2), 60);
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
test("half of the encounters are reserved for missing Pokémon", () => {
  const collection = { 1: { normal: 1, shiny: 0 } };
  assert.equal(pickWildPokemon(pokedex, collection, sequence(0.49, 0, 0.5)).pokemon, medium);
  assert.equal(pickWildPokemon(pokedex, collection, sequence(0.5, 0, 0.5)).pokemon, common);
});

test("a complete collection still gives encounters", () => {
  const count = { normal: 1, shiny: 0 };
  const wild = pickWildPokemon(pokedex, { 1: count, 2: count, 3: count }, sequence(0.99, 0.5));
  assert.deepEqual(wild, { pokemon: legendary, shiny: false, maxHp: 133 });
});

test("one encounter out of 100 is shiny", () => {
  assert.equal(pickWildPokemon(pokedex, {}, sequence(0, 0, 0.009)).shiny, true);
  assert.equal(pickWildPokemon(pokedex, {}, sequence(0, 0, 0.01)).shiny, false);
});
