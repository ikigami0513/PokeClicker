import assert from "node:assert/strict";
import { test } from "node:test";
import { ZONES, isSameZone } from "../src/biomes.ts";
import { getSouvenirPrice } from "../src/game.ts";
import { souvenirs } from "../src/souvenirs.ts";

test("every zone has exactly one souvenir", () => {
  assert.equal(souvenirs.length, 55);
  for (const zone of ZONES) {
    const inZone = souvenirs.filter((souvenir) => isSameZone(souvenir, zone));
    assert.deepEqual(inZone.map(({ id }) => id), [`${zone.region}-${zone.biome}`]);
  }
});

test("the names and the descriptions are unique, and not empty", () => {
  for (const key of ["id", "name", "description"] as const) {
    const values = new Set(souvenirs.map((souvenir) => souvenir[key]));
    assert.equal(values.size, souvenirs.length, key);
    assert.equal(values.has(""), false, key);
  }
});

test("every id is accepted by the save", () => {
  for (const { id } of souvenirs) assert.match(id, /^[a-z]+(-[a-z]+)*$/);
});

test("the prices rise from one zone to the next, for about 5 M₽ in all", () => {
  const prices = souvenirs.map(getSouvenirPrice);
  assert.equal(prices[0], 600);
  assert.equal(prices[prices.length - 1], 180_000);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  assert.equal(prices.reduce((total, price) => total + price), 5_208_600);
});
