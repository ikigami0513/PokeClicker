import assert from "node:assert/strict";
import { test } from "node:test";
import { RUN_LENGTH } from "../src/balance.ts";
import { isSameZone } from "../src/biomes.ts";
import type { Zone } from "../src/biomes.ts";
import { pokedex } from "../src/pokedex.ts";
import { finishCombat } from "../src/progress.ts";
import { isRunOver, pickOpponent, recordCombat, startRun } from "../src/run.ts";
import { createNewSave } from "../src/save.ts";
import type { Challenge, WildPokemon } from "../src/types.ts";

test("a run has 10 Pokémon of its zone, and only the last one is a boss", () => {
  const save = createNewSave();
  // Every region has caves, so the region matters too.
  const zone: Zone = { region: "johto", biome: "cave" };
  const run = startRun(zone);
  const opponents: WildPokemon[] = [];
  while (!isRunOver(run)) {
    const wild = pickOpponent(run, pokedex, save.collection);
    opponents.push(wild);
    recordCombat(run, wild, finishCombat(save, wild, "pokeBall"));
  }

  assert.equal(RUN_LENGTH, 10);
  assert.deepEqual(
    opponents.map(({ boss }) => boss),
    [...Array<boolean>(9).fill(false), true],
  );
  assert.ok(opponents.every(({ pokemon }) => isSameZone(pokemon, zone)));
  assert.ok(opponents.slice(0, -1).every(({ pokemon }) => !pokemon.legendary));
});

test("the summary matches the gains of the run", () => {
  const save = createNewSave();
  save.money = 100;
  const run = startRun({ region: "kanto", biome: "meadow" });
  const captured: WildPokemon[] = [];
  for (let i = 0; i < RUN_LENGTH; i++) {
    const wild = pickOpponent(run, pokedex, save.collection);
    // At least one capture out of two: the most common Pokémon cannot escape.
    const result = finishCombat(save, wild, "pokeBall", () => (i % 2 === 0 ? 0 : 0.9999));
    if (result.captured) captured.push(wild);
    recordCombat(run, wild, result);
  }

  assert.equal(run.money, save.money - 100);
  assert.deepEqual(run.captures, captured);
});

test("a lure raises the chance of a legendary boss, only for its run", () => {
  const zone: Zone = { region: "kanto", biome: "sea" };
  const isBossLegendary = (lure: boolean, value: number): boolean => {
    const run = startRun(zone, lure);
    run.finishedCombats = RUN_LENGTH - 1;
    return pickOpponent(run, pokedex, {}, () => value).pokemon.legendary;
  };
  assert.equal(isBossLegendary(true, 0.749), true);
  assert.equal(isBossLegendary(true, 0.75), false);
  assert.equal(isBossLegendary(false, 0.249), true);
  assert.equal(isBossLegendary(false, 0.25), false);
});

test("a challenge applies to every fight of its run, but only the boss is a giant", () => {
  const zone: Zone = { region: "kanto", biome: "sea" };
  const pick = (challenge: Challenge | null, finishedCombats: number): WildPokemon => {
    const run = startRun(zone, false, challenge);
    run.finishedCombats = finishedCombats;
    // Below twice the shiny rate, but above the normal one
    const values = [0.99, 0, 0.015];
    return pickOpponent(run, pokedex, {}, () => values.shift() ?? 0);
  };
  const giantBoss: Challenge = { kind: "giantBoss" };
  const singleType: Challenge = { kind: "singleType", type: "fire" };
  for (const finishedCombats of [0, RUN_LENGTH - 1]) {
    const normal = pick(null, finishedCombats);
    const giant = pick(giantBoss, finishedCombats);
    assert.equal(normal.shiny, false);
    assert.equal(giant.shiny, true);
    assert.equal(giant.maxHp, normal.maxHp * (normal.boss ? 3 : 1));
    assert.deepEqual(pick(singleType, finishedCombats), { ...normal, shiny: true });
  }
});

test("a new run starts from zero", () => {
  const zone: Zone = { region: "kanto", biome: "sea" };
  const run = { zone, lure: false, challenge: null, finishedCombats: 0, captures: [], money: 0 };
  assert.deepEqual(startRun(zone), run);
});
