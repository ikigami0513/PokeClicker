// The player's own card: what is unlocked, the default choices and the texts. Nothing here touches
// the DOM or the storage.
import { getBadges } from "./badges.ts";
import type { Badge } from "./badges.ts";
import { PROFILE_NAME_MAX_LENGTH, SHOWCASE_SIZE } from "./balance.ts";
import { ZONES } from "./biomes.ts";
import { getPokedexProgress, getZoneStars, isCaught, isCardOwned } from "./game.ts";
import { souvenirs } from "./souvenirs.ts";
import type { Pokemon, Profile, SaveData, Souvenir, Trainer } from "./types.ts";

/** Shown while the player has not chosen any */
export const DEFAULT_NAME = "Sacha";
export const DEFAULT_TITLE = "Pokéfan";

export function createProfile(): Profile {
  return {
    name: "",
    favorite: null,
    title: null,
    backdrop: null,
    frame: null,
    showcase: [],
    souvenir: null,
  };
}

/** One line of plain text, without invisible characters. Empty for the default name. */
export function cleanName(text: string): string {
  const visible = text.normalize("NFC").replace(/\s+/g, " ").replace(/\p{C}/gu, "").trim();
  // By code point, so that an emoji is not cut in half
  return [...visible].slice(0, PROFILE_NAME_MAX_LENGTH).join("").trim();
}

/** Title unlocked by the card of a trainer. In French, it does not depend on the player's gender. */
export function getTrainerTitle({ name }: Trainer): string {
  if (name.startsWith("Professeure ")) return `Élève de la ${name}`;
  if (name.startsWith("Professeur ")) return `Élève du ${name}`;
  // Without the accents, for names such as "Écho"
  const startsWithVowel = /^[aeiouh]/i.test(name.normalize("NFD"));
  return `Élève ${startsWithVowel ? "d'" : "de "}${name}`;
}

/** Puts back the default choice in place of each one that is unknown or not unlocked. */
export function cleanProfile(
  pokedex: readonly Pokemon[],
  trainers: readonly Trainer[],
  save: SaveData,
): Profile {
  const { name, favorite, title, backdrop, frame, showcase, souvenir } = save.profile;
  const cards = new Set(
    trainers.filter((trainer) => isCardOwned(save.cards, trainer)).map(({ id }) => id),
  );
  const hasFavorite =
    favorite !== null &&
    isCaught(save.collection, favorite) &&
    pokedex.some(({ id }) => id === favorite);
  const hasFrame =
    frame !== null &&
    getBadges(pokedex, trainers, save).some(({ id, earned }) => earned && id === frame);
  const hasSouvenir =
    souvenir !== null &&
    save.souvenirs.includes(souvenir) &&
    souvenirs.some(({ id }) => id === souvenir);
  return {
    name: cleanName(name),
    favorite: hasFavorite ? favorite : null,
    title: title !== null && cards.has(title) ? title : null,
    backdrop: backdrop !== null && cards.has(backdrop) ? backdrop : null,
    frame: hasFrame ? frame : null,
    showcase: [...new Set(showcase)].filter((id) => cards.has(id)).slice(0, SHOWCASE_SIZE),
    souvenir: hasSouvenir ? souvenir : null,
  };
}

/** Returns false, and changes nothing, if one of the choices is not unlocked. */
export function updateProfile(
  save: SaveData,
  pokedex: readonly Pokemon[],
  trainers: readonly Trainer[],
  changes: Partial<Profile>,
): boolean {
  const wanted = { ...save.profile, ...changes };
  const profile = cleanProfile(pokedex, trainers, { ...save, profile: wanted });
  if (
    profile.favorite !== wanted.favorite ||
    profile.title !== wanted.title ||
    profile.backdrop !== wanted.backdrop ||
    profile.frame !== wanted.frame ||
    profile.souvenir !== wanted.souvenir ||
    profile.showcase.length !== wanted.showcase.length
  ) {
    return false;
  }
  save.profile = profile;
  return true;
}

/** Everything that the card shows, with the default choices filled in */
export interface ProfileCard {
  name: string;
  title: string;
  /** Null only without any capture */
  favorite: Pokemon | null;
  /** Null for the plain backdrop */
  backdrop: Trainer | null;
  /** Null for the plain frame */
  frame: Badge | null;
  showcase: Trainer[];
  /** Null if none is on display */
  souvenir: Souvenir | null;
  /** Species caught */
  caught: number;
  species: number;
  shiny: number;
  earnedStars: number;
  stars: number;
  earnedBadges: number;
  badges: number;
}

export function getProfileCard(
  pokedex: readonly Pokemon[],
  trainers: readonly Trainer[],
  save: SaveData,
): ProfileCard {
  const { collection, profile, team } = save;
  const findTrainer = (id: string | null): Trainer | null =>
    trainers.find((trainer) => trainer.id === id) ?? null;
  const favoriteId = profile.favorite ?? team[0];
  const favorite =
    pokedex.find(({ id }) => id === favoriteId) ??
    pokedex.find(({ id }) => isCaught(collection, id)) ??
    null;
  const titleTrainer = findTrainer(profile.title);
  const { caught, shiny, total } = getPokedexProgress(pokedex, collection);
  const stars = ZONES.flatMap((zone) => getZoneStars(pokedex, collection, zone));
  const badges = getBadges(pokedex, trainers, save);
  return {
    name: profile.name === "" ? DEFAULT_NAME : profile.name,
    title: titleTrainer === null ? DEFAULT_TITLE : getTrainerTitle(titleTrainer),
    favorite,
    backdrop: findTrainer(profile.backdrop),
    frame: badges.find(({ id }) => id === profile.frame) ?? null,
    showcase: profile.showcase.flatMap((id) => findTrainer(id) ?? []),
    souvenir: souvenirs.find(({ id }) => id === profile.souvenir) ?? null,
    caught,
    species: total,
    shiny,
    earnedStars: stars.filter(({ earned }) => earned).length,
    stars: stars.length,
    earnedBadges: badges.filter(({ earned }) => earned).length,
    badges: badges.length,
  };
}
