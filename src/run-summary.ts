// Display of the summary at the end of a run. The rules are in run.ts.
import { RUN_LENGTH } from "./balance.ts";
import { BIOME_NAMES, REGION_NAMES, getZoneName, isSameZone } from "./biomes.ts";
import type { Zone } from "./biomes.ts";
import { createElement, formatMoney, formatName } from "./dom.ts";
import type { Run } from "./run.ts";
import { WORLD_HASH } from "./status-bar.ts";

export interface RunSummary {
  /** The last two are the furthest open zones at the start and at the end of the run. */
  show(run: Run, previousZone: Zone, furthestZone: Zone): void;
  hide(): void;
}

function getUnlockText(previous: Zone, furthest: Zone): string {
  return previous.region === furthest.region
    ? `Nouveau biome : ${BIOME_NAMES[furthest.biome]}`
    : `Nouvelle région : ${REGION_NAMES[furthest.region]}`;
}

export function createRunSummary(parent: HTMLElement, onRestart: () => void): RunSummary {
  const zoneName = createElement("p", "zone-name");
  const moneyText = createElement("p", "money");
  const captureCount = createElement("p", "summary-count");
  const unlockText = createElement("p", "summary-unlock");
  const captureList = createElement("ul", "summary-captures");
  const restartButton = createElement("button", "summary-button is-main", "Relancer");
  restartButton.type = "button";
  restartButton.addEventListener("click", onRestart);
  const worldLink = createElement("a", "summary-button", "Changer de biome");
  worldLink.href = WORLD_HASH;
  const summary = createElement(
    "main",
    "summary",
    zoneName,
    createElement("h1", "summary-title", "Run terminé"),
    moneyText,
    unlockText,
    captureCount,
    captureList,
    createElement("div", "summary-actions", worldLink, restartButton),
  );
  summary.hidden = true;
  parent.append(summary);

  return {
    show({ zone, captures, money }, previousZone, furthestZone) {
      zoneName.textContent = getZoneName(zone);
      moneyText.textContent = `+${formatMoney(money)}`;
      unlockText.hidden = isSameZone(previousZone, furthestZone);
      unlockText.textContent = getUnlockText(previousZone, furthestZone);
      captureCount.textContent = `Captures : ${captures.length}/${RUN_LENGTH}`;
      captureList.replaceChildren(
        ...captures.map((wild) => createElement("li", "", formatName(wild))),
      );
      summary.hidden = false;
    },

    hide() {
      summary.hidden = true;
    },
  };
}
