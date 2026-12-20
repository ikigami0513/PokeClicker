import assert from "node:assert/strict";
import { test } from "node:test";
import { RUN_LENGTH } from "../src/balance.ts";
import { pokedex } from "../src/pokedex.ts";
import { finishCombat } from "../src/progress.ts";
import { isRunOver, pickOpponent, recordCombat, startRun } from "../src/run.ts";
import { createNewSave } from "../src/save.ts";
import type { WildPokemon } from "../src/types.ts";

test("a run has 10 Pokémon of its biome, and only the last one is a boss", () => {
  const save = createNewSave();
  const run = startRun("cave");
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
  assert.ok(opponents.every(({ pokemon }) => pokemon.biome === "cave"));
  assert.ok(opponents.slice(0, -1).every(({ pokemon }) => !pokemon.legendary));
});

test("the summary matches the gains of the run", () => {
  const save = createNewSave();
  save.money = 100;
  const run = startRun("meadow");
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

test("a new run starts from zero", () => {
  assert.deepEqual(startRun("sea"), { biome: "sea", finishedCombats: 0, captures: [], money: 0 });
});
