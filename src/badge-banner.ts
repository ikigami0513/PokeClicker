// Announcement of the new badges, over the top of any view. The taps go through it.
import type { Badge } from "./badges.ts";
import { createElement } from "./dom.ts";

const BANNER_DURATION_MS = 4000;
/** The last badges can come together, and their names would cover the screen. */
const MAX_NAMES = 3;

export interface BadgeBanner {
  /** Does nothing without a badge. The badges still on display stay. */
  show(newBadges: readonly Badge[]): void;
}

export function formatNewBadges(badges: readonly Badge[]): string {
  const names = badges.slice(0, MAX_NAMES).map(({ name }) => name);
  const others = badges.length - names.length;
  const list = `${names.join(", ")}${others > 0 ? ` et ${others} de plus` : ""}`;
  return badges.length > 1
    ? `${badges.length} nouveaux badges : ${list}`
    : `Nouveau badge : ${list}`;
}

export function createBadgeBanner(parent: HTMLElement): BadgeBanner {
  // Always in the page, so that screen readers announce its changes
  const banner = createElement("div", "badge-banner");
  banner.role = "status";
  parent.append(banner);
  let shown: Badge[] = [];
  let timer: number | undefined;

  return {
    show(newBadges) {
      if (newBadges.length === 0) return;
      shown = [...shown, ...newBadges];
      banner.replaceChildren(createElement("p", "badge-banner-text", formatNewBadges(shown)));
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        shown = [];
        banner.replaceChildren();
      }, BANNER_DURATION_MS);
    },
  };
}
