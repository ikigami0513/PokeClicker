// Cell of one Pokémon, shared by the Pokédex and the list of a zone: a silhouette until caught.
import { createElement, formatCounts, getSpriteUrl } from "./dom.ts";
import { isCaught } from "./game.ts";
import type { Collection, Pokemon } from "./types.ts";

export interface PokemonCell {
  element: HTMLLIElement;
  update(collection: Collection): void;
}

export function createPokemonCell(
  pokemon: Pokemon,
  onChoose: (pokemon: Pokemon) => void,
): PokemonCell {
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
