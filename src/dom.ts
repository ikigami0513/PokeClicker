import type { Ball, CaptureCount, Pokemon, WildPokemon } from "./types.ts";

/** French names, in the order of display */
export const BALLS: readonly { ball: Ball; label: string }[] = [
  { ball: "pokeBall", label: "Poké Ball" },
  { ball: "superBall", label: "Super Ball" },
  { ball: "hyperBall", label: "Hyper Ball" },
];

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
  return `${import.meta.env.BASE_URL}sprites/${shiny ? "shiny/" : ""}${pokemon.id}.webp`;
}

export function getDetailsUrl(): string {
  return `${import.meta.env.BASE_URL}data/details.json`;
}

export function formatName({ pokemon, shiny }: WildPokemon): string {
  return shiny ? `${pokemon.name} ✨` : pokemon.name;
}

export function formatMoney(amount: number): string {
  return `${amount.toLocaleString("fr-FR")} ₽`;
}

/** Takes a probability from 0 to 1. */
export function formatPercent(value: number): string {
  return value.toLocaleString("fr-FR", { style: "percent" });
}

/** Always shows the given number of decimals. */
export function formatNumber(value: number, decimals: number): string {
  return value.toLocaleString("fr-FR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** Empty if there are no copies */
export function formatCounts({ normal, shiny }: CaptureCount): string {
  const parts: string[] = [];
  if (normal > 0) parts.push(`×${normal.toLocaleString("fr-FR")}`);
  if (shiny > 0) parts.push(`✨${shiny.toLocaleString("fr-FR")}`);
  return parts.join(" ");
}
