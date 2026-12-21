import assert from "node:assert/strict";
import { test } from "node:test";
import { ZONES, isSameZone } from "../src/biomes.ts";
import type { BiomeId, Zone } from "../src/biomes.ts";
import {
  canConvertToShiny,
  filterPokemons,
  getBallPrice,
  getBestTeam,
  getCaptureChance,
  getCaughtByPower,
  getClickDamage,
  getClickShare,
  getClickUpgradeCost,
  getDifficulty,
  getEarnedStars,
  getEffectiveness,
  getEvolutionRequirement,
  getEvolutions,
  getFurthestZone,
  getLurePrice,
  getMaxHp,
  getPokedexProgress,
  getPokemonPower,
  getRefusedMembers,
  getReward,
  getShinyRate,
  getTeamMultiplier,
  getTeamPower,
  getTypeMultiplier,
  getWorldProgress,
  getZoneInhabitants,
  getZoneStars,
  hasLegendary,
  hasShinyCopy,
  isCaught,
  pickBoss,
  pickWildPokemon,
  rollCapture,
} from "../src/game.ts";
import type { PokedexFilter, Random } from "../src/game.ts";
import { pokedex as fullPokedex } from "../src/pokedex.ts";
import type { TypeId } from "../src/pokemon-types.ts";
import { createNewSave } from "../src/save.ts";
import type { Collection, Pokemon, WildPokemon } from "../src/types.ts";

const common: Pokemon = {
  id: 1,
  name: "Common",
  types: ["normal"],
  hp: 40,
  attack: 100,
  captureRate: 255,
  region: "kanto",
  biome: "meadow",
  legendary: false,
};
const medium: Pokemon = { ...common, id: 2, name: "Medium", hp: 60, attack: 50, captureRate: 51 };
const legendary: Pokemon = {
  id: 3,
  name: "Legendary",
  types: ["ice", "flying"],
  hp: 106,
  attack: 154,
  captureRate: 3,
  region: "kanto",
  biome: "sea",
  legendary: true,
};
const seaCommon: Pokemon = { ...common, id: 4, name: "Sea common", biome: "sea" };
const pokedex = [common, medium, legendary, seaCommon];
const caught = { normal: 1, shiny: 0 };
const meadow: Zone = { region: "kanto", biome: "meadow" };
const forest: Zone = { region: "kanto", biome: "forest" };
const sea: Zone = { region: "kanto", biome: "sea" };

/** Returns the given values in order, and fails if more are requested. */
function sequence(...values: number[]): Random {
  return () => {
    const value = values.shift();
    if (value === undefined) throw new Error("Unexpected random call");
    return value;
  };
}

function assertClose(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} should be close to ${expected}`);
}

/** Collection with the given number of non-legendary species of each biome of Kanto */
function catchSpecies(counts: Partial<Record<BiomeId, number>>): Collection {
  const collection: Collection = {};
  for (const zone of ZONES.filter(({ region }) => region === "kanto")) {
    const inhabitants = fullPokedex.filter(
      (pokemon) => isSameZone(pokemon, zone) && !pokemon.legendary,
    );
    for (const { id } of inhabitants.slice(0, counts[zone.biome] ?? 0)) collection[id] = caught;
  }
  return collection;
}

function getUnlocked(collection: Collection): Zone[] {
  return getWorldProgress(fullPokedex, collection)
    .filter(({ unlocked }) => unlocked)
    .map(({ zone }) => zone);
}

test("a new game only opens the first zone", () => {
  assert.deepEqual(getUnlocked({}), [meadow]);
  assert.deepEqual(getFurthestZone(fullPokedex, {}), meadow);
});

test("a zone opens once 60% of the species of the previous one are caught", () => {
  const required = getWorldProgress(fullPokedex, {}).map(({ missingForNext }) => missingForNext);
  assert.deepEqual(required.slice(0, 7), [21, 13, 12, 14, 10, 11, 9]);

  const before = catchSpecies({ meadow: 20 });
  assert.equal(getWorldProgress(fullPokedex, before)[0].missingForNext, 1);
  assert.deepEqual(getUnlocked(before), [meadow]);

  const after = catchSpecies({ meadow: 21 });
  assert.equal(getWorldProgress(fullPokedex, after)[0].missingForNext, 0);
  assert.deepEqual(getUnlocked(after), [meadow, forest]);
  assert.deepEqual(getFurthestZone(fullPokedex, after), forest);
});

test("the last biome of a region opens the next region", () => {
  const required = { meadow: 21, forest: 13, shore: 12, city: 14, cave: 10, mountain: 11 };
  const before = catchSpecies({ ...required, sea: 8 });
  assert.deepEqual(getFurthestZone(fullPokedex, before), sea);

  const after = catchSpecies({ ...required, sea: 9 });
  assert.deepEqual(getFurthestZone(fullPokedex, after), { region: "johto", biome: "meadow" });
});

test("legendary Pokémon do not count to open a zone", () => {
  const collection = { ...catchSpecies({ meadow: 21, forest: 12 }), 151: caught };
  assert.deepEqual(getWorldProgress(fullPokedex, collection)[1], {
    zone: forest,
    unlocked: true,
    caught: 12,
    total: 21,
    missingForNext: 1,
  });
});

test("a zone stays locked while the previous one is locked", () => {
  assert.deepEqual(getUnlocked(catchSpecies({ meadow: 5, forest: 21, shore: 19 })), [meadow]);
  assert.deepEqual(
    getUnlocked(catchSpecies({ meadow: 21, forest: 21, shore: 19 })),
    ZONES.slice(0, 4),
  );
});

test("a complete collection opens every zone", () => {
  const collection = Object.fromEntries(fullPokedex.map(({ id }) => [id, caught]));
  assert.deepEqual(getUnlocked(collection), ZONES);
});

test("the difficulty rises from each zone to the next, up to 600", () => {
  const difficulties = ZONES.map(getDifficulty);
  assert.deepEqual(difficulties.slice(0, 9), [2, 15, 30, 45, 60, 70, 100, 110, 120]);
  assert.equal(difficulties[difficulties.length - 1], 600);
  assert.ok(difficulties.every((value, index) => index === 0 || value > difficulties[index - 1]));
});

test("progress counts species and ignores Pokémon outside the Pokédex", () => {
  assert.deepEqual(getPokedexProgress(pokedex, {}), { caught: 0, shiny: 0, total: 4 });
  const collection = {
    1: { normal: 5, shiny: 0 },
    2: { normal: 0, shiny: 2 },
    3: { normal: 0, shiny: 0 },
    1025: { normal: 1, shiny: 1 },
  };
  assert.deepEqual(getPokedexProgress(pokedex, collection), { caught: 2, shiny: 1, total: 4 });
});

test("a species with only shiny copies is caught, and caught as a shiny", () => {
  const collection: Collection = {
    1: { normal: 2, shiny: 0 },
    2: { normal: 0, shiny: 1 },
    3: { normal: 1, shiny: 1 },
    4: { normal: 0, shiny: 0 },
  };
  const ids = [1, 2, 3, 4, 5];
  assert.deepEqual(
    ids.filter((id) => isCaught(collection, id)),
    [1, 2, 3],
  );
  assert.deepEqual(
    ids.filter((id) => hasShinyCopy(collection, id)),
    [2, 3],
  );
});

test("HP and rewards grow with the difficulty of the zone", () => {
  const wild: WildPokemon = { pokemon: common, shiny: false, boss: false, maxHp: 20 };
  assert.equal(getMaxHp(common, false), 40);
  assert.equal(getMaxHp({ ...common, biome: "forest" }, false), 300);
  assert.equal(getReward(wild), 4);
  assert.equal(getReward({ ...wild, maxHp: 1 }), 1);
});

test("a boss has 5 times more HP and gives 7.5 times more money", () => {
  const wild: WildPokemon = { pokemon: common, shiny: false, boss: false, maxHp: 40 };
  assert.equal(getMaxHp(common, true), 200);
  assert.equal(getReward(wild), 8);
  assert.equal(getReward({ ...wild, boss: true, maxHp: 200 }), 60);
});

test("a giant boss has 3 times more HP than a boss, and gives twice its money", () => {
  const giant = { kind: "giantBoss" } as const;
  assert.equal(getMaxHp(common, true, giant), 600);
  assert.equal(getMaxHp(common, false, giant), 40);
  const wild: WildPokemon = { pokemon: common, shiny: false, boss: true, maxHp: 600 };
  assert.equal(getReward(wild, giant), 120);
  assert.equal(getReward({ ...wild, boss: false, maxHp: 40 }, giant), 8);
});

test("the challenge of one type refuses the members without this type", () => {
  const team = [1, 3];
  const refuse = (type: TypeId): Pokemon[] =>
    getRefusedMembers(pokedex, team, { kind: "singleType", type });
  // Either of the two types is enough.
  assert.deepEqual(refuse("ice"), [common]);
  assert.deepEqual(refuse("flying"), [common]);
  assert.deepEqual(refuse("fire"), [common, legendary]);
  assert.deepEqual(getRefusedMembers(pokedex, team, { kind: "giantBoss" }), []);
  assert.deepEqual(getRefusedMembers(pokedex, team, null), []);
});

test("click upgrades cost more each time", () => {
  assert.equal(getClickUpgradeCost({ clickLevel: 0 }), 10);
  assert.equal(getClickUpgradeCost({ clickLevel: 1 }), 13);
});

test("each tap deals 1 + 25% of the team power, rounded, and 1 point more per upgrade", () => {
  assert.equal(getClickDamage({ clickLevel: 0 }, 0), 1);
  assert.equal(getClickDamage({ clickLevel: 0 }, 10), 4);
  assert.equal(getClickDamage({ clickLevel: 0 }, 9), 3);
  assertClose(getClickShare({ clickLevel: 5 }), 0.3);
  assert.equal(getClickDamage({ clickLevel: 5 }, 100), 31);
});

test("copies and shinies strengthen a Pokémon", () => {
  assertClose(getPokemonPower(common, { normal: 1, shiny: 0 }), 1);
  assertClose(getPokemonPower(common, { normal: 4, shiny: 0 }), 2);
  assertClose(getPokemonPower(common, { normal: 0, shiny: 1 }), Math.sqrt(10));
  assertClose(getPokemonPower(medium, { normal: 1, shiny: 0 }), 0.5);
});

test("each species caught adds 1% to the team multiplier of 2.68", () => {
  assertClose(getTeamMultiplier(pokedex, {}), 2.68);
  assertClose(getTeamMultiplier(pokedex, { 1: caught, 3: { normal: 0, shiny: 0 } }), 2.68 * 1.01);
  assertClose(getTeamMultiplier(pokedex, { 1: caught, 3: caught }), 2.68 * 1.02);
});

test("only the team attacks, with the sum of what its members bring", () => {
  const count = { normal: 6, shiny: 1 };
  const collection = { 1: count, 2: count };
  assert.equal(getTeamPower(pokedex, collection, []), 0);
  assertClose(getTeamPower(pokedex, collection, [2]), 2 * 2.68 * 1.02);
  assertClose(getTeamPower(pokedex, collection, [1, 2]), 6 * 2.68 * 1.02);
  // A Pokémon of the team that is not caught brings nothing.
  assertClose(getTeamPower(pokedex, collection, [1, 4]), 4 * 2.68 * 1.02);
});

test("the best team takes the species that bring the most", () => {
  const collection = { 1: caught, 2: { normal: 16, shiny: 0 }, 3: { normal: 0, shiny: 0 }, 4: caught };
  // Ties keep the order of the Pokédex, and the legendary one is not caught.
  assert.deepEqual(getCaughtByPower(pokedex, collection), [medium, common, seaCommon]);
  assert.deepEqual(getBestTeam(pokedex, collection), [2, 1, 4]);
  const full = Object.fromEntries(fullPokedex.map(({ id }) => [id, caught]));
  assert.equal(getBestTeam(fullPokedex, full).length, 6);
});

test("the types follow the chart of the games, with a reduced immunity", () => {
  assert.equal(getTypeMultiplier("fire", ["grass"]), 2);
  assert.equal(getTypeMultiplier("fire", ["water"]), 0.5);
  assert.equal(getTypeMultiplier("fire", ["normal"]), 1);
  assert.equal(getTypeMultiplier("electric", ["water", "flying"]), 4);
  assert.equal(getTypeMultiplier("fire", ["grass", "water"]), 1);
  assert.equal(getTypeMultiplier("ground", ["flying"]), 0.25);
  assert.equal(getTypeMultiplier("normal", ["rock", "ghost"]), 0.125);
});

function withTypes(id: number, ...types: TypeId[]): Pokemon {
  return { ...common, id, name: types.join("/"), types };
}

const grassPoison = withTypes(5, "grass", "poison");
const water = withTypes(6, "water");
const fire = withTypes(7, "fire");
const fairy = withTypes(8, "fairy");

test("a Pokémon attacks with the best of its types, on average over the opponents", () => {
  assert.equal(getEffectiveness(grassPoison, [water]), 2);
  assert.equal(getEffectiveness(grassPoison, [fairy]), 2);
  assert.equal(getEffectiveness(grassPoison, [water, fire]), 1.5);
  assert.equal(getEffectiveness(grassPoison, []), 1);
});

test("the team deals damage according to the types of the opponent", () => {
  const collection = { 6: caught, 7: caught };
  assertClose(getTeamPower([water, fire], collection, [6, 7]), 2 * 2.68 * 1.02);
  assertClose(getTeamPower([water, fire], collection, [6, 7], [fire]), 2.5 * 2.68 * 1.02);
});

test("the best team for a zone deals the most damage to its inhabitants", () => {
  const collection = { 6: caught, 7: { normal: 4, shiny: 0 } };
  assert.deepEqual(getCaughtByPower([water, fire], collection), [fire, water]);
  assert.deepEqual(getCaughtByPower([water, fire], collection, [fire]), [water, fire]);
  assert.deepEqual(getBestTeam([water, fire], collection, [fire]), [6, 7]);
  // The legendary Pokémon only appear as a boss.
  assert.deepEqual(getZoneInhabitants(pokedex, sea), [seaCommon]);
});

test("ball prices follow the difficulty of the zone", () => {
  assert.equal(getBallPrice("superBall", meadow), 30);
  assert.equal(getBallPrice("hyperBall", forest), 450);
  assert.equal(getBallPrice("masterBall", meadow), 200_000);
  assert.equal(getBallPrice("masterBall", forest), 200_000);
});

test("capture chance has a minimum and a maximum", () => {
  assertClose(getCaptureChance(medium, "pokeBall"), 0.2);
  assertClose(getCaptureChance(medium, "superBall"), 0.3);
  assertClose(getCaptureChance(legendary, "pokeBall"), 0.05);
  assertClose(getCaptureChance(legendary, "hyperBall"), 0.1);
  assert.equal(getCaptureChance(common, "hyperBall"), 1);
  assert.equal(getCaptureChance(legendary, "masterBall"), 1);
});

test("capture succeeds only below the chance", () => {
  assert.equal(rollCapture(medium, "pokeBall", sequence(0.19)), true);
  assert.equal(rollCapture(medium, "pokeBall", sequence(0.21)), false);
  assert.equal(rollCapture(common, "pokeBall", sequence(0.999)), true);
});

// Random calls: missing or not, then index, then shiny.
test("half of the encounters are reserved for the missing Pokémon of the zone", () => {
  const collection = { 1: caught };
  const pick = (...values: number[]): Pokemon =>
    pickWildPokemon(pokedex, meadow, collection, sequence(...values)).pokemon;
  // Index 0.99 is the last candidate: never the legendary, missing but in another zone.
  assert.equal(pick(0.49, 0, 0.5), medium);
  assert.equal(pick(0.49, 0.99, 0.5), medium);
  assert.equal(pick(0.5, 0, 0.5), common);
  assert.equal(pick(0.5, 0.99, 0.5), medium);
});

test("a complete zone still gives encounters", () => {
  const wild = pickWildPokemon(pokedex, sea, { 4: caught }, sequence(0.99, 0.5));
  assert.deepEqual(wild, { pokemon: seaCommon, shiny: false, boss: false, maxHp: 2000 });
});

test("a missing legendary Pokémon never appears before the boss", () => {
  assert.equal(pickWildPokemon(pokedex, sea, {}, sequence(0, 0.99, 0.5)).pokemon, seaCommon);
});

// Random calls: legendary or not (only if the zone has one), then index, then shiny.
test("the boss is the legendary Pokémon of the zone one time out of 4", () => {
  const boss = pickBoss(pokedex, sea, {}, sequence(0.249, 0, 0.5));
  assert.deepEqual(boss, { pokemon: legendary, shiny: false, boss: true, maxHp: 26500 });
  assert.equal(pickBoss(pokedex, sea, {}, sequence(0.25, 0.99, 0.5)).pokemon, seaCommon);
});

test("with a lure, the boss is legendary three times out of 4", () => {
  const boss = pickBoss(pokedex, sea, {}, sequence(0.749, 0, 0.5), true);
  assert.deepEqual(boss, { pokemon: legendary, shiny: false, boss: true, maxHp: 26500 });
  assert.equal(pickBoss(pokedex, sea, {}, sequence(0.75, 0.99, 0.5), true).pokemon, seaCommon);
});

test("the price of a lure depends on the zone, and 9 zones have no legendary Pokémon", () => {
  assert.equal(getLurePrice({ region: "kanto", biome: "forest" }), 900);
  assert.equal(getLurePrice({ region: "paldea", biome: "mountain" }), 36000);
  assert.equal(ZONES.filter((zone) => !hasLegendary(fullPokedex, zone)).length, 9);
});

test("a missing legendary Pokémon comes before the ones already caught", () => {
  const second: Pokemon = { ...legendary, id: 5, name: "Second legendary" };
  const pick = (collection: Collection, index: number): Pokemon =>
    pickBoss([...pokedex, second], sea, collection, sequence(0, index, 0.5)).pokemon;
  assert.equal(pick({ 3: caught }, 0), second);
  assert.equal(pick({ 5: caught }, 0.99), legendary);
  // Once they are all caught, they have the same chance.
  assert.equal(pick({ 3: caught, 5: caught }, 0), legendary);
  assert.equal(pick({ 3: caught, 5: caught }, 0.99), second);
});

test("without a legendary Pokémon, every inhabitant can be the boss", () => {
  assert.equal(pickBoss(pokedex, meadow, {}, sequence(0.49, 0.5)).pokemon, common);
  assert.equal(pickBoss(pokedex, meadow, {}, sequence(0.5, 0.5)).pokemon, medium);
});

test("one encounter out of 100 is shiny", () => {
  assert.equal(pickWildPokemon(pokedex, meadow, {}, sequence(0, 0, 0.009)).shiny, true);
  assert.equal(pickWildPokemon(pokedex, meadow, {}, sequence(0, 0, 0.01)).shiny, false);
});

test("a zone has a star for its species, one for its legendaries and one for 5 shinies", () => {
  assert.deepEqual(getZoneStars(pokedex, {}, sea), [
    { id: "species", count: 0, required: 1, earned: false },
    { id: "legendaries", count: 0, required: 1, earned: false },
    { id: "shiny", count: 0, required: 5, earned: false },
  ]);
  // In any order
  assert.deepEqual(getEarnedStars(pokedex, { 3: caught }, sea), ["legendaries"]);
  assert.deepEqual(getEarnedStars(pokedex, { 4: caught }, sea), ["species"]);
  // Another zone does not count.
  assert.deepEqual(getEarnedStars(pokedex, { 4: caught }, meadow), []);
});

test("only the 9 zones without a legendary Pokémon have two stars", () => {
  const counts = ZONES.map((zone) => getZoneStars(fullPokedex, {}, zone).length);
  assert.equal(counts.filter((count) => count === 2).length, 9);
  assert.equal(counts.filter((count) => count === 3).length, ZONES.length - 9);
});

test("the shiny star needs 5 different species, legendary ones included", () => {
  const inhabitants = fullPokedex.filter((pokemon) => isSameZone(pokemon, sea));
  const [legendaryId] = inhabitants.filter((pokemon) => pokemon.legendary).map(({ id }) => id);
  const ids = inhabitants.filter((pokemon) => !pokemon.legendary).map(({ id }) => id);
  const shiny = { normal: 0, shiny: 2 };
  const catchShinies = (...shinyIds: number[]): Collection =>
    Object.fromEntries(shinyIds.map((id) => [id, shiny]));
  const four = catchShinies(...ids.slice(0, 4));
  assert.deepEqual(getEarnedStars(fullPokedex, four, sea), []);
  const five = { ...four, [legendaryId]: shiny };
  assert.deepEqual(getEarnedStars(fullPokedex, five, sea), ["legendaries", "shiny"]);
  // The count stops at what is required.
  const six = getZoneStars(fullPokedex, catchShinies(...ids.slice(0, 6)), sea);
  assert.deepEqual(six[2], { id: "shiny", count: 5, required: 5, earned: true });
});

test("the star of the species doubles the shiny rate in its zone, boss included", () => {
  assert.equal(getShinyRate(pokedex, { 3: caught }, sea), 0.01);
  assert.equal(getShinyRate(pokedex, { 4: caught }, sea), 0.02);
  assert.equal(getShinyRate(pokedex, { 4: caught }, meadow), 0.01);
  const isShiny = (value: number): boolean =>
    pickWildPokemon(pokedex, sea, { 4: caught }, sequence(0, value)).shiny;
  assert.equal(isShiny(0.019), true);
  assert.equal(isShiny(0.02), false);
  assert.equal(pickBoss(pokedex, sea, { 4: caught }, sequence(0, 0, 0.019)).shiny, true);
  assert.equal(pickBoss(pokedex, sea, {}, sequence(0, 0, 0.019)).shiny, false);
});

test("a challenge doubles the shiny rate, on top of the star", () => {
  const giant = { kind: "giantBoss" } as const;
  assert.equal(getShinyRate(pokedex, {}, sea, giant), 0.02);
  assert.equal(getShinyRate(pokedex, { 4: caught }, sea, giant), 0.04);
  assert.equal(getShinyRate(pokedex, {}, sea, { kind: "singleType", type: "fire" }), 0.02);
});

test("each evolved species knows its ancestor, with branches", () => {
  const ids = (id: number): number[] => getEvolutions(fullPokedex, id).map((pokemon) => pokemon.id);
  assert.deepEqual(ids(1), [2]);
  // Pichu comes from Johto.
  assert.deepEqual(ids(172), [25]);
  assert.deepEqual(ids(133), [134, 135, 136, 196, 197, 470, 471, 700]);
  assert.deepEqual(ids(3), []);
  assert.equal(fullPokedex.find(({ id }) => id === 150)?.evolvesFrom, undefined);
});

test("an evolution needs 3 normal copies, and one more to keep without a shiny", () => {
  assert.equal(getEvolutionRequirement({ normal: 0, shiny: 0 }), 4);
  assert.equal(getEvolutionRequirement({ normal: 0, shiny: 1 }), 3);
});

/** Two species of the first zone, and the evolution of each one in the sea */
const commonEvolution: Pokemon = { ...seaCommon, id: 5, evolvesFrom: 1 };
const mediumEvolution: Pokemon = { ...seaCommon, id: 6, evolvesFrom: 2 };
const family = [common, medium, commonEvolution, mediumEvolution];

function filterFamily(filter: PokedexFilter, collection: Collection, money = 0): number[] {
  const save = { ...createNewSave(), collection, money };
  return filterPokemons(family, family, save, filter).map(({ id }) => id);
}

test("the Pokédex filters find the missing species and the ones without a shiny", () => {
  const collection = { 1: caught, 2: { normal: 0, shiny: 1 } };
  assert.deepEqual(filterFamily("all", collection), [1, 2, 5, 6]);
  assert.deepEqual(filterFamily("missing", collection), [5, 6]);
  assert.deepEqual(filterFamily("noShiny", collection), [1]);
});

test("the evolution filter needs the copies, an open zone and a missing species", () => {
  const ready = { normal: 4, shiny: 0 };
  assert.deepEqual(filterFamily("evolution", { 1: ready, 2: ready }), [1, 2]);
  assert.deepEqual(filterFamily("evolution", { 1: ready, 2: { normal: 3, shiny: 0 } }), [1]);
  // The zones after the first one are closed.
  assert.deepEqual(filterFamily("evolution", { 1: ready }), []);
  assert.deepEqual(filterFamily("evolution", { 1: ready, 2: ready, 5: caught }), [2]);
});

test("the evolution filter works for an evolution outside the given Pokémon", () => {
  const collection = { 1: { normal: 4, shiny: 0 }, 2: caught };
  const save = { ...createNewSave(), collection };
  assert.deepEqual(filterPokemons(family, [common], save, "evolution"), [common]);
});

test("the lab filter needs 10 normal copies and the price of the species", () => {
  const collection = { 1: { normal: 10, shiny: 0 }, 2: { normal: 9, shiny: 5 } };
  assert.deepEqual(filterFamily("lab", collection, 400), [1]);
  assert.deepEqual(filterFamily("lab", collection, 399), []);
  const save = { ...createNewSave(), collection, money: 400 };
  assert.equal(canConvertToShiny(save, common), true);
  assert.equal(canConvertToShiny(save, medium), false);
});
