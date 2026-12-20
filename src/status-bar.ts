// Top bar, shared by every screen: money, team DPS and navigation.
import { createElement, formatMoney } from "./dom.ts";
import type { PokedexProgress } from "./game.ts";

/** Address of the Pokédex. Any other hash shows the fight. */
export const POKEDEX_HASH = "#pokedex";

export interface StatusBar {
  updateMoney(money: number): void;
  updateDps(dps: number): void;
  updateProgress(progress: PokedexProgress): void;
  showNavigation(pokedexOpen: boolean): void;
}

export function createStatusBar(parent: HTMLElement): StatusBar {
  const moneyText = createElement("p", "money");
  const dpsText = createElement("p", "team-dps");
  const progressText = createElement("span", "nav-detail");
  const pokedexLink = createElement("a", "nav-link", "Pokédex", progressText);
  pokedexLink.href = POKEDEX_HASH;
  const battleLink = createElement("a", "nav-link", "Combat");
  battleLink.href = "#";
  parent.append(
    createElement(
      "header",
      "status",
      createElement("div", "status-values", moneyText, dpsText),
      createElement("nav", "nav", pokedexLink, battleLink),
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

    updateProgress({ caught, total }) {
      progressText.textContent = `${caught}/${total}`;
    },

    showNavigation(pokedexOpen) {
      pokedexLink.hidden = pokedexOpen;
      battleLink.hidden = !pokedexOpen;
    },
  };
}
