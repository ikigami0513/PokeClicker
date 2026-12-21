// Display of one caught Pokémon. The rules are in game.ts.
import { EVOLUTION_COST, SHINY_COPIES } from "./balance.ts";
import { loadSprite } from "./battle-screen.ts";
import { getZoneName } from "./biomes.ts";
import type { DetailsMap } from "./details.ts";
import {
  BALLS,
  createElement,
  createTypeBadges,
  formatCounts,
  formatMoney,
  formatNumber,
  formatPercent,
} from "./dom.ts";
import {
  getCaptureChance,
  getEvolutionRequirement,
  getEvolutions,
  getPokemonPower,
  getShinyPrice,
  getTeamMultiplier,
  isZoneOpen,
} from "./game.ts";
import type { Collection, Pokemon, PokemonDetails, SaveData } from "./types.ts";

export interface DetailsScreen {
  /** Opens on the shiny image if the player has it, like the Pokédex. */
  show(pokemon: Pokemon, save: SaveData): void;
  /** Refreshes the copies, the evolutions and the lab if the given Pokémon is the one on display. */
  update(save: SaveData, changedPokemon: Pokemon): void;
}

function createRow(label: string, value: string): HTMLDivElement {
  return createElement(
    "div",
    "details-row",
    createElement("dt", "details-label", label),
    createElement("dd", "details-value", value),
  );
}

/** What the player lacks for a conversion. Empty if nothing is missing. */
function formatMissing(copies: number, money: number): string {
  const parts: string[] = [];
  if (copies > 0) parts.push(`${copies} exemplaire${copies > 1 ? "s" : ""}`);
  if (money > 0) parts.push(formatMoney(money));
  return parts.length === 0 ? "" : `Il manque ${parts.join(" et ")}.`;
}

function createDescription(details: PokemonDetails): HTMLElement[] {
  return [
    createElement("p", "details-category", `Pokémon ${details.category}`),
    createElement("p", "details-text", details.description),
    createElement(
      "dl",
      "details-rows",
      createRow("Taille", `${formatNumber(details.height / 10, 1)} m`),
      createRow("Poids", `${formatNumber(details.weight / 10, 1)} kg`),
    ),
  ];
}

export function createDetailsScreen(
  parent: HTMLElement,
  pokedex: readonly Pokemon[],
  loadDetails: () => Promise<DetailsMap | null>,
  onBack: () => void,
  onEvolve: (base: Pokemon, target: Pokemon) => void,
  /** Returns false if the conversion into a shiny was refused. */
  onConvert: (pokemon: Pokemon) => boolean,
): DetailsScreen {
  let current: Pokemon | null = null;
  let shinyOnDisplay = false;

  const backButton = createElement("button", "details-back", "‹ Retour");
  backButton.type = "button";
  backButton.addEventListener("click", onBack);
  const placeholder = createElement("span", "sprite-placeholder", "?");
  const picture = createElement("div", "details-picture", placeholder);
  const normalButton = createImageButton("Normal", false);
  const shinyButton = createImageButton("Shiny ✨", true);
  const imageChoice = createElement("div", "details-choice", normalButton, shinyButton);
  const number = createElement("p", "details-number");
  const name = createElement("h1", "pokemon-name");
  // In pokemon.json, so they show even without details.json
  const types = createElement("ul", "types");
  const legendaryBadge = createElement("p", "badge is-legendary", "Légendaire");
  const description = createElement("section", "details-description");
  const rows = createElement("dl", "details-rows");
  const evolutions = createElement("section", "details-evolutions");
  const lab = createElement("section", "details-lab");
  const content = createElement(
    "main",
    "details",
    picture,
    imageChoice,
    number,
    name,
    types,
    legendaryBadge,
    description,
    rows,
    evolutions,
    lab,
  );
  parent.append(createElement("div", "details-bar", backButton), content);

  function createImageButton(label: string, shiny: boolean): HTMLButtonElement {
    const button = createElement("button", "panel-button", label);
    button.type = "button";
    button.addEventListener("click", () => {
      if (current !== null) showImage(current, shiny);
    });
    return button;
  }

  function createLabButton(label: string, onClick: () => void): HTMLButtonElement {
    const button = createElement("button", "panel-button", label);
    button.type = "button";
    button.addEventListener("click", onClick);
    return button;
  }

  function showImage(pokemon: Pokemon, shiny: boolean): void {
    shinyOnDisplay = shiny;
    // The CSS expects the image right before the placeholder.
    picture.replaceChildren(loadSprite({ pokemon, shiny }), placeholder);
    normalButton.ariaPressed = String(!shiny);
    shinyButton.ariaPressed = String(shiny);
  }

  function updateCopies(pokemon: Pokemon, save: SaveData): void {
    const { collection } = save;
    const count = collection[pokemon.id] ?? { normal: 0, shiny: 0 };
    const power = getPokemonPower(pokemon, count) * getTeamMultiplier(pokedex, collection);
    imageChoice.hidden = count.normal === 0 || count.shiny === 0;
    rows.replaceChildren(
      createRow("Zone", getZoneName(pokemon)),
      createRow("Exemplaires", formatCounts(count)),
      createRow("Puissance en équipe", formatNumber(power, 1)),
      // The Master Ball never fails: nothing to show
      ...BALLS.filter(({ ball }) => ball !== "masterBall").map(({ ball, label }) =>
        createRow(`Capture, ${label}`, formatPercent(getCaptureChance(pokemon, ball))),
      ),
    );
    showEvolutions(pokemon, collection);
    showLab(pokemon, save);
  }

  /** Hidden for a Pokémon that does not evolve */
  function showEvolutions(pokemon: Pokemon, collection: Collection): void {
    const targets = getEvolutions(pokedex, pokemon.id);
    evolutions.hidden = targets.length === 0;
    const count = collection[pokemon.id] ?? { normal: 0, shiny: 0 };
    const required = getEvolutionRequirement(count);
    evolutions.replaceChildren(
      createElement(
        "p",
        "details-category",
        `Une évolution coûte ${EVOLUTION_COST} exemplaires normaux. Le dernier est toujours gardé.`,
      ),
      ...targets.map((target) => {
        const zoneOpen = isZoneOpen(pokedex, collection, target);
        const condition = zoneOpen
          ? `${formatNumber(count.normal, 0)}/${required} exemplaires normaux`
          : `Zone fermée : ${getZoneName(target)}`;
        const button = createElement("button", "panel-button", "Faire évoluer");
        button.type = "button";
        button.disabled = !zoneOpen || count.normal < required;
        button.addEventListener("click", () => onEvolve(pokemon, target));
        return createElement(
          "div",
          "details-evolution",
          createElement(
            "div",
            "details-evolution-text",
            createElement("p", "details-value", target.name),
            createElement("p", "details-label", condition),
          ),
          button,
        );
      }),
    );
  }

  function showLab(pokemon: Pokemon, { collection, money }: SaveData): void {
    const normal = collection[pokemon.id]?.normal ?? 0;
    const price = getShinyPrice(pokemon);
    const missing = formatMissing(SHINY_COPIES - normal, price - money);
    const evolves = getEvolutions(pokedex, pokemon.id).length > 0;

    const actions = createElement("div", "details-lab-actions");
    const convertButton = createLabButton("Convertir", () => {
      // "Annuler" takes the place of "Convertir", so that a double tap converts nothing.
      actions.replaceChildren(confirmButton, cancelButton);
    });
    convertButton.disabled = missing !== "";
    const confirmButton = createLabButton("Confirmer", () => {
      // The normal image could be one that the player no longer has.
      if (onConvert(pokemon)) showImage(pokemon, true);
    });
    confirmButton.classList.add("is-main");
    const cancelButton = createLabButton("Annuler", showConvertButton);

    function showConvertButton(): void {
      const note = createElement("p", "details-lab-note", missing || "Conversion définitive.");
      actions.replaceChildren(note, convertButton);
    }

    showConvertButton();
    lab.replaceChildren(
      createElement("h2", "details-lab-title", "Laboratoire"),
      createElement(
        "p",
        "details-category",
        `Convertit ${SHINY_COPIES} exemplaires normaux en un shiny, sans changer la puissance.${
          evolves ? " Ces exemplaires servent aussi aux évolutions." : ""
        }`,
      ),
      createElement(
        "dl",
        "details-rows",
        createRow("Exemplaires normaux", `${formatNumber(normal, 0)}/${SHINY_COPIES}`),
        createRow("Prix", formatMoney(price)),
      ),
      actions,
    );
  }

  async function showDescription(pokemon: Pokemon): Promise<void> {
    description.replaceChildren();
    const details = (await loadDetails())?.get(pokemon.id);
    // The player can open another Pokémon during the download.
    if (current !== pokemon) return;
    description.replaceChildren(
      ...(details === undefined
        ? [createElement("p", "details-category", "Détails indisponibles")]
        : createDescription(details)),
    );
  }

  return {
    show(pokemon, save) {
      current = pokemon;
      number.textContent = `N° ${String(pokemon.id).padStart(3, "0")}`;
      name.textContent = pokemon.name;
      types.replaceChildren(...createTypeBadges(pokemon.types));
      legendaryBadge.hidden = !pokemon.legendary;
      showImage(pokemon, (save.collection[pokemon.id]?.shiny ?? 0) > 0);
      updateCopies(pokemon, save);
      content.scrollTop = 0;
      void showDescription(pokemon);
    },

    update(save, changedPokemon) {
      if (current?.id !== changedPokemon.id) return;
      updateCopies(changedPokemon, save);
      // An evolution can spend the last normal copy if the player keeps a shiny.
      const normal = save.collection[changedPokemon.id]?.normal ?? 0;
      if (normal === 0 && !shinyOnDisplay) showImage(changedPokemon, true);
    },
  };
}
