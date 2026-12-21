import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_BALLS_PER_PURCHASE, SHINY_COPIES } from "../src/balance.ts";
import type { Zone } from "../src/biomes.ts";
import {
  getCardPackPrice,
  getCardPackState,
  getCardProgress,
  getShinyPrice,
  getSouvenirState,
  getTeamPower,
  getWorldProgress,
  isCaught,
} from "../src/game.ts";
import { pokedex } from "../src/pokedex.ts";
import {
  buy,
  buyCardPack,
  buyLure,
  buySouvenir,
  chooseStarter,
  convertToShiny,
  evolve,
  finishCombat,
  getNextBall,
  getPrice,
  getPurchaseCount,
  getUsableBall,
} from "../src/progress.ts";
import { createNewSave } from "../src/save.ts";
import { souvenirs } from "../src/souvenirs.ts";
import { trainers } from "../src/trainers.ts";
import type { Pokemon, SaveData, WildPokemon } from "../src/types.ts";

const meadow: Zone = { region: "kanto", biome: "meadow" };
const forest: Zone = { region: "kanto", biome: "forest" };

// Capture chance: 0.2 with a Poké Ball, 0.3 with a Super Ball, 0.4 with a Hyper Ball.
const wild: WildPokemon = {
  pokemon: {
    id: 2,
    name: "Medium",
    types: ["normal"],
    hp: 60,
    attack: 50,
    captureRate: 51,
    region: "kanto",
    biome: "meadow",
    legendary: false,
  },
  shiny: false,
  boss: false,
  maxHp: 30,
};

test("a capture adds a copy and gives the reward", () => {
  const save = createNewSave();
  assert.deepEqual(finishCombat(save, wild, "pokeBall", () => 0.19), { captured: true, reward: 6 });
  assert.equal(save.money, 6);
  assert.deepEqual(save.collection, { 2: { normal: 1, shiny: 0 } });

  finishCombat(save, { ...wild, shiny: true }, "pokeBall", () => 0);
  assert.equal(save.money, 12);
  assert.deepEqual(save.collection, { 2: { normal: 1, shiny: 1 } });
});

test("a failed capture still gives the reward", () => {
  const save = createNewSave();
  assert.deepEqual(finishCombat(save, wild, "pokeBall", () => 0.2), { captured: false, reward: 6 });
  assert.equal(save.money, 6);
  assert.deepEqual(save.collection, {});
  assert.deepEqual(save.team, []);
});

test("a new species takes a free place in the team", () => {
  const save = createNewSave();
  finishCombat(save, wild, "pokeBall", () => 0);
  assert.deepEqual(save.team, [2]);
  // Another copy does not take a second place.
  finishCombat(save, wild, "pokeBall", () => 0);
  assert.deepEqual(save.team, [2]);
});

test("during a challenge of one type, a new species joins the team only with this type", () => {
  const save = createNewSave();
  finishCombat(save, wild, "pokeBall", () => 0, { kind: "singleType", type: "fire" });
  assert.deepEqual(save.team, []);
  assert.equal(isCaught(save.collection, wild.pokemon.id), true);

  const other = createNewSave();
  finishCombat(other, wild, "pokeBall", () => 0, { kind: "singleType", type: "normal" });
  assert.deepEqual(other.team, [wild.pokemon.id]);
});

test("a full team does not change", () => {
  const save = createNewSave();
  save.team = [10, 11, 12, 13, 14, 15];
  finishCombat(save, wild, "pokeBall", () => 0);
  assert.deepEqual(save.team, [10, 11, 12, 13, 14, 15]);
});

test("a boss gives a better reward for the same HP", () => {
  const save = createNewSave();
  assert.equal(finishCombat(save, { ...wild, boss: true }, "pokeBall", () => 0.2).reward, 9);
  assert.equal(save.money, 9);
});

test("a paid ball is used at each attempt, even a failed one", () => {
  const save = createNewSave();
  save.balls = { superBall: 2, hyperBall: 1, masterBall: 0 };
  assert.equal(finishCombat(save, wild, "superBall", () => 0.29).captured, true);
  assert.equal(finishCombat(save, wild, "superBall", () => 0.31).captured, false);
  assert.deepEqual(save.balls, { superBall: 0, hyperBall: 1, masterBall: 0 });
});

test("a ball out of stock is replaced by the Poké Ball", () => {
  assert.equal(getUsableBall({ superBall: 1, hyperBall: 0, masterBall: 0 }, "superBall"), "superBall");
  assert.equal(getUsableBall({ superBall: 1, hyperBall: 0, masterBall: 0 }, "hyperBall"), "pokeBall");

  const save = createNewSave();
  assert.equal(finishCombat(save, wild, "hyperBall", () => 0.3).captured, false);
  assert.deepEqual(save.balls, { superBall: 0, hyperBall: 0, masterBall: 0 });
});

test("a Master Ball never fails, and is used up", () => {
  const save = createNewSave();
  save.balls.masterBall = 2;
  const legendary = { ...wild, pokemon: { ...wild.pokemon, captureRate: 1, legendary: true } };
  assert.equal(finishCombat(save, legendary, "masterBall", () => 0.9999).captured, true);
  assert.deepEqual(save.balls, { superBall: 0, hyperBall: 0, masterBall: 1 });
});

test("after a Master Ball, the ball chosen before it comes back", () => {
  const balls = { superBall: 1, hyperBall: 0, masterBall: 3 };
  assert.equal(getNextBall(balls, "masterBall", "superBall"), "superBall");
  assert.equal(getNextBall(balls, "masterBall", "hyperBall"), "pokeBall");
  assert.equal(getNextBall(balls, "superBall", "pokeBall"), "superBall");
});

test("a purchase takes the exact price", () => {
  const save = createNewSave();
  save.money = 10 + 30 + 60;
  assert.equal(buy(save, "clickUpgrade", meadow), true);
  assert.equal(buy(save, "superBall", meadow), true);
  assert.equal(buy(save, "hyperBall", meadow), true);
  assert.equal(save.money, 0);
  assert.equal(save.upgrades.clickLevel, 1);
  assert.deepEqual(save.balls, { superBall: 1, hyperBall: 1, masterBall: 0 });
});

test("a purchase without enough money changes nothing", () => {
  for (const item of ["clickUpgrade", "superBall", "hyperBall", "masterBall"] as const) {
    const save = createNewSave();
    save.money = getPrice(save, item, meadow) - 1;
    const before = structuredClone(save);
    assert.equal(buy(save, item, meadow), false);
    assert.deepEqual(save, before);
  }
});

/** The Master Ball is never sold in batches. */
const shopItems = ["clickUpgrade", "superBall", "hyperBall"] as const;

test("a batch costs the sum of the purchases one by one", () => {
  for (const item of shopItems) {
    const batch = createNewSave();
    // Not the first level, so that the prices are rounded
    batch.upgrades.clickLevel = 7;
    batch.money = getPrice(batch, item, forest, 10);
    const single = structuredClone(batch);
    assert.equal(buy(batch, item, forest, 10), true);
    for (let i = 0; i < 10; i++) assert.equal(buy(single, item, forest), true);
    assert.equal(batch.money, 0);
    assert.deepEqual(batch, single);
  }
});

test("a batch is bought in full or not at all", () => {
  for (const item of shopItems) {
    const save = createNewSave();
    save.money = getPrice(save, item, meadow, 10) - 1;
    const before = structuredClone(save);
    assert.equal(buy(save, item, meadow, getPurchaseCount(save, item, meadow, 10)), false);
    assert.deepEqual(save, before);
  }
});

test("the max quantity is the most that the money can buy", () => {
  for (const item of shopItems) {
    const save = createNewSave();
    save.money = getPrice(save, item, meadow, 7);
    assert.equal(getPurchaseCount(save, item, meadow, "max"), 7);
    save.money--;
    assert.equal(getPurchaseCount(save, item, meadow, "max"), 6);
    assert.equal(buy(save, item, meadow, 6), true);
    assert.ok(save.money >= 0);
  }
});

test("the max quantity is limited for the balls only", () => {
  const save = createNewSave();
  save.money = 1e12;
  assert.equal(getPurchaseCount(save, "superBall", meadow, "max"), MAX_BALLS_PER_PURCHASE);
  assert.equal(getPurchaseCount(save, "hyperBall", meadow, "max"), MAX_BALLS_PER_PURCHASE);
  assert.ok(getPurchaseCount(save, "clickUpgrade", meadow, "max") > MAX_BALLS_PER_PURCHASE);
});

test("the Master Balls are bought one by one, for the same price in every zone", () => {
  const save = createNewSave();
  save.money = 1e12;
  for (const quantity of [1, 10, "max"] as const) {
    assert.equal(getPurchaseCount(save, "masterBall", forest, quantity), 1);
  }
  assert.equal(buy(save, "masterBall", meadow), true);
  assert.equal(buy(save, "masterBall", forest), true);
  assert.equal(save.money, 1e12 - 400_000);
  assert.equal(save.balls.masterBall, 2);
});

test("without enough money, the max quantity is 1 and cannot be bought", () => {
  for (const item of shopItems) {
    const save = createNewSave();
    const count = getPurchaseCount(save, item, meadow, "max");
    assert.equal(count, 1);
    assert.equal(buy(save, item, meadow, count), false);
    assert.equal(save.money, 0);
  }
});

test("only ball prices follow the zone", () => {
  const save = createNewSave();
  assert.equal(getPrice(save, "superBall", meadow), 30);
  assert.equal(getPrice(save, "superBall", forest), 225);
  assert.equal(getPrice(save, "clickUpgrade", meadow), 10);
  assert.equal(getPrice(save, "clickUpgrade", forest), 10);
});

test("the starter is caught like any other Pokémon", () => {
  const save = createNewSave();
  chooseStarter(save, 1);
  assert.deepEqual(save.collection, { 1: { normal: 1, shiny: 0 } });
  assert.deepEqual(save.team, [1]);
  // Bulbizarre lives in the meadow, so it counts to open the forest.
  assert.equal(getWorldProgress(pokedex, save.collection)[0].caught, 1);
});

function findPokemon(id: number): Pokemon {
  const pokemon = pokedex.find((other) => other.id === id);
  assert.ok(pokemon !== undefined, `Missing Pokémon ${id}`);
  return pokemon;
}

test("an evolution spends 3 normal copies, keeps the last one and joins the team", () => {
  const save = createNewSave();
  save.collection[1] = { normal: 4, shiny: 0 };
  save.team = [1];
  assert.equal(evolve(save, pokedex, findPokemon(2)), true);
  assert.deepEqual(save.collection, { 1: { normal: 1, shiny: 0 }, 2: { normal: 1, shiny: 0 } });
  assert.deepEqual(save.team, [1, 2]);
});

test("during a challenge of one type, an evolution without this type stays out of the team", () => {
  const save = createNewSave();
  save.collection[1] = { normal: 4, shiny: 0 };
  save.team = [1];
  assert.equal(evolve(save, pokedex, findPokemon(2), { kind: "singleType", type: "fire" }), true);
  assert.equal(isCaught(save.collection, 2), true);
  assert.deepEqual(save.team, [1]);
});

test("a shiny copy is never spent and can be the one kept", () => {
  const save = createNewSave();
  save.collection[1] = { normal: 3, shiny: 1 };
  assert.equal(evolve(save, pokedex, findPokemon(2)), true);
  assert.deepEqual(save.collection[1], { normal: 0, shiny: 1 });
});

test("a refused evolution changes nothing", () => {
  const save = createNewSave();
  save.collection[1] = { normal: 3, shiny: 0 };
  save.collection[133] = { normal: 10, shiny: 0 };
  const before = structuredClone(save);
  // Not enough copies
  assert.equal(evolve(save, pokedex, findPokemon(2)), false);
  // Bulbizarre does not evolve from anything.
  assert.equal(evolve(save, pokedex, findPokemon(1)), false);
  // Phyllali lives in a zone of Sinnoh that is not open.
  assert.equal(evolve(save, pokedex, findPokemon(470)), false);
  assert.deepEqual(save, before);
});

test("an evolution into another region waits for its zone", () => {
  const save = createNewSave();
  for (const { id, legendary } of pokedex) {
    if (!legendary) save.collection[id] = { normal: 1, shiny: 0 };
  }
  delete save.collection[470];
  save.collection[133] = { normal: 4, shiny: 0 };
  assert.equal(evolve(save, pokedex, findPokemon(470)), true);
  assert.deepEqual(save.collection[470], { normal: 1, shiny: 0 });
});

test("a conversion into a shiny takes 10 normal copies and the price of the zone", () => {
  const save = createNewSave();
  // Bulbizarre lives in the meadow of Kanto, of difficulty 2.
  save.money = 401;
  save.collection[1] = { normal: 12, shiny: 1 };
  assert.equal(convertToShiny(save, findPokemon(1)), true);
  assert.equal(save.money, 1);
  assert.deepEqual(save.collection, { 1: { normal: 2, shiny: 2 } });
});

test("a conversion can spend the last normal copy", () => {
  const save = createNewSave();
  save.money = 400;
  save.collection[1] = { normal: 10, shiny: 0 };
  assert.equal(convertToShiny(save, findPokemon(1)), true);
  assert.equal(save.money, 0);
  assert.deepEqual(save.collection[1], { normal: 0, shiny: 1 });
  assert.equal(isCaught(save.collection, 1), true);
});

test("a refused conversion changes nothing", () => {
  const bulbasaur = findPokemon(1);
  const price = getShinyPrice(bulbasaur);
  const cases = [
    { money: price, normal: SHINY_COPIES - 1 },
    { money: price - 1, normal: SHINY_COPIES },
  ];
  for (const { money, normal } of cases) {
    const save = createNewSave();
    save.money = money;
    save.collection[1] = { normal, shiny: 5 };
    const before = structuredClone(save);
    assert.equal(convertToShiny(save, bulbasaur), false);
    // Never caught
    assert.equal(convertToShiny(save, findPokemon(4)), false);
    assert.deepEqual(save, before);
  }
});

test("a conversion does not change the team power", () => {
  const save = createNewSave();
  save.money = 1e6;
  save.collection[1] = { normal: 13, shiny: 2 };
  save.collection[4] = { normal: 1, shiny: 0 };
  save.team = [1, 4];
  const power = getTeamPower(pokedex, save.collection, save.team);
  assert.equal(convertToShiny(save, findPokemon(1)), true);
  assert.equal(getTeamPower(pokedex, save.collection, save.team), power);
  assert.deepEqual(save.team, [1, 4]);
});

test("a lure costs its price, and nothing changes when it cannot be bought", () => {
  const save = createNewSave();
  save.money = 899;
  assert.equal(buyLure(save, pokedex, forest), false);
  assert.equal(save.money, 899);
  save.money = 1000;
  assert.equal(buyLure(save, pokedex, forest), true);
  assert.equal(save.money, 100);
  // The meadow has no legendary Pokémon.
  save.money = 1000;
  assert.equal(buyLure(save, pokedex, meadow), false);
  assert.equal(save.money, 1000);
});

test("the price of a pack follows the last zone of its region", () => {
  assert.equal(getCardPackPrice("kanto"), 10_000);
  assert.equal(getCardPackPrice("paldea"), 60_000);
});

test("a pack adds one card of its region and takes its price", () => {
  const save = createNewSave();
  save.money = 25_000;
  const first = buyCardPack(save, pokedex, trainers, "kanto", () => 0);
  assert.equal(first?.id, "pierre");
  assert.equal(save.money, 15_000);
  assert.deepEqual(save.cards, { pierre: 1 });

  buyCardPack(save, pokedex, trainers, "kanto", () => 0);
  assert.equal(save.money, 5_000);
  assert.deepEqual(save.cards, { pierre: 2 });
});

test("a pack that is not on sale changes nothing", () => {
  const save = createNewSave();
  save.money = 9_999;
  assert.equal(getCardPackState(save, pokedex, trainers, "kanto"), "tooExpensive");
  assert.equal(buyCardPack(save, pokedex, trainers, "kanto"), null);
  save.money = 1_000_000;
  assert.equal(getCardPackState(save, pokedex, trainers, "johto"), "closed");
  assert.equal(buyCardPack(save, pokedex, trainers, "johto"), null);
  assert.equal(save.money, 1_000_000);
  assert.deepEqual(save.cards, {});
});

test("a pack is on sale as soon as the first zone of its region is open", () => {
  const save = createNewSave();
  save.money = 1_000_000;
  for (const { id, region, legendary } of pokedex) {
    if (region === "kanto" && !legendary) save.collection[id] = { normal: 1, shiny: 0 };
  }
  assert.equal(getCardPackState(save, pokedex, trainers, "johto"), "available");
  assert.equal(getCardPackState(save, pokedex, trainers, "hoenn"), "closed");
});

test("a shiny card leaves the packs, so two packs per card complete a region", () => {
  const save = createNewSave();
  save.money = 1_000_000;
  const kanto = trainers.filter(({ region }) => region === "kanto");
  for (let i = 0; i < kanto.length * 2; i++) {
    assert.equal(getCardPackState(save, pokedex, trainers, "kanto"), "available");
    assert.equal(buyCardPack(save, pokedex, trainers, "kanto")?.region, "kanto");
  }
  const total = kanto.length;
  assert.deepEqual(getCardProgress(kanto, save.cards), { owned: total, shiny: total, total });
  assert.equal(getCardPackState(save, pokedex, trainers, "kanto"), "complete");
  assert.equal(buyCardPack(save, pokedex, trainers, "kanto"), null);
});

test("a souvenir is bought only once, for the price of its zone", () => {
  const save = createNewSave();
  save.money = 1_500;
  const [souvenir] = souvenirs;
  assert.equal(getSouvenirState(save, pokedex, souvenir), "available");
  assert.equal(buySouvenir(save, pokedex, souvenir), true);
  assert.equal(save.money, 900);
  assert.deepEqual(save.souvenirs, ["kanto-meadow"]);

  assert.equal(getSouvenirState(save, pokedex, souvenir), "owned");
  assert.equal(buySouvenir(save, pokedex, souvenir), false);
  assert.equal(save.money, 900);
  assert.deepEqual(save.souvenirs, ["kanto-meadow"]);
});

test("a souvenir needs enough money and an open zone", () => {
  const [first, second] = souvenirs;
  const save: SaveData = { ...createNewSave(), money: 599 };
  assert.equal(getSouvenirState(save, pokedex, first), "tooExpensive");
  assert.equal(buySouvenir(save, pokedex, first), false);
  assert.equal(save.money, 599);

  save.money = 1_000_000;
  assert.equal(getSouvenirState(save, pokedex, second), "closed");
  assert.equal(buySouvenir(save, pokedex, second), false);
  assert.equal(save.money, 1_000_000);
  assert.deepEqual(save.souvenirs, []);
});
