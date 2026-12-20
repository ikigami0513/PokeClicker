/** In the order of the games */
export const REGION_IDS = [
  "kanto",
  "johto",
  "hoenn",
  "sinnoh",
  "unova",
  "kalos",
  "alola",
  "galar",
  "paldea",
] as const;

export type RegionId = (typeof REGION_IDS)[number];

/** French names */
export const REGION_NAMES: Record<RegionId, string> = {
  kanto: "Kanto",
  johto: "Johto",
  hoenn: "Hoenn",
  sinnoh: "Sinnoh",
  unova: "Unys",
  kalos: "Kalos",
  alola: "Alola",
  galar: "Galar",
  paldea: "Paldea",
};

export function isRegionId(value: string): value is RegionId {
  return REGION_IDS.some((id) => id === value);
}

/** From the easiest to the hardest. This is also the order in which they open in a region. */
export const BIOME_IDS = [
  "meadow",
  "forest",
  "shore",
  "city",
  "cave",
  "mountain",
  "sea",
] as const;

export type BiomeId = (typeof BIOME_IDS)[number];

/** French names */
export const BIOME_NAMES: Record<BiomeId, string> = {
  meadow: "Prairie",
  forest: "Forêt",
  shore: "Rivages",
  city: "Ville",
  cave: "Grottes",
  mountain: "Montagne",
  sea: "Mer",
};

export function isBiomeId(value: string): value is BiomeId {
  return BIOME_IDS.some((id) => id === value);
}

/** A biome of a region. A Pokémon can be used as a zone: the one where it lives. */
export interface Zone {
  readonly region: RegionId;
  readonly biome: BiomeId;
}

/** Every zone, in the order in which they open. Only Kanto separates the sea from the shore. */
export const ZONES: readonly Zone[] = REGION_IDS.flatMap((region) =>
  BIOME_IDS.filter((biome) => biome !== "sea" || region === "kanto").map((biome) => ({
    region,
    biome,
  })),
);

export function isSameZone(a: Zone, b: Zone): boolean {
  return a.region === b.region && a.biome === b.biome;
}

export function getZoneName({ region, biome }: Zone): string {
  return `${REGION_NAMES[region]} · ${BIOME_NAMES[biome]}`;
}
