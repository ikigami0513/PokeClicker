import "./style.css";
import { NEXT_FIGHT_DELAY_MS } from "./balance.ts";
import { createBattleScreen, loadSprite } from "./battle-screen.ts";
import { dealDamage, getPassiveDamage, isOver, startCombat } from "./combat.ts";
import pokedex from "./data/pokemon.json";
import { getClickDamage, getTeamDps, pickWildPokemon } from "./game.ts";
import { buy, finishCombat, getUsableBall } from "./progress.ts";
import { SAVE_KEY, loadGame, saveGame } from "./save.ts";
import { createShopPanel } from "./shop-panel.ts";
import type { Ball } from "./types.ts";

const app = document.querySelector<HTMLDivElement>("#app");
if (app === null) throw new Error("Missing #app element");

const save = loadGame();
let teamDps = getTeamDps(pokedex, save.collection);
let selectedBall: Ball = "pokeBall";
let combat = startCombat(pickWildPokemon(pokedex, save.collection));

const battleScreen = createBattleScreen(app, (x, y) => {
  if (isOver(combat)) return;
  const damage = getClickDamage(save.upgrades);
  battleScreen.showHit(damage, x, y);
  hit(damage);
});

const shopPanel = createShopPanel(
  app,
  (ball) => {
    selectedBall = ball;
    updateProgress();
  },
  (item) => {
    if (!buy(save, item)) return;
    saveGame(save);
    updateProgress();
  },
);

/** Displays everything that depends on the save or on the selected ball. */
function updateProgress(): void {
  battleScreen.updateMoney(save.money);
  battleScreen.updateDps(teamDps);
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
  battleScreen.showResult(result);
  updateProgress();

  // Picked now so that the image loads during the delay. The fight never waits for it.
  const wild = pickWildPokemon(pokedex, save.collection);
  const sprite = loadSprite(wild);
  setTimeout(() => {
    combat = startCombat(wild);
    battleScreen.showCombat(combat, sprite);
    updateProgress();
  }, NEXT_FIGHT_DELAY_MS);
}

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
