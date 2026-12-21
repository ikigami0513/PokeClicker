// Preparation of a run: up to 6 caught Pokémon, a lure and a challenge. The rules are in game.ts.
import {
  CHALLENGE_SHINY_MULTIPLIER,
  GIANT_BOSS_HP_MULTIPLIER,
  GIANT_BOSS_REWARD_MULTIPLIER,
  LURE_LEGENDARY_BOSS_RATE,
  TEAM_SIZE,
} from "./balance.ts";
import { getZoneName } from "./biomes.ts";
import type { Zone } from "./biomes.ts";
import {
  createElement,
  createFilter,
  createTypeBadges,
  formatMoney,
  formatMultiplier,
  formatNumber,
  formatPercent,
  getChallengeName,
  getSpriteUrl,
  markEffectiveness,
} from "./dom.ts";
import type { FilterOption } from "./dom.ts";
import {
  getBestTeam,
  getCaughtByPower,
  getEffectiveness,
  getLurePrice,
  getPokemonPower,
  getRefusedMembers,
  getTeamMultiplier,
  getTeamPower,
  getZoneInhabitants,
  hasLegendary,
  matchesChallenge,
} from "./game.ts";
import { TYPE_IDS, TYPE_NAMES } from "./pokemon-types.ts";
import type { TypeId } from "./pokemon-types.ts";
import type { Challenge, Collection, Pokemon, SaveData } from "./types.ts";

/** Number of types shown for the zone */
const ZONE_TYPE_COUNT = 4;

const SHINY_BONUS = `Shiny ${formatMultiplier(CHALLENGE_SHINY_MULTIPLIER)}`;
const GIANT_HP = formatMultiplier(GIANT_BOSS_HP_MULTIPLIER);
const GIANT_REWARD = formatMultiplier(GIANT_BOSS_REWARD_MULTIPLIER);

function createChallengeOption(challenge: Challenge, group: string): FilterOption<Challenge> {
  return { value: challenge, label: getChallengeName(challenge), group };
}

/** The titles of the groups explain the rule and the reward. */
const CHALLENGE_OPTIONS: readonly FilterOption<Challenge | null>[] = [
  { value: null, label: "Sans défi" },
  createChallengeOption(
    { kind: "giantBoss" },
    `${SHINY_BONUS} · Boss : PV ${GIANT_HP}, argent ${GIANT_REWARD}`,
  ),
  ...TYPE_IDS.map((type) =>
    createChallengeOption({ kind: "singleType", type }, `${SHINY_BONUS} · Équipe d'un seul type`),
  ),
];

export interface TeamScreen {
  /**
   * Starts from the last team, without a lure. The damage is the one dealt in the zone. The
   * challenge is null, or the one of a previous run.
   */
  show(zone: Zone, save: SaveData, challenge: Challenge | null): void;
  /** The money can be spent before the launch, in the lab: the lure is then no longer chosen. */
  updateMoney(money: number): void;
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
  onLaunch: (team: number[], lure: boolean, challenge: Challenge | null) => void,
): TeamScreen {
  const byId = new Map(pokedex.map((pokemon) => [pokemon.id, pokemon]));
  let collection: Collection = {};
  let team: number[] = [];
  /** Pokémon met in the zone before the boss */
  let opponents: Pokemon[] = [];
  let cells = new Map<number, HTMLButtonElement>();
  /** Only for the list: null shows every type. */
  let typeFilter: TypeId | null = null;
  let lure = false;
  let lurePrice = 0;
  let challenge: Challenge | null = null;

  const title = createElement("h1", "team-title");
  const typeSelect = createFilter<TypeId | null>(
    "Filtrer la liste par type",
    [
      { value: null, label: "Tous les types" },
      ...TYPE_IDS.map((type) => ({ value: type, label: TYPE_NAMES[type] })),
    ],
    (chosen) => {
      typeFilter = chosen;
      showMatching();
      grid.scrollTop = 0;
    },
  );
  const zoneTypes = createElement("ul", "types");
  const slots = createElement("ul", "team-slots");
  const powerText = createElement("p", "team-preview");
  const lureTitle = createElement("span", "");
  const lureButton = createElement(
    "button",
    "panel-button",
    lureTitle,
    createElement(
      "span",
      "panel-detail",
      `Légendaire : ${formatPercent(LURE_LEGENDARY_BOSS_RATE)}`,
    ),
  );
  lureButton.type = "button";
  lureButton.addEventListener("click", () => setLure(!lure));
  const challengeSelect = createFilter("Défi", CHALLENGE_OPTIONS, (chosen) => {
    setChallenge(chosen);
    showTeam();
  });
  const bestButton = createElement("button", "panel-button", "Meilleure équipe");
  bestButton.type = "button";
  bestButton.addEventListener("click", () => {
    const allowed = pokedex.filter((pokemon) => matchesChallenge(pokemon, challenge));
    team = getBestTeam(allowed, collection, opponents);
    showTeam();
  });
  const launchButton = createElement("button", "summary-button is-main", "Lancer le run");
  launchButton.type = "button";
  launchButton.addEventListener("click", () => onLaunch([...team], lure, challenge));
  const grid = createElement("ul", "grid team-list");
  const emptyText = createElement("p", "grid-empty");
  parent.append(
    createElement(
      "section",
      "team",
      createElement("div", "team-heading", title, typeSelect),
      zoneTypes,
      slots,
      powerText,
      createElement("div", "team-options", lureButton, challengeSelect),
      createElement("div", "team-actions", bestButton, launchButton),
    ),
    grid,
    emptyText,
  );

  function setLure(chosen: boolean): void {
    lure = chosen;
    lureButton.ariaPressed = String(lure);
  }

  /** The list only shows the type of the challenge, or every type without one. */
  function setChallenge(chosen: Challenge | null): void {
    challenge = chosen;
    typeFilter = challenge?.kind === "singleType" ? challenge.type : null;
    // The first option shows every type.
    typeSelect.selectedIndex = typeFilter === null ? 0 : TYPE_IDS.indexOf(typeFilter) + 1;
    showMatching();
    grid.scrollTop = 0;
  }

  function updateMoney(money: number): void {
    lureButton.disabled = money < lurePrice;
    if (lureButton.disabled) setLure(false);
  }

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
    const power = getPokemonPower(pokemon, count) * multiplier * effectiveness;
    const powerLabel = createElement("span", "cell-counts", formatNumber(power, 1));
    markEffectiveness(powerLabel, effectiveness);
    const button = createElement(
      "button",
      "cell",
      createPicture(pokemon, collection),
      createElement("span", "cell-name", pokemon.name),
      powerLabel,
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
    const refusedCount = getRefusedMembers(pokedex, team, challenge).length;
    if (challenge?.kind === "singleType" && refusedCount > 0) {
      const verb = refusedCount > 1 ? "ne sont" : "n'est";
      const typeName = TYPE_NAMES[challenge.type];
      powerText.textContent = `${refusedCount} Pokémon ${verb} pas de type ${typeName}`;
      markEffectiveness(powerText, 1);
    } else {
      const power = getTeamPower(pokedex, collection, team, opponents);
      const neutralPower = getTeamPower(pokedex, collection, team);
      const value = formatNumber(power, 1);
      powerText.textContent = `${team.length}/${TEAM_SIZE} · Puissance dans la zone : ${value}`;
      markEffectiveness(powerText, neutralPower === 0 ? 1 : power / neutralPower);
    }
    // No run without a Pokémon
    launchButton.disabled = team.length === 0 || refusedCount > 0;
    for (const [id, button] of cells) {
      const selected = team.includes(id);
      button.ariaPressed = String(selected);
      button.disabled = !selected && team.length >= TEAM_SIZE;
    }
  }

  function showList(): void {
    const multiplier = getTeamMultiplier(pokedex, collection);
    const caught = getCaughtByPower(pokedex, collection, opponents);
    cells = new Map(caught.map((pokemon) => [pokemon.id, createCell(pokemon, multiplier)]));
    grid.replaceChildren(
      ...Array.from(cells.values(), (button) => createElement("li", "grid-item", button)),
    );
    showMatching();
  }

  /** Hides the cells of the other types. The team does not change. */
  function showMatching(): void {
    let empty = true;
    for (const [id, button] of cells) {
      const matching = typeFilter === null || byId.get(id)?.types.includes(typeFilter) === true;
      // The cell, not the button: a hidden button would leave its place empty.
      button.parentElement?.toggleAttribute("hidden", !matching);
      if (matching) empty = false;
    }
    grid.hidden = empty;
    emptyText.hidden = !empty;
    if (typeFilter !== null) {
      emptyText.textContent = `Aucun Pokémon capturé de type ${TYPE_NAMES[typeFilter]}.`;
    }
  }

  return {
    updateMoney,

    show(zone, save, previousChallenge) {
      title.textContent = getZoneName(zone);
      opponents = getZoneInhabitants(pokedex, zone);
      zoneTypes.replaceChildren(...createTypeBadges(getMainTypes(opponents)));
      lurePrice = getLurePrice(zone);
      lureTitle.textContent = `Leurre · ${formatMoney(lurePrice)}`;
      lureButton.hidden = !hasLegendary(pokedex, zone);
      setLure(false);
      updateMoney(save.money);
      collection = save.collection;
      team = [...save.team];
      showList();
      // The challenge of a run is always one of the options themselves.
      challengeSelect.selectedIndex = CHALLENGE_OPTIONS.findIndex(
        ({ value }) => value === previousChallenge,
      );
      setChallenge(previousChallenge);
      showTeam();
    },
  };
}
