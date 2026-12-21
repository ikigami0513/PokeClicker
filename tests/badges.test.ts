import assert from "node:assert/strict";
import { test } from "node:test";
import { getBadges, getNewBadges } from "../src/badges.ts";
import type { Badge } from "../src/badges.ts";
import { SHINY_CARD_COPIES } from "../src/balance.ts";
import { pokedex } from "../src/pokedex.ts";
import { createNewSave } from "../src/save.ts";
import { trainers } from "../src/trainers.ts";
import type { CaptureCount, Pokemon, SaveData, Trainer } from "../src/types.ts";

function createSave(
  pokemons: readonly Pokemon[],
  count: CaptureCount = { normal: 1, shiny: 0 },
): SaveData {
  const save = createNewSave();
  for (const { id } of pokemons) save.collection[id] = { ...count };
  return save;
}

function addCards(save: SaveData, owned: readonly Trainer[], copies: number): void {
  for (const { id } of owned) save.cards[id] = copies;
}

function getAll(save: SaveData): Badge[] {
  return getBadges(pokedex, trainers, save);
}

function getBadge(save: SaveData, id: string): Badge {
  const badge = getAll(save).find((other) => other.id === id);
  assert.ok(badge, `Missing badge "${id}"`);
  return badge;
}

test("there are 57 badges, with different ids and names, and none in a new game", () => {
  const badges = getAll(createNewSave());
  assert.equal(badges.length, 57);
  assert.equal(new Set(badges.map(({ id }) => id)).size, 57);
  assert.equal(new Set(badges.map(({ name }) => name)).size, 57);
  assert.ok(badges.every(({ earned, count }) => !earned && count === 0));
});

test("a complete save earns every badge", () => {
  const save = createSave(pokedex, { normal: 0, shiny: 1 });
  addCards(save, trainers, SHINY_CARD_COPIES);
  assert.ok(getAll(save).every(({ earned, count, required }) => earned && count === required));
});

test("in a family, each tier is higher than the previous one", () => {
  const badges = getAll(createNewSave());
  for (const family of ["pokedex", "shiny", "legendary", "star"]) {
    const tiers = badges.filter((badge) => badge.family === family);
    assert.equal(tiers.length, 5);
    tiers.slice(1).forEach((badge, index) => {
      assert.ok(badge.required > tiers[index].required, badge.id);
    });
  }
});

test("a tier is earned at its exact number, and its count stops there", () => {
  assert.equal(getBadge(createSave(pokedex.slice(0, 49)), "pokedex-50").earned, false);
  assert.equal(getBadge(createSave(pokedex.slice(0, 50)), "pokedex-50").earned, true);
  assert.equal(getBadge(createSave(pokedex.slice(0, 60)), "pokedex-50").count, 50);
});

test("the badge of a region does not need its legendary Pokémon", () => {
  const species = pokedex.filter(({ region, legendary }) => region === "kanto" && !legendary);
  assert.equal(getBadge(createSave(species), "region-kanto").earned, true);
  assert.equal(getBadge(createSave(species.slice(1)), "region-kanto").earned, false);
});

test("the badge of a type needs its legendary Pokémon, and both types count", () => {
  const species = pokedex.filter(({ types }) => types.includes("fire"));
  assert.equal(getBadge(createSave(species), "type-fire").earned, true);
  const withoutLegendary = species.filter(({ legendary }) => !legendary);
  assert.equal(getBadge(createSave(withoutLegendary), "type-fire").earned, false);
});

test("the shiny badges count the species, not the copies", () => {
  const save = createSave(pokedex.slice(0, 1), { normal: 0, shiny: 5 });
  assert.equal(getBadge(save, "shiny-1").earned, true);
  assert.equal(getBadge(save, "shiny-5").count, 1);
});

test("the badge of a regional album needs one copy of each card, the last one needs shinies", () => {
  const save = createNewSave();
  addCards(save, trainers.filter(({ region }) => region === "kanto"), 1);
  assert.equal(getBadge(save, "album-kanto").earned, true);
  assert.equal(getBadge(save, "album-johto").count, 0);
  addCards(save, trainers, 1);
  assert.equal(getBadge(save, "album-shiny").count, 0);
});

test("only the badges earned since the previous ones are new", () => {
  const previous = getAll(createSave(pokedex.slice(0, 50)));
  assert.deepEqual(getNewBadges(previous, previous), []);
  const current = getAll(createSave(pokedex.slice(0, 150)));
  const ids = getNewBadges(previous, current).map(({ id }) => id);
  assert.ok(ids.includes("pokedex-150"));
  assert.ok(!ids.includes("pokedex-50"));
});
