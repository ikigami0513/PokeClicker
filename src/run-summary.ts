// Display of the summary at the end of a run. The rules are in run.ts.
import { CHALLENGE_SHINY_MULTIPLIER, RUN_LENGTH } from "./balance.ts";
import { BIOME_NAMES, REGION_NAMES, getZoneName, isSameZone } from "./biomes.ts";
import type { Zone } from "./biomes.ts";
import {
  STAR_NAMES,
  createElement,
  formatMoney,
  formatMultiplier,
  formatName,
  getChallengeName,
} from "./dom.ts";
import type { StarId } from "./game.ts";
import type { Run } from "./run.ts";
import { WORLD_HASH } from "./status-bar.ts";
import type { Challenge } from "./types.ts";

export interface RunSummary {
  /**
   * The two zones are the furthest open ones at the start and at the end of the run. The stars
   * are the ones of the zone of the run earned in the meantime.
   */
  show(run: Run, previousZone: Zone, furthestZone: Zone, newStars: readonly StarId[]): void;
  hide(): void;
}

function getUnlockText(previous: Zone, furthest: Zone): string {
  return previous.region === furthest.region
    ? `Nouveau biome : ${BIOME_NAMES[furthest.biome]}`
    : `Nouvelle région : ${REGION_NAMES[furthest.region]}`;
}

function getStarsText(stars: readonly StarId[]): string {
  const label = stars.length > 1 ? "Nouvelles étoiles" : "Nouvelle étoile";
  return `★ ${label} : ${stars.map((id) => STAR_NAMES[id]).join(", ")}`;
}

function getChallengeText(challenge: Challenge): string {
  const bonus = formatMultiplier(CHALLENGE_SHINY_MULTIPLIER);
  return `Défi : ${getChallengeName(challenge)} · Shiny ${bonus}`;
}

export function createRunSummary(parent: HTMLElement, onRestart: () => void): RunSummary {
  const zoneName = createElement("p", "zone-name");
  const challengeText = createElement("p", "summary-count");
  const moneyText = createElement("p", "money");
  const captureCount = createElement("p", "summary-count");
  const unlockText = createElement("p", "summary-unlock");
  const starsText = createElement("p", "summary-unlock");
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
    challengeText,
    moneyText,
    unlockText,
    starsText,
    captureCount,
    captureList,
    createElement("div", "summary-actions", worldLink, restartButton),
  );
  summary.hidden = true;
  parent.append(summary);

  return {
    show({ zone, challenge, captures, money }, previousZone, furthestZone, newStars) {
      zoneName.textContent = getZoneName(zone);
      challengeText.hidden = challenge === null;
      challengeText.textContent = challenge === null ? "" : getChallengeText(challenge);
      moneyText.textContent = `+${formatMoney(money)}`;
      unlockText.hidden = isSameZone(previousZone, furthestZone);
      unlockText.textContent = getUnlockText(previousZone, furthestZone);
      starsText.hidden = newStars.length === 0;
      starsText.textContent = getStarsText(newStars);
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
