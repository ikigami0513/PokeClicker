import type { Pokemon } from "./types.ts";

export function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

export function getSpriteUrl(pokemon: Pokemon, shiny: boolean): string {
  return `/sprites/${shiny ? "shiny/" : ""}${pokemon.id}.png`;
}

export function formatMoney(amount: number): string {
  return `${amount.toLocaleString("fr-FR")} ₽`;
}
