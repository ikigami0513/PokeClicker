// Display of the collection: progress, and one cell per Pokémon of the selected region that matches
// the filter. The rules are in game.ts.
import type { RegionId } from "./biomes.ts";
import { createElement, createFilter } from "./dom.ts";
import type { FilterOption } from "./dom.ts";
import { filterPokemons, getPokedexProgress } from "./game.ts";
import type { PokedexFilter } from "./game.ts";
import { createPokemonCell } from "./pokemon-cell.ts";
import type { PokemonCell } from "./pokemon-cell.ts";
import { createRegionSelector } from "./region-selector.ts";
import type { Collection, Pokemon, SaveData } from "./types.ts";

export interface PokedexScreen {
  /** Replaces the cells. The filter stays the same. */
  showRegion(region: RegionId, save: SaveData): void;
  /** Refreshes the progress and the cell of the given Pokémon, but not the filter. */
  update(collection: Collection, changedPokemon: Pokemon): void;
  /**
   * Applies the filter again and keeps the scroll position. Call it when the screen opens: the
   * copies and the money change on the other ones.
   */
  refreshFilter(save: SaveData): void;
}

const FILTERS: readonly FilterOption<PokedexFilter>[] = [
  { value: "all", label: "Tous" },
  { value: "missing", label: "Manquants" },
  { value: "noShiny", label: "Sans shiny" },
  { value: "evolution", label: "Évolution prête" },
  { value: "lab", label: "Laboratoire prêt" },
];

/** Shown when no Pokémon of the region matches the filter */
const EMPTY_MESSAGES: Record<PokedexFilter, string> = {
  all: "Aucun Pokémon dans cette région.",
  missing: "Aucun Pokémon manquant dans cette région.",
  noShiny: "Aucun Pokémon capturé sans shiny dans cette région.",
  evolution: "Aucune évolution prête vers une espèce manquante dans cette région.",
  lab: "Aucune conversion possible au laboratoire dans cette région.",
};

export function createPokedexScreen(
  parent: HTMLElement,
  pokedex: readonly Pokemon[],
  onChooseRegion: (region: RegionId) => void,
  onChoosePokemon: (pokemon: Pokemon) => void,
  /** The caller then calls refreshFilter. */
  onChooseFilter: () => void,
): PokedexScreen {
  const selector = createRegionSelector(onChooseRegion);
  const caughtText = createElement("p", "progress-caught");
  const shinyText = createElement("p", "progress-shiny");
  const progressFill = createElement("div", "progress-fill");
  const totalText = createElement("p", "progress-total");
  let filter: PokedexFilter = "all";
  const filterSelect = createFilter("Filtrer le Pokédex", FILTERS, (chosen) => {
    filter = chosen;
    onChooseFilter();
    grid.scrollTop = 0;
  });
  const grid = createElement("ul", "grid");
  const emptyText = createElement("p", "grid-empty");
  let inhabitants: readonly Pokemon[] = [];
  let cells = new Map<number, PokemonCell>();
  parent.append(
    selector.element,
    createElement(
      "section",
      "progress",
      createElement("div", "progress-texts", caughtText, shinyText),
      createElement("div", "progress-bar", progressFill),
      createElement("div", "progress-footer", totalText, filterSelect),
    ),
    grid,
    emptyText,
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

  /** Hides the other cells instead of removing them, so that their images stay loaded. */
  function refreshFilter(save: SaveData): void {
    const matching = new Set(
      filterPokemons(pokedex, inhabitants, save, filter).map(({ id }) => id),
    );
    for (const [id, { element }] of cells) element.hidden = !matching.has(id);
    grid.hidden = matching.size === 0;
    emptyText.hidden = matching.size > 0;
    emptyText.textContent = EMPTY_MESSAGES[filter];
  }

  return {
    refreshFilter,

    showRegion(region, save) {
      selector.show(region);
      inhabitants = pokedex.filter((pokemon) => pokemon.region === region);
      cells = new Map(
        inhabitants.map((pokemon) => [pokemon.id, createPokemonCell(pokemon, onChoosePokemon)]),
      );
      for (const cell of cells.values()) cell.update(save.collection);
      grid.replaceChildren(...Array.from(cells.values(), ({ element }) => element));
      refreshFilter(save);
      grid.scrollTop = 0;
      updateProgress(save.collection);
    },

    update(collection, changedPokemon) {
      updateProgress(collection);
      // The Pokémon has no cell while another region is on display.
      cells.get(changedPokemon.id)?.update(collection);
    },
  };
}
