import type { Collection, SaveData } from "./types.ts";

/** Increase it when the SaveData format changes, and convert older saves in parseSave. */
export const SAVE_VERSION = 1;
export const SAVE_KEY = "pokeclicker-save";
/** Last save that could not be read, kept so that it can be recovered by hand */
export const BACKUP_KEY = "pokeclicker-save-backup";

export function createNewSave(): SaveData {
  return {
    version: SAVE_VERSION,
    money: 0,
    upgrades: { clickLevel: 0 },
    balls: { superBall: 0, hyperBall: 0 },
    collection: {},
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

/** Returns null if the text is not a valid save. */
export function parseSave(text: string): SaveData | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(data) || data.version !== SAVE_VERSION) return null;

  const { money, upgrades, balls } = data;
  if (!isCount(money) || !isRecord(upgrades) || !isRecord(balls)) return null;
  const { clickLevel } = upgrades;
  const { superBall, hyperBall } = balls;
  if (!isCount(clickLevel) || !isCount(superBall) || !isCount(hyperBall)) return null;
  const collection = parseCollection(data.collection);
  if (collection === null) return null;

  return {
    version: SAVE_VERSION,
    money,
    upgrades: { clickLevel },
    balls: { superBall, hyperBall },
    collection,
  };
}

/** The storage can be full or blocked by the browser: the game goes on without saving. */
function writeStorage(key: string, text: string): void {
  try {
    localStorage.setItem(key, text);
  } catch (error) {
    console.warn(`Could not write "${key}"`, error);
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
  writeStorage(SAVE_KEY, JSON.stringify(save));
}
