import assert from "node:assert/strict";
import { test } from "node:test";
import { buy, finishCombat, getPrice, getUsableBall } from "../src/progress.ts";
import { createNewSave } from "../src/save.ts";
import type { WildPokemon } from "../src/types.ts";

// Capture chance: 0.2 with a Poké Ball, 0.3 with a Super Ball, 0.4 with a Hyper Ball.
const wild: WildPokemon = {
  pokemon: { id: 2, name: "Medium", hp: 60, attack: 50, captureRate: 51 },
  shiny: false,
  maxHp: 30,
};

test("a capture adds a copy and gives the reward", () => {
  const save = createNewSave();
  assert.deepEqual(finishCombat(save, wild, "pokeBall", () => 0.19), { captured: true, reward: 6 });
  assert.equal(save.money, 6);
  assert.deepEqual(save.collection, { 2: { normal: 1, shiny: 0 } });

  finishCombat(save, { ...wild, shiny: true }, "pokeBall", () => 0);
  assert.equal(save.money, 12);
  assert.deepEqual(save.collection, { 2: { normal: 1, shiny: 1 } });
});

test("a failed capture still gives the reward", () => {
  const save = createNewSave();
  assert.deepEqual(finishCombat(save, wild, "pokeBall", () => 0.2), { captured: false, reward: 6 });
  assert.equal(save.money, 6);
  assert.deepEqual(save.collection, {});
});

test("a paid ball is used at each attempt, even a failed one", () => {
  const save = createNewSave();
  save.balls = { superBall: 2, hyperBall: 1 };
  assert.equal(finishCombat(save, wild, "superBall", () => 0.29).captured, true);
  assert.equal(finishCombat(save, wild, "superBall", () => 0.31).captured, false);
  assert.deepEqual(save.balls, { superBall: 0, hyperBall: 1 });
});

test("a ball out of stock is replaced by the Poké Ball", () => {
  assert.equal(getUsableBall({ superBall: 1, hyperBall: 0 }, "superBall"), "superBall");
  assert.equal(getUsableBall({ superBall: 1, hyperBall: 0 }, "hyperBall"), "pokeBall");

  const save = createNewSave();
  assert.equal(finishCombat(save, wild, "hyperBall", () => 0.3).captured, false);
  assert.deepEqual(save.balls, { superBall: 0, hyperBall: 0 });
});

test("a purchase takes the exact price", () => {
  const save = createNewSave();
  save.money = 10 + 15 + 30;
  assert.equal(buy(save, "clickUpgrade"), true);
  assert.equal(buy(save, "superBall"), true);
  assert.equal(buy(save, "hyperBall"), true);
  assert.equal(save.money, 0);
  assert.equal(save.upgrades.clickLevel, 1);
  assert.deepEqual(save.balls, { superBall: 1, hyperBall: 1 });
});

test("a purchase without enough money changes nothing", () => {
  for (const item of ["clickUpgrade", "superBall", "hyperBall"] as const) {
    const save = createNewSave();
    save.money = getPrice(save, item) - 1;
    const before = structuredClone(save);
    assert.equal(buy(save, item), false);
    assert.deepEqual(save, before);
  }
});

test("ball prices follow the collection", () => {
  const save = createNewSave();
  save.collection = { 1: { normal: 1, shiny: 0 }, 2: { normal: 1, shiny: 0 } };
  assert.equal(getPrice(save, "superBall"), 30);
  assert.equal(getPrice(save, "clickUpgrade"), 10);
});
