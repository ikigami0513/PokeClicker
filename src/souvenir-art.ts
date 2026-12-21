// Original drawings of the souvenirs: one object per biome. The CSS gives them the colors of the
// region.
import type { BiomeId } from "./biomes.ts";
import { createElement } from "./dom.ts";
import type { Souvenir } from "./types.ts";

const PETALS = [0, 72, 144, 216, 288]
  .map(
    (angle) =>
      `<ellipse class="primary" cx="32" cy="15.5" rx="5.6" ry="7" transform="rotate(${angle} 32 24)"/>`,
  )
  .join("");

/** Content of a 64 × 64 drawing. Without a class, a shape is only an outline. */
const DRAWINGS: Record<BiomeId, string> = {
  // Pressed flower
  meadow: `
    <ellipse class="ring" cx="32" cy="31" rx="23" ry="27.5"/>
    <path d="M32 28v21"/>
    <path class="secondary" d="M32 45c-8 1-11-3-12-8 7-1 11 2 12 8zM32 42c7 0 10-3 11-8-7 0-11 3-11 8z"/>
    ${PETALS}
    <circle class="accent" cx="32" cy="24" r="4.6"/>
    <path class="accent" d="M32 55l-10-5v11zM32 55l10-5v11z"/>`,
  // Lantern
  forest: `
    <circle cx="32" cy="8" r="5"/>
    <path class="secondary" d="M24 13h16l9 11H15z"/>
    <path class="primary" d="M18 24h28v28H18z"/>
    <path class="accent" d="M24 28h16v20H24z"/>
    <path class="primary" d="M32 31c5 5 5 8 5 9a5 5 0 0 1-10 0c0-2 3-3 5-9z"/>
    <path class="secondary" d="M14 52h36v8H14z"/>`,
  // Scallop shell with a pearl
  shore: `
    <path class="secondary" d="M22 48h20l5 10H17z"/>
    <path class="primary" d="M32 52C16 48 6 38 6 26c3-5 7-6 10-4 1-8 6-11 10-9 3-6 9-6 12 0 4-2 9 1 10 9 3-2 7-1 10 4 0 12-10 22-26 26z"/>
    <path class="secondary-line" d="M32 50V13M30 50L20 17M34 50l10-33M28 50L10 26M36 50l18-24"/>
    <circle class="accent" cx="32" cy="50" r="6.5"/>`,
  // Ticket
  city: `
    <g transform="rotate(-8 32 32)">
      <path class="primary" d="M5 17h54v9a6 6 0 0 0 0 12v9H5v-9a6 6 0 0 0 0-12z"/>
      <path class="secondary" d="M44 17h15v9a6 6 0 0 0 0 12v9H44z"/>
      <path stroke-dasharray="1 5" d="M44 20v25"/>
      <path class="accent-line" d="M14 21.5h25v21H14z"/>
      <path class="accent" d="M26.5 23.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>
    </g>`,
  // Crystals
  cave: `
    <g transform="rotate(-24 20 52)">
      <path class="primary" d="M20 22l-7 9v23h7z"/>
      <path class="secondary" d="M20 22l7 9v23h-7z"/>
    </g>
    <g transform="rotate(24 44 52)">
      <path class="primary" d="M44 22l-7 9v23h7z"/>
      <path class="secondary" d="M44 22l7 9v23h-7z"/>
    </g>
    <path class="primary" d="M32 4L22 17v37h10z"/>
    <path class="secondary" d="M32 4l10 13v37H32z"/>
    <path class="accent-line" d="M27 20v14M15 34l2 6"/>
    <path class="accent" d="M52 7l1.8 4.2L58 13l-4.2 1.8L52 19l-1.8-4.2L46 13l4.2-1.8z"/>
    <path class="secondary" d="M10 54h44l-5 7H15z"/>`,
  // Pennant on a peak
  mountain: `
    <path class="secondary" d="M3 60l15-19 6 5 6-9 8 9 6-4 17 18z"/>
    <path d="M30 5v36"/>
    <path class="primary" d="M30 7h30l-9 9.5 9 9.5H30z"/>
    <path class="accent" d="M36 7h6v19h-6z"/>
    <circle class="accent" cx="30" cy="5" r="2.5"/>`,
  // Message in a bottle
  sea: `
    <g transform="rotate(18 32 34)">
      <path class="secondary" d="M27 3h10v9H27z"/>
      <path class="primary" d="M26 11h12v9c9 3 14 10 14 19a20 20 0 0 1-40 0c0-9 5-16 14-19z"/>
      <path class="secondary-area" d="M14 45a18.7 18.7 0 0 0 36 0c-10 5-26 5-36 0z"/>
      <path class="accent" d="M22 31h20v12H22z"/>
      <circle class="accent" cx="22" cy="37" r="6"/>
      <path d="M22 37h1M32 35h6M32 39h6"/>
      <path class="accent-line" d="M18 32c1-3 3-5 5-6"/>
    </g>`,
};

/** Hidden from screen readers: the name goes next to it. Gray if it is not owned. */
export function createSouvenirArt({ region, biome }: Souvenir, owned = true): HTMLSpanElement {
  const art = createElement("span", `souvenir-art ${owned ? `is-${region}` : ""}`);
  art.ariaHidden = "true";
  // Only the constants above: no text from the player or from the save
  art.innerHTML = `<svg viewBox="0 0 64 64">${DRAWINGS[biome]}</svg>`;
  return art;
}
