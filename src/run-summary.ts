// Display of the summary at the end of a run. The rules are in run.ts.
import { RUN_LENGTH } from "./balance.ts";
import { BIOME_NAMES } from "./biomes.ts";
import { createElement, formatMoney, formatName } from "./dom.ts";
import type { Run } from "./run.ts";

export interface RunSummary {
  show(run: Run): void;
  hide(): void;
}

export function createRunSummary(parent: HTMLElement, onRestart: () => void): RunSummary {
  const biomeName = createElement("p", "biome-name");
  const moneyText = createElement("p", "money");
  const captureCount = createElement("p", "summary-count");
  const captureList = createElement("ul", "summary-captures");
  const restartButton = createElement("button", "summary-restart", "Relancer");
  restartButton.type = "button";
  restartButton.addEventListener("click", onRestart);
  const summary = createElement(
    "main",
    "summary",
    biomeName,
    createElement("h1", "summary-title", "Run terminé"),
    moneyText,
    captureCount,
    captureList,
    restartButton,
  );
  summary.hidden = true;
  parent.append(summary);

  return {
    show({ biome, captures, money }) {
      biomeName.textContent = BIOME_NAMES[biome];
      moneyText.textContent = `+${formatMoney(money)}`;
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
