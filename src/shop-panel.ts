// Display of the ball choice and of the shop. The rules are in progress.ts and game.ts.
import { createBallArt } from "./ball-art.ts";
import { CLICK_SHARE_PER_LEVEL } from "./balance.ts";
import type { Zone } from "./biomes.ts";
import { BALLS, createElement, formatMoney, formatPercent } from "./dom.ts";
import { getCaptureChance } from "./game.ts";
import { getPrice, getPurchaseCount } from "./progress.ts";
import type { Quantity, ShopItem } from "./progress.ts";
import type { Ball, Pokemon, SaveData } from "./types.ts";

export interface ShopPanel {
  /**
   * The capture chances are those of the given Pokémon, and the prices those of the zone. Once the
   * fight is over, a Master Ball cannot be chosen: the next opponent is not known yet.
   */
  update(
    save: SaveData,
    pokemon: Pokemon,
    priceZone: Zone,
    selectedBall: Ball,
    selectedQuantity: Quantity,
    fightOver: boolean,
  ): void;
}

const SHOP_ITEMS: { item: ShopItem; name: string }[] = [
  { item: "clickUpgrade", name: "Taps" },
  { item: "superBall", name: "Super Ball" },
  { item: "hyperBall", name: "Hyper Ball" },
  { item: "masterBall", name: "Master Ball" },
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
    const art = createBallArt(ball, label);
    const detail = createElement("span", "panel-detail");
    return { ball, detail, button: createButton(() => onSelectBall(ball), art, detail) };
  });
  const quantityButtons = QUANTITIES.map(({ quantity, label }) => {
    return { quantity, button: createButton(() => onSelectQuantity(quantity), label) };
  });
  const shopButtons = SHOP_ITEMS.map(({ item, name }) => {
    const gain = createElement("span", "");
    const icon = item === "clickUpgrade" ? name : createBallArt(item, name);
    const label = createElement("span", "panel-label", icon, gain);
    const detail = createElement("span", "panel-detail");
    return { item, gain, detail, button: createButton(() => onBuy(item), label, detail) };
  });

  parent.append(
    createElement(
      "section",
      "panel",
      createGroup("panel-row is-balls", "Ball utilisée", ballButtons),
      createElement(
        "div",
        "panel-heading",
        createElement("h2", "panel-title", "Boutique"),
        createGroup("panel-quantities", "Quantité", quantityButtons),
      ),
      createGroup("panel-row is-shop", "Boutique", shopButtons),
    ),
  );

  return {
    update(save, pokemon, priceZone, selectedBall, selectedQuantity, fightOver) {
      for (const { ball, detail, button } of ballButtons) {
        const stock = ball === "pokeBall" ? Infinity : save.balls[ball];
        const chance = formatPercent(getCaptureChance(pokemon, ball));
        const count = `×${stock.toLocaleString("fr-FR")}`;
        // The Master Ball never fails: only its stock matters.
        detail.textContent = ball === "masterBall" ? count : `${count} · ${chance}`;
        button.disabled = stock === 0 || (ball === "masterBall" && fightOver);
        button.ariaPressed = String(ball === selectedBall);
      }
      for (const { quantity, button } of quantityButtons) {
        button.ariaPressed = String(quantity === selectedQuantity);
      }
      for (const { item, gain, detail, button } of shopButtons) {
        const count = getPurchaseCount(save, item, priceZone, selectedQuantity);
        const price = getPrice(save, item, priceZone, count);
        gain.textContent = `+${formatGain(item, count)}`;
        detail.textContent = formatMoney(price);
        button.disabled = save.money < price;
      }
    },
  };
}
