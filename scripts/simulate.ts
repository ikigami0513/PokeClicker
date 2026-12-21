// Balancing simulation: time to catch every non-legendary Pokémon, at two tapping speeds.
// Each game starts with a different starter. The player always fights with the best team for
// the zone, buys every click upgrade it can afford and only uses Poké Balls. After each run, it
// evolves into every missing species it can. It never uses the shiny lab.
// Usage: npm run simulate [-- <taps per second>]
import { NEXT_FIGHT_DELAY_MS, STARTER_IDS } from "../src/balance.ts";
import { isSameZone } from "../src/biomes.ts";
import type { Zone } from "../src/biomes.ts";
import {
  getBestTeam,
  getClickDamage,
  getPokedexProgress,
  getTeamPower,
  getWorldProgress,
  getZoneInhabitants,
  hasEvolutionCopies,
  isCaught,
} from "../src/game.ts";
import type { Random } from "../src/game.ts";
import { pokedex } from "../src/pokedex.ts";
import { buy, chooseStarter, evolve, finishCombat } from "../src/progress.ts";
import { isRunOver, pickOpponent, recordCombat, startRun } from "../src/run.ts";
import { createNewSave } from "../src/save.ts";
import type { Collection, SaveData } from "../src/types.ts";

const DEFAULT_TAPS_PER_SECOND = 3;
/** Compared with the given speed, for a player who taps slowly */
const SLOW_TAPS_PER_SECOND = 1;
/** Each result is the average over this many games, with different random draws. */
const SEEDS = [1, 2, 3];
/** Time spent on the summary and on the team screen between two runs */
const SECONDS_BETWEEN_RUNS = 5;

function parseTapsPerSecond(arg: string | undefined): number {
  if (arg === undefined) return DEFAULT_TAPS_PER_SECOND;
  const value = Number(arg);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`Invalid number of taps per second: "${arg}"`);
  }
  return value;
}

/** Same numbers for the same seed, so that two settings can be compared. */
function createRandom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const nonLegendaries = pokedex.filter(({ legendary }) => !legendary);
const evolvedForms = pokedex.filter(({ evolvesFrom }) => evolvesFrom !== undefined);

function isComplete(collection: Collection): boolean {
  const { caught, total } = getPokedexProgress(nonLegendaries, collection);
  return caught === total;
}

/** The furthest open zone until the next one opens, then the first one with missing species */
function pickZone(collection: Collection): Zone {
  const open = getWorldProgress(pokedex, collection).filter(({ unlocked }) => unlocked);
  const furthest = open[open.length - 1];
  if (furthest.missingForNext > 0) return furthest.zone;
  return (open.find(({ caught, total }) => caught < total) ?? furthest).zone;
}

/** The open zones are computed once, and only if needed: it is slow. */
function evolveMissing(save: SaveData): void {
  const ready = evolvedForms.filter(
    (pokemon) =>
      !isCaught(save.collection, pokemon.id) && hasEvolutionCopies(save.collection, pokemon),
  );
  if (ready.length === 0) return;
  const open = getWorldProgress(pokedex, save.collection).filter(({ unlocked }) => unlocked);
  for (const pokemon of ready) {
    if (open.some(({ zone }) => isSameZone(zone, pokemon))) evolve(save, pokedex, pokemon);
  }
}

interface GameResult {
  seconds: number;
  /** Money of all the fights */
  earned: number;
  /** Money left at the end. The rest was spent. */
  left: number;
}

function simulate(tapsPerSecond: number, random: Random, starter: number): GameResult {
  const save = createNewSave();
  chooseStarter(save, starter);
  let seconds = 0;
  let earned = 0;
  while (!isComplete(save.collection)) {
    const zone = pickZone(save.collection);
    save.team = getBestTeam(pokedex, save.collection, getZoneInhabitants(pokedex, zone));
    const run = startRun(zone);
    while (!isRunOver(run)) {
      const wild = pickOpponent(run, pokedex, save.collection, random);
      const teamPower = getTeamPower(pokedex, save.collection, save.team, [wild.pokemon]);
      // Only the taps deal damage.
      const damagePerSecond = tapsPerSecond * getClickDamage(save.upgrades, teamPower);
      seconds += wild.maxHp / damagePerSecond + NEXT_FIGHT_DELAY_MS / 1000;
      const result = finishCombat(save, wild, "pokeBall", random);
      earned += result.reward;
      recordCombat(run, wild, result);
      while (buy(save, "clickUpgrade", zone));
    }
    evolveMissing(save);
    seconds += SECONDS_BETWEEN_RUNS;
  }
  return { seconds, earned, left: save.money };
}

function simulateGames(tapsPerSecond: number): GameResult[] {
  return SEEDS.map((seed, index) => {
    const starter = STARTER_IDS[index % STARTER_IDS.length];
    return simulate(tapsPerSecond, createRandom(seed), starter);
  });
}

function getAverage(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function getAverageHours(games: readonly GameResult[]): number {
  return getAverage(games.map(({ seconds }) => seconds)) / 3600;
}

function formatMillions(amount: number): string {
  return `${(amount / 1e6).toFixed(1)} M₽`;
}

const tapsPerSecond = parseTapsPerSecond(process.argv[2]);
const games = simulateGames(tapsPerSecond);
const hours = getAverageHours(games);
const slowHours = getAverageHours(simulateGames(SLOW_TAPS_PER_SECOND));
const earned = getAverage(games.map((game) => game.earned));
const left = getAverage(games.map((game) => game.left));
console.log(`${tapsPerSecond} taps/s: ${hours.toFixed(1)} h`);
console.log(
  `${SLOW_TAPS_PER_SECOND} tap/s: ${slowHours.toFixed(1)} h (x${(slowHours / hours).toFixed(1)})`,
);
// The speed changes the time of the fights, not their number, so the money is the same.
console.log(
  `Money: ${formatMillions(earned)} earned, ${formatMillions(earned - left)} spent, ${formatMillions(left)} left`,
);
