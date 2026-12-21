import assert from "node:assert/strict";
import { test } from "node:test";
import { SHOWCASE_SIZE } from "../src/balance.ts";
import { pokedex } from "../src/pokedex.ts";
import {
  DEFAULT_NAME,
  DEFAULT_TITLE,
  cleanName,
  createProfile,
  getProfileCard,
  getTrainerTitle,
  updateProfile,
} from "../src/profile.ts";
import { createNewSave } from "../src/save.ts";
import { trainers } from "../src/trainers.ts";
import type { Profile, SaveData } from "../src/types.ts";

/** Pikachu, a shiny Salamèche, four cards and a souvenir */
function createSave(): SaveData {
  return {
    ...createNewSave(),
    collection: { 25: { normal: 1, shiny: 0 }, 4: { normal: 0, shiny: 1 } },
    team: [25, 4],
    cards: { pierre: 1, ondine: 2, erika: 1, koga: 1 },
    souvenirs: ["kanto-meadow"],
  };
}

function getTitle(id: string): string {
  const trainer = trainers.find((other) => other.id === id);
  assert.ok(trainer, `Missing trainer "${id}"`);
  return getTrainerTitle(trainer);
}

test("a name is one line of 12 characters at most, without invisible ones", () => {
  assert.equal(cleanName("  Red \n  et\tBlue "), "Red et Blue");
  assert.equal(cleanName("abcdefghijklmnop"), "abcdefghijkl");
  assert.equal(cleanName("abcdefghijk mno"), "abcdefghijk");
  assert.equal(cleanName("⚡".repeat(5) + "🔥".repeat(10)), "⚡".repeat(5) + "🔥".repeat(7));
  assert.equal(cleanName("R\u202Ee\u200Bd\u0000"), "Red");
  assert.equal(cleanName(" \u200B "), "");
});

test("the titles follow the French grammar, and are all different", () => {
  assert.equal(getTitle("pierre"), "Élève de Pierre");
  assert.equal(getTitle("ondine"), "Élève d'Ondine");
  assert.equal(getTitle("echo"), "Élève d'Écho");
  assert.equal(getTitle("hector"), "Élève d'Hector");
  assert.equal(getTitle("chen"), "Élève du Professeur Chen");
  assert.equal(getTitle("olim"), "Élève de la Professeure Olim");
  assert.equal(new Set(trainers.map(getTrainerTitle)).size, trainers.length);
});

test("a card without any choice shows the default ones", () => {
  const card = getProfileCard(pokedex, trainers, createSave());
  assert.equal(card.name, DEFAULT_NAME);
  assert.equal(card.title, DEFAULT_TITLE);
  assert.equal(card.favorite?.id, 25);
  assert.equal(card.backdrop, null);
  assert.equal(card.frame, null);
  assert.deepEqual(card.showcase, []);
  assert.equal(card.souvenir, null);
});

test("without a team, the default favorite is the first species caught", () => {
  const card = getProfileCard(pokedex, trainers, { ...createSave(), team: [] });
  assert.equal(card.favorite?.id, 4);
  assert.equal(getProfileCard(pokedex, trainers, createNewSave()).favorite, null);
});

test("the unlocked choices are kept and shown", () => {
  const save = createSave();
  const choices: Profile = {
    name: " Red ",
    favorite: 4,
    title: "ondine",
    backdrop: "pierre",
    frame: "shiny-1",
    showcase: ["koga", "ondine", "pierre"],
    souvenir: "kanto-meadow",
  };
  assert.equal(updateProfile(save, pokedex, trainers, choices), true);
  assert.deepEqual(save.profile, { ...choices, name: "Red" });
  const card = getProfileCard(pokedex, trainers, save);
  assert.equal(card.name, "Red");
  assert.equal(card.title, "Élève d'Ondine");
  assert.equal(card.favorite?.id, 4);
  assert.equal(card.backdrop?.id, "pierre");
  assert.equal(card.frame?.id, "shiny-1");
  assert.deepEqual(card.showcase.map(({ id }) => id), ["koga", "ondine", "pierre"]);
  assert.equal(card.souvenir?.id, "kanto-meadow");
  assert.equal(card.caught, 2);
  assert.equal(card.shiny, 1);
  assert.equal(card.badges, 57);

  // One change leaves the other choices alone.
  assert.equal(updateProfile(save, pokedex, trainers, { title: null }), true);
  assert.deepEqual(save.profile, { ...choices, name: "Red", title: null });
});

test("a choice that is not unlocked is refused, and nothing changes", () => {
  const save = createSave();
  const refused: Partial<Profile>[] = [
    { favorite: 1 },
    { title: "red" },
    { backdrop: "red" },
    { frame: "shiny-5" },
    { showcase: ["pierre", "red"] },
    { souvenir: "kanto-forest" },
    { showcase: ["pierre", "pierre"] },
    { showcase: ["pierre", "ondine", "erika", "koga"].slice(0, SHOWCASE_SIZE + 1) },
  ];
  for (const changes of refused) {
    const text = JSON.stringify(changes);
    assert.equal(updateProfile(save, pokedex, trainers, { name: "Red", ...changes }), false, text);
    assert.deepEqual(save.profile, createProfile(), text);
  }
});
