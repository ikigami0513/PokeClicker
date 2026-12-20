// Preparation of a run: up to 6 caught Pokémon. The rules are in game.ts.
import { TEAM_SIZE } from "./balance.ts";
import { getZoneName } from "./biomes.ts";
import type { Zone } from "./biomes.ts";
import {
  createElement,
  createTypeBadges,
  formatNumber,
  getSpriteUrl,
  markEffectiveness,
} from "./dom.ts";
import {
  getBestTeam,
  getCaughtByDps,
  getEffectiveness,
  getPokemonDps,
  getTeamDps,
  getTeamMultiplier,
  getZoneInhabitants,
} from "./game.ts";
import { TYPE_IDS } from "./pokemon-types.ts";
import type { TypeId } from "./pokemon-types.ts";
import type { Collection, Pokemon } from "./types.ts";

/** Number of types shown for the zone */
const ZONE_TYPE_COUNT = 4;

export interface TeamScreen {
  /** Starts from the given team, the last one. The damage is the one dealt in the zone. */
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

/** Most frequent types among the given Pokémon. Ties keep the order of the games. */
function getMainTypes(pokemons: readonly Pokemon[]): TypeId[] {
  const counts = new Map<TypeId, number>();
  for (const { types } of pokemons) {
    for (const type of types) counts.set(type, (counts.get(type) ?? 0) + 1);
  }
  return TYPE_IDS.filter((type) => counts.has(type))
    .sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0))
    .slice(0, ZONE_TYPE_COUNT);
}

export function createTeamScreen(
  parent: HTMLElement,
  pokedex: readonly Pokemon[],
  onLaunch: (team: number[]) => void,
): TeamScreen {
  const byId = new Map(pokedex.map((pokemon) => [pokemon.id, pokemon]));
  let collection: Collection = {};
  let team: number[] = [];
  /** Pokémon met in the zone before the boss */
  let opponents: Pokemon[] = [];
  let cells = new Map<number, HTMLButtonElement>();

  const title = createElement("h1", "team-title");
  const zoneTypes = createElement("ul", "types");
  const slots = createElement("ul", "team-slots");
  const dpsText = createElement("p", "team-preview");
  const bestButton = createElement("button", "panel-button", "Meilleure équipe");
  bestButton.type = "button";
  bestButton.addEventListener("click", () => {
    team = getBestTeam(pokedex, collection, opponents);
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
      zoneTypes,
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
    const effectiveness = getEffectiveness(pokemon, opponents);
    const dps = getPokemonDps(pokemon, count) * multiplier * effectiveness;
    const dpsLabel = createElement("span", "cell-counts", `${formatNumber(dps, 1)} DPS`);
    markEffectiveness(dpsLabel, effectiveness);
    const button = createElement(
      "button",
      "cell",
      createPicture(pokemon, collection),
      createElement("span", "cell-name", pokemon.name),
      dpsLabel,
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
    const dps = getTeamDps(pokedex, collection, team, opponents);
    const neutralDps = getTeamDps(pokedex, collection, team);
    dpsText.textContent = `${team.length}/${TEAM_SIZE} · ${formatNumber(dps, 1)} DPS dans la zone`;
    markEffectiveness(dpsText, neutralDps === 0 ? 1 : dps / neutralDps);
    for (const [id, button] of cells) {
      const selected = team.includes(id);
      button.ariaPressed = String(selected);
      button.disabled = !selected && team.length >= TEAM_SIZE;
    }
  }

  function showList(): void {
    const multiplier = getTeamMultiplier(pokedex, collection);
    const caught = getCaughtByDps(pokedex, collection, opponents);
    cells = new Map(caught.map((pokemon) => [pokemon.id, createCell(pokemon, multiplier)]));
    grid.replaceChildren(
      ...Array.from(cells.values(), (button) => createElement("li", "grid-item", button)),
    );
    emptyText.hidden = caught.length > 0;
  }

  return {
    show(zone, current, lastTeam) {
      title.textContent = getZoneName(zone);
      opponents = getZoneInhabitants(pokedex, zone);
      zoneTypes.replaceChildren(...createTypeBadges(getMainTypes(opponents)));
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
