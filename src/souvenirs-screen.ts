// Showcase of the souvenirs: one cell per zone of a region. The rules are in game.ts, progress.ts
// and profile.ts.
import { getZoneName } from "./biomes.ts";
import type { RegionId } from "./biomes.ts";
import { createElement, formatMoney } from "./dom.ts";
import { getSouvenirPrice, getSouvenirState, isSouvenirOwned } from "./game.ts";
import { createRegionSelector } from "./region-selector.ts";
import { createSouvenirArt } from "./souvenir-art.ts";
import type { Pokemon, SaveData, Souvenir } from "./types.ts";

export interface SouvenirsScreen {
  showRegion(region: RegionId, save: SaveData): void;
  /** Refreshes the region on display, and the open souvenir if there is one. */
  update(save: SaveData): void;
  closeSouvenir(): void;
}

export function createSouvenirsScreen(
  parent: HTMLElement,
  pokedex: readonly Pokemon[],
  souvenirs: readonly Souvenir[],
  onChooseRegion: (region: RegionId) => void,
  onBuy: (souvenir: Souvenir) => void,
  /** Null to remove the souvenir from the player's own card */
  onExpose: (souvenir: Souvenir | null) => void,
): SouvenirsScreen {
  const selector = createRegionSelector(onChooseRegion);
  const ownedText = createElement("p", "");
  const progressFill = createElement("div", "progress-fill");
  const totalText = createElement("p", "progress-total");
  const grid = createElement("ul", "grid souvenir-grid");
  // The browser keeps the focus inside, and closes it with the Escape key.
  const dialog = createElement("dialog", "card");
  let region: RegionId | null = null;
  let openSouvenir: Souvenir | null = null;
  dialog.addEventListener("close", () => {
    openSouvenir = null;
  });
  parent.append(
    selector.element,
    createElement(
      "section",
      "progress",
      createElement("div", "progress-texts", ownedText),
      createElement("div", "progress-bar", progressFill),
      createElement("div", "progress-footer", totalText),
    ),
    grid,
    dialog,
  );

  function getStateText(save: SaveData, souvenir: Souvenir): string {
    switch (getSouvenirState(save, pokedex, souvenir)) {
      case "owned":
        return save.profile.souvenir === souvenir.id ? "Exposé" : "Acheté";
      case "closed":
        return "Zone fermée";
      case "available":
      case "tooExpensive":
        return formatMoney(getSouvenirPrice(souvenir));
    }
  }

  function createCell(save: SaveData, souvenir: Souvenir): HTMLLIElement {
    const owned = isSouvenirOwned(save, souvenir);
    const state = createElement("span", "badge-progress", getStateText(save, souvenir));
    state.classList.toggle("is-earned", owned);
    const button = createElement(
      "button",
      "cell",
      createSouvenirArt(souvenir, owned),
      createElement("span", "cell-name card-cell-name", souvenir.name),
      state,
    );
    button.type = "button";
    button.addEventListener("click", () => {
      openSouvenir = souvenir;
      showSouvenir(save, souvenir);
      dialog.showModal();
    });
    return createElement("li", "grid-item", button);
  }

  function createButton(
    className: string,
    label: string,
    onClick: () => void,
  ): HTMLButtonElement {
    const button = createElement("button", `panel-button ${className}`, label);
    button.type = "button";
    button.addEventListener("click", onClick);
    return button;
  }

  /** What the player can do with the souvenir, and why if it is not on sale */
  function createActions(save: SaveData, souvenir: Souvenir): HTMLElement[] {
    const state = getSouvenirState(save, pokedex, souvenir);
    if (state === "owned") {
      const exposed = save.profile.souvenir === souvenir.id;
      return [
        exposed
          ? createButton("", "Retirer de ma carte", () => onExpose(null))
          : createButton("is-main", "Exposer sur ma carte", () => onExpose(souvenir)),
      ];
    }
    const price = getSouvenirPrice(souvenir);
    const buyButton = createButton("is-main", `Acheter · ${formatMoney(price)}`, () =>
      onBuy(souvenir),
    );
    buyButton.disabled = state !== "available";
    if (state === "available") return [buyButton];
    const reason =
      state === "closed"
        ? "Ouvre cette zone pour acheter son souvenir."
        : `Il te manque ${formatMoney(price - save.money)}.`;
    return [createElement("p", "menu-note", reason), buyButton];
  }

  function showSouvenir(save: SaveData, souvenir: Souvenir): void {
    dialog.replaceChildren(
      // In color even before the purchase, to see what is on sale
      createSouvenirArt(souvenir),
      createElement("h2", "", souvenir.name),
      createElement("p", "", getZoneName(souvenir)),
      createElement("p", "card-pokemon", souvenir.description),
      ...createActions(save, souvenir),
      createButton("", "Fermer", () => dialog.close()),
    );
  }

  function update(save: SaveData): void {
    const inRegion = souvenirs.filter((souvenir) => souvenir.region === region);
    const isOwned = (souvenir: Souvenir): boolean => isSouvenirOwned(save, souvenir);
    const owned = inRegion.filter(isOwned).length;
    ownedText.textContent = `${owned} / ${inRegion.length} souvenirs`;
    progressFill.style.transform = `scaleX(${owned / inRegion.length})`;
    totalText.textContent = `Total : ${souvenirs.filter(isOwned).length} / ${souvenirs.length}`;
    grid.replaceChildren(...inRegion.map((souvenir) => createCell(save, souvenir)));
    if (openSouvenir !== null) showSouvenir(save, openSouvenir);
  }

  return {
    update,

    showRegion(chosen, save) {
      region = chosen;
      selector.show(chosen);
      update(save);
      grid.scrollTop = 0;
    },

    closeSouvenir() {
      dialog.close();
    },
  };
}
