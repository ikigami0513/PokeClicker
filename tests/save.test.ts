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
  version: 1,
  money: 250,
  upgrades: { clickLevel: 4 },
  balls: { superBall: 2, hyperBall: 1 },
  // 1025 is outside the current Pokédex but must stay valid.
  collection: { 25: { normal: 3, shiny: 1 }, 1025: { normal: 1, shiny: 0 } },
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

test("invalid data is rejected", () => {
  const invalidSaves: unknown[] = [
    null,
    [],
    { ...save, version: undefined },
    { ...save, version: 2 },
    { ...save, money: -1 },
    { ...save, money: "250" },
    { ...save, upgrades: {} },
    { ...save, balls: { superBall: 1 } },
    { ...save, collection: [] },
    { ...save, collection: { pikachu: { normal: 1, shiny: 0 } } },
    { ...save, collection: { 25: { normal: 1.5, shiny: 0 } } },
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
