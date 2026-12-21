// Choice of the first Pokémon, while nothing is caught. The rules are in progress.ts.
import { createElement, getSpriteUrl } from "./dom.ts";
import { TYPE_NAMES } from "./pokemon-types.ts";
import { MENU_HASH } from "./status-bar.ts";
import type { Pokemon } from "./types.ts";

function createChoice(pokemon: Pokemon, onChoose: (pokemon: Pokemon) => void): HTMLLIElement {
  const image = createElement("img", "starter-image");
  image.src = getSpriteUrl(pokemon, false);
  // The name is written below.
  image.alt = "";
  image.draggable = false;
  // Spans, because a list cannot go in a button
  const badges = pokemon.types.map((type) =>
    createElement("span", `badge type-${type}`, TYPE_NAMES[type]),
  );
  const button = createElement(
    "button",
    "starter",
    image,
    createElement("span", "starter-name", pokemon.name),
    createElement("span", "types", ...badges),
  );
  button.type = "button";
  button.addEventListener("click", () => onChoose(pokemon));
  return createElement("li", "grid-item", button);
}

export function createStarterScreen(
  parent: HTMLElement,
  starters: readonly Pokemon[],
  onChoose: (pokemon: Pokemon) => void,
): void {
  const importLink = createElement("a", "nav-link starter-import", "Importer une partie");
  importLink.href = MENU_HASH;
  parent.append(
    createElement(
      "section",
      "starter-screen",
      createElement("h1", "starter-title", "Choisis ton premier Pokémon"),
      createElement("ul", "starters", ...starters.map((pokemon) => createChoice(pokemon, onChoose))),
      importLink,
    ),
  );
}
