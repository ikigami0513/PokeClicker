// Display of the fight. The rules are in combat.ts and game.ts.
import type { Combat } from "./combat.ts";
import type { WildPokemon } from "./types.ts";

export interface BattleScreen {
  showCombat(combat: Combat, sprite: HTMLImageElement): void;
  updateHp(combat: Combat): void;
  updateDps(dps: number): void;
  /** Coordinates are relative to the battle area. */
  showHit(damage: number, x: number, y: number): void;
  showDefeat(): void;
}

/** Starts loading the image at once, before it is added to the page. */
export function loadSprite(wild: WildPokemon): HTMLImageElement {
  const sprite = new Image();
  sprite.className = "sprite-image";
  // The name is already displayed as text.
  sprite.alt = "";
  sprite.draggable = false;
  // Until then, and if the image is missing, the CSS shows the placeholder.
  sprite.addEventListener("load", () => sprite.classList.add("is-loaded"));
  sprite.src = `/sprites/${wild.shiny ? "shiny/" : ""}${wild.pokemon.id}.png`;
  return sprite;
}

function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

export function createBattleScreen(
  parent: HTMLElement,
  onTap: (x: number, y: number) => void,
): BattleScreen {
  const name = createElement("h1", "pokemon-name");
  const hpFill = createElement("div", "hp-fill");
  const hpText = createElement("p", "hp-text");
  const placeholder = createElement("span", "sprite-placeholder", "?");
  const spriteBox = createElement("div", "sprite", placeholder);
  const dpsText = createElement("p", "team-dps");
  const area = createElement(
    "main",
    "battle",
    name,
    createElement("div", "hp-bar", hpFill),
    hpText,
    spriteBox,
    dpsText,
  );

  // Each finger sends its own pointerdown, unlike click.
  area.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const { left, top } = area.getBoundingClientRect();
    onTap(event.clientX - left, event.clientY - top);
  });
  // Long press on a phone
  area.addEventListener("contextmenu", (event) => event.preventDefault());
  parent.replaceChildren(area);

  function updateHp({ hp, wild }: Combat): void {
    hpFill.style.transform = `scaleX(${hp / wild.maxHp})`;
    const remaining = Math.ceil(hp).toLocaleString("fr-FR");
    hpText.textContent = `${remaining} / ${wild.maxHp.toLocaleString("fr-FR")} PV`;
  }

  return {
    updateHp,

    showCombat(combat, sprite) {
      const { pokemon, shiny } = combat.wild;
      name.textContent = shiny ? `${pokemon.name} ✨` : pokemon.name;
      updateHp(combat);
      // The CSS expects the image right before the placeholder.
      spriteBox.replaceChildren(sprite, placeholder);
      for (const animation of spriteBox.getAnimations()) animation.cancel();
      spriteBox.animate({ opacity: [0, 1], transform: ["scale(0.8)", "none"] }, 200);
    },

    updateDps(dps) {
      const value = dps.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
      dpsText.textContent = `Équipe : ${value} DPS`;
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

    showDefeat() {
      // Stays hidden until showCombat cancels the animation.
      spriteBox.animate(
        { opacity: [1, 0], transform: ["none", "translateY(30%) scale(0.6)"] },
        { duration: 400, easing: "ease-in", fill: "forwards" },
      );
    },
  };
}
