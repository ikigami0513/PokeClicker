// Title of the world menu and of the Pokédex: the region on display, between two arrows.
import { REGION_IDS, REGION_NAMES } from "./biomes.ts";
import type { RegionId } from "./biomes.ts";
import { createElement } from "./dom.ts";

export interface RegionSelector {
  element: HTMLElement;
  show(region: RegionId): void;
}

/** The arrows only report the choice: the caller decides to show the region. */
export function createRegionSelector(onChoose: (region: RegionId) => void): RegionSelector {
  let index = 0;

  function createArrow(text: string, label: string, offset: number): HTMLButtonElement {
    const button = createElement("button", "region-arrow", text);
    button.type = "button";
    button.ariaLabel = label;
    button.addEventListener("click", () => onChoose(REGION_IDS[index + offset]));
    return button;
  }

  const previousButton = createArrow("‹", "Région précédente", -1);
  const nextButton = createArrow("›", "Région suivante", 1);
  const name = createElement("h1", "region-name");

  return {
    element: createElement("div", "region-selector", previousButton, name, nextButton),
    show(region) {
      index = REGION_IDS.indexOf(region);
      name.textContent = REGION_NAMES[region];
      previousButton.disabled = index === 0;
      nextButton.disabled = index === REGION_IDS.length - 1;
    },
  };
}
