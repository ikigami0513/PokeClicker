// Display of the collection: overall progress and one cell per Pokémon.
import { createElement, getSpriteUrl } from "./dom.ts";
import { getPokedexProgress, isCaught } from "./game.ts";
import type { Collection, Pokemon } from "./types.ts";

export interface PokedexScreen {
  /** Refreshes the progress and the cell of the Pokémon that was just caught. */
  update(collection: Collection, caughtPokemon: Pokemon): void;
}

interface Cell {
  element: HTMLLIElement;
  update(collection: Collection): void;
}

function createCell(pokemon: Pokemon): Cell {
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
  const element = createElement(
    "li",
    "cell",
    createElement("span", "cell-number", number),
    // The CSS expects the image right before the placeholder.
    createElement("div", "cell-picture", image, placeholder),
    name,
    counts,
  );

  return {
    element,
    update(collection) {
      const { normal, shiny } = collection[pokemon.id] ?? { normal: 0, shiny: 0 };
      const caught = isCaught(collection, pokemon.id);
      element.classList.toggle("is-missing", !caught);
      element.classList.toggle("is-shiny", shiny > 0);
      name.textContent = caught ? pokemon.name : "???";

      const parts: string[] = [];
      if (normal > 0) parts.push(`×${normal.toLocaleString("fr-FR")}`);
      if (shiny > 0) parts.push(`✨${shiny.toLocaleString("fr-FR")}`);
      counts.textContent = parts.join(" ");

      const url = getSpriteUrl(pokemon, shiny > 0);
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
  collection: Collection,
): PokedexScreen {
  const caughtText = createElement("p", "progress-caught");
  const shinyText = createElement("p", "progress-shiny");
  const progressFill = createElement("div", "progress-fill");
  const cells = new Map(pokedex.map((pokemon) => [pokemon.id, createCell(pokemon)]));

  function updateProgress(collection: Collection): void {
    const { caught, shiny, total } = getPokedexProgress(pokedex, collection);
    caughtText.textContent = `${caught} / ${total} capturés`;
    shinyText.textContent = `✨ ${shiny} / ${total}`;
    progressFill.style.transform = `scaleX(${caught / total})`;
  }

  updateProgress(collection);
  for (const cell of cells.values()) cell.update(collection);
  parent.append(
    createElement(
      "section",
      "progress",
      createElement("div", "progress-texts", caughtText, shinyText),
      createElement("div", "progress-bar", progressFill),
    ),
    createElement("ul", "grid", ...Array.from(cells.values(), ({ element }) => element)),
  );

  return {
    update(collection, caughtPokemon) {
      updateProgress(collection);
      cells.get(caughtPokemon.id)?.update(collection);
    },
  };
}
