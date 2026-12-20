// Generates src/data/pokemon.json and downloads the artworks into public/sprites.
// Usage: npm run data [-- <limit>]
import { existsSync } from "node:fs";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { BiomeId } from "../src/biomes.ts";
import type { Pokemon } from "../src/types.ts";

const DEFAULT_LIMIT = 151;
const MAX_CONCURRENT_REQUESTS = 8;
const REQUEST_TIMEOUT_MS = 30_000;

const API_URL = "https://pokeapi.co/api/v2";
const ARTWORK_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork";

const DATA_DIR = fileURLToPath(new URL("../src/data", import.meta.url));
const SPRITES_DIR = fileURLToPath(new URL("../public/sprites", import.meta.url));

function parseLimit(arg: string | undefined): number {
  if (arg === undefined) return DEFAULT_LIMIT;
  if (!/^[1-9]\d*$/.test(arg)) {
    throw new Error(`Invalid limit "${arg}": expected a positive integer`);
  }
  return Number(arg);
}

/** Used before the habitat: PokéAPI gives legendary Pokémon the habitat "rare". */
const MANUAL_BIOMES: Partial<Record<number, BiomeId>> = {
  144: "sea", // Artikodin
  145: "city", // Électhor
  146: "mountain", // Sulfura
  150: "cave", // Mewtwo
  151: "forest", // Mew
};

const HABITAT_BIOMES: Partial<Record<string, BiomeId>> = {
  grassland: "meadow",
  forest: "forest",
  "waters-edge": "shore",
  urban: "city",
  cave: "cave",
  "rough-terrain": "cave",
  mountain: "mountain",
  sea: "sea",
};

/** Downloads a resource completely. Any failure mentions the URL. */
async function download(url: string): Promise<Buffer> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  } catch (error) {
    throw new Error(`Request failed: ${url}`, { cause: error });
  }
}

async function fetchJson(url: string): Promise<unknown> {
  const body = await download(url);
  try {
    return JSON.parse(body.toString("utf8"));
  } catch (error) {
    throw new Error(`Invalid JSON: ${url}`, { cause: error });
  }
}

/** Writes to a temporary file first, so an interrupted write never looks complete. */
async function writeFileAtomic(path: string, data: string | Buffer): Promise<void> {
  const temporaryPath = `${path}.tmp`;
  await writeFile(temporaryPath, data);
  await rename(temporaryPath, path);
}

/** Reads a property of an untyped API value, or undefined if it does not exist. */
function getProperty(value: unknown, key: string): unknown {
  if (typeof value !== "object" || value === null) return undefined;
  return Object.getOwnPropertyDescriptor(value, key)?.value;
}

/** Finds the list entry whose nested resource has the given name, e.g. entry.stat.name === "hp". */
function findByResourceName(list: unknown, resourceKey: string, name: string): unknown {
  if (!Array.isArray(list)) return undefined;
  return list.find(
    (entry: unknown) => getProperty(getProperty(entry, resourceKey), "name") === name,
  );
}

function requireNumber(value: unknown, label: string): number {
  if (typeof value !== "number") throw new Error(`Missing ${label}`);
  return value;
}

function requireText(value: unknown, label: string): string {
  if (typeof value !== "string" || value === "") throw new Error(`Missing ${label}`);
  return value;
}

function requireBoolean(value: unknown, label: string): boolean {
  if (typeof value !== "boolean") throw new Error(`Missing ${label}`);
  return value;
}

function getBiome(id: number, species: unknown): BiomeId {
  const manualBiome = MANUAL_BIOMES[id];
  if (manualBiome !== undefined) return manualBiome;
  const habitat = getProperty(getProperty(species, "habitat"), "name");
  const biome = typeof habitat === "string" ? HABITAT_BIOMES[habitat] : undefined;
  if (biome === undefined) throw new Error(`No biome for Pokémon ${id} (habitat: ${habitat})`);
  return biome;
}

async function fetchPokemon(id: number): Promise<Pokemon> {
  const pokemon = await fetchJson(`${API_URL}/pokemon/${id}`);
  const species = await fetchJson(`${API_URL}/pokemon-species/${id}`);

  const stats = getProperty(pokemon, "stats");
  const baseStat = (name: string): number =>
    requireNumber(
      getProperty(findByResourceName(stats, "stat", name), "base_stat"),
      `${name} stat for Pokémon ${id}`,
    );
  const speciesFlag = (key: string): boolean =>
    requireBoolean(getProperty(species, key), `${key} for Pokémon ${id}`);
  const frenchName = findByResourceName(getProperty(species, "names"), "language", "fr");

  return {
    id,
    name: requireText(getProperty(frenchName, "name"), `French name for Pokémon ${id}`),
    hp: baseStat("hp"),
    attack: Math.max(baseStat("attack"), baseStat("special-attack")),
    captureRate: requireNumber(
      getProperty(species, "capture_rate"),
      `capture rate for Pokémon ${id}`,
    ),
    biome: getBiome(id, species),
    legendary: speciesFlag("is_legendary") || speciesFlag("is_mythical"),
  };
}

/** Returns true if the sprite was downloaded, false if it was already there. */
async function ensureSprite(file: string): Promise<boolean> {
  const path = `${SPRITES_DIR}/${file}`;
  if (existsSync(path)) return false;
  await writeFileAtomic(path, await download(`${ARTWORK_URL}/${file}`));
  return true;
}

async function main(): Promise<void> {
  const limit = parseLimit(process.argv[2]);
  await mkdir(DATA_DIR, { recursive: true });
  await mkdir(`${SPRITES_DIR}/shiny`, { recursive: true });

  const pokedex: Pokemon[] = [];
  let nextId = 1;
  let downloadedSprites = 0;

  // Each worker sends one request at a time, so the worker count caps concurrency.
  async function worker(): Promise<void> {
    while (nextId <= limit) {
      const id = nextId++;
      pokedex.push(await fetchPokemon(id));
      if (pokedex.length % 50 === 0) console.log(`${pokedex.length}/${limit}`);
      for (const file of [`${id}.png`, `shiny/${id}.png`]) {
        if (await ensureSprite(file)) downloadedSprites++;
      }
    }
  }
  await Promise.all(Array.from({ length: MAX_CONCURRENT_REQUESTS }, worker));

  // Written last, so a failure above leaves the previous file untouched.
  pokedex.sort((a, b) => a.id - b.id);
  const lines = pokedex.map((pokemon) => JSON.stringify(pokemon));
  await writeFileAtomic(`${DATA_DIR}/pokemon.json`, `[\n${lines.join(",\n")}\n]\n`);
  console.log(`Done: ${pokedex.length} Pokémon, ${downloadedSprites} new sprites`);
}

try {
  await main();
} catch (error) {
  console.error(error);
  // Exit right away to stop the other workers.
  process.exit(1);
}
