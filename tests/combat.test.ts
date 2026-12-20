import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_FRAME_SECONDS } from "../src/balance.ts";
import { dealDamage, getPassiveDamage, isOver, startCombat } from "../src/combat.ts";
import type { WildPokemon } from "../src/types.ts";

const wild: WildPokemon = {
  pokemon: {
    id: 1,
    name: "Test",
    types: ["normal"],
    hp: 20,
    attack: 50,
    captureRate: 45,
    region: "kanto",
    biome: "meadow",
    legendary: false,
  },
  shiny: false,
  boss: false,
  maxHp: 10,
};

/** Team damage after one second at the given frame rate */
function damagePerSecond(dps: number, framesPerSecond: number): number {
  let damage = 0;
  for (let i = 0; i < framesPerSecond; i++) damage += getPassiveDamage(dps, 1 / framesPerSecond);
  return damage;
}

test("a fight starts with full HP", () => {
  const combat = startCombat(wild);
  assert.equal(combat.hp, 10);
  assert.equal(isOver(combat), false);
});

test("a knockout is reported only once", () => {
  const combat = startCombat(wild);
  assert.equal(dealDamage(combat, 9.5), false);
  assert.equal(isOver(combat), false);
  assert.equal(dealDamage(combat, 3), true);
  assert.equal(isOver(combat), true);
  assert.equal(combat.hp, 0);
  assert.equal(dealDamage(combat, 3), false);
  assert.equal(combat.hp, 0);
});

test("team damage does not depend on the frame rate", () => {
  for (const framesPerSecond of [10, 60, 120]) {
    assert.ok(Math.abs(damagePerSecond(12, framesPerSecond) - 12) < 1e-9);
  }
});

test("a long pause counts as one short frame", () => {
  assert.equal(getPassiveDamage(10, 600), 10 * MAX_FRAME_SECONDS);
});

test("time never goes backwards", () => {
  assert.equal(getPassiveDamage(10, -0.01), 0);
});
