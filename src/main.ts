import "./style.css";
import { NEXT_FIGHT_DELAY_MS } from "./balance.ts";
import { createBattleScreen, loadSprite } from "./battle-screen.ts";
import { dealDamage, getPassiveDamage, isOver, startCombat } from "./combat.ts";
import pokedex from "./data/pokemon.json";
import { getClickDamage, getTeamDps, pickWildPokemon } from "./game.ts";
import { loadGame, saveGame } from "./save.ts";

const app = document.querySelector<HTMLDivElement>("#app");
if (app === null) throw new Error("Missing #app element");

const save = loadGame();
const teamDps = getTeamDps(pokedex, save.collection);
let combat = startCombat(pickWildPokemon(pokedex, save.collection));

const battleScreen = createBattleScreen(app, (x, y) => {
  if (isOver(combat)) return;
  const damage = getClickDamage(save.upgrades);
  battleScreen.showHit(damage, x, y);
  hit(damage);
});

function hit(damage: number): void {
  const knockedOut = dealDamage(combat, damage);
  battleScreen.updateHp(combat);
  if (knockedOut) endCombat();
}

function endCombat(): void {
  battleScreen.showDefeat();
  saveGame(save);

  // Picked now so that the image loads during the delay. The fight never waits for it.
  const wild = pickWildPokemon(pokedex, save.collection);
  const sprite = loadSprite(wild);
  setTimeout(() => {
    combat = startCombat(wild);
    battleScreen.showCombat(combat, sprite);
  }, NEXT_FIGHT_DELAY_MS);
}

let previousTime = performance.now();

function runFrame(time: number): void {
  const elapsedSeconds = (time - previousTime) / 1000;
  previousTime = time;
  if (teamDps > 0 && !isOver(combat)) hit(getPassiveDamage(teamDps, elapsedSeconds));
  requestAnimationFrame(runFrame);
}

battleScreen.updateDps(teamDps);
battleScreen.showCombat(combat, loadSprite(combat.wild));
requestAnimationFrame(runFrame);
