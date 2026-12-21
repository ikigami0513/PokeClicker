// Top bar, shared by every screen: money, damage of a tap and navigation.
import { createElement, formatMoney } from "./dom.ts";

/** Addresses of the views. Any other hash shows the fight. */
export const POKEDEX_HASH = "#pokedex";
export const WORLD_HASH = "#world";
export const TEAM_HASH = "#team";
export const MENU_HASH = "#menu";

/** Address of the details of a Pokémon. It starts like the one of the Pokédex. */
export function getDetailsHash(id: number): string {
  return `${POKEDEX_HASH}/${id}`;
}

/** Returns null if the address is not the one of a Pokémon. */
export function parseDetailsHash(hash: string): number | null {
  const id = /^#pokedex\/([1-9]\d*)$/.exec(hash)?.[1];
  return id === undefined ? null : Number(id);
}

export type View = "battle" | "details" | "menu" | "pokedex" | "starter" | "team" | "world";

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
      moneyText.textContent = formatMoney(money);
    },

    updateTapDamage(damage) {
      tapText.textContent = `Tap : ${damage.toLocaleString("fr-FR")}`;
    },

    showNavigation(view, hasBattle, needsStarter) {
      battleLink.hidden = view === "battle" || !hasBattle;
      worldLink.hidden = view === "world" || view === "starter";
      // The address of the world menu shows the starters until one is chosen.
      worldLink.textContent = needsStarter ? "Retour" : "Monde";
      // The details have their own button to go back to the Pokédex.
      pokedexLink.hidden =
        view === "pokedex" || view === "details" || view === "menu" || needsStarter;
      // No room for a fourth link on the team screen. The starter screen has its own link.
      menuLink.hidden = view === "menu" || view === "team" || view === "starter";
    },
  };
}
