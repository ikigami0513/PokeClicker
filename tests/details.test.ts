import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { createDetailsLoader, parseDetails } from "../src/details.ts";
import type { PokemonDetails } from "../src/types.ts";

const entry: PokemonDetails = {
  id: 1,
  category: "Test",
  height: 7,
  weight: 69,
  description: "Description",
};

// Hide the expected warnings from the test report.
mock.method(console, "warn", () => {});

test("the details are indexed by Pokémon", () => {
  const second = { ...entry, id: 25 };
  assert.deepEqual(
    parseDetails(JSON.stringify([entry, second])),
    new Map([
      [1, entry],
      [25, second],
    ]),
  );
});

test("an older file with the types is still read, without them", () => {
  const older = { ...entry, types: ["grass", "poison"] };
  assert.deepEqual(parseDetails(JSON.stringify([older]))?.get(1), entry);
});

test("invalid details are rejected", () => {
  assert.equal(parseDetails("<!doctype html>"), null);
  const invalidFiles: unknown[] = [
    {},
    [null],
    [{ ...entry, id: "1" }],
    [{ ...entry, description: undefined }],
  ];
  for (const invalidFile of invalidFiles) {
    const text = JSON.stringify(invalidFile);
    assert.equal(parseDetails(text), null, text);
  }
});

test("the file is downloaded again after a failure, then kept", async () => {
  const responses = [
    new Response("", { status: 404 }),
    new Response("<!doctype html>"),
    new Response(JSON.stringify([entry])),
  ];
  const fetchMock = mock.method(globalThis, "fetch", async () => {
    const response = responses.shift();
    if (response === undefined) throw new Error("Unexpected request");
    return response;
  });
  const loadDetails = createDetailsLoader("details.json");
  assert.equal(await loadDetails(), null);
  assert.equal(await loadDetails(), null);
  assert.deepEqual((await loadDetails())?.get(1), entry);
  assert.deepEqual((await loadDetails())?.get(1), entry);
  assert.equal(fetchMock.mock.callCount(), 3);
});
