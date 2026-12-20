import assert from "node:assert/strict";
import { test } from "node:test";
import { dealDamage, isOver, startCombat } from "../src/combat.ts";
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
