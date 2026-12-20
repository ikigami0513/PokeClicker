import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { BACKUP_KEY, SAVE_KEY, createNewSave, loadGame, parseSave, saveGame } from "../src/save.ts";
import type { SaveData } from "../src/types.ts";

// Minimal replacement for the browser storage, which Node does not provide by default.
const stored = new Map<string, string>();
let storageBlocked = false;

function checkAccess(): void {
  if (storageBlocked) throw new Error("Storage blocked");
}

Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem(key: string): string | null {
      checkAccess();
      return stored.get(key) ?? null;
    },
    setItem(key: string, text: string): void {
      checkAccess();
      stored.set(key, text);
    },
  },
});

// Hide the expected warnings from the test report.
mock.method(console, "warn", () => {});

beforeEach(() => {
  stored.clear();
  storageBlocked = false;
});

const save: SaveData = {
  version: 2,
  money: 250,
  upgrades: { clickLevel: 4 },
  balls: { superBall: 2, hyperBall: 1 },
  collection: { 25: { normal: 3, shiny: 1 }, 1025: { normal: 1, shiny: 0 } },
  team: [1025],
};

test("a saved game is loaded unchanged", () => {
  saveGame(save);
  assert.deepEqual(loadGame(), save);
});

test("a missing save starts a new game without a backup", () => {
  assert.deepEqual(loadGame(), createNewSave());
  assert.equal(stored.has(BACKUP_KEY), false);
});

test("an unreadable save starts a new game and is backed up", () => {
  stored.set(SAVE_KEY, "{broken");
  assert.deepEqual(loadGame(), createNewSave());
  assert.equal(stored.get(BACKUP_KEY), "{broken");
});

test("a version 1 save keeps its progress, with the strongest species as a team", () => {
  const { team, ...oldSave } = { ...save, version: 1 };
  // Pikachu: 55 attack and 13 copies. Pêchaminus: 88 attack and 1 copy.
  assert.deepEqual(parseSave(JSON.stringify(oldSave)), { ...save, team: [25, 1025] });
  assert.equal(team.length, 1);
});

test("a team keeps only distinct, caught Pokémon, 6 at most", () => {
  const collection = Object.fromEntries(
    [1, 2, 3, 4, 5, 6, 7].map((id) => [id, { normal: 1, shiny: 0 }]),
  );
  const parse = (team: number[]): number[] | undefined =>
    parseSave(JSON.stringify({ ...save, collection, team }))?.team;
  assert.deepEqual(parse([3, 3, 1, 99, 2000]), [3, 1]);
  assert.deepEqual(parse([7, 6, 5, 4, 3, 2, 1]), [7, 6, 5, 4, 3, 2]);
});

test("invalid data is rejected", () => {
  const invalidSaves: unknown[] = [
    null,
    [],
    { ...save, version: undefined },
    { ...save, version: 3 },
    { ...save, money: -1 },
    { ...save, money: "250" },
    { ...save, upgrades: {} },
    { ...save, balls: { superBall: 1 } },
    { ...save, collection: [] },
    { ...save, collection: { pikachu: { normal: 1, shiny: 0 } } },
    { ...save, collection: { 25: { normal: 1.5, shiny: 0 } } },
    { ...save, team: undefined },
    { ...save, team: "25" },
    { ...save, team: [25.5] },
  ];
  for (const invalidSave of invalidSaves) {
    const text = JSON.stringify(invalidSave);
    assert.equal(parseSave(text), null, text);
  }
});

test("a blocked storage does not crash the game", () => {
  storageBlocked = true;
  assert.deepEqual(loadGame(), createNewSave());
  assert.doesNotThrow(() => saveGame(save));
});
