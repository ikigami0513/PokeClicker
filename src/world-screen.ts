// Display of the world menu: one card per biome of the selected region. The rules are in game.ts.
import { BIOME_NAMES, REGION_NAMES, ZONES, isSameZone } from "./biomes.ts";
import type { RegionId, Zone } from "./biomes.ts";
import { createElement } from "./dom.ts";
import { getWorldProgress, isCaught } from "./game.ts";
import type { ZoneProgress } from "./game.ts";
import { createRegionSelector } from "./region-selector.ts";
import type { Collection, Pokemon } from "./types.ts";

export interface WorldScreen {
  /** Replaces the cards. They stay empty until the next call to update. */
  showRegion(region: RegionId): void;
  /** The zone is the one of the run in progress, or null if there is none. */
  update(collection: Collection, runZone: Zone | null): void;
}

interface Card {
  element: HTMLLIElement;
  /** Position of the zone in the world */
  index: number;
  /** The previous zone is undefined for the first one. */
  update(
    progress: ZoneProgress,
    previous: ZoneProgress | undefined,
    collection: Collection,
    runZone: Zone | null,
  ): void;
}

/** What to do in the previous zone to open one of the given region */
function getUnlockCondition({ zone, missingForNext }: ZoneProgress, region: RegionId): string {
  const biomeName = BIOME_NAMES[zone.biome];
  const name =
    zone.region === region ? biomeName : `${biomeName} (${REGION_NAMES[zone.region]})`;
  // Possible with an old save, whose Pokémon were not caught zone by zone
  if (missingForNext === 0) return `À débloquer d'abord : ${name}`;
  const species = missingForNext === 1 ? "espèce" : "espèces";
  return `${name} : ${missingForNext} ${species} à capturer`;
}

function createCard(
  zone: Zone,
  index: number,
  legendaries: readonly Pokemon[],
  onChoose: (zone: Zone) => void,
): Card {
  const countText = createElement("span", "biome-count");
  const progressFill = createElement("div", "progress-fill");
  const progressBar = createElement("div", "progress-bar", progressFill);
  const detail = createElement("p", "biome-detail");
  const button = createElement("button", "biome-button");
  button.type = "button";
  button.addEventListener("click", () => onChoose(zone));
  const element = createElement(
    "li",
    "biome-card",
    createElement(
      "div",
      "biome-info",
      createElement(
        "div",
        "biome-heading",
        createElement("h2", "biome-title", BIOME_NAMES[zone.biome]),
        countText,
      ),
      progressBar,
      detail,
    ),
    button,
  );

  return {
    element,
    index,
    update({ unlocked, caught, total }, previous, collection, runZone) {
      element.classList.toggle("is-locked", !unlocked);
      countText.textContent = `${caught}/${total}`;
      progressFill.style.transform = `scaleX(${caught / total})`;
      button.disabled = !unlocked;

      if (!unlocked && previous !== undefined) {
        detail.textContent = getUnlockCondition(previous, zone.region);
        button.textContent = "Verrouillé";
        return;
      }
      const names = legendaries.map(({ id, name }) => (isCaught(collection, id) ? name : "???"));
      const label = names.length > 1 ? "Légendaires" : "Légendaire";
      detail.textContent = names.length > 0 ? `${label} : ${names.join(", ")}` : "";
      if (runZone === null) button.textContent = "Partir";
      else if (isSameZone(runZone, zone)) button.textContent = "Reprendre";
      else button.textContent = "Quitter le run et partir";
    },
  };
}

export function createWorldScreen(
  parent: HTMLElement,
  pokedex: readonly Pokemon[],
  onChooseZone: (zone: Zone) => void,
  onChooseRegion: (region: RegionId) => void,
): WorldScreen {
  const selector = createRegionSelector(onChooseRegion);
  const list = createElement("ul", "world");
  let cards: Card[] = [];
  parent.append(selector.element, list);

  return {
    showRegion(region) {
      selector.show(region);
      cards = ZONES.flatMap((zone, index) => {
        if (zone.region !== region) return [];
        const legendaries = pokedex.filter(
          (pokemon) => isSameZone(pokemon, zone) && pokemon.legendary,
        );
        return [createCard(zone, index, legendaries, onChooseZone)];
      });
      list.replaceChildren(...cards.map(({ element }) => element));
      list.scrollTop = 0;
    },

    update(collection, runZone) {
      const world = getWorldProgress(pokedex, collection);
      for (const card of cards) {
        card.update(world[card.index], world[card.index - 1], collection, runZone);
      }
    },
  };
}
