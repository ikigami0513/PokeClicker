// Loading of details.json. The file is not in the repository, so the game must work without it.
import { isTypeId } from "./pokemon-types.ts";
import { isRecord } from "./save.ts";
import type { PokemonDetails } from "./types.ts";

/** Indexed by Pokémon id */
export type DetailsMap = ReadonlyMap<number, PokemonDetails>;

function parseEntry(value: unknown): PokemonDetails | null {
  if (!isRecord(value)) return null;
  const { id, category, types, height, weight, description } = value;
  if (typeof id !== "number" || typeof height !== "number" || typeof weight !== "number") {
    return null;
  }
  if (typeof category !== "string" || typeof description !== "string") return null;
  if (!Array.isArray(types) || !types.every(isTypeId)) return null;
  return { id, category, types, height, weight, description };
}

/** Returns null if the text is not a valid details file. */
export function parseDetails(text: string): DetailsMap | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!Array.isArray(data)) return null;
  const details = new Map<number, PokemonDetails>();
  for (const value of data) {
    const entry = parseEntry(value);
    if (entry === null) return null;
    details.set(entry.id, entry);
  }
  return details;
}

/**
 * The returned function downloads the file at the first call, then keeps it. It gives null after
 * a failure, and the next call tries again.
 */
export function createDetailsLoader(url: string): () => Promise<DetailsMap | null> {
  let request: Promise<DetailsMap | null> | null = null;

  async function load(): Promise<DetailsMap | null> {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      // A server can answer with the page of the game instead of an error.
      const details = parseDetails(await response.text());
      if (details === null) throw new Error("Invalid content");
      return details;
    } catch (error) {
      console.warn(`Could not load "${url}"`, error);
      request = null;
      return null;
    }
  }

  return () => (request ??= load());
}
