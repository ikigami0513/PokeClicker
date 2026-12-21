import "./style.css";
import { createAlbumScreen } from "./album-screen.ts";
import { createBadgeBanner } from "./badge-banner.ts";
import { getBadges, getNewBadges } from "./badges.ts";
import type { Badge } from "./badges.ts";
import { createBadgesScreen } from "./badges-screen.ts";
import { NEXT_FIGHT_DELAY_MS, STARTER_IDS } from "./balance.ts";
import { createBattleScreen, loadSprite } from "./battle-screen.ts";
import { isSameZone } from "./biomes.ts";
import type { RegionId, Zone } from "./biomes.ts";
import { dealDamage, isOver, startCombat } from "./combat.ts";
import type { Combat } from "./combat.ts";
import { createDetailsLoader } from "./details.ts";
import { createDetailsScreen } from "./details-screen.ts";
import { createElement, getDetailsUrl } from "./dom.ts";
import {
  getClickDamage,
  getEarnedStars,
  getFurthestZone,
  getPokedexProgress,
  getRefusedMembers,
  getTeamPower,
  hasShinyCopy,
  isCaught,
} from "./game.ts";
import type { StarId } from "./game.ts";
import { createMenuScreen } from "./menu-screen.ts";
import { pokedex } from "./pokedex.ts";
import { createPokedexScreen } from "./pokedex-screen.ts";
import { updateProfile } from "./profile.ts";
import { createProfileScreen } from "./profile-screen.ts";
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
  getPurchaseCount,
} from "./progress.ts";
import type { Quantity } from "./progress.ts";
import { isRunOver, pickOpponent, recordCombat, startRun } from "./run.ts";
import type { Run } from "./run.ts";
import { createRunSummary } from "./run-summary.ts";
import { SAVE_KEY, importGame, loadGame, loadReplacedGame, saveGame } from "./save.ts";
import { createShopPanel } from "./shop-panel.ts";
import { souvenirs } from "./souvenirs.ts";
import { createSouvenirsScreen } from "./souvenirs-screen.ts";
import { createStarterScreen } from "./starter-screen.ts";
import {
  ALBUM_HASH,
  BADGES_HASH,
  MENU_HASH,
  POKEDEX_HASH,
  PROFILE_HASH,
  SOUVENIRS_HASH,
  TEAM_HASH,
  WORLD_HASH,
  createStatusBar,
  getDetailsHash,
  getProfilePageHash,
  getZoneHash,
  parseDetailsHash,
  parseProfilePageHash,
  parseZoneHash,
} from "./status-bar.ts";
import type { View } from "./status-bar.ts";
import { createTeamScreen } from "./team-screen.ts";
import { trainers } from "./trainers.ts";
import type { Ball, Challenge, Pokemon } from "./types.ts";
import { createWorldScreen } from "./world-screen.ts";
import { createZoneScreen } from "./zone-screen.ts";

const app = document.querySelector<HTMLDivElement>("#app");
if (app === null) throw new Error("Missing #app element");

interface Battle {
  run: Run;
  combat: Combat;
  /** Furthest open zone at the start of the run, to announce a new one in the summary */
  furthestZone: Zone;
  /** Stars of the zone at the start of the run, to announce the new ones in the summary */
  earnedStars: readonly StarId[];
  /** Team power against the current opponent, the base of the taps */
  power: number;
}

const save = loadGame();
/** Without the types: the base of the tap shown in the status bar */
let teamPower = getTeamPower(pokedex, save.collection, save.team);
/** Already earned or not. The ones of the loaded save are never announced. */
let badges = getBadges(pokedex, trainers, save);
let selectedBall: Ball = "pokeBall";
/** Comes back after the fight for which a Master Ball is chosen */
let previousBall: Ball = "pokeBall";
/** For every item of the shop. Not saved. */
let selectedQuantity: Quantity = 1;
/** Null until the player chooses a zone */
let battle: Battle | null = null;
/** Zone of the run being prepared, null until the player chooses one */
let teamZone: Zone | null = null;
/** Timer of the next fight or of the summary */
let nextStep: number | undefined;

const statusBar = createStatusBar(app);
const badgeBanner = createBadgeBanner(app);
const battleView = createElement("div", "view");
const worldView = createElement("div", "view");
const zoneView = createElement("div", "view");
const pokedexView = createElement("div", "view");
const detailsView = createElement("div", "view");
const teamView = createElement("div", "view");
const starterView = createElement("div", "view");
const menuView = createElement("div", "view");
const albumView = createElement("div", "view");
const badgesView = createElement("div", "view");
const profileView = createElement("div", "view");
const souvenirsView = createElement("div", "view");
// The run is not saved, so the game always starts on the world menu.
history.replaceState(null, "", WORLD_HASH);
// The hidden views stay out of the page layout, so their lazy images do not load.
showCurrentView();
app.append(
  battleView,
  worldView,
  zoneView,
  pokedexView,
  detailsView,
  teamView,
  starterView,
  menuView,
  albumView,
  badgesView,
  profileView,
  souvenirsView,
);

const battleScreen = createBattleScreen(battleView, (x, y) => {
  if (battle === null || isOver(battle.combat)) return;
  const damage = getClickDamage(save.upgrades, battle.power);
  battleScreen.showHit(damage, x, y);
  hit(battle, damage);
});

const runSummary = createRunSummary(battleView, () => {
  if (battle !== null) openTeam(battle.run.zone, battle.run.challenge);
});

const shopPanel = createShopPanel(
  battleView,
  (ball) => {
    if (selectedBall !== "masterBall") previousBall = selectedBall;
    selectedBall = ball;
    updateProgress();
  },
  (quantity) => {
    selectedQuantity = quantity;
    updateProgress();
  },
  (item) => {
    const priceZone = getFurthestZone(pokedex, save.collection);
    const count = getPurchaseCount(save, item, priceZone, selectedQuantity);
    if (!buy(save, item, priceZone, count)) return;
    saveGame(save);
    updateProgress();
    // A click upgrade makes the taps stronger.
    if (battle !== null) showTapDamage(battle);
  },
);

const worldScreen = createWorldScreen(
  worldView,
  pokedex,
  (zone) => {
    const runZone = getRunZone();
    if (runZone === null || !isSameZone(zone, runZone)) {
      openTeam(zone, null);
      return;
    }
    location.hash = "";
  },
  showRegion,
  (zone) => {
    location.hash = getZoneHash(zone);
  },
);

const zoneScreen = createZoneScreen(zoneView, pokedex, openDetails);

const pokedexScreen = createPokedexScreen(pokedexView, pokedex, showRegion, openDetails, () =>
  pokedexScreen.refreshFilter(save),
);

// The details open from the Pokédex or from the list of a zone: always the previous page. A link
// would add a page, and the back button would then open the details again.
const detailsScreen = createDetailsScreen(
  detailsView,
  pokedex,
  createDetailsLoader(getDetailsUrl()),
  () => history.back(),
  (base, target) => {
    if (!evolve(save, pokedex, target, getActiveRun()?.challenge)) return;
    saveGame(save);
    teamPower = getTeamPower(pokedex, save.collection, save.team);
    // The fight in progress is not on display, but its taps change too.
    if (battle !== null) {
      const opponents = [battle.combat.wild.pokemon];
      battle.power = getTeamPower(pokedex, save.collection, save.team, opponents);
      showTapDamage(battle);
    }
    updateCells(base);
    updateCells(target);
    detailsScreen.update(save, base);
    updateProgress();
    badgeBanner.show(takeNewBadges());
  },
  (pokemon) => {
    if (!convertToShiny(save, pokemon)) return false;
    saveGame(save);
    // The team power is the same, so the taps do not change.
    updateCells(pokemon);
    detailsScreen.update(save, pokemon);
    updateProgress();
    badgeBanner.show(takeNewBadges());
    return true;
  },
);

const teamScreen = createTeamScreen(teamView, pokedex, (team, lure, challenge) => {
  if (teamZone === null) return;
  // Before the lure, which would otherwise be paid for nothing
  if (getRefusedMembers(pokedex, team, challenge).length > 0) return;
  if (lure && !buyLure(save, pokedex, teamZone)) return;
  save.team = team;
  saveGame(save);
  teamPower = getTeamPower(pokedex, save.collection, save.team);
  beginRun(teamZone, lure, challenge);
  // Replaces the team screen, so that the back button does not open it again.
  history.replaceState(null, "", "#");
  showCurrentView();
});

const starters = pokedex.filter(({ id }) => STARTER_IDS.includes(id));
// The address is still the one of the world menu, which opens next.
createStarterScreen(starterView, starters, (pokemon) => {
  chooseStarter(save, pokemon.id);
  saveGame(save);
  teamPower = getTeamPower(pokedex, save.collection, save.team);
  updateCells(pokemon);
  updateProgress();
  showCurrentView();
});

const menuScreen = createMenuScreen(
  menuView,
  pokedex,
  trainers,
  souvenirs,
  () => {
    location.hash = PROFILE_HASH;
  },
  () => {
    location.hash = ALBUM_HASH;
  },
  () => {
    location.hash = BADGES_HASH;
  },
  () => {
    location.hash = SOUVENIRS_HASH;
  },
  (imported) => {
    if (!importGame(save, imported)) return false;
    // The game starts again from the new save, on the world menu.
    location.reload();
    return true;
  },
);

const albumScreen = createAlbumScreen(albumView, pokedex, trainers, showRegion, (region) => {
  const trainer = buyCardPack(save, pokedex, trainers, region);
  if (trainer === null) return;
  // Before the display: a reload cannot lose the card.
  saveGame(save);
  updateProgress();
  // In the card, which would hide the banner
  albumScreen.showDrawnCard(save, trainer, takeNewBadges());
});

const badgesScreen = createBadgesScreen(badgesView);

// The pages only open from the card: the card is always the previous page.
const profileScreen = createProfileScreen(
  profileView,
  pokedex,
  trainers,
  (page) => {
    location.hash = getProfilePageHash(page);
  },
  (changes, page) => {
    if (!updateProfile(save, pokedex, trainers, changes)) return;
    saveGame(save);
    // The player can choose several cards in a row.
    if (page !== "showcase") history.back();
  },
  () => history.back(),
);

const souvenirsScreen = createSouvenirsScreen(
  souvenirsView,
  pokedex,
  souvenirs,
  showRegion,
  (souvenir) => {
    if (!buySouvenir(save, pokedex, souvenir)) return;
    saveGame(save);
    updateProgress();
    souvenirsScreen.update(save);
  },
  (souvenir) => {
    if (!updateProfile(save, pokedex, trainers, { souvenir: souvenir?.id ?? null })) return;
    saveGame(save);
    souvenirsScreen.update(save);
  },
);

/** Badges earned since the last call or since the start of the game */
function takeNewBadges(): Badge[] {
  const current = getBadges(pokedex, trainers, save);
  const newBadges = getNewBadges(badges, current);
  badges = current;
  return newBadges;
}

/** A new game, or an old save without any capture */
function needsStarter(): boolean {
  return getPokedexProgress(pokedex, save.collection).caught === 0;
}

/** Run in progress, or null before the first run and during the summary */
function getActiveRun(): Run | null {
  return battle === null || isRunOver(battle.run) ? null : battle.run;
}

function getRunZone(): Zone | null {
  return getActiveRun()?.zone ?? null;
}

function openDetails({ id }: Pokemon): void {
  location.hash = getDetailsHash(id);
}

/** Pokémon of the address, or null if it has none or if the Pokémon is not caught */
function getOpenPokemon(): Pokemon | null {
  const id = parseDetailsHash(location.hash);
  if (id === null || !isCaught(save.collection, id)) return null;
  return pokedex.find((pokemon) => pokemon.id === id) ?? null;
}

function getCurrentView(openPokemon: Pokemon | null, openZone: Zone | null): View {
  // Before the starter, to import a game on a new phone
  if (location.hash === MENU_HASH) return "menu";
  if (needsStarter()) return "starter";
  if (openPokemon !== null) return "details";
  if (location.hash.startsWith(POKEDEX_HASH)) return "pokedex";
  if (openZone !== null) return "zone";
  if (location.hash === ALBUM_HASH) return "album";
  if (location.hash === BADGES_HASH) return "badges";
  if (location.hash.startsWith(PROFILE_HASH)) return "profile";
  if (location.hash === SOUVENIRS_HASH) return "souvenirs";
  if (location.hash === TEAM_HASH && teamZone !== null) return "team";
  return location.hash === WORLD_HASH || battle === null ? "world" : "battle";
}

/** The open view is kept in the address, for the back button. */
function showCurrentView(): void {
  const openPokemon = getOpenPokemon();
  const openZone = parseZoneHash(location.hash);
  const view = getCurrentView(openPokemon, openZone);
  battleView.hidden = view !== "battle";
  worldView.hidden = view !== "world";
  // The browser keeps the scroll position of the hidden grids.
  zoneView.hidden = view !== "zone";
  pokedexView.hidden = view !== "pokedex";
  detailsView.hidden = view !== "details";
  teamView.hidden = view !== "team";
  starterView.hidden = view !== "starter";
  menuView.hidden = view !== "menu";
  albumView.hidden = view !== "album";
  badgesView.hidden = view !== "badges";
  profileView.hidden = view !== "profile";
  souvenirsView.hidden = view !== "souvenirs";
  if (openZone !== null) zoneScreen.show(openZone, save.collection);
  if (view === "pokedex") pokedexScreen.refreshFilter(save);
  if (openPokemon !== null) detailsScreen.show(openPokemon, save);
  if (view === "menu") menuScreen.show(save, loadReplacedGame());
  if (view === "album") albumScreen.update(save);
  if (view === "badges") badgesScreen.show(getBadges(pokedex, trainers, save));
  if (view === "profile") profileScreen.show(save, parseProfilePageHash(location.hash));
  if (view === "souvenirs") souvenirsScreen.update(save);
  statusBar.showNavigation(view, battle !== null, needsStarter());
}

/** The world menu, the Pokédex, the album and the souvenirs always show the same region. */
function showRegion(region: RegionId): void {
  worldScreen.showRegion(region);
  worldScreen.update(save.collection, getRunZone());
  pokedexScreen.showRegion(region, save);
  albumScreen.showRegion(region, save);
  souvenirsScreen.showRegion(region, save);
}

/** Call it for each Pokémon whose copies change. */
function updateCells(pokemon: Pokemon): void {
  pokedexScreen.update(save.collection, pokemon);
  zoneScreen.update(save.collection, pokemon);
}

/**
 * Displays everything that depends on the save, on the selected ball or on the selected
 * quantity, except the Pokédex, the list of a zone, the details, the list of the team screen,
 * the album, the badges, the souvenirs and the player's own card.
 */
function updateProgress(): void {
  statusBar.updateMoney(save.money);
  teamScreen.updateMoney(save.money);
  statusBar.updateTapDamage(getClickDamage(save.upgrades, teamPower));
  worldScreen.update(save.collection, getRunZone());
  if (battle === null) return;
  const priceZone = getFurthestZone(pokedex, save.collection);
  const { pokemon } = battle.combat.wild;
  battleScreen.showOwned(
    isCaught(save.collection, pokemon.id),
    hasShinyCopy(save.collection, pokemon.id),
  );
  const fightOver = isOver(battle.combat);
  shopPanel.update(save, pokemon, priceZone, selectedBall, selectedQuantity, fightOver);
}

function hit(current: Battle, damage: number): void {
  const knockedOut = dealDamage(current.combat, damage);
  battleScreen.updateHp(current.combat);
  if (knockedOut) endCombat(current);
}

function showTapDamage(current: Battle): void {
  const damage = getClickDamage(save.upgrades, current.power);
  battleScreen.showTapDamage(damage, current.power, teamPower);
}

/**
 * The team only changes between two fights, so its damage is computed once per fight. An
 * evolution computes it again.
 */
function showCombat(current: Battle, sprite: HTMLImageElement): void {
  const { combat, run } = current;
  current.power = getTeamPower(pokedex, save.collection, save.team, [combat.wild.pokemon]);
  battleScreen.showCombat(combat, run, sprite);
  showTapDamage(current);
  updateProgress();
}

/**
 * Starts from the last team, with the challenge of the last run if it starts again. The fight in
 * progress stays where it was until the launch.
 */
function openTeam(zone: Zone, challenge: Challenge | null): void {
  teamZone = zone;
  teamScreen.show(zone, save, challenge);
  location.hash = TEAM_HASH;
}

/**
 * Also leaves the run in progress, if there is one. Its gains are already saved, but its lure is
 * lost. The lure of the new run is already paid.
 */
function beginRun(zone: Zone, lure: boolean, challenge: Challenge | null): void {
  clearTimeout(nextStep);
  runSummary.hide();
  // A Master Ball chosen in the run left behind was for its opponent only.
  selectedBall = getNextBall(save.balls, selectedBall, previousBall);
  const run = startRun(zone, lure, challenge);
  const wild = pickOpponent(run, pokedex, save.collection);
  const furthestZone = getFurthestZone(pokedex, save.collection);
  const earnedStars = getEarnedStars(pokedex, save.collection, zone);
  // The damage is set by showCombat.
  battle = { run, combat: startCombat(wild), furthestZone, earnedStars, power: 0 };
  showCombat(battle, loadSprite(wild));
}

function endCombat(current: Battle): void {
  const { run, combat } = current;
  const { wild } = combat;
  const result = finishCombat(save, wild, selectedBall, Math.random, run.challenge);
  recordCombat(run, wild, result);
  saveGame(save);
  selectedBall = getNextBall(save.balls, selectedBall, previousBall);
  teamPower = getTeamPower(pokedex, save.collection, save.team);
  battleScreen.showResult(result, wild.shiny);
  // A knockout only happens on the battle view, so the team screen is never open here.
  if (result.captured) {
    updateCells(wild.pokemon);
    detailsScreen.update(save, wild.pokemon);
    badgeBanner.show(takeNewBadges());
  }
  updateProgress();

  // The last fight stays over during the summary, so the taps do nothing.
  // The delay goes on in the other views: nothing is earned during it.
  if (isRunOver(run)) {
    const furthestZone = getFurthestZone(pokedex, save.collection);
    const newStars = getEarnedStars(pokedex, save.collection, run.zone).filter(
      (id) => !current.earnedStars.includes(id),
    );
    nextStep = window.setTimeout(() => {
      battleScreen.hide();
      runSummary.show(run, current.furthestZone, furthestZone, newStars);
    }, NEXT_FIGHT_DELAY_MS);
    return;
  }

  // Picked now so that the image loads during the delay. The fight never waits for it.
  const nextWild = pickOpponent(run, pokedex, save.collection);
  const sprite = loadSprite(nextWild);
  nextStep = window.setTimeout(() => {
    current.combat = startCombat(nextWild);
    showCombat(current, sprite);
  }, NEXT_FIGHT_DELAY_MS);
}

window.addEventListener("hashchange", () => {
  // The back button leaves the album or the souvenirs even with a dialog open over them.
  albumScreen.closeCard();
  souvenirsScreen.closeSouvenir();
  showCurrentView();
});

// Another tab has saved: reload, so that this one does not overwrite its progress later.
window.addEventListener("storage", (event) => {
  if (event.key === SAVE_KEY) location.reload();
});

showRegion(getFurthestZone(pokedex, save.collection).region);
updateProgress();
