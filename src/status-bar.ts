// Top bar, shared by every screen: money, team DPS and navigation.
import { createElement, formatMoney } from "./dom.ts";

/** Addresses of the views. Any other hash shows the fight. */
export const POKEDEX_HASH = "#pokedex";
export const WORLD_HASH = "#world";
export const TEAM_HASH = "#team";

/** Address of the details of a Pokémon. It starts like the one of the Pokédex. */
export function getDetailsHash(id: number): string {
  return `${POKEDEX_HASH}/${id}`;
}

/** Returns null if the address is not the one of a Pokémon. */
export function parseDetailsHash(hash: string): number | null {
  const id = /^#pokedex\/([1-9]\d*)$/.exec(hash)?.[1];
  return id === undefined ? null : Number(id);
}

export type View = "battle" | "details" | "pokedex" | "starter" | "team" | "world";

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
      // The starter must be chosen first.
      const choosing = view === "starter";
      battleLink.hidden = view === "battle" || !hasBattle;
      worldLink.hidden = view === "world" || choosing;
      // The details have their own button to go back to the Pokédex.
      pokedexLink.hidden = view === "pokedex" || view === "details" || choosing;
    },
  };
}
