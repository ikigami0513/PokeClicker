import { TEAM_SIZE } from "./balance.ts";
import { getBestTeam, getPokedexProgress, isCaught } from "./game.ts";
import { pokedex } from "./pokedex.ts";
import { cleanProfile, createProfile } from "./profile.ts";
import { trainers } from "./trainers.ts";
import type { Cards, Collection, Profile, SaveData } from "./types.ts";

/** Increase it when the SaveData format changes, and convert older saves in parseSave. */
export const SAVE_VERSION = 6;
export const SAVE_KEY = "pokeclicker-save";
/** Format of the ids of the trainers and of the souvenirs */
const ID_PATTERN = /^[a-z]+(-[a-z]+)*$/;
/** Last save that could not be read, kept so that it can be recovered by hand */
export const BACKUP_KEY = "pokeclicker-save-backup";
/** Game replaced by the last import, so that the player can take it back */
export const REPLACED_KEY = "pokeclicker-save-replaced";

export function createNewSave(): SaveData {
  return {
    version: SAVE_VERSION,
    money: 0,
    upgrades: { clickLevel: 0 },
    balls: { superBall: 0, hyperBall: 0, masterBall: 0 },
    collection: {},
    team: [],
    cards: {},
    souvenirs: [],
    profile: createProfile(),
  };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Every number in a save is a positive integer or zero. */
function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function parseCollection(value: unknown): Collection | null {
  if (!isRecord(value)) return null;
  const collection: Collection = {};
  for (const [id, count] of Object.entries(value)) {
    if (!/^[1-9]\d*$/.test(id) || !isRecord(count)) return null;
    const { normal, shiny } = count;
    if (!isCount(normal) || !isCount(shiny)) return null;
    collection[Number(id)] = { normal, shiny };
  }
  return collection;
}

/**
 * Drops duplicates, Pokémon not caught or unknown and extra places, rather than losing the
 * save.
 */
function parseTeam(value: unknown, collection: Collection): number[] | null {
  if (!Array.isArray(value)) return null;
  const items: unknown[] = value;
  if (!items.every(isCount)) return null;
  const team = [...new Set(items)].filter(
    (id) => isCaught(collection, id) && pokedex.some((pokemon) => pokemon.id === id),
  );
  return team.slice(0, TEAM_SIZE);
}

/** Keeps the unknown trainers, like the unknown Pokémon of the collection. */
function parseCards(value: unknown): Cards | null {
  if (!isRecord(value)) return null;
  const cards: Cards = {};
  for (const [id, count] of Object.entries(value)) {
    if (!ID_PATTERN.test(id) || !isCount(count)) return null;
    cards[id] = count;
  }
  return cards;
}

/** Drops the duplicates, and keeps the unknown souvenirs, like the unknown trainers. */
function parseSouvenirs(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const items: unknown[] = value;
  const isId = (item: unknown): item is string =>
    typeof item === "string" && ID_PATTERN.test(item);
  return items.every(isId) ? [...new Set(items)] : null;
}

/** Only checks the types: a choice of a wrong one is the default. See cleanProfile for the rest. */
function parseProfile(value: unknown): Profile | null {
  if (!isRecord(value)) return null;
  const { name, favorite, title, backdrop, frame, showcase, souvenir } = value;
  const isText = (item: unknown): item is string => typeof item === "string";
  return {
    name: isText(name) ? name : "",
    favorite: isCount(favorite) ? favorite : null,
    title: isText(title) ? title : null,
    backdrop: isText(backdrop) ? backdrop : null,
    frame: isText(frame) ? frame : null,
    showcase: Array.isArray(showcase) ? showcase.filter(isText) : [],
    souvenir: isText(souvenir) ? souvenir : null,
  };
}

/** Returns null if the text is not a valid save. */
export function parseSave(text: string): SaveData | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(data)) return null;
  const { version } = data;
  if (!isCount(version) || version < 1 || version > SAVE_VERSION) return null;

  const { money, upgrades, balls } = data;
  if (!isCount(money) || !isRecord(upgrades) || !isRecord(balls)) return null;
  const { clickLevel } = upgrades;
  const { superBall, hyperBall } = balls;
  if (!isCount(clickLevel) || !isCount(superBall) || !isCount(hyperBall)) return null;
  // The Master Ball came with version 6.
  const masterBall = version < 6 ? 0 : balls.masterBall;
  if (!isCount(masterBall)) return null;
  const collection = parseCollection(data.collection);
  if (collection === null) return null;
  // Version 1 had no team: the whole collection attacked. The strongest species take over.
  const team =
    version === 1 ? getBestTeam(pokedex, collection) : parseTeam(data.team, collection);
  if (team === null) return null;
  // The cards came with version 3.
  const cards = version < 3 ? {} : parseCards(data.cards);
  if (cards === null) return null;
  // The player's own card came with version 4.
  const profile = version < 4 ? createProfile() : parseProfile(data.profile);
  if (profile === null) return null;
  // The souvenirs came with version 5.
  const souvenirs = version < 5 ? [] : parseSouvenirs(data.souvenirs);
  if (souvenirs === null) return null;

  const save: SaveData = {
    version: SAVE_VERSION,
    money,
    upgrades: { clickLevel },
    balls: { superBall, hyperBall, masterBall },
    collection,
    team,
    cards,
    souvenirs,
    profile,
  };
  save.profile = cleanProfile(pokedex, trainers, save);
  return save;
}

/** Text of an export, also the one kept in the storage. parseSave reads it back. */
export function formatSave(save: SaveData): string {
  return JSON.stringify(save);
}

/**
 * The storage can be full or blocked by the browser: the game goes on without saving. Returns
 * false in this case, and the previous text is kept.
 */
function writeStorage(key: string, text: string): boolean {
  try {
    localStorage.setItem(key, text);
    return true;
  } catch (error) {
    console.warn(`Could not write "${key}"`, error);
    return false;
  }
}

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.warn(`Could not read "${key}"`, error);
    return null;
  }
}

/** Starts a new game if there is no save or if it is unreadable. */
export function loadGame(): SaveData {
  const text = readStorage(SAVE_KEY);
  if (text === null) return createNewSave();
  const save = parseSave(text);
  if (save !== null) return save;

  console.warn(`Unreadable save, copied to "${BACKUP_KEY}"`);
  writeStorage(BACKUP_KEY, text);
  return createNewSave();
}

export function saveGame(save: SaveData): void {
  writeStorage(SAVE_KEY, formatSave(save));
}

/** Null if no game was replaced, or if its copy is unreadable */
export function loadReplacedGame(): SaveData | null {
  const text = readStorage(REPLACED_KEY);
  return text === null ? null : parseSave(text);
}

/**
 * Saves the imported game and sets the current one aside, unless it has no capture. Returns
 * false if the storage refuses: the current save is then unchanged.
 */
export function importGame(current: SaveData, imported: SaveData): boolean {
  const previousCopy = readStorage(REPLACED_KEY);
  const hasCaptures = getPokedexProgress(pokedex, current.collection).caught > 0;
  if (hasCaptures && !writeStorage(REPLACED_KEY, formatSave(current))) return false;
  if (writeStorage(SAVE_KEY, formatSave(imported))) return true;
  // The previous copy can be the game that the player was taking back.
  if (previousCopy !== null) writeStorage(REPLACED_KEY, previousCopy);
  return false;
}
