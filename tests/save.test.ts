import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import {
  BACKUP_KEY,
  REPLACED_KEY,
  SAVE_KEY,
  createNewSave,
  formatSave,
  importGame,
  loadGame,
  loadReplacedGame,
  parseSave,
  saveGame,
} from "../src/save.ts";
import { createProfile } from "../src/profile.ts";
import type { SaveData } from "../src/types.ts";

// Minimal replacement for the browser storage, which Node does not provide by default.
const stored = new Map<string, string>();
let storageBlocked = false;
/** Key that the storage refuses to write, as if it were full */
let refusedKey: string | null = null;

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
      if (key === refusedKey) throw new Error("Storage full");
      stored.set(key, text);
    },
  },
});

// Hide the expected warnings from the test report.
mock.method(console, "warn", () => {});

beforeEach(() => {
  stored.clear();
  storageBlocked = false;
  refusedKey = null;
});

const save: SaveData = {
  version: 6,
  money: 250,
  upgrades: { clickLevel: 4 },
  balls: { superBall: 2, hyperBall: 1, masterBall: 3 },
  collection: { 25: { normal: 3, shiny: 1 }, 1025: { normal: 1, shiny: 0 } },
  team: [1025],
  cards: { pierre: 2, "levy-tatia": 1 },
  souvenirs: ["kanto-meadow", "kanto-forest"],
  profile: {
    name: "Red",
    favorite: 25,
    title: "pierre",
    backdrop: "levy-tatia",
    frame: "shiny-1",
    showcase: ["levy-tatia", "pierre"],
    souvenir: "kanto-forest",
  },
};

/** Before version 6 */
const oldBalls = { superBall: 2, hyperBall: 1 };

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
  const { team, cards, souvenirs, profile, ...oldSave } = { ...save, version: 1, balls: oldBalls };
  // Pikachu: 55 attack and 13 copies. Pêchaminus: 88 attack and 1 copy.
  assert.deepEqual(parseSave(JSON.stringify(oldSave)), {
    ...save,
    balls: { ...oldBalls, masterBall: 0 },
    team: [25, 1025],
    cards: {},
    souvenirs: [],
    profile: createProfile(),
  });
  assert.equal(team.length, 1);
  assert.equal(Object.keys(cards).length, 2);
  assert.equal(souvenirs.length, 2);
  assert.equal(profile.name, "Red");
});

test("a version 2 save keeps its progress, with an empty album", () => {
  const { cards, souvenirs, profile, ...oldSave } = { ...save, version: 2, balls: oldBalls };
  assert.deepEqual(parseSave(JSON.stringify(oldSave)), {
    ...save,
    balls: { ...oldBalls, masterBall: 0 },
    cards: {},
    souvenirs: [],
    profile: createProfile(),
  });
  assert.equal(Object.keys(cards).length, 2);
  assert.equal(souvenirs.length, 2);
  assert.equal(profile.name, "Red");
});

test("a version 3 save keeps its progress and its album, with a default card", () => {
  const { souvenirs, profile, ...oldSave } = { ...save, version: 3, balls: oldBalls };
  assert.deepEqual(parseSave(JSON.stringify(oldSave)), {
    ...save,
    balls: { ...oldBalls, masterBall: 0 },
    souvenirs: [],
    profile: createProfile(),
  });
  assert.equal(souvenirs.length, 2);
  assert.equal(profile.name, "Red");
});

test("a version 4 save keeps its progress and the player's card, without any souvenir", () => {
  const { souvenirs, profile, ...oldSave } = { ...save, version: 4, balls: oldBalls };
  const { souvenir, ...oldProfile } = profile;
  assert.deepEqual(parseSave(JSON.stringify({ ...oldSave, profile: oldProfile })), {
    ...save,
    balls: { ...oldBalls, masterBall: 0 },
    souvenirs: [],
    profile: { ...profile, souvenir: null },
  });
  assert.equal(souvenirs.length, 2);
  assert.equal(souvenir, "kanto-forest");
});

test("a version 5 save loses nothing, and starts without any Master Ball", () => {
  assert.deepEqual(parseSave(JSON.stringify({ ...save, version: 5, balls: oldBalls })), {
    ...save,
    balls: { ...oldBalls, masterBall: 0 },
  });
});

test("an invalid choice of the player's card is the default, without losing the save", () => {
  const parse = (profile: unknown): SaveData | null =>
    parseSave(JSON.stringify({ ...save, profile }));
  const invalidProfiles: unknown[] = [
    {},
    { name: 5, favorite: "25", title: 1, backdrop: [], frame: {}, showcase: "pierre", souvenir: 7 },
    // Unknown, then known but not unlocked
    { favorite: 2000, title: "inconnu", backdrop: "inconnu", frame: "x", showcase: ["x", 3] },
    { favorite: 1, title: "red", backdrop: "red", frame: "shiny-5", showcase: ["red"] },
    { souvenir: "inconnu" },
    { souvenir: "kanto-shore" },
  ];
  for (const profile of invalidProfiles) {
    assert.deepEqual(parse(profile), { ...save, profile: createProfile() });
  }
  // The valid choices stay.
  assert.deepEqual(parse({ ...save.profile, frame: "x" })?.profile, {
    ...save.profile,
    frame: null,
  });
});

test("the card of an unknown trainer is kept", () => {
  const cards = { pierre: 1, inconnu: 3 };
  assert.deepEqual(parseSave(JSON.stringify({ ...save, cards }))?.cards, cards);
});

test("an unknown souvenir is kept, but not a duplicate", () => {
  const parse = (souvenirs: string[]): string[] | undefined =>
    parseSave(JSON.stringify({ ...save, souvenirs }))?.souvenirs;
  assert.deepEqual(parse(["kanto-city", "inconnu", "kanto-city"]), ["kanto-city", "inconnu"]);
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
    { ...save, version: 0 },
    { ...save, version: 1.5 },
    { ...save, version: "6" },
    { ...save, version: 7 },
    { ...save, money: -1 },
    { ...save, money: "250" },
    { ...save, upgrades: {} },
    { ...save, balls: { superBall: 1 } },
    { ...save, balls: oldBalls },
    { ...save, balls: { ...oldBalls, masterBall: -1 } },
    { ...save, collection: [] },
    { ...save, collection: { pikachu: { normal: 1, shiny: 0 } } },
    { ...save, collection: { 25: { normal: 1.5, shiny: 0 } } },
    { ...save, team: undefined },
    { ...save, team: "25" },
    { ...save, team: [25.5] },
    { ...save, cards: undefined },
    { ...save, cards: [] },
    { ...save, cards: { pierre: -1 } },
    { ...save, cards: { "Pierre Rochard": 1 } },
    { ...save, souvenirs: undefined },
    { ...save, souvenirs: {} },
    { ...save, souvenirs: [1] },
    { ...save, souvenirs: ["Kanto Prairie"] },
    { ...save, profile: undefined },
    { ...save, profile: [] },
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

const otherSave: SaveData = {
  ...createNewSave(),
  money: 9000,
  collection: { 1: { normal: 2, shiny: 0 } },
  team: [1],
};

test("an exported game is imported unchanged", () => {
  const imported = parseSave(formatSave(save));
  assert.ok(imported !== null);
  assert.equal(importGame(createNewSave(), imported), true);
  assert.deepEqual(loadGame(), save);
});

test("the replaced game is kept, and can be exchanged with the imported one", () => {
  saveGame(save);
  assert.equal(loadReplacedGame(), null);
  assert.equal(importGame(save, otherSave), true);
  assert.deepEqual(loadGame(), otherSave);
  const replaced = loadReplacedGame();
  assert.deepEqual(replaced, save);

  assert.ok(replaced !== null);
  assert.equal(importGame(otherSave, replaced), true);
  assert.deepEqual(loadGame(), save);
  assert.deepEqual(loadReplacedGame(), otherSave);
});

test("a game without any capture does not overwrite the replaced one", () => {
  stored.set(REPLACED_KEY, formatSave(save));
  assert.equal(importGame(createNewSave(), otherSave), true);
  assert.deepEqual(loadReplacedGame(), save);
});

test("an import refused by the storage loses neither game", () => {
  for (const key of [SAVE_KEY, REPLACED_KEY]) {
    refusedKey = null;
    saveGame(save);
    stored.set(REPLACED_KEY, formatSave(otherSave));
    refusedKey = key;
    assert.equal(importGame(save, otherSave), false, key);
    assert.deepEqual(loadGame(), save, key);
    assert.deepEqual(loadReplacedGame(), otherSave, key);
  }
});
