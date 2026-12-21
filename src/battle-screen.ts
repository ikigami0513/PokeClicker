// Display of the fight. The rules are in combat.ts and game.ts.
import { RUN_LENGTH } from "./balance.ts";
import { createBallArt } from "./ball-art.ts";
import { getZoneName } from "./biomes.ts";
import type { Combat } from "./combat.ts";
import {
  createElement,
  createTypeBadges,
  formatMoney,
  formatMultiplier,
  formatName,
  getChallengeName,
  getSpriteUrl,
  markEffectiveness,
} from "./dom.ts";
import type { CombatResult } from "./progress.ts";
import type { Run } from "./run.ts";
import type { WildPokemon } from "./types.ts";

/** Below these shares of the HP, the bar turns yellow, then red. */
const HP_MEDIUM = 0.5;
const HP_LOW = 0.2;

// Durations in milliseconds. The end of a fight must end well before NEXT_FIGHT_DELAY_MS.
const ENTRY_MS = 300;
const BOSS_ENTRY_MS = 550;
const EXIT_MS = 450;
/** Entry and end of a fight when the motion is reduced */
const FADE_MS = 200;
const HIT_MS = 100;
const DAMAGE_MS = 600;
/** Each star of a shiny twinkles twice. */
const SPARKLE_MS = 400;
const SPARKLE_ITERATIONS = 2;

/** Stars of a shiny, in percent of the stage, each with its delay */
const SPARKLES: readonly { x: number; y: number; delay: number }[] = [
  { x: 20, y: 25, delay: 0 },
  { x: 78, y: 18, delay: 100 },
  { x: 85, y: 62, delay: 200 },
  { x: 15, y: 70, delay: 300 },
  { x: 50, y: 8, delay: 400 },
];

export interface BattleScreen {
  showCombat(combat: Combat, run: Run, sprite: HTMLImageElement): void;
  /**
   * Damage of one tap against the opponent. The two powers of the team, against it and
   * without the types, give the effectiveness. Hidden without a team.
   */
  showTapDamage(damage: number, power: number, neutralPower: number): void;
  updateHp(combat: Combat): void;
  /** Balls beside the opponent: its species is already caught, and caught as a shiny. */
  showOwned(caught: boolean, shiny: boolean): void;
  /** Coordinates are relative to the battle area. */
  showHit(damage: number, x: number, y: number): void;
  showResult(result: CombatResult, shiny: boolean): void;
  /** Until the next call to showCombat */
  hide(): void;
}

/** Starts loading the image at once, before it is added to the page. */
export function loadSprite({
  pokemon,
  shiny,
}: Pick<WildPokemon, "pokemon" | "shiny">): HTMLImageElement {
  const sprite = new Image();
  sprite.className = "sprite-image";
  // The name is already displayed as text.
  sprite.alt = "";
  sprite.draggable = false;
  // Until then, and if the image is missing, the CSS shows the placeholder.
  sprite.addEventListener("load", () => sprite.classList.add("is-loaded"));
  sprite.src = getSpriteUrl(pokemon, shiny);
  return sprite;
}

export function createBattleScreen(
  parent: HTMLElement,
  onTap: (x: number, y: number) => void,
): BattleScreen {
  // Read at each animation, so that a change of the setting applies at once
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const zoneName = createElement("p", "zone-name");
  const name = createElement("h1", "pokemon-name");
  const types = createElement("ul", "types");
  const hpFill = createElement("div", "hp-fill");
  const hpBar = createElement("div", "hp-bar", hpFill);
  const hpText = createElement("p", "hp-text");
  const teamText = createElement("p", "battle-team");
  const placeholder = createElement("span", "sprite-placeholder", "?");
  const spriteBox = createElement("div", "sprite", placeholder);
  const sparkleItems = SPARKLES.map(({ x, y }) => {
    const sparkle = createElement("span", "sparkle");
    sparkle.style.left = `${x}%`;
    sparkle.style.top = `${y}%`;
    return sparkle;
  });
  const sparkles = createElement("div", "sparkles", ...sparkleItems);
  const caughtBall = createBallArt("pokeBall", "Déjà possédé");
  caughtBall.classList.add("is-caught-mark");
  const shinyBall = createBallArt("pokeBall", "Déjà possédé en shiny");
  shinyBall.classList.add("is-shiny-mark");
  const resultText = createElement("p", "result");
  const area = createElement(
    "main",
    "battle",
    zoneName,
    name,
    types,
    hpBar,
    hpText,
    teamText,
    createElement("div", "stage", spriteBox, sparkles, caughtBall, shinyBall, resultText),
  );

  // Each finger sends its own pointerdown, unlike click.
  area.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const { left, top } = area.getBoundingClientRect();
    onTap(event.clientX - left, event.clientY - top);
  });
  // Long press on a phone
  area.addEventListener("contextmenu", (event) => event.preventDefault());
  parent.append(area);

  function updateHp({ hp, wild }: Combat): void {
    const ratio = hp / wild.maxHp;
    hpFill.style.transform = `scaleX(${ratio})`;
    hpBar.classList.toggle("is-medium", ratio <= HP_MEDIUM && ratio > HP_LOW);
    hpBar.classList.toggle("is-low", ratio <= HP_LOW);
    const remaining = Math.ceil(hp).toLocaleString("fr-FR");
    hpText.textContent = `${remaining} / ${wild.maxHp.toLocaleString("fr-FR")} PV`;
  }

  /** Also used by the hits and the stars, so that nothing is left over from the last fight */
  function cancelAnimations(): void {
    for (const animation of spriteBox.getAnimations()) animation.cancel();
    for (const animation of sparkles.getAnimations({ subtree: true })) animation.cancel();
  }

  function animateEntry(boss: boolean): void {
    if (reducedMotion.matches) {
      spriteBox.animate({ opacity: [0, 1] }, FADE_MS);
      return;
    }
    if (!boss) {
      spriteBox.animate(
        { opacity: [0, 1], transform: ["translateX(60%)", "none"] },
        { duration: ENTRY_MS, easing: "ease-out" },
      );
      return;
    }
    // Comes from further, goes a little past its place, then settles
    spriteBox.animate(
      [
        { opacity: 0, transform: "translateX(100%) scale(1.15)" },
        { opacity: 1, transform: "translateX(-8%) scale(1.15)", offset: 0.7 },
        { opacity: 1, transform: "none" },
      ],
      { duration: BOSS_ENTRY_MS, easing: "ease-out" },
    );
  }

  /** Hidden by the CSS before and after their animation */
  function animateSparkles(): void {
    const transform = reducedMotion.matches ? [] : ["scale(0)", "scale(1)", "scale(0)"];
    sparkleItems.forEach((sparkle, index) => {
      sparkle.animate(
        { opacity: [0, 1, 0], transform },
        {
          duration: SPARKLE_MS,
          delay: SPARKLES[index].delay,
          iterations: SPARKLE_ITERATIONS,
          easing: "ease-in-out",
        },
      );
    });
  }

  return {
    updateHp,

    showCombat(combat, run, sprite) {
      const { wild } = combat;
      area.hidden = false;
      const step = wild.boss ? "Boss" : `${run.finishedCombats + 1}/${RUN_LENGTH}`;
      const lure = run.lure ? " · Leurre" : "";
      const challenge = run.challenge === null ? "" : ` · ${getChallengeName(run.challenge)}`;
      zoneName.textContent = `${getZoneName(run.zone)} · ${step}${lure}${challenge}`;
      zoneName.classList.toggle("is-boss", wild.boss);
      name.textContent = formatName(wild);
      types.replaceChildren(...createTypeBadges(wild.pokemon.types));
      // The bar fills at once: only the damage is animated.
      hpFill.classList.add("is-instant");
      updateHp(combat);
      // Applies the full bar before the transition comes back
      void hpFill.offsetWidth;
      hpFill.classList.remove("is-instant");
      resultText.textContent = "";
      // The CSS expects the image right before the placeholder.
      spriteBox.replaceChildren(sprite, placeholder);
      cancelAnimations();
      animateEntry(wild.boss);
      if (wild.shiny) animateSparkles();
    },

    showOwned(caught, shiny) {
      caughtBall.hidden = !caught;
      shinyBall.hidden = !shiny;
    },

    showTapDamage(damage, power, neutralPower) {
      teamText.hidden = neutralPower === 0;
      if (neutralPower === 0) return;
      const effectiveness = power / neutralPower;
      const value = damage.toLocaleString("fr-FR");
      teamText.textContent = `Équipe ${formatMultiplier(effectiveness)} · ${value} par tap`;
      markEffectiveness(teamText, effectiveness);
    },

    showHit(damage, x, y) {
      // Added to the entry, which it would otherwise replace
      if (!reducedMotion.matches) {
        spriteBox.animate(
          { transform: ["scale(0.92)", "none"] },
          { duration: HIT_MS, composite: "add" },
        );
      }

      const label = createElement("span", "damage", `-${damage.toLocaleString("fr-FR")}`);
      label.style.left = `${x}px`;
      label.style.top = `${y}px`;
      area.append(label);
      const end = reducedMotion.matches
        ? "translate(-50%, -100%)"
        : "translate(-50%, calc(-100% - 64px))";
      const animation = label.animate(
        { opacity: [1, 0], transform: ["translate(-50%, -100%)", end] },
        { duration: DAMAGE_MS, easing: "ease-out" },
      );
      animation.onfinish = () => label.remove();
    },

    showResult({ captured, reward }, shiny) {
      const success = shiny ? "Shiny capturé ! ✨" : "Capturé !";
      const outcome = captured ? success : "Il s'est enfui…";
      resultText.textContent = `${outcome}\n+${formatMoney(reward)}`;
      resultText.classList.toggle("is-captured", captured);
      // The knockout can happen during the entry.
      cancelAnimations();
      // Shrinks into the ball, or runs away to the left
      const exit = captured ? "scale(0)" : "translateX(-120%)";
      const transform = reducedMotion.matches ? [] : ["none", exit];
      // Stays hidden until showCombat cancels the animation.
      spriteBox.animate(
        { opacity: [1, 0], transform },
        { duration: reducedMotion.matches ? FADE_MS : EXIT_MS, easing: "ease-in", fill: "forwards" },
      );
    },

    hide() {
      area.hidden = true;
    },
  };
}
