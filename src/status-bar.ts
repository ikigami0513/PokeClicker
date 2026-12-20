// Top bar, shared by every screen: money, team DPS and navigation.
import { createElement, formatMoney } from "./dom.ts";

/** Addresses of the views. Any other hash shows the fight. */
export const POKEDEX_HASH = "#pokedex";
export const WORLD_HASH = "#world";

export type View = "battle" | "pokedex" | "world";

export interface StatusBar {
  updateMoney(money: number): void;
  updateDps(dps: number): void;
  /** Shows the links to the other views. There is no fight to go to before the first run. */
  showNavigation(view: View, hasBattle: boolean): void;
}

export function createStatusBar(parent: HTMLElement): StatusBar {
  const moneyText = createElement("p", "money");
  const dpsText = createElement("p", "team-dps");
  const pokedexLink = createElement("a", "nav-link", "Pokédex");
  pokedexLink.href = POKEDEX_HASH;
  const worldLink = createElement("a", "nav-link", "Monde");
  worldLink.href = WORLD_HASH;
  const battleLink = createElement("a", "nav-link", "Combat");
  battleLink.href = "#";
  parent.append(
    createElement(
      "header",
      "status",
      createElement("div", "status-values", moneyText, dpsText),
      createElement("nav", "nav", battleLink, worldLink, pokedexLink),
    ),
  );

  return {
    updateMoney(money) {
      moneyText.textContent = formatMoney(money);
    },

    updateDps(dps) {
      const value = dps.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
      dpsText.textContent = `Équipe : ${value} DPS`;
    },

    showNavigation(view, hasBattle) {
      battleLink.hidden = view === "battle" || !hasBattle;
      worldLink.hidden = view === "world";
      pokedexLink.hidden = view === "pokedex";
    },
  };
}
