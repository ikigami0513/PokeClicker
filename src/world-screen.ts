// Display of the world menu: one card per biome. The rules are in game.ts.
import { BIOME_NAMES } from "./biomes.ts";
import type { BiomeId } from "./biomes.ts";
import { createElement } from "./dom.ts";
import { getWorldProgress, isCaught } from "./game.ts";
import type { BiomeProgress } from "./game.ts";
import type { Collection, Pokemon } from "./types.ts";

export interface WorldScreen {
  /** The biome is the one of the run in progress, or null if there is none. */
  update(collection: Collection, runBiome: BiomeId | null): void;
}

interface Card {
  element: HTMLLIElement;
  /** The previous biome is undefined for the first one. */
  update(
    progress: BiomeProgress,
    previous: BiomeProgress | undefined,
    collection: Collection,
    runBiome: BiomeId | null,
  ): void;
}

/** What to do to open the biome that follows the given one */
function getUnlockCondition({ biome, missingForNext }: BiomeProgress): string {
  const name = BIOME_NAMES[biome];
  // Possible with an old save, whose Pokémon were not caught biome by biome
  if (missingForNext === 0) return `À débloquer d'abord : ${name}`;
  const species = missingForNext === 1 ? "espèce" : "espèces";
  return `${name} : ${missingForNext} ${species} à capturer`;
}

function createCard(
  biome: BiomeId,
  legendaries: readonly Pokemon[],
  onChoose: (biome: BiomeId) => void,
): Card {
  const countText = createElement("span", "biome-count");
  const progressFill = createElement("div", "progress-fill");
  const progressBar = createElement("div", "progress-bar", progressFill);
  const detail = createElement("p", "biome-detail");
  const button = createElement("button", "biome-button");
  button.type = "button";
  button.addEventListener("click", () => onChoose(biome));
  const element = createElement(
    "li",
    "biome-card",
    createElement(
      "div",
      "biome-info",
      createElement(
        "div",
        "biome-heading",
        createElement("h2", "biome-title", BIOME_NAMES[biome]),
        countText,
      ),
      progressBar,
      detail,
    ),
    button,
  );

  return {
    element,
    update({ unlocked, caught, total }, previous, collection, runBiome) {
      element.classList.toggle("is-locked", !unlocked);
      countText.textContent = `${caught}/${total}`;
      progressFill.style.transform = `scaleX(${caught / total})`;
      button.disabled = !unlocked;

      if (!unlocked && previous !== undefined) {
        detail.textContent = getUnlockCondition(previous);
        button.textContent = "Verrouillé";
        return;
      }
      const names = legendaries.map(({ id, name }) => (isCaught(collection, id) ? name : "???"));
      detail.textContent = names.length > 0 ? `Légendaire : ${names.join(", ")}` : "";
      if (runBiome === null) button.textContent = "Partir";
      else button.textContent = runBiome === biome ? "Reprendre" : "Quitter le run et partir";
    },
  };
}

export function createWorldScreen(
  parent: HTMLElement,
  pokedex: readonly Pokemon[],
  collection: Collection,
  onChoose: (biome: BiomeId) => void,
): WorldScreen {
  const cards = getWorldProgress(pokedex, collection).map(({ biome }) => {
    const legendaries = pokedex.filter((pokemon) => pokemon.biome === biome && pokemon.legendary);
    return createCard(biome, legendaries, onChoose);
  });
  parent.append(
    createElement("h1", "world-title", "Choisis un biome"),
    createElement("ul", "world", ...cards.map(({ element }) => element)),
  );

  return {
    update(collection, runBiome) {
      const world = getWorldProgress(pokedex, collection);
      cards.forEach((card, index) => {
        card.update(world[index], world[index - 1], collection, runBiome);
      });
    },
  };
}
