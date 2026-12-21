// Balancing simulation: time to catch every non-legendary Pokémon, at two tapping speeds.
// Each game starts with a different starter. The player always fights with the best team for
// the zone, buys every click upgrade it can afford and only uses Poké Balls. After each run, it
// evolves into every missing species it can. It never uses the shiny lab.
// Then it hunts the missing legendary Pokémon, with and without a lure, and keeps its Hyper Balls
// for them. A last hunt adds the Master Balls to the lures.
// Last, it compares each challenge with the normal run, in the middle and at the end of the game.
// Usage: npm run simulate [-- <taps per second>]
import { MASTER_BALL_PRICE, NEXT_FIGHT_DELAY_MS, STARTER_IDS } from "../src/balance.ts";
import { ZONES, isSameZone } from "../src/biomes.ts";
import type { Zone } from "../src/biomes.ts";
import {
  getBallPrice,
  getBestTeam,
  getCaptureChance,
  getClickDamage,
  getClickUpgradeCost,
  getFurthestZone,
  getLurePrice,
  getPokedexProgress,
  getReward,
  getShinyRate,
  getTeamPower,
  getWorldProgress,
  getZoneInhabitants,
  hasEvolutionCopies,
  isCaught,
  matchesChallenge,
} from "../src/game.ts";
import type { Random } from "../src/game.ts";
import { pokedex } from "../src/pokedex.ts";
import { TYPE_IDS } from "../src/pokemon-types.ts";
import { buy, buyLure, chooseStarter, evolve, finishCombat } from "../src/progress.ts";
import { isRunOver, pickOpponent, recordCombat, startRun } from "../src/run.ts";
import { createNewSave } from "../src/save.ts";
import type { Ball, Challenge, Collection, Pokemon, SaveData } from "../src/types.ts";

const DEFAULT_TAPS_PER_SECOND = 3;
/** Compared with the given speed, for a player who taps slowly */
const SLOW_TAPS_PER_SECOND = 1;
/** Each result is the average over this many games, with different random draws. */
const SEEDS = [1, 2, 3];
/** Time spent on the summary and on the team screen between two runs */
const SECONDS_BETWEEN_RUNS = 5;
/** During the hunt, a click upgrade must leave the price of this many lures and Hyper Balls. */
const RESERVED_RUNS = 3;
/** Species caught for the comparison of the challenges in the middle of the game */
const MIDDLE_SPECIES = 400;
/** Runs in each open zone, for each kind of run */
const COMPARED_RUNS = 10;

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

/** Totals of several runs */
interface Totals {
  /** For each tapping speed. It changes the time of the fights, not their number or their gains. */
  seconds: number[];
  runs: number;
  /** Money of all the fights */
  earned: number;
}

interface GameResult {
  game: Totals;
  /** Money left at the end of the game. The rest was spent. */
  left: number;
  /** Copies of the save, in the middle and at the end of the game */
  middle: SaveData;
  end: SaveData;
  hunt: Totals;
  huntWithLure: Totals;
  huntWithMasterBall: Totals;
}

function createTotals(speeds: readonly number[]): Totals {
  return { seconds: speeds.map(() => 0), runs: 0, earned: 0 };
}

/**
 * Best ball that the player can buy for a missing legendary Pokémon. The Master Ball is only for the
 * ones that can escape from a Hyper Ball.
 */
function buyHuntBall(save: SaveData, pokemon: Pokemon, useMasterBall: boolean): Ball {
  const zone = getFurthestZone(pokedex, save.collection);
  const canEscape = getCaptureChance(pokemon, "hyperBall") < 1;
  if (useMasterBall && canEscape && buy(save, "masterBall", zone)) return "masterBall";
  return buy(save, "hyperBall", zone) ? "hyperBall" : "pokeBall";
}

/**
 * Adds a run to the totals. During the hunt, the player keeps the given reserve of money, and
 * buys a ball for each missing legendary Pokémon. Without a reserve, there is no hunt.
 */
function simulateRun(
  save: SaveData,
  zone: Zone,
  lure: boolean,
  speeds: readonly number[],
  random: Random,
  totals: Totals,
  reserve = 0,
  useMasterBall = false,
): void {
  save.team = getBestTeam(pokedex, save.collection, getZoneInhabitants(pokedex, zone));
  const run = startRun(zone, lure);
  while (!isRunOver(run)) {
    const wild = pickOpponent(run, pokedex, save.collection, random);
    const teamPower = getTeamPower(pokedex, save.collection, save.team, [wild.pokemon]);
    // Only the taps deal damage.
    const taps = wild.maxHp / getClickDamage(save.upgrades, teamPower);
    speeds.forEach((speed, index) => {
      totals.seconds[index] += taps / speed + NEXT_FIGHT_DELAY_MS / 1000;
    });
    const wanted = wild.pokemon.legendary && !isCaught(save.collection, wild.pokemon.id);
    const ball =
      reserve > 0 && wanted ? buyHuntBall(save, wild.pokemon, useMasterBall) : "pokeBall";
    const result = finishCombat(save, wild, ball, random);
    totals.earned += result.reward;
    recordCombat(run, wild, result);
    while (save.money - getClickUpgradeCost(save.upgrades) >= reserve) {
      buy(save, "clickUpgrade", zone);
    }
  }
  totals.runs++;
  speeds.forEach((_, index) => {
    totals.seconds[index] += SECONDS_BETWEEN_RUNS;
  });
}

/** Zone by zone, until every legendary Pokémon is caught. Changes the given save. */
function simulateHunt(
  save: SaveData,
  useLure: boolean,
  useMasterBall: boolean,
  speeds: readonly number[],
  random: Random,
): Totals {
  const totals = createTotals(speeds);
  const ballPrice = getBallPrice("hyperBall", getFurthestZone(pokedex, save.collection));
  for (const zone of ZONES) {
    const masterBallPrice = useMasterBall ? MASTER_BALL_PRICE : 0;
    const reserve = RESERVED_RUNS * (ballPrice + getLurePrice(zone)) + masterBallPrice;
    const isMissing = (pokemon: Pokemon): boolean =>
      pokemon.legendary && isSameZone(pokemon, zone) && !isCaught(save.collection, pokemon.id);
    while (pokedex.some(isMissing)) {
      const lure = useLure && buyLure(save, pokedex, zone);
      simulateRun(save, zone, lure, speeds, random, totals, reserve, useMasterBall);
    }
  }
  return totals;
}

function simulate(speeds: readonly number[], random: Random, starter: number): GameResult {
  const save = createNewSave();
  chooseStarter(save, starter);
  const game = createTotals(speeds);
  let middle: SaveData | null = null;
  while (!isComplete(save.collection)) {
    simulateRun(save, pickZone(save.collection), false, speeds, random, game);
    evolveMissing(save);
    if (middle === null && getPokedexProgress(pokedex, save.collection).caught >= MIDDLE_SPECIES) {
      middle = structuredClone(save);
    }
  }
  return {
    game,
    left: save.money,
    middle: middle ?? structuredClone(save),
    end: structuredClone(save),
    hunt: simulateHunt(structuredClone(save), false, false, speeds, random),
    huntWithLure: simulateHunt(structuredClone(save), true, false, speeds, random),
    huntWithMasterBall: simulateHunt(structuredClone(save), true, true, speeds, random),
  };
}

type RunKind = "normal" | Challenge["kind"];

/** Average of several runs, with the gains per hour */
interface Gains {
  /** For one run */
  seconds: number;
  money: number;
  captures: number;
  shinies: number;
}

/** With the best team that the challenge allows. For one type, the type that deals the most. */
function prepareRun(
  save: SaveData,
  zone: Zone,
  kind: RunKind,
): { team: number[]; challenge: Challenge | null } {
  const opponents = getZoneInhabitants(pokedex, zone);
  if (kind !== "singleType") {
    const team = getBestTeam(pokedex, save.collection, opponents);
    return { team, challenge: kind === "normal" ? null : { kind } };
  }
  const choices = TYPE_IDS.map((type) => {
    const challenge: Challenge = { kind, type };
    const allowed = pokedex.filter((pokemon) => matchesChallenge(pokemon, challenge));
    const team = getBestTeam(allowed, save.collection, opponents);
    return { team, challenge, power: getTeamPower(pokedex, save.collection, team, opponents) };
  });
  return choices.reduce((best, choice) => (choice.power > best.power ? choice : best));
}

/**
 * Runs in the zone that change nothing in the save. The captures and the shinies are the expected
 * ones, not random draws: a shiny is too rare to be counted.
 */
function measureRuns(
  save: SaveData,
  zone: Zone,
  kind: RunKind,
  speed: number,
  random: Random,
): Gains {
  const { team, challenge } = prepareRun(save, zone, kind);
  const shinyRate = getShinyRate(pokedex, save.collection, zone, challenge);
  let seconds = 0;
  let money = 0;
  let captures = 0;
  for (let i = 0; i < COMPARED_RUNS; i++) {
    const run = startRun(zone, false, challenge);
    while (!isRunOver(run)) {
      const wild = pickOpponent(run, pokedex, save.collection, random);
      const teamPower = getTeamPower(pokedex, save.collection, team, [wild.pokemon]);
      const taps = wild.maxHp / getClickDamage(save.upgrades, teamPower);
      const reward = getReward(wild, challenge);
      seconds += taps / speed + NEXT_FIGHT_DELAY_MS / 1000;
      money += reward;
      captures += getCaptureChance(wild.pokemon, "pokeBall");
      recordCombat(run, wild, { captured: false, reward });
    }
    seconds += SECONDS_BETWEEN_RUNS;
  }
  const hours = seconds / 3600;
  return {
    seconds: seconds / COMPARED_RUNS,
    money: money / hours,
    captures: captures / hours,
    shinies: (captures * shinyRate) / hours,
  };
}

/** Each challenge compared with the normal run, on average over the open zones */
function printChallenges(label: string, save: SaveData, speed: number): void {
  const zones = getWorldProgress(pokedex, save.collection)
    .filter(({ unlocked }) => unlocked)
    .map(({ zone }) => zone);
  const measure = (kind: RunKind): Gains[] =>
    // The same seed, so that every kind of run meets the same opponents
    zones.map((zone, index) => measureRuns(save, zone, kind, speed, createRandom(index + 1)));
  const normal = measure("normal");
  const kinds: Challenge["kind"][] = ["giantBoss", "singleType"];
  for (const kind of kinds) {
    const gains = measure(kind);
    const compare = (key: keyof Gains): string =>
      `x${getAverage(gains.map((gain, index) => gain[key] / normal[index][key])).toFixed(2)}`;
    console.log(
      `${label}, ${kind}: time ${compare("seconds")}, per hour: money ${compare("money")}, captures ${compare("captures")}, shinies ${compare("shinies")}`,
    );
  }
}

function getAverage(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function getAverageHours(totals: readonly Totals[], speedIndex: number): number {
  return getAverage(totals.map(({ seconds }) => seconds[speedIndex])) / 3600;
}

function formatMillions(amount: number): string {
  return `${(amount / 1e6).toFixed(1)} M₽`;
}

function printHunt(label: string, hunts: readonly Totals[]): void {
  const runs = getAverage(hunts.map((hunt) => hunt.runs));
  const [hours, slowHours] = speeds.map((_, index) => getAverageHours(hunts, index));
  console.log(
    `${label}: ${runs.toFixed(0)} runs, ${hours.toFixed(1)} h, or ${slowHours.toFixed(1)} h at ${SLOW_TAPS_PER_SECOND} tap/s`,
  );
}

const tapsPerSecond = parseTapsPerSecond(process.argv[2]);
const speeds = [tapsPerSecond, SLOW_TAPS_PER_SECOND];
const results = SEEDS.map((seed, index) =>
  simulate(speeds, createRandom(seed), STARTER_IDS[index % STARTER_IDS.length]),
);
const games = results.map(({ game }) => game);
const hours = getAverageHours(games, 0);
const slowHours = getAverageHours(games, 1);
const earned = getAverage(games.map((game) => game.earned));
const left = getAverage(results.map((result) => result.left));
console.log(`${tapsPerSecond} taps/s: ${hours.toFixed(1)} h`);
console.log(
  `${SLOW_TAPS_PER_SECOND} tap/s: ${slowHours.toFixed(1)} h (x${(slowHours / hours).toFixed(1)})`,
);
console.log(
  `Money: ${formatMillions(earned)} earned, ${formatMillions(earned - left)} spent, ${formatMillions(left)} left`,
);
printHunt("Legendary hunt", results.map(({ hunt }) => hunt));
printHunt("With lures", results.map(({ huntWithLure }) => huntWithLure));
printHunt(
  "With lures and Master Balls",
  results.map(({ huntWithMasterBall }) => huntWithMasterBall),
);
printChallenges("Middle of the game", results[0].middle, tapsPerSecond);
printChallenges("End of the game", results[0].end, tapsPerSecond);
