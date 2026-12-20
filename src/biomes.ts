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

export function isRegionId(value: string): value is RegionId {
  return REGION_IDS.some((id) => id === value);
}

/** From the easiest to the hardest. This is also the order in which they open. */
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
