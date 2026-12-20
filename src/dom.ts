import type { Pokemon, WildPokemon } from "./types.ts";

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

export function formatName({ pokemon, shiny }: WildPokemon): string {
  return shiny ? `${pokemon.name} ✨` : pokemon.name;
}

export function formatMoney(amount: number): string {
  return `${amount.toLocaleString("fr-FR")} ₽`;
}
