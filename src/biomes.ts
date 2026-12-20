/** From the easiest to the hardest. This is also the order in which the game visits them. */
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
