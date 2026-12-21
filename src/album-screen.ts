// Album of the trainer cards: one cell per card of a region, and the packs. The rules are in
// game.ts and progress.ts.
import { formatNewBadges } from "./badge-banner.ts";
import type { Badge } from "./badges.ts";
import { REGION_NAMES } from "./biomes.ts";
import type { RegionId } from "./biomes.ts";
import {
  createElement,
  createTypeBadges,
  formatMoney,
  getArtworkUrl,
  getSpriteUrl,
} from "./dom.ts";
import {
  getCardPackPrice,
  getCardPackState,
  getCardProgress,
  isCardOwned,
  isCardShiny,
} from "./game.ts";
import { createRegionSelector } from "./region-selector.ts";
import type { Cards, Pokemon, SaveData, Trainer } from "./types.ts";

export interface AlbumScreen {
  showRegion(region: RegionId, save: SaveData): void;
  /** Refreshes the region on display. */
  update(save: SaveData): void;
  /** Also refreshes the region on display. The new badges are the ones that the card earns. */
  showDrawnCard(save: SaveData, trainer: Trainer, newBadges: readonly Badge[]): void;
  closeCard(): void;
}

interface CardCell {
  element: HTMLLIElement;
  update(cards: Cards): void;
}

/** Artwork of the trainer, or the emblematic Pokémon if the file is missing */
export function createArtwork(trainer: Trainer): HTMLImageElement {
  const image = createElement("img", "cell-image");
  image.alt = "";
  image.draggable = false;
  // Set before the address, otherwise the image would load at once.
  image.loading = "lazy";
  image.decoding = "async";
  image.addEventListener("load", () => image.classList.add("is-loaded"));
  image.addEventListener(
    "error",
    () => {
      image.src = getSpriteUrl(trainer.pokemon, false);
    },
    { once: true },
  );
  image.src = getArtworkUrl(trainer);
  return image;
}

function createCardCell(trainer: Trainer, onChoose: (trainer: Trainer) => void): CardCell {
  const placeholder = createElement("span", "cell-placeholder", "?");
  const picture = createElement("span", "cell-picture card-picture", placeholder);
  const name = createElement("span", "cell-name card-cell-name");
  const button = createElement("button", "cell", picture, name);
  button.type = "button";
  button.addEventListener("click", () => onChoose(trainer));
  let hasArtwork = false;

  return {
    element: createElement("li", "grid-item", button),
    update(cards) {
      const owned = isCardOwned(cards, trainer);
      const shiny = isCardShiny(cards, trainer);
      button.disabled = !owned;
      button.classList.toggle("is-shiny", shiny);
      picture.classList.toggle("is-shiny", shiny);
      picture.classList.toggle(`type-${trainer.type}`, owned);
      name.textContent = owned ? `${trainer.name}${shiny ? " ✨" : ""}` : "???";
      if (!owned || hasArtwork) return;
      hasArtwork = true;
      // The CSS expects the image right before the placeholder.
      placeholder.before(createArtwork(trainer));
    },
  };
}

export function createAlbumScreen(
  parent: HTMLElement,
  pokedex: readonly Pokemon[],
  trainers: readonly Trainer[],
  onChooseRegion: (region: RegionId) => void,
  onBuyPack: (region: RegionId) => void,
): AlbumScreen {
  const selector = createRegionSelector(onChooseRegion);
  const ownedText = createElement("p", "progress-caught");
  const shinyText = createElement("p", "progress-shiny");
  const progressFill = createElement("div", "progress-fill");
  const totalText = createElement("p", "progress-total");
  const packButton = createElement("button", "panel-button album-pack");
  packButton.type = "button";
  packButton.addEventListener("click", () => {
    if (region !== null) onBuyPack(region);
  });
  const packText = createElement("p", "album-note");
  const grid = createElement("ul", "grid");
  // The browser keeps the focus inside, and closes it with the Escape key.
  const dialog = createElement("dialog", "card");
  let region: RegionId | null = null;
  /** Last save on display, for the card that the player touches */
  let cards: Cards = {};
  let cells: CardCell[] = [];
  parent.append(
    selector.element,
    createElement(
      "section",
      "progress",
      createElement("div", "progress-texts", ownedText, shinyText),
      createElement("div", "progress-bar", progressFill),
      createElement("div", "progress-footer", totalText, packButton),
      packText,
    ),
    grid,
    dialog,
  );

  function getPackText(save: SaveData, shown: RegionId): string {
    switch (getCardPackState(save, pokedex, trainers, shown)) {
      case "available":
        return "Carte au hasard. En double, elle devient brillante.";
      case "complete":
        return "Toutes les cartes de cette région sont brillantes.";
      case "closed":
        return "Ouvre la première zone de cette région pour acheter ses pochettes.";
      case "tooExpensive":
        return `Il te manque ${formatMoney(getCardPackPrice(shown) - save.money)}.`;
    }
  }

  function update(save: SaveData): void {
    if (region === null) return;
    const shown = region;
    cards = save.cards;
    for (const cell of cells) cell.update(cards);

    const inRegion = trainers.filter((trainer) => trainer.region === shown);
    const { owned, shiny, total } = getCardProgress(inRegion, cards);
    ownedText.textContent = `${owned} / ${total} cartes`;
    shinyText.textContent = `✨ ${shiny} / ${total}`;
    progressFill.style.transform = `scaleX(${owned / total})`;
    const album = getCardProgress(trainers, cards);
    totalText.textContent = `Total : ${album.owned} / ${album.total}`;

    packButton.textContent = `Pochette · ${formatMoney(getCardPackPrice(shown))}`;
    packButton.disabled = getCardPackState(save, pokedex, trainers, shown) !== "available";
    packText.textContent = getPackText(save, shown);
  }

  /** The announcements are only for a card that comes out of a pack. */
  function openCard(trainer: Trainer, announcements: readonly string[] = []): void {
    const shiny = isCardShiny(cards, trainer);
    const closeButton = createElement("button", "panel-button is-main", "Fermer");
    closeButton.type = "button";
    closeButton.addEventListener("click", () => dialog.close());
    const picture = createElement(
      "div",
      `cell-picture card-picture type-${trainer.type}`,
      createArtwork(trainer),
    );
    picture.classList.toggle("is-shiny", shiny);
    dialog.classList.toggle("is-shiny", shiny);
    dialog.replaceChildren(
      ...announcements.map((text) => createElement("p", "card-title", text)),
      picture,
      createElement("h2", "card-name", `${trainer.name}${shiny ? " ✨" : ""}`),
      createElement("p", "", `${trainer.role} · ${REGION_NAMES[trainer.region]}`),
      createElement("ul", "types", ...createTypeBadges([trainer.type])),
      createElement("p", "card-pokemon", `Pokémon emblématique : ${trainer.pokemon.name}`),
      closeButton,
    );
    dialog.showModal();
  }

  return {
    update,

    showRegion(chosen, save) {
      region = chosen;
      selector.show(chosen);
      cells = trainers
        .filter((trainer) => trainer.region === chosen)
        .map((trainer) => createCardCell(trainer, (touched) => openCard(touched)));
      grid.replaceChildren(...cells.map(({ element }) => element));
      grid.scrollTop = 0;
      update(save);
    },

    showDrawnCard(save, trainer, newBadges) {
      update(save);
      const title = isCardShiny(cards, trainer) ? "Carte brillante !" : "Nouvelle carte !";
      openCard(trainer, newBadges.length > 0 ? [title, formatNewBadges(newBadges)] : [title]);
    },

    closeCard() {
      dialog.close();
    },
  };
}
