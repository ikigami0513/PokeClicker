import type { StarId } from "./game.ts";
import { TYPE_NAMES } from "./pokemon-types.ts";
import type { TypeId } from "./pokemon-types.ts";
import type { Ball, CaptureCount, Challenge, Pokemon, Trainer, WildPokemon } from "./types.ts";

/** From this amount, the top bar no longer has room for every digit. */
const SHORT_MONEY_THRESHOLD = 100_000_000;

/** French names, in the order of display */
export const BALLS: readonly { ball: Ball; label: string }[] = [
  { ball: "pokeBall", label: "Poké Ball" },
  { ball: "superBall", label: "Super Ball" },
  { ball: "hyperBall", label: "Hyper Ball" },
  { ball: "masterBall", label: "Master Ball" },
];

/** French names of the stars of a zone */
export const STAR_NAMES: Record<StarId, string> = {
  species: "Espèces",
  legendaries: "Légendaires",
  shiny: "Espèces en shiny",
};

/** French name of a challenge, short enough for the line above the fight */
export function getChallengeName(challenge: Challenge): string {
  return challenge.kind === "giantBoss" ? "Boss géant" : `Type ${TYPE_NAMES[challenge.type]}`;
}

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

export interface FilterOption<T> {
  value: T;
  label: string;
  /** Title shown above the options that follow each other with the same one */
  group?: string;
}

/** Native list, whose first option is chosen at the start. The label is only read aloud. */
export function createFilter<T>(
  label: string,
  options: readonly FilterOption<T>[],
  onChoose: (value: T) => void,
): HTMLSelectElement {
  const select = createElement("select", "filter");
  let optionGroup: HTMLOptGroupElement | null = null;
  for (const { label, group } of options) {
    const option = createElement("option", "", label);
    if (group === undefined) {
      select.append(option);
      continue;
    }
    if (optionGroup?.label !== group) {
      optionGroup = createElement("optgroup", "");
      optionGroup.label = group;
      select.append(optionGroup);
    }
    optionGroup.append(option);
  }
  select.ariaLabel = label;
  select.addEventListener("change", () => onChoose(options[select.selectedIndex].value));
  return select;
}

/** Badges in the color of each type, to put in a list of class "types" */
export function createTypeBadges(types: readonly TypeId[]): HTMLLIElement[] {
  return types.map((type) => createElement("li", `badge type-${type}`, TYPE_NAMES[type]));
}

export function getSpriteUrl(pokemon: Pokemon, shiny: boolean): string {
  return `${import.meta.env.BASE_URL}sprites/${shiny ? "shiny/" : ""}${pokemon.id}.webp`;
}

export function getArtworkUrl({ id }: Trainer): string {
  return `${import.meta.env.BASE_URL}trainers/${id}.webp`;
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

/**
 * For the top bar: shortened from 100 M₽, such as "117,4 M₽". Rounded down, so that it never
 * shows more than the player has.
 */
export function formatShortMoney(amount: number): string {
  if (amount < SHORT_MONEY_THRESHOLD) return formatMoney(amount);
  const short = amount.toLocaleString("fr-FR", {
    notation: "compact",
    maximumFractionDigits: 1,
    roundingMode: "trunc",
  });
  return `${short}₽`;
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

/** Damage multiplier, such as "×1,5" */
export function formatMultiplier(multiplier: number): string {
  return `×${multiplier.toLocaleString("fr-FR", { maximumFractionDigits: 2 })}`;
}

/** Green above ×1 and red below, once rounded like formatMultiplier */
export function markEffectiveness(element: HTMLElement, multiplier: number): void {
  const rounded = Math.round(multiplier * 100) / 100;
  element.classList.toggle("is-effective", rounded > 1);
  element.classList.toggle("is-ineffective", rounded < 1);
}

/** Empty if there are no copies */
export function formatCounts({ normal, shiny }: CaptureCount): string {
  const parts: string[] = [];
  if (normal > 0) parts.push(`×${normal.toLocaleString("fr-FR")}`);
  if (shiny > 0) parts.push(`✨${shiny.toLocaleString("fr-FR")}`);
  return parts.join(" ");
}
