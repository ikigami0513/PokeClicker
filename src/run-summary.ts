// Display of the summary at the end of a run. The rules are in run.ts.
import { RUN_LENGTH } from "./balance.ts";
import { BIOME_NAMES } from "./biomes.ts";
import type { BiomeId } from "./biomes.ts";
import { createElement, formatMoney, formatName } from "./dom.ts";
import type { Run } from "./run.ts";
import { WORLD_HASH } from "./status-bar.ts";

export interface RunSummary {
  /** The unlocked biome is the one that opened during the run, or null. */
  show(run: Run, unlockedBiome: BiomeId | null): void;
  hide(): void;
}

export function createRunSummary(parent: HTMLElement, onRestart: () => void): RunSummary {
  const biomeName = createElement("p", "biome-name");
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
    biomeName,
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
    show({ biome, captures, money }, unlockedBiome) {
      biomeName.textContent = BIOME_NAMES[biome];
      moneyText.textContent = `+${formatMoney(money)}`;
      unlockText.hidden = unlockedBiome === null;
      unlockText.textContent =
        unlockedBiome === null ? "" : `Nouveau biome : ${BIOME_NAMES[unlockedBiome]}`;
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
