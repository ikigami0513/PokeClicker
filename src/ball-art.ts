// Original drawings of the balls. The CSS gives them their colors.
import { createElement } from "./dom.ts";
import type { Ball } from "./types.ts";

/** Marks on the upper half of a 32 × 32 drawing */
const MARKS: Record<Ball, string> = {
  pokeBall: "",
  superBall: `<path class="mark" d="M5 8l5 5V4.4A14 14 0 0 0 5 8zM27 8l-5 5V4.4A14 14 0 0 1 27 8z"/>`,
  hyperBall: `<path class="mark" d="M8 4.5V16h4V2.6A14 14 0 0 0 8 4.5zM24 4.5V16h-4V2.6a14 14 0 0 1 4 1.9z"/>`,
  masterBall: `
    <circle class="mark" cx="7.5" cy="10" r="3"/>
    <circle class="mark" cx="24.5" cy="10" r="3"/>
    <path class="letter" d="M12.5 10V5l3.5 3.5L19.5 5v5"/>`,
};

/** The name is only for the screen readers. */
export function createBallArt(ball: Ball, name: string): HTMLSpanElement {
  const art = createElement("span", `ball-art is-${ball}`);
  art.role = "img";
  art.ariaLabel = name;
  // Only the constants above: no text from the player or from the save
  art.innerHTML = `<svg viewBox="0 0 32 32">
    <circle class="lower" cx="16" cy="16" r="14"/>
    <path class="upper" d="M2 16a14 14 0 0 1 28 0z"/>
    ${MARKS[ball]}
    <circle class="outline" cx="16" cy="16" r="14"/>
    <path class="outline" d="M2 16h28"/>
    <circle class="button" cx="16" cy="16" r="4"/>
  </svg>`;
  return art;
}
