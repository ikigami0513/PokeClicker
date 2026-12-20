// Generates src/data/pokemon.json and public/data/details.json, and downloads the artworks
// into public/sprites as WebP images. Requires ImageMagick (the "magick" command).
// Usage: npm run data [-- <limit>]
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import type { BiomeId, RegionId } from "../src/biomes.ts";
import { isTypeId } from "../src/pokemon-types.ts";
import type { TypeId } from "../src/pokemon-types.ts";
import type { Pokemon, PokemonDetails } from "../src/types.ts";

const DEFAULT_LIMIT = 1025;
const MAX_CONCURRENT_REQUESTS = 8;
const REQUEST_TIMEOUT_MS = 30_000;
const WEBP_QUALITY = 75;

const API_URL = "https://pokeapi.co/api/v2";
const ARTWORK_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork";

const DATA_DIR = fileURLToPath(new URL("../src/data", import.meta.url));
const DETAILS_DIR = fileURLToPath(new URL("../public/data", import.meta.url));
const SPRITES_DIR = fileURLToPath(new URL("../public/sprites", import.meta.url));

const execFileAsync = promisify(execFile);

function parseLimit(arg: string | undefined): number {
  if (arg === undefined) return DEFAULT_LIMIT;
  if (!/^[1-9]\d*$/.test(arg)) {
    throw new Error(`Invalid limit "${arg}": expected a positive integer`);
  }
  return Number(arg);
}

const GENERATION_REGIONS: Partial<Record<string, RegionId>> = {
  "generation-i": "kanto",
  "generation-ii": "johto",
  "generation-iii": "hoenn",
  "generation-iv": "sinnoh",
  "generation-v": "unova",
  "generation-vi": "kalos",
  "generation-vii": "alola",
  "generation-viii": "galar",
  "generation-ix": "paldea",
};

/**
 * Used before the habitat and the type. PokéAPI gives the legendary Pokémon of Kanto the
 * habitat "rare". In the other regions, it places some legendary Pokémon by theme and avoids
 * biomes with fewer than 8 species or more than 3 legendary Pokémon.
 */
const MANUAL_BIOMES: Partial<Record<number, BiomeId>> = {
  144: "sea", // Artikodin
  145: "city", // Électhor
  146: "mountain", // Sulfura
  150: "cave", // Mewtwo
  151: "forest", // Mew
  // Johto
  249: "shore", // Lugia
  251: "forest", // Celebi
  // Hoenn
  380: "shore", // Latias
  381: "shore", // Latios
  // Sinnoh
  480: "mountain", // Créhelf
  481: "meadow", // Créfollet
  482: "forest", // Créfadet
  // Unova
  641: "meadow", // Boréas
  // Kalos
  688: "shore", // Opermine
  689: "shore", // Golgopathe
  690: "shore", // Venalgue
  691: "shore", // Kravarech
  // Alola
  772: "city", // Type:0
  773: "city", // Silvallié
  785: "forest", // Tokorico
  786: "meadow", // Tokopiyon
  789: "meadow", // Cosmog
  790: "meadow", // Cosmovum
  791: "mountain", // Solgaleo
  792: "cave", // Lunala
  800: "cave", // Necrozma
  802: "cave", // Marshadow
  807: "forest", // Zeraora
  808: "mountain", // Meltan
  809: "mountain", // Melmetal
  // Galar
  821: "meadow", // Minisange
  822: "meadow", // Bleuseille
  823: "meadow", // Corvaillus
  889: "meadow", // Zamazenta
  891: "shore", // Wushours
  892: "shore", // Shifours
  893: "forest", // Zarude
  // Paldea
  1001: "forest", // Chongjian
  1014: "mountain", // Félicanis
  1015: "forest", // Fortusimia
  1016: "meadow", // Favianos
};

/** Only for Kanto */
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

/**
 * Main type, for the regions after Kanto. Habitats stop at n° 386 and would leave the city of
 * Hoenn almost empty.
 */
const TYPE_BIOMES: Partial<Record<string, BiomeId>> = {
  normal: "meadow",
  fairy: "meadow",
  grass: "forest",
  bug: "forest",
  water: "shore",
  electric: "city",
  steel: "city",
  poison: "city",
  psychic: "city",
  rock: "cave",
  ground: "cave",
  ghost: "cave",
  dark: "cave",
  fire: "mountain",
  ice: "mountain",
  fighting: "mountain",
  dragon: "mountain",
  flying: "mountain",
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

/** Keeps the entries whose nested resource has the given name, e.g. entry.stat.name === "hp". */
function filterByResourceName(list: unknown, resourceKey: string, name: string): unknown[] {
  if (!Array.isArray(list)) return [];
  return list.filter(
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

function getRegion(id: number, species: unknown): RegionId {
  const generation = requireText(
    getProperty(getProperty(species, "generation"), "name"),
    `generation for Pokémon ${id}`,
  );
  const region = GENERATION_REGIONS[generation];
  if (region === undefined) throw new Error(`No region for Pokémon ${id} (${generation})`);
  return region;
}

function getBiome(id: number, region: RegionId, species: unknown, mainType: string): BiomeId {
  const manualBiome = MANUAL_BIOMES[id];
  if (manualBiome !== undefined) return manualBiome;
  const habitat = getProperty(getProperty(species, "habitat"), "name");
  const habitatBiome = typeof habitat === "string" ? HABITAT_BIOMES[habitat] : undefined;
  const biome = region === "kanto" ? habitatBiome : TYPE_BIOMES[mainType];
  if (biome === undefined) {
    throw new Error(`No biome for Pokémon ${id} (habitat: ${habitat}, type: ${mainType})`);
  }
  return biome;
}

/** Main type first */
function getTypes(id: number, pokemon: unknown): TypeId[] {
  const list = getProperty(pokemon, "types");
  if (!Array.isArray(list) || list.length === 0) throw new Error(`Missing types for Pokémon ${id}`);
  return list
    .map((entry: unknown) => ({
      slot: requireNumber(getProperty(entry, "slot"), `type slot for Pokémon ${id}`),
      name: requireText(
        getProperty(getProperty(entry, "type"), "name"),
        `type name for Pokémon ${id}`,
      ),
    }))
    .sort((a, b) => a.slot - b.slot)
    .map(({ name }) => {
      if (!isTypeId(name)) throw new Error(`Unknown type "${name}" for Pokémon ${id}`);
      return name;
    });
}

/** French Pokédex entry of the most recent game: PokéAPI numbers the games in its addresses. */
function getDescription(id: number, species: unknown): string {
  const entries = filterByResourceName(
    getProperty(species, "flavor_text_entries"),
    "language",
    "fr",
  ).map((entry) => {
    const label = `game of a description for Pokémon ${id}`;
    const url = requireText(getProperty(getProperty(entry, "version"), "url"), label);
    const game = /\/(\d+)\/$/.exec(url)?.[1];
    if (game === undefined) throw new Error(`Invalid ${label}: ${url}`);
    return { game: Number(game), text: getProperty(entry, "flavor_text") };
  });
  entries.sort((a, b) => b.game - a.game);
  const text = requireText(entries[0]?.text, `French description for Pokémon ${id}`);
  // The line breaks are those of the game screens. Non-breaking spaces are kept.
  return text.replace(/[ \n\f\r]+/g, " ").trim();
}

/** Id of the species this one evolves from, or undefined for a base form */
function getEvolvesFrom(id: number, species: unknown): number | undefined {
  const ancestor = getProperty(species, "evolves_from_species");
  if (ancestor === null) return undefined;
  const url = requireText(getProperty(ancestor, "url"), `ancestor of Pokémon ${id}`);
  const ancestorId = /\/pokemon-species\/(\d+)\/$/.exec(url)?.[1];
  if (ancestorId === undefined || Number(ancestorId) === id) {
    throw new Error(`Invalid ancestor of Pokémon ${id}: ${url}`);
  }
  return Number(ancestorId);
}

/**
 * Every ancestor must be generated too. Only a limit can leave one out, such as Pichu (n° 172)
 * for Pikachu: the link is then dropped.
 */
function checkAncestors(pokedex: Pokemon[], limit: number): void {
  const ids = new Set(pokedex.map(({ id }) => id));
  for (const pokemon of pokedex) {
    const { id, evolvesFrom } = pokemon;
    if (evolvesFrom === undefined || ids.has(evolvesFrom)) continue;
    if (limit >= DEFAULT_LIMIT) throw new Error(`Unknown ancestor ${evolvesFrom} of Pokémon ${id}`);
    console.warn(`Ancestor ${evolvesFrom} of Pokémon ${id} is beyond the limit: left out`);
    delete pokemon.evolvesFrom;
  }
}

async function fetchPokemon(id: number): Promise<{ pokemon: Pokemon; details: PokemonDetails }> {
  const pokemon = await fetchJson(`${API_URL}/pokemon/${id}`);
  const species = await fetchJson(`${API_URL}/pokemon-species/${id}`);

  const stats = getProperty(pokemon, "stats");
  const baseStat = (name: string): number =>
    requireNumber(
      getProperty(filterByResourceName(stats, "stat", name)[0], "base_stat"),
      `${name} stat for Pokémon ${id}`,
    );
  const speciesFlag = (key: string): boolean =>
    requireBoolean(getProperty(species, key), `${key} for Pokémon ${id}`);
  const frenchText = (listKey: string, key: string): string =>
    requireText(
      getProperty(filterByResourceName(getProperty(species, listKey), "language", "fr")[0], key),
      `French ${key} for Pokémon ${id}`,
    );
  const types = getTypes(id, pokemon);
  const region = getRegion(id, species);

  return {
    pokemon: {
      id,
      name: frenchText("names", "name"),
      types,
      hp: baseStat("hp"),
      attack: Math.max(baseStat("attack"), baseStat("special-attack")),
      captureRate: requireNumber(
        getProperty(species, "capture_rate"),
        `capture rate for Pokémon ${id}`,
      ),
      region,
      biome: getBiome(id, region, species, types[0]),
      legendary: speciesFlag("is_legendary") || speciesFlag("is_mythical"),
      // Left out of the JSON file when undefined
      evolvesFrom: getEvolvesFrom(id, species),
    },
    details: {
      id,
      // PokéAPI only writes "Pokémon" before some of them.
      category: frenchText("genera", "genus").replace(/^Pokémon\s+/, ""),
      height: requireNumber(getProperty(pokemon, "height"), `height for Pokémon ${id}`),
      weight: requireNumber(getProperty(pokemon, "weight"), `weight for Pokémon ${id}`),
      description: getDescription(id, species),
    },
  };
}

/** Keeps the size of the image: only the format changes. */
async function convertToWebp(png: Buffer): Promise<Buffer> {
  const conversion = execFileAsync(
    "magick",
    ["png:-", "-strip", "-quality", String(WEBP_QUALITY), "webp:-"],
    { encoding: "buffer" },
  );
  // If magick stops early, its own error below says more than the broken pipe.
  conversion.child.stdin?.on("error", () => {});
  conversion.child.stdin?.end(png);
  return (await conversion).stdout;
}

/** Takes a path without extension. Returns false if the sprite was already there. */
async function ensureSprite(name: string): Promise<boolean> {
  const path = `${SPRITES_DIR}/${name}.webp`;
  if (existsSync(path)) return false;
  const url = `${ARTWORK_URL}/${name}.png`;
  const png = await download(url);
  try {
    await writeFileAtomic(path, await convertToWebp(png));
  } catch (error) {
    throw new Error(`Conversion failed: ${url}`, { cause: error });
  }
  return true;
}

/** One entry per line, sorted by id */
async function writeEntries(path: string, entries: { id: number }[]): Promise<void> {
  const lines = entries.toSorted((a, b) => a.id - b.id).map((entry) => JSON.stringify(entry));
  await writeFileAtomic(path, `[\n${lines.join(",\n")}\n]\n`);
}

async function main(): Promise<void> {
  const limit = parseLimit(process.argv[2]);
  await mkdir(DATA_DIR, { recursive: true });
  await mkdir(DETAILS_DIR, { recursive: true });
  await mkdir(`${SPRITES_DIR}/shiny`, { recursive: true });

  const pokedex: Pokemon[] = [];
  const details: PokemonDetails[] = [];
  let nextId = 1;
  let downloadedSprites = 0;

  // Each worker sends one request at a time, so the worker count caps concurrency.
  async function worker(): Promise<void> {
    while (nextId <= limit) {
      const id = nextId++;
      const entry = await fetchPokemon(id);
      pokedex.push(entry.pokemon);
      details.push(entry.details);
      if (pokedex.length % 50 === 0) console.log(`${pokedex.length}/${limit}`);
      for (const name of [`${id}`, `shiny/${id}`]) {
        if (await ensureSprite(name)) downloadedSprites++;
      }
    }
  }
  await Promise.all(Array.from({ length: MAX_CONCURRENT_REQUESTS }, worker));
  checkAncestors(pokedex, limit);

  // Written last, so a failure above leaves the previous files untouched.
  await writeEntries(`${DETAILS_DIR}/details.json`, details);
  await writeEntries(`${DATA_DIR}/pokemon.json`, pokedex);
  console.log(`Done: ${pokedex.length} Pokémon, ${downloadedSprites} new sprites`);
}

try {
  await main();
} catch (error) {
  console.error(error);
  // Exit right away to stop the other workers.
  process.exit(1);
}
