// Display of the ball choice and of the shop. The rules are in progress.ts and game.ts.
import { CLICK_SHARE_PER_LEVEL } from "./balance.ts";
import type { Zone } from "./biomes.ts";
import { BALLS, createElement, formatMoney, formatPercent } from "./dom.ts";
import { getCaptureChance, getClickShare } from "./game.ts";
import { getPrice } from "./progress.ts";
import type { ShopItem } from "./progress.ts";
import type { Ball, Pokemon, SaveData } from "./types.ts";

export interface ShopPanel {
  /** The capture chances are those of the given Pokémon, and the prices those of the zone. */
  update(save: SaveData, pokemon: Pokemon, priceZone: Zone, selectedBall: Ball): void;
}

const SHOP_ITEMS: { item: ShopItem; label: string }[] = [
  { item: "clickUpgrade", label: `Taps +${formatPercent(CLICK_SHARE_PER_LEVEL)}` },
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
    update(save, pokemon, priceZone, selectedBall) {
      for (const { ball, detail, button } of ballButtons) {
        const stock = ball === "pokeBall" ? Infinity : save.balls[ball];
        const chance = formatPercent(getCaptureChance(pokemon, ball));
        detail.textContent = `×${stock.toLocaleString("fr-FR")} · ${chance}`;
        button.disabled = stock === 0;
        button.ariaPressed = String(ball === selectedBall);
      }
      for (const { item, detail, button } of shopButtons) {
        const price = getPrice(save, item, priceZone);
        const money = formatMoney(price);
        // The click upgrade also shows the share of the team power dealt by each tap.
        const share = formatPercent(getClickShare(save.upgrades));
        detail.textContent = item === "clickUpgrade" ? `${share} · ${money}` : money;
        button.disabled = save.money < price;
      }
    },
  };
}
