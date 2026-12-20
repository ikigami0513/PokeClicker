// Display of the ball choice and of the shop. The rules are in progress.ts and game.ts.
import { CLICK_DAMAGE_PER_LEVEL } from "./balance.ts";
import type { BiomeId } from "./biomes.ts";
import { createElement, formatMoney } from "./dom.ts";
import { getCaptureChance } from "./game.ts";
import { getPrice } from "./progress.ts";
import type { ShopItem } from "./progress.ts";
import type { Ball, Pokemon, SaveData } from "./types.ts";

export interface ShopPanel {
  /** The capture chances are those of the given Pokémon, and the prices those of the biome. */
  update(save: SaveData, pokemon: Pokemon, priceBiome: BiomeId, selectedBall: Ball): void;
}

const BALLS: { ball: Ball; label: string }[] = [
  { ball: "pokeBall", label: "Poké Ball" },
  { ball: "superBall", label: "Super Ball" },
  { ball: "hyperBall", label: "Hyper Ball" },
];

const SHOP_ITEMS: { item: ShopItem; label: string }[] = [
  { item: "clickUpgrade", label: `Dégâts +${CLICK_DAMAGE_PER_LEVEL}` },
  { item: "superBall", label: "Super Ball +1" },
  { item: "hyperBall", label: "Hyper Ball +1" },
];

function createButton(label: string, detail: HTMLElement, onClick: () => void): HTMLButtonElement {
  const button = createElement("button", "panel-button", label, detail);
  button.type = "button";
  button.addEventListener("click", onClick);
  return button;
}

export function createShopPanel(
  parent: HTMLElement,
  onSelectBall: (ball: Ball) => void,
  onBuy: (item: ShopItem) => void,
): ShopPanel {
  const ballButtons = BALLS.map(({ ball, label }) => {
    const detail = createElement("span", "panel-detail");
    return { ball, detail, button: createButton(label, detail, () => onSelectBall(ball)) };
  });
  const shopButtons = SHOP_ITEMS.map(({ item, label }) => {
    const detail = createElement("span", "panel-detail");
    return { item, detail, button: createButton(label, detail, () => onBuy(item)) };
  });

  parent.append(
    createElement(
      "section",
      "panel",
      createElement("h2", "panel-title", "Ball utilisée"),
      createElement("div", "panel-row", ...ballButtons.map(({ button }) => button)),
      createElement("h2", "panel-title", "Boutique"),
      createElement("div", "panel-row", ...shopButtons.map(({ button }) => button)),
    ),
  );

  return {
    update(save, pokemon, priceBiome, selectedBall) {
      for (const { ball, detail, button } of ballButtons) {
        const stock = ball === "pokeBall" ? Infinity : save.balls[ball];
        const chance = getCaptureChance(pokemon, ball).toLocaleString("fr-FR", {
          style: "percent",
        });
        detail.textContent = `×${stock.toLocaleString("fr-FR")} · ${chance}`;
        button.disabled = stock === 0;
        button.ariaPressed = String(ball === selectedBall);
      }
      for (const { item, detail, button } of shopButtons) {
        const price = getPrice(save, item, priceBiome);
        detail.textContent = formatMoney(price);
        button.disabled = save.money < price;
      }
    },
  };
}
