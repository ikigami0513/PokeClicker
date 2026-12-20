import "./style.css";
import { NEXT_FIGHT_DELAY_MS } from "./balance.ts";
import { createBattleScreen, loadSprite } from "./battle-screen.ts";
import { dealDamage, getPassiveDamage, isOver, startCombat } from "./combat.ts";
import { createElement } from "./dom.ts";
import {
  getClickDamage,
  getCurrentBiome,
  getPokedexProgress,
  getTeamDps,
  pickWildPokemon,
} from "./game.ts";
import { pokedex } from "./pokedex.ts";
import { createPokedexScreen } from "./pokedex-screen.ts";
import { buy, finishCombat, getUsableBall } from "./progress.ts";
import { SAVE_KEY, loadGame, saveGame } from "./save.ts";
import { createShopPanel } from "./shop-panel.ts";
import { POKEDEX_HASH, createStatusBar } from "./status-bar.ts";
import type { Ball, WildPokemon } from "./types.ts";

const app = document.querySelector<HTMLDivElement>("#app");
if (app === null) throw new Error("Missing #app element");

const save = loadGame();
let teamDps = getTeamDps(pokedex, save.collection);
let selectedBall: Ball = "pokeBall";
let combat = startCombat(pickNextWild());

const statusBar = createStatusBar(app);
const battleView = createElement("div", "view");
const pokedexView = createElement("div", "view");
// The hidden view stays out of the page layout, so its lazy images do not load.
showCurrentView();
app.append(battleView, pokedexView);

const battleScreen = createBattleScreen(battleView, (x, y) => {
  if (isOver(combat)) return;
  const damage = getClickDamage(save.upgrades);
  battleScreen.showHit(damage, x, y);
  hit(damage);
});

const shopPanel = createShopPanel(
  battleView,
  (ball) => {
    selectedBall = ball;
    updateProgress();
  },
  (item) => {
    if (!buy(save, item, combat.wild.pokemon.biome)) return;
    saveGame(save);
    updateProgress();
  },
);

const pokedexScreen = createPokedexScreen(pokedexView, pokedex, save.collection);

/** The biome changes by itself when its last missing Pokémon is caught. */
function pickNextWild(): WildPokemon {
  const biome = getCurrentBiome(pokedex, save.collection);
  return pickWildPokemon(pokedex, biome, save.collection);
}

/** The open view is kept in the address, for reloads and for the back button. */
function showCurrentView(): void {
  const pokedexOpen = location.hash === POKEDEX_HASH;
  battleView.hidden = pokedexOpen;
  pokedexView.hidden = !pokedexOpen;
  statusBar.showNavigation(pokedexOpen);
}

/** Displays everything that depends on the save or on the selected ball, except the Pokédex. */
function updateProgress(): void {
  statusBar.updateMoney(save.money);
  statusBar.updateDps(teamDps);
  statusBar.updateProgress(getPokedexProgress(pokedex, save.collection));
  shopPanel.update(save, combat.wild.pokemon, selectedBall);
}

function hit(damage: number): void {
  const knockedOut = dealDamage(combat, damage);
  battleScreen.updateHp(combat);
  if (knockedOut) endCombat();
}

function endCombat(): void {
  const result = finishCombat(save, combat.wild, selectedBall);
  saveGame(save);
  selectedBall = getUsableBall(save.balls, selectedBall);
  teamDps = getTeamDps(pokedex, save.collection);
  battleScreen.showResult(result, combat.wild.shiny);
  if (result.captured) pokedexScreen.update(save.collection, combat.wild.pokemon);
  updateProgress();

  // Picked now so that the image loads during the delay. The fight never waits for it.
  const wild = pickNextWild();
  const sprite = loadSprite(wild);
  setTimeout(() => {
    combat = startCombat(wild);
    battleScreen.showCombat(combat, sprite);
    updateProgress();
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
  if (teamDps > 0 && !isOver(combat)) hit(getPassiveDamage(teamDps, elapsedSeconds));
  requestAnimationFrame(runFrame);
}

battleScreen.showCombat(combat, loadSprite(combat.wild));
updateProgress();
requestAnimationFrame(runFrame);
