import "./style.css";
import { NEXT_FIGHT_DELAY_MS } from "./balance.ts";
import { createBattleScreen, loadSprite } from "./battle-screen.ts";
import type { BiomeId } from "./biomes.ts";
import { dealDamage, getPassiveDamage, isOver, startCombat } from "./combat.ts";
import type { Combat } from "./combat.ts";
import { createElement } from "./dom.ts";
import { getClickDamage, getFurthestBiome, getTeamDps } from "./game.ts";
import { pokedex } from "./pokedex.ts";
import { createPokedexScreen } from "./pokedex-screen.ts";
import { buy, finishCombat, getUsableBall } from "./progress.ts";
import { isRunOver, pickOpponent, recordCombat, startRun } from "./run.ts";
import type { Run } from "./run.ts";
import { createRunSummary } from "./run-summary.ts";
import { SAVE_KEY, loadGame, saveGame } from "./save.ts";
import { createShopPanel } from "./shop-panel.ts";
import { POKEDEX_HASH, WORLD_HASH, createStatusBar } from "./status-bar.ts";
import type { View } from "./status-bar.ts";
import type { Ball } from "./types.ts";
import { createWorldScreen } from "./world-screen.ts";

const app = document.querySelector<HTMLDivElement>("#app");
if (app === null) throw new Error("Missing #app element");

interface Battle {
  run: Run;
  combat: Combat;
  /** Furthest open biome at the start of the run, to announce a new one in the summary */
  furthestBiome: BiomeId;
}

const save = loadGame();
let teamDps = getTeamDps(pokedex, save.collection);
let selectedBall: Ball = "pokeBall";
/** Null until the player chooses a biome */
let battle: Battle | null = null;
/** Timer of the next fight or of the summary */
let nextStep: number | undefined;

const statusBar = createStatusBar(app);
const battleView = createElement("div", "view");
const worldView = createElement("div", "view");
const pokedexView = createElement("div", "view");
// The run is not saved, so the game always starts on the world menu.
history.replaceState(null, "", WORLD_HASH);
// The hidden views stay out of the page layout, so their lazy images do not load.
showCurrentView();
app.append(battleView, worldView, pokedexView);

const battleScreen = createBattleScreen(battleView, (x, y) => {
  if (battle === null || isOver(battle.combat)) return;
  const damage = getClickDamage(save.upgrades);
  battleScreen.showHit(damage, x, y);
  hit(battle, damage);
});

const runSummary = createRunSummary(battleView, () => {
  if (battle !== null) beginRun(battle.run.biome);
});

const shopPanel = createShopPanel(
  battleView,
  (ball) => {
    selectedBall = ball;
    updateProgress();
  },
  (item) => {
    if (!buy(save, item, getFurthestBiome(pokedex, save.collection))) return;
    saveGame(save);
    updateProgress();
  },
);

const worldScreen = createWorldScreen(worldView, pokedex, save.collection, (biome) => {
  if (biome !== getRunBiome()) beginRun(biome);
  location.hash = "";
  // The address does not change if the menu was shown for lack of a fight.
  showCurrentView();
});

const pokedexScreen = createPokedexScreen(pokedexView, pokedex, save.collection);

/** Biome of the run in progress, or null before the first run and during the summary */
function getRunBiome(): BiomeId | null {
  return battle === null || isRunOver(battle.run) ? null : battle.run.biome;
}

function getCurrentView(): View {
  if (location.hash === POKEDEX_HASH) return "pokedex";
  return location.hash === WORLD_HASH || battle === null ? "world" : "battle";
}

/** The open view is kept in the address, for the back button. */
function showCurrentView(): void {
  const view = getCurrentView();
  battleView.hidden = view !== "battle";
  worldView.hidden = view !== "world";
  pokedexView.hidden = view !== "pokedex";
  statusBar.showNavigation(view, battle !== null);
}

/** Displays everything that depends on the save or on the selected ball, except the Pokédex. */
function updateProgress(): void {
  statusBar.updateMoney(save.money);
  statusBar.updateDps(teamDps);
  worldScreen.update(save.collection, getRunBiome());
  if (battle === null) return;
  const priceBiome = getFurthestBiome(pokedex, save.collection);
  shopPanel.update(save, battle.combat.wild.pokemon, priceBiome, selectedBall);
}

function hit(current: Battle, damage: number): void {
  const knockedOut = dealDamage(current.combat, damage);
  battleScreen.updateHp(current.combat);
  if (knockedOut) endCombat(current);
}

function showCombat({ combat, run }: Battle, sprite: HTMLImageElement): void {
  battleScreen.showCombat(combat, run, sprite);
  updateProgress();
}

/** Also leaves the run in progress, if there is one. Its gains are already saved. */
function beginRun(biome: BiomeId): void {
  clearTimeout(nextStep);
  runSummary.hide();
  const run = startRun(biome);
  const wild = pickOpponent(run, pokedex, save.collection);
  const furthestBiome = getFurthestBiome(pokedex, save.collection);
  battle = { run, combat: startCombat(wild), furthestBiome };
  showCombat(battle, loadSprite(wild));
}

function endCombat(current: Battle): void {
  const { run, combat } = current;
  const { wild } = combat;
  const result = finishCombat(save, wild, selectedBall);
  recordCombat(run, wild, result);
  saveGame(save);
  selectedBall = getUsableBall(save.balls, selectedBall);
  teamDps = getTeamDps(pokedex, save.collection);
  battleScreen.showResult(result, wild.shiny);
  if (result.captured) pokedexScreen.update(save.collection, wild.pokemon);
  updateProgress();

  // The last fight stays over during the summary, so neither taps nor the team do anything.
  if (isRunOver(run)) {
    const furthestBiome = getFurthestBiome(pokedex, save.collection);
    nextStep = window.setTimeout(() => {
      battleScreen.hide();
      runSummary.show(run, furthestBiome === current.furthestBiome ? null : furthestBiome);
    }, NEXT_FIGHT_DELAY_MS);
    return;
  }

  // Picked now so that the image loads during the delay. The fight never waits for it.
  const nextWild = pickOpponent(run, pokedex, save.collection);
  const sprite = loadSprite(nextWild);
  nextStep = window.setTimeout(() => {
    current.combat = startCombat(nextWild);
    showCombat(current, sprite);
  }, NEXT_FIGHT_DELAY_MS);
}

window.addEventListener("hashchange", showCurrentView);

// Another tab has saved: reload, so that this one does not overwrite its progress later.
window.addEventListener("storage", (event) => {
  if (event.key === SAVE_KEY) location.reload();
});

let previousTime = performance.now();

function runFrame(time: number): void {
  const elapsedSeconds = (time - previousTime) / 1000;
  previousTime = time;
  if (battle !== null && teamDps > 0 && !isOver(battle.combat)) {
    hit(battle, getPassiveDamage(teamDps, elapsedSeconds));
  }
  requestAnimationFrame(runFrame);
}

updateProgress();
requestAnimationFrame(runFrame);
