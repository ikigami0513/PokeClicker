// Display of the collection: progress, and one cell per Pokémon of the selected region.
import type { RegionId } from "./biomes.ts";
import { createElement, formatCounts, getSpriteUrl } from "./dom.ts";
import { getPokedexProgress, isCaught } from "./game.ts";
import { createRegionSelector } from "./region-selector.ts";
import type { Collection, Pokemon } from "./types.ts";

export interface PokedexScreen {
  /** Replaces the cells. */
  showRegion(region: RegionId, collection: Collection): void;
  /** Refreshes the progress and the cell of the Pokémon that was just caught. */
  update(collection: Collection, caughtPokemon: Pokemon): void;
}

interface Cell {
  element: HTMLLIElement;
  update(collection: Collection): void;
}

function createCell(pokemon: Pokemon, onChoose: (pokemon: Pokemon) => void): Cell {
  const image = createElement("img", "cell-image");
  image.alt = "";
  image.draggable = false;
  // Set before the address, otherwise the image would load at once.
  image.loading = "lazy";
  image.decoding = "async";
  // Until then, and if the image is missing, the CSS shows the placeholder.
  image.addEventListener("load", () => image.classList.add("is-loaded"));
  const placeholder = createElement("span", "cell-placeholder", "?");

  const name = createElement("span", "cell-name");
  const counts = createElement("span", "cell-counts");
  const number = `N° ${String(pokemon.id).padStart(3, "0")}`;
  const button = createElement(
    "button",
    "cell",
    createElement("span", "cell-number", number),
    // The CSS expects the image right before the placeholder.
    createElement("span", "cell-picture", image, placeholder),
    name,
    counts,
  );
  button.type = "button";
  button.addEventListener("click", () => onChoose(pokemon));

  return {
    element: createElement("li", "grid-item", button),
    update(collection) {
      const count = collection[pokemon.id] ?? { normal: 0, shiny: 0 };
      const hasShiny = count.shiny > 0;
      const caught = isCaught(collection, pokemon.id);
      button.disabled = !caught;
      button.classList.toggle("is-missing", !caught);
      button.classList.toggle("is-shiny", hasShiny);
      name.textContent = caught ? pokemon.name : "???";
      counts.textContent = formatCounts(count);

      const url = getSpriteUrl(pokemon, hasShiny);
      if (image.getAttribute("src") !== url) {
        image.classList.remove("is-loaded");
        image.src = url;
      }
    },
  };
}

export function createPokedexScreen(
  parent: HTMLElement,
  pokedex: readonly Pokemon[],
  onChooseRegion: (region: RegionId) => void,
  onChoosePokemon: (pokemon: Pokemon) => void,
): PokedexScreen {
  const selector = createRegionSelector(onChooseRegion);
  const caughtText = createElement("p", "progress-caught");
  const shinyText = createElement("p", "progress-shiny");
  const progressFill = createElement("div", "progress-fill");
  const totalText = createElement("p", "progress-total");
  const grid = createElement("ul", "grid");
  let inhabitants: readonly Pokemon[] = [];
  let cells = new Map<number, Cell>();
  parent.append(
    selector.element,
    createElement(
      "section",
      "progress",
      createElement("div", "progress-texts", caughtText, shinyText),
      createElement("div", "progress-bar", progressFill),
      totalText,
    ),
    grid,
  );

  function updateProgress(collection: Collection): void {
    const { caught, shiny, total } = getPokedexProgress(inhabitants, collection);
    caughtText.textContent = `${caught} / ${total} capturés`;
    shinyText.textContent = `✨ ${shiny} / ${total}`;
    progressFill.style.transform = `scaleX(${caught / total})`;
    const world = getPokedexProgress(pokedex, collection);
    const worldCaught = world.caught.toLocaleString("fr-FR");
    totalText.textContent = `Total : ${worldCaught} / ${world.total.toLocaleString("fr-FR")}`;
  }

  return {
    showRegion(region, collection) {
      selector.show(region);
      inhabitants = pokedex.filter((pokemon) => pokemon.region === region);
      cells = new Map(
        inhabitants.map((pokemon) => [pokemon.id, createCell(pokemon, onChoosePokemon)]),
      );
      for (const cell of cells.values()) cell.update(collection);
      grid.replaceChildren(...Array.from(cells.values(), ({ element }) => element));
      grid.scrollTop = 0;
      updateProgress(collection);
    },

    update(collection, caughtPokemon) {
      updateProgress(collection);
      // The Pokémon has no cell while another region is on display.
      cells.get(caughtPokemon.id)?.update(collection);
    },
  };
}
