// Top bar, shared by every screen: money, damage of a tap and navigation.
import { ZONES } from "./biomes.ts";
import type { Zone } from "./biomes.ts";
import { createElement, formatShortMoney } from "./dom.ts";

/** Addresses of the views. Any other hash shows the fight. */
export const POKEDEX_HASH = "#pokedex";
export const WORLD_HASH = "#world";
export const TEAM_HASH = "#team";
export const MENU_HASH = "#menu";
/** All opened from the menu */
export const ALBUM_HASH = "#album";
export const BADGES_HASH = "#badges";
export const PROFILE_HASH = "#profile";
export const SOUVENIRS_HASH = "#souvenirs";

/** One for each choice of the player's own card, in the order of display */
export const PROFILE_PAGES = [
  "name",
  "favorite",
  "title",
  "backdrop",
  "frame",
  "showcase",
] as const;

export type ProfilePage = (typeof PROFILE_PAGES)[number];

export function getProfilePageHash(page: ProfilePage): string {
  return `${PROFILE_HASH}/${page}`;
}

/** Returns null if the address is not the one of a page. */
export function parseProfilePageHash(hash: string): ProfilePage | null {
  return PROFILE_PAGES.find((page) => getProfilePageHash(page) === hash) ?? null;
}

/** Address of the details of a Pokémon. It starts like the one of the Pokédex. */
export function getDetailsHash(id: number): string {
  return `${POKEDEX_HASH}/${id}`;
}

/** Returns null if the address is not the one of a Pokémon. */
export function parseDetailsHash(hash: string): number | null {
  const id = /^#pokedex\/([1-9]\d*)$/.exec(hash)?.[1];
  return id === undefined ? null : Number(id);
}

/** Address of the list of a zone. It starts like the one of the world menu. */
export function getZoneHash({ region, biome }: Zone): string {
  return `${WORLD_HASH}/${region}/${biome}`;
}

/** Returns null if the address is not the one of a zone. */
export function parseZoneHash(hash: string): Zone | null {
  return ZONES.find((zone) => getZoneHash(zone) === hash) ?? null;
}

export type View =
  | "album"
  | "badges"
  | "battle"
  | "details"
  | "menu"
  | "pokedex"
  | "profile"
  | "souvenirs"
  | "starter"
  | "team"
  | "world"
  | "zone";

export interface StatusBar {
  updateMoney(money: number): void;
  /** Without the types */
  updateTapDamage(damage: number): void;
  /**
   * Shows the links to the other views. There is no fight to go to before the first run. Until
   * the starter is chosen, only the menu is open.
   */
  showNavigation(view: View, hasBattle: boolean, needsStarter: boolean): void;
}

export function createStatusBar(parent: HTMLElement): StatusBar {
  const moneyText = createElement("p", "money");
  const tapText = createElement("p", "tap-damage");
  const pokedexLink = createElement("a", "nav-link", "Pokédex");
  pokedexLink.href = POKEDEX_HASH;
  const worldLink = createElement("a", "nav-link", "Monde");
  worldLink.href = WORLD_HASH;
  const battleLink = createElement("a", "nav-link", "Combat");
  battleLink.href = "#";
  // Three bars, drawn by the CSS
  const menuLink = createElement("a", "nav-link nav-menu");
  menuLink.href = MENU_HASH;
  menuLink.ariaLabel = "Menu";
  parent.append(
    createElement(
      "header",
      "status",
      createElement("div", "status-values", moneyText, tapText),
      createElement("nav", "nav", battleLink, worldLink, pokedexLink, menuLink),
    ),
  );

  return {
    updateMoney(money) {
      moneyText.textContent = formatShortMoney(money);
    },

    updateTapDamage(damage) {
      tapText.textContent = `Tap : ${damage.toLocaleString("fr-FR")}`;
    },

    showNavigation(view, hasBattle, needsStarter) {
      battleLink.hidden = view === "battle" || !hasBattle;
      worldLink.hidden = view === "world" || view === "starter";
      // The address of the world menu shows the starters until one is chosen.
      worldLink.textContent = needsStarter ? "Retour" : "Monde";
      // The details have their own button to go back. No room for a fourth link on a
      // zone, on the album, on the badges, on the souvenirs or on the player's own card.
      pokedexLink.hidden =
        view === "pokedex" ||
        view === "details" ||
        view === "zone" ||
        view === "album" ||
        view === "badges" ||
        view === "profile" ||
        view === "souvenirs" ||
        view === "menu" ||
        needsStarter;
      // No room for a fourth link on the team screen. The starter screen has its own link.
      menuLink.hidden = view === "menu" || view === "team" || view === "starter";
    },
  };
}
