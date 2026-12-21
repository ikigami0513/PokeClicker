// Display of the ball choice and of the shop. The rules are in progress.ts and game.ts.
import { CLICK_SHARE_PER_LEVEL } from "./balance.ts";
import type { Zone } from "./biomes.ts";
import { BALLS, createElement, formatMoney, formatPercent } from "./dom.ts";
import { getCaptureChance, getClickShare } from "./game.ts";
import { getPrice, getPurchaseCount } from "./progress.ts";
import type { Quantity, ShopItem } from "./progress.ts";
import type { Ball, Pokemon, SaveData } from "./types.ts";

export interface ShopPanel {
  /** The capture chances are those of the given Pokémon, and the prices those of the zone. */
  update(
    save: SaveData,
    pokemon: Pokemon,
    priceZone: Zone,
    selectedBall: Ball,
    selectedQuantity: Quantity,
  ): void;
}

const SHOP_ITEMS: { item: ShopItem; name: string }[] = [
  { item: "clickUpgrade", name: "Taps" },
  { item: "superBall", name: "Super Ball" },
  { item: "hyperBall", name: "Hyper Ball" },
];

const QUANTITIES: { quantity: Quantity; label: string }[] = [
  { quantity: 1, label: "×1" },
  { quantity: 10, label: "×10" },
  { quantity: "max", label: "Max" },
];

/** What a purchase adds: levels of the click upgrade are shown as a share of the team power. */
function formatGain(item: ShopItem, count: number): string {
  return item === "clickUpgrade"
    ? formatPercent(count * CLICK_SHARE_PER_LEVEL)
    : count.toLocaleString("fr-FR");
}

function createButton(onClick: () => void, ...children: (Node | string)[]): HTMLButtonElement {
  const button = createElement("button", "panel-button", ...children);
  button.type = "button";
  button.addEventListener("click", onClick);
  return button;
}

/** The label is only for the screen readers. */
function createGroup(
  className: string,
  label: string,
  buttons: { button: HTMLButtonElement }[],
): HTMLDivElement {
  const group = createElement("div", className, ...buttons.map(({ button }) => button));
  group.role = "group";
  group.ariaLabel = label;
  return group;
}

export function createShopPanel(
  parent: HTMLElement,
  onSelectBall: (ball: Ball) => void,
  onSelectQuantity: (quantity: Quantity) => void,
  onBuy: (item: ShopItem) => void,
): ShopPanel {
  const ballButtons = BALLS.map(({ ball, label }) => {
    const detail = createElement("span", "panel-detail");
    return { ball, detail, button: createButton(() => onSelectBall(ball), label, detail) };
  });
  const quantityButtons = QUANTITIES.map(({ quantity, label }) => {
    return { quantity, button: createButton(() => onSelectQuantity(quantity), label) };
  });
  const shopButtons = SHOP_ITEMS.map(({ item, name }) => {
    const label = createElement("span", "");
    const detail = createElement("span", "panel-detail");
    return { item, name, label, detail, button: createButton(() => onBuy(item), label, detail) };
  });

  parent.append(
    createElement(
      "section",
      "panel",
      createGroup("panel-row", "Ball utilisée", ballButtons),
      createElement(
        "div",
        "panel-heading",
        createElement("h2", "panel-title", "Boutique"),
        createGroup("panel-quantities", "Quantité", quantityButtons),
      ),
      createGroup("panel-row", "Boutique", shopButtons),
    ),
  );

  return {
    update(save, pokemon, priceZone, selectedBall, selectedQuantity) {
      for (const { ball, detail, button } of ballButtons) {
        const stock = ball === "pokeBall" ? Infinity : save.balls[ball];
        const chance = formatPercent(getCaptureChance(pokemon, ball));
        detail.textContent = `×${stock.toLocaleString("fr-FR")} · ${chance}`;
        button.disabled = stock === 0;
        button.ariaPressed = String(ball === selectedBall);
      }
      for (const { quantity, button } of quantityButtons) {
        button.ariaPressed = String(quantity === selectedQuantity);
      }
      for (const { item, name, label, detail, button } of shopButtons) {
        const count = getPurchaseCount(save, item, priceZone, selectedQuantity);
        const price = getPrice(save, item, priceZone, count);
        label.textContent = `${name} +${formatGain(item, count)}`;
        const money = formatMoney(price);
        // The click upgrade also shows the share of the team power dealt by each tap.
        const share = formatPercent(getClickShare(save.upgrades));
        detail.textContent = item === "clickUpgrade" ? `${share} · ${money}` : money;
        button.disabled = save.money < price;
      }
    },
  };
}
