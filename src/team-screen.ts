// Preparation of a run: up to 6 caught Pokémon. The rules are in game.ts.
import { TEAM_SIZE } from "./balance.ts";
import { getZoneName } from "./biomes.ts";
import type { Zone } from "./biomes.ts";
import { createElement, formatNumber, getSpriteUrl } from "./dom.ts";
import {
  getBestTeam,
  getCaughtByDps,
  getPokemonDps,
  getTeamDps,
  getTeamMultiplier,
} from "./game.ts";
import type { Collection, Pokemon } from "./types.ts";

export interface TeamScreen {
  /** Starts from the given team, the last one. */
  show(zone: Zone, collection: Collection, team: readonly number[]): void;
  /** Adds the Pokémon caught in the meantime and refreshes the DPS, without changing the team. */
  update(collection: Collection): void;
}

/** Shows the shiny image if the player has one, like the Pokédex. */
function createPicture(pokemon: Pokemon, collection: Collection): HTMLSpanElement {
  const image = createElement("img", "cell-image");
  image.alt = "";
  image.draggable = false;
  // Set before the address, otherwise the image would load at once.
  image.loading = "lazy";
  image.decoding = "async";
  // Until then, and if the image is missing, the CSS shows the placeholder.
  image.addEventListener("load", () => image.classList.add("is-loaded"));
  image.src = getSpriteUrl(pokemon, (collection[pokemon.id]?.shiny ?? 0) > 0);
  // The CSS expects the image right before the placeholder.
  const placeholder = createElement("span", "cell-placeholder", "?");
  return createElement("span", "cell-picture", image, placeholder);
}

export function createTeamScreen(
  parent: HTMLElement,
  pokedex: readonly Pokemon[],
  onLaunch: (team: number[]) => void,
): TeamScreen {
  const byId = new Map(pokedex.map((pokemon) => [pokemon.id, pokemon]));
  let collection: Collection = {};
  let team: number[] = [];
  let cells = new Map<number, HTMLButtonElement>();

  const title = createElement("h1", "team-title");
  const slots = createElement("ul", "team-slots");
  const dpsText = createElement("p", "team-preview");
  const bestButton = createElement("button", "panel-button", "Meilleure équipe");
  bestButton.type = "button";
  bestButton.addEventListener("click", () => {
    team = getBestTeam(pokedex, collection);
    showTeam();
  });
  const launchButton = createElement("button", "summary-button is-main", "Lancer le run");
  launchButton.type = "button";
  launchButton.addEventListener("click", () => onLaunch([...team]));
  const emptyText = createElement(
    "p",
    "team-empty",
    "Aucun Pokémon capturé pour l'instant : le run se lance sans équipe.",
  );
  const grid = createElement("ul", "grid team-list");
  parent.append(
    createElement(
      "section",
      "team",
      title,
      slots,
      dpsText,
      createElement("div", "team-actions", bestButton, launchButton),
    ),
    emptyText,
    grid,
  );

  function toggle(id: number): void {
    team = team.includes(id) ? team.filter((other) => other !== id) : [...team, id];
    showTeam();
  }

  /** Touching a member removes it from the team. */
  function createSlot(pokemon: Pokemon | undefined): HTMLLIElement {
    if (pokemon === undefined) {
      const empty = createElement(
        "div",
        "cell is-empty",
        createElement("span", "cell-picture"),
        createElement("span", "cell-name", "Libre"),
      );
      return createElement("li", "grid-item", empty);
    }
    const button = createElement(
      "button",
      "cell",
      createPicture(pokemon, collection),
      createElement("span", "cell-name", pokemon.name),
    );
    button.type = "button";
    button.ariaLabel = `Retirer ${pokemon.name}`;
    button.addEventListener("click", () => toggle(pokemon.id));
    return createElement("li", "grid-item", button);
  }

  function createCell(pokemon: Pokemon, multiplier: number): HTMLButtonElement {
    const count = collection[pokemon.id] ?? { normal: 0, shiny: 0 };
    const dps = getPokemonDps(pokemon, count) * multiplier;
    const button = createElement(
      "button",
      "cell",
      createPicture(pokemon, collection),
      createElement("span", "cell-name", pokemon.name),
      createElement("span", "cell-counts", `${formatNumber(dps, 1)} DPS`),
    );
    button.type = "button";
    button.classList.toggle("is-shiny", count.shiny > 0);
    button.addEventListener("click", () => toggle(pokemon.id));
    return button;
  }

  /** Everything that depends on the team, but not the list */
  function showTeam(): void {
    slots.replaceChildren(
      ...Array.from({ length: TEAM_SIZE }, (_, index) => createSlot(byId.get(team[index]))),
    );
    const dps = formatNumber(getTeamDps(pokedex, collection, team), 1);
    dpsText.textContent = `${team.length}/${TEAM_SIZE} · ${dps} DPS`;
    for (const [id, button] of cells) {
      const selected = team.includes(id);
      button.ariaPressed = String(selected);
      button.disabled = !selected && team.length >= TEAM_SIZE;
    }
  }

  function showList(): void {
    const multiplier = getTeamMultiplier(pokedex, collection);
    const caught = getCaughtByDps(pokedex, collection);
    cells = new Map(caught.map((pokemon) => [pokemon.id, createCell(pokemon, multiplier)]));
    grid.replaceChildren(
      ...Array.from(cells.values(), (button) => createElement("li", "grid-item", button)),
    );
    emptyText.hidden = caught.length > 0;
  }

  return {
    show(zone, current, lastTeam) {
      title.textContent = getZoneName(zone);
      collection = current;
      team = [...lastTeam];
      showList();
      showTeam();
      grid.scrollTop = 0;
    },

    update(current) {
      collection = current;
      showList();
      showTeam();
    },
  };
}
