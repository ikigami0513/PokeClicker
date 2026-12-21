// List of the badges, family by family. The rules are in badges.ts.
import { BADGE_FAMILIES } from "./badges.ts";
import type { Badge, BadgeFamily } from "./badges.ts";
import { createElement } from "./dom.ts";

export interface BadgesScreen {
  show(badges: readonly Badge[]): void;
}

/** Title and condition, in French */
const FAMILY_TEXTS: Record<BadgeFamily, { title: string; condition: string }> = {
  pokedex: { title: "Pokédex", condition: "Capture ce nombre d'espèces." },
  region: {
    title: "Régions",
    condition: "Capture toutes les espèces de la région, sans compter les légendaires.",
  },
  type: {
    title: "Types",
    condition: "Capture toutes les espèces du type, légendaires compris.",
  },
  shiny: { title: "Shiny", condition: "Obtiens ce nombre d'espèces en shiny." },
  legendary: { title: "Légendaires", condition: "Capture ce nombre d'espèces légendaires." },
  star: { title: "Étoiles", condition: "Gagne ce nombre d'étoiles dans les zones." },
  album: {
    title: "Album",
    condition:
      "Obtiens toutes les cartes de la région. Pour l'album brillant, rends brillantes les cartes de toutes les régions.",
  },
};

/** The shape shows the family, and the color the type or the level. Gray until it is earned. */
function createMedal({ family, level, type, earned }: Badge): HTMLElement {
  const hasNumber = family === "region" || family === "album";
  const color = type === undefined ? `level-${level}` : `type-${type}`;
  const face = createElement(
    "span",
    `medal-face ${earned ? color : "is-missing"}`,
    hasNumber ? String(level) : "",
  );
  const medal = createElement("span", `medal is-${family}`, face);
  medal.ariaHidden = "true";
  return medal;
}

function createBadgeCell(badge: Badge): HTMLLIElement {
  const { name, count, required, earned } = badge;
  const progress = createElement(
    "span",
    "badge-progress",
    earned ? "Obtenu" : `${count} / ${required}`,
  );
  progress.classList.toggle("is-earned", earned);
  return createElement(
    "li",
    "grid-item badge-cell",
    createMedal(badge),
    createElement("span", "badge-name", name),
    progress,
  );
}

function createHeading(family: BadgeFamily): HTMLLIElement {
  const { title, condition } = FAMILY_TEXTS[family];
  return createElement(
    "li",
    "grid-heading",
    createElement("h2", "grid-title", title),
    createElement("p", "badge-condition", condition),
  );
}

export function createBadgesScreen(parent: HTMLElement): BadgesScreen {
  const earnedText = createElement("p", "");
  const progressFill = createElement("div", "progress-fill");
  const grid = createElement("ul", "grid badge-grid");
  parent.append(
    createElement(
      "section",
      "progress",
      createElement(
        "div",
        "progress-texts",
        createElement("h1", "badge-title", "Badges"),
        earnedText,
      ),
      createElement("div", "progress-bar", progressFill),
    ),
    grid,
  );

  return {
    show(badges) {
      const earned = badges.filter((badge) => badge.earned).length;
      earnedText.textContent = `${earned} / ${badges.length}`;
      progressFill.style.transform = `scaleX(${earned / badges.length})`;
      grid.replaceChildren(
        ...BADGE_FAMILIES.flatMap((family) => [
          createHeading(family),
          ...badges.filter((badge) => badge.family === family).map(createBadgeCell),
        ]),
      );
      grid.scrollTop = 0;
    },
  };
}
