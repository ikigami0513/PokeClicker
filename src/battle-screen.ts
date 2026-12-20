// Display of the fight. The rules are in combat.ts and game.ts.
import { RUN_LENGTH } from "./balance.ts";
import { getZoneName } from "./biomes.ts";
import type { Combat } from "./combat.ts";
import {
  createElement,
  createTypeBadges,
  formatMoney,
  formatMultiplier,
  formatName,
  getSpriteUrl,
  markEffectiveness,
} from "./dom.ts";
import type { CombatResult } from "./progress.ts";
import type { Run } from "./run.ts";
import type { WildPokemon } from "./types.ts";

/** Below these shares of the HP, the bar turns yellow, then red. */
const HP_MEDIUM = 0.5;
const HP_LOW = 0.2;

export interface BattleScreen {
  showCombat(combat: Combat, run: Run, sprite: HTMLImageElement): void;
  /**
   * Damage of one tap against the opponent. The two DPS, against it and without the types, give
   * the effectiveness. Hidden without a team.
   */
  showTapDamage(damage: number, dps: number, neutralDps: number): void;
  updateHp(combat: Combat): void;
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
  const zoneName = createElement("p", "zone-name");
  const name = createElement("h1", "pokemon-name");
  const types = createElement("ul", "types");
  const hpFill = createElement("div", "hp-fill");
  const hpBar = createElement("div", "hp-bar", hpFill);
  const hpText = createElement("p", "hp-text");
  const teamText = createElement("p", "battle-team");
  const placeholder = createElement("span", "sprite-placeholder", "?");
  const spriteBox = createElement("div", "sprite", placeholder);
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
    createElement("div", "stage", spriteBox, resultText),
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

  return {
    updateHp,

    showCombat(combat, run, sprite) {
      const { wild } = combat;
      area.hidden = false;
      const step = wild.boss ? "Boss" : `${run.finishedCombats + 1}/${RUN_LENGTH}`;
      zoneName.textContent = `${getZoneName(run.zone)} · ${step}`;
      zoneName.classList.toggle("is-boss", wild.boss);
      name.textContent = formatName(wild);
      types.replaceChildren(...createTypeBadges(wild.pokemon.types));
      updateHp(combat);
      resultText.textContent = "";
      // The CSS expects the image right before the placeholder.
      spriteBox.replaceChildren(sprite, placeholder);
      for (const animation of spriteBox.getAnimations()) animation.cancel();
      spriteBox.animate({ opacity: [0, 1], transform: ["scale(0.8)", "none"] }, 200);
    },

    showTapDamage(damage, dps, neutralDps) {
      teamText.hidden = neutralDps === 0;
      if (neutralDps === 0) return;
      const effectiveness = dps / neutralDps;
      const value = damage.toLocaleString("fr-FR");
      teamText.textContent = `Équipe ${formatMultiplier(effectiveness)} · ${value} par tap`;
      markEffectiveness(teamText, effectiveness);
    },

    showHit(damage, x, y) {
      spriteBox.animate({ transform: ["scale(0.92)", "none"] }, 100);

      const label = createElement("span", "damage", `-${damage.toLocaleString("fr-FR")}`);
      label.style.left = `${x}px`;
      label.style.top = `${y}px`;
      area.append(label);
      const animation = label.animate(
        {
          opacity: [1, 0],
          transform: ["translate(-50%, -100%)", "translate(-50%, calc(-100% - 64px))"],
        },
        { duration: 600, easing: "ease-out" },
      );
      animation.onfinish = () => label.remove();
    },

    showResult({ captured, reward }, shiny) {
      const success = shiny ? "Shiny capturé ! ✨" : "Capturé !";
      const outcome = captured ? success : "Il s'est enfui…";
      resultText.textContent = `${outcome}\n+${formatMoney(reward)}`;
      resultText.classList.toggle("is-captured", captured);
      // Stays hidden until showCombat cancels the animation.
      spriteBox.animate(
        { opacity: [1, 0], transform: ["none", "translateY(30%) scale(0.6)"] },
        { duration: 400, easing: "ease-in", fill: "forwards" },
      );
    },

    hide() {
      area.hidden = true;
    },
  };
}
