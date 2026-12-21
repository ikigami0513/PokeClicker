// Display of one zone: its stars, and one cell per Pokémon living there. The rules are in game.ts.
import { SHINY_RATE, STAR_SHINY_RATE } from "./balance.ts";
import { getZoneName, isSameZone } from "./biomes.ts";
import type { Zone } from "./biomes.ts";
import { STAR_NAMES, createElement, formatPercent } from "./dom.ts";
import { getZoneInhabitants, getZoneStars } from "./game.ts";
import type { ZoneStar } from "./game.ts";
import { createPokemonCell } from "./pokemon-cell.ts";
import type { PokemonCell } from "./pokemon-cell.ts";
import type { Collection, Pokemon } from "./types.ts";

export interface ZoneScreen {
  /** Keeps the cells, and so the scroll position, if the zone is already on display. */
  show(zone: Zone, collection: Collection): void;
  /** Refreshes the stars and the cell of the given Pokémon, if it lives in the zone on display. */
  update(collection: Collection, changedPokemon: Pokemon): void;
}

function createStarRow({ id, count, required, earned }: ZoneStar): HTMLLIElement {
  const row = createElement(
    "li",
    "zone-star",
    `${earned ? "★" : "☆"} ${STAR_NAMES[id]} : ${count}/${required}`,
  );
  // The only star with an effect
  if (id === "species") {
    const effect = `shiny ${formatPercent(STAR_SHINY_RATE)} au lieu de ${formatPercent(SHINY_RATE)}`;
    row.append(createElement("span", "zone-star-effect", ` · ${effect}`));
  }
  return row;
}

export function createZoneScreen(
  parent: HTMLElement,
  pokedex: readonly Pokemon[],
  onChoosePokemon: (pokemon: Pokemon) => void,
): ZoneScreen {
  const title = createElement("h1", "zone-title");
  const stars = createElement("ul", "zone-stars");
  const grid = createElement("ul", "grid");
  let current: Zone | null = null;
  let cells = new Map<number, PokemonCell>();
  parent.append(createElement("section", "zone-box", title, stars), grid);

  function showStars(zone: Zone, collection: Collection): void {
    stars.replaceChildren(...getZoneStars(pokedex, collection, zone).map(createStarRow));
  }

  function createCells(pokemons: readonly Pokemon[], collection: Collection): HTMLLIElement[] {
    return pokemons.map((pokemon) => {
      const cell = createPokemonCell(pokemon, onChoosePokemon);
      cell.update(collection);
      cells.set(pokemon.id, cell);
      return cell.element;
    });
  }

  return {
    show(zone, collection) {
      if (current !== null && isSameZone(current, zone)) return;
      current = zone;
      title.textContent = getZoneName(zone);
      showStars(zone, collection);
      cells = new Map();
      grid.replaceChildren(...createCells(getZoneInhabitants(pokedex, zone), collection));
      const legendaries = pokedex.filter(
        (pokemon) => pokemon.legendary && isSameZone(pokemon, zone),
      );
      if (legendaries.length > 0) {
        const heading = createElement("h2", "grid-title", "Légendaires (boss uniquement)");
        grid.append(
          createElement("li", "grid-heading", heading),
          ...createCells(legendaries, collection),
        );
      }
      grid.scrollTop = 0;
    },

    update(collection, changedPokemon) {
      if (current === null || !isSameZone(current, changedPokemon)) return;
      showStars(current, collection);
      cells.get(changedPokemon.id)?.update(collection);
    },
  };
}
