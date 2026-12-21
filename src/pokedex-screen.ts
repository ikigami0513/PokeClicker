// Display of the collection: progress, and one cell per Pokémon of the selected region.
import type { RegionId } from "./biomes.ts";
import { createElement } from "./dom.ts";
import { getPokedexProgress } from "./game.ts";
import { createPokemonCell } from "./pokemon-cell.ts";
import type { PokemonCell } from "./pokemon-cell.ts";
import { createRegionSelector } from "./region-selector.ts";
import type { Collection, Pokemon } from "./types.ts";

export interface PokedexScreen {
  /** Replaces the cells. */
  showRegion(region: RegionId, collection: Collection): void;
  /** Refreshes the progress and the cell of the Pokémon that was just caught. */
  update(collection: Collection, caughtPokemon: Pokemon): void;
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
  let cells = new Map<number, PokemonCell>();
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
        inhabitants.map((pokemon) => [pokemon.id, createPokemonCell(pokemon, onChoosePokemon)]),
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
