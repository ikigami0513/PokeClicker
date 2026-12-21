// The player's own card, and one page for each of its choices. The rules are in profile.ts.
import { createArtwork } from "./album-screen.ts";
import { BADGE_FAMILIES, getBadges } from "./badges.ts";
import type { Badge } from "./badges.ts";
import { FAMILY_TEXTS, createMedal, getMedalColor } from "./badges-screen.ts";
import { PROFILE_NAME_MAX_LENGTH, SHOWCASE_SIZE } from "./balance.ts";
import type { RegionId } from "./biomes.ts";
import { createElement, getSpriteUrl } from "./dom.ts";
import { isCardOwned, isCardShiny, isCaught } from "./game.ts";
import { DEFAULT_NAME, DEFAULT_TITLE, getProfileCard, getTrainerTitle } from "./profile.ts";
import { createRegionSelector } from "./region-selector.ts";
import { createSouvenirArt } from "./souvenir-art.ts";
import { PROFILE_PAGES } from "./status-bar.ts";
import type { ProfilePage } from "./status-bar.ts";
import type { Collection, Pokemon, Profile, SaveData, Trainer } from "./types.ts";

export interface ProfileScreen {
  /** The page is null for the card itself. */
  show(save: SaveData, page: ProfilePage | null): void;
}

/** Button that opens the page, title of the page and button of the default choice, in French */
const PAGE_TEXTS: Record<ProfilePage, { button: string; title: string; reset: string }> = {
  name: { button: "Pseudo", title: "Mon pseudo", reset: DEFAULT_NAME },
  favorite: { button: "Pokémon", title: "Mon Pokémon", reset: "Par défaut" },
  title: { button: "Titre", title: "Mon titre", reset: DEFAULT_TITLE },
  backdrop: { button: "Décor", title: "Mon décor", reset: "Par défaut" },
  frame: { button: "Cadre", title: "Mon cadre", reset: "Par défaut" },
  showcase: { button: "Cartes", title: "Mes cartes", reset: "Tout retirer" },
};

const DEFAULT_CHOICES: Record<ProfilePage, Partial<Profile>> = {
  name: { name: "" },
  favorite: { favorite: null },
  title: { title: null },
  backdrop: { backdrop: null },
  frame: { frame: null },
  showcase: { showcase: [] },
};

function isDefault(profile: Profile, page: ProfilePage): boolean {
  if (page === "name") return profile.name === "";
  return page === "showcase" ? profile.showcase.length === 0 : profile[page] === null;
}

/** Shiny as soon as the player owns one, like in the Pokédex */
function createSprite(pokemon: Pokemon, collection: Collection): HTMLImageElement {
  const image = createElement("img", "cell-image");
  image.alt = "";
  image.draggable = false;
  // Set before the address, otherwise the image would load at once.
  image.loading = "lazy";
  image.decoding = "async";
  image.addEventListener("load", () => image.classList.add("is-loaded"));
  image.src = getSpriteUrl(pokemon, (collection[pokemon.id]?.shiny ?? 0) > 0);
  return image;
}

function createCardPicture(trainer: Trainer, shiny: boolean): HTMLElement {
  const className = `cell-picture card-picture type-${trainer.type}`;
  const picture = createElement("span", className, createArtwork(trainer));
  picture.classList.toggle("is-shiny", shiny);
  return picture;
}

function createChoice(
  className: string,
  pressed: boolean,
  onClick: () => void,
  ...children: (Node | string)[]
): HTMLButtonElement {
  const button = createElement("button", className, ...children);
  button.type = "button";
  button.ariaPressed = String(pressed);
  button.addEventListener("click", onClick);
  return button;
}

function createCard(
  pokedex: readonly Pokemon[],
  trainers: readonly Trainer[],
  save: SaveData,
): HTMLElement {
  const card = getProfileCard(pokedex, trainers, save);
  const { backdrop, favorite, frame, showcase, souvenir } = card;
  const stats: [string, string][] = [
    ["Espèces", `${card.caught} / ${card.species}`],
    ["Shiny", String(card.shiny)],
    ["Étoiles", `${card.earnedStars} / ${card.stars}`],
    ["Badges", `${card.earnedBadges} / ${card.badges}`],
  ];
  const stage = createElement("div", "profile-stage");
  if (backdrop !== null) {
    stage.append(createElement("div", "profile-trainer", createArtwork(backdrop)));
  }
  if (favorite !== null) {
    const picture = createElement(
      "div",
      "profile-favorite",
      createSprite(favorite, save.collection),
    );
    picture.role = "img";
    picture.ariaLabel = `Pokémon favori : ${favorite.name}`;
    stage.append(picture);
  }
  if (souvenir !== null) {
    const box = createElement("div", "profile-box profile-souvenir", createSouvenirArt(souvenir));
    box.role = "img";
    box.ariaLabel = `Souvenir exposé : ${souvenir.name}`;
    stage.append(box);
  }

  const content = createElement(
    "article",
    `profile-card ${backdrop === null ? "" : `type-${backdrop.type}`}`,
    createElement(
      "header",
      "profile-box",
      createElement("h1", "profile-name", card.name),
      createElement("p", "profile-title", card.title),
    ),
    stage,
    createElement(
      "dl",
      "profile-box profile-stats",
      ...stats.map(([label, value]) =>
        createElement(
          "div",
          "profile-stat",
          createElement("dt", "", label),
          createElement("dd", "profile-value", value),
        ),
      ),
    ),
  );
  content.classList.toggle("is-shiny", backdrop !== null && isCardShiny(save.cards, backdrop));
  if (showcase.length > 0) {
    content.append(
      createElement(
        "ul",
        "profile-showcase",
        ...showcase.map((trainer) =>
          createElement(
            "li",
            "profile-box profile-exposed",
            createCardPicture(trainer, isCardShiny(save.cards, trainer)),
            createElement("span", "cell-name", trainer.name),
          ),
        ),
      ),
    );
  }

  const border = createElement(
    "div",
    `profile-frame ${frame === null ? "" : getMedalColor(frame)}`,
    content,
  );
  if (frame === null) return createElement("div", "profile-holder", border);
  // The family gives its color to the levels of the regions and of the album.
  return createElement("div", `profile-holder is-${frame.family}`, border, createMedal(frame));
}

export function createProfileScreen(
  parent: HTMLElement,
  pokedex: readonly Pokemon[],
  trainers: readonly Trainer[],
  onOpenPage: (page: ProfilePage) => void,
  /** Saves the choice. The pages with a single choice then close. */
  onChoose: (changes: Partial<Profile>, page: ProfilePage) => void,
  onBack: () => void,
): ProfileScreen {
  const cardView = createElement("main", "profile");
  const pageView = createElement("main", "profile-page");
  parent.append(cardView, pageView);
  /** Region on display in the pages, kept from one page to the next */
  let region: RegionId = "kanto";

  function choose(page: ProfilePage, changes: Partial<Profile>): () => void {
    return () => onChoose(changes, page);
  }

  function createNameForm(profile: Profile): HTMLElement {
    const input = createElement("input", "profile-input");
    input.type = "text";
    input.maxLength = PROFILE_NAME_MAX_LENGTH;
    input.value = profile.name;
    input.placeholder = DEFAULT_NAME;
    input.ariaLabel = "Pseudo";
    input.autocomplete = "off";
    input.spellcheck = false;
    const saveButton = createElement("button", "panel-button is-main", "Enregistrer");
    const form = createElement(
      "form",
      "menu-box",
      input,
      createElement(
        "p",
        "menu-note",
        `${PROFILE_NAME_MAX_LENGTH} caractères au maximum. Il reste sur ton appareil.`,
      ),
      saveButton,
    );
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      onChoose({ name: input.value }, "name");
    });
    return form;
  }

  /** Cells of the region on display, or a message if there is none */
  function createRegionList(
    className: string,
    emptyText: string,
    startRegion: RegionId | undefined,
    createItems: (region: RegionId) => HTMLElement[],
  ): HTMLElement[] {
    const holder = createElement("div", "profile-list");
    const selector = createRegionSelector(showRegion);
    function showRegion(chosen: RegionId): void {
      region = chosen;
      selector.show(chosen);
      const items = createItems(chosen).map((item) => createElement("li", "grid-item", item));
      holder.replaceChildren(
        items.length > 0
          ? createElement("ul", className, ...items)
          : createElement("p", "grid-empty", emptyText),
      );
    }
    showRegion(startRegion ?? region);
    return [selector.element, holder];
  }

  function createFavoriteList({ collection, profile }: SaveData): HTMLElement[] {
    const current = pokedex.find(({ id }) => id === profile.favorite);
    return createRegionList(
      "grid",
      "Aucun Pokémon capturé dans cette région.",
      current?.region,
      (shown) =>
        pokedex
          .filter((pokemon) => pokemon.region === shown && isCaught(collection, pokemon.id))
          .map((pokemon) =>
            createChoice(
              "cell",
              pokemon === current,
              choose("favorite", { favorite: pokemon.id }),
              createElement("span", "cell-picture", createSprite(pokemon, collection)),
              createElement("span", "cell-name", pokemon.name),
            ),
          ),
    );
  }

  function createTrainerList(
    className: string,
    cards: SaveData["cards"],
    currentId: string | null | undefined,
    createItem: (trainer: Trainer) => HTMLElement,
  ): HTMLElement[] {
    return createRegionList(
      className,
      "Aucune carte de cette région. Achète des pochettes dans l'album.",
      trainers.find(({ id }) => id === currentId)?.region,
      (shown) =>
        trainers
          .filter((trainer) => trainer.region === shown && isCardOwned(cards, trainer))
          .map(createItem),
    );
  }

  function createTitleList({ cards, profile }: SaveData): HTMLElement[] {
    return createTrainerList("grid profile-titles", cards, profile.title, (trainer) =>
      createChoice(
        "panel-button",
        trainer.id === profile.title,
        choose("title", { title: trainer.id }),
        getTrainerTitle(trainer),
      ),
    );
  }

  function createTrainerChoice(
    trainer: Trainer,
    { cards }: SaveData,
    pressed: boolean,
    onClick: () => void,
  ): HTMLButtonElement {
    const shiny = isCardShiny(cards, trainer);
    return createChoice(
      `cell${shiny ? " is-shiny" : ""}`,
      pressed,
      onClick,
      createCardPicture(trainer, shiny),
      createElement("span", "cell-name card-cell-name", `${trainer.name}${shiny ? " ✨" : ""}`),
    );
  }

  function createBackdropList(save: SaveData): HTMLElement[] {
    const { backdrop } = save.profile;
    return createTrainerList("grid", save.cards, backdrop, (trainer) =>
      createTrainerChoice(
        trainer,
        save,
        trainer.id === backdrop,
        choose("backdrop", { backdrop: trainer.id }),
      ),
    );
  }

  /** The page stays open, so its buttons follow the choices without a new list. */
  function createShowcaseList(save: SaveData, resetButton: HTMLButtonElement): HTMLElement[] {
    const buttons = new Map<string, HTMLButtonElement>();
    const count = createElement("p", "profile-count");

    function update(): void {
      const { showcase } = save.profile;
      count.textContent = `${showcase.length} / ${SHOWCASE_SIZE} cartes exposées`;
      resetButton.ariaPressed = null;
      resetButton.disabled = showcase.length === 0;
      for (const [id, button] of buttons) {
        const chosen = showcase.includes(id);
        button.ariaPressed = String(chosen);
        button.disabled = !chosen && showcase.length >= SHOWCASE_SIZE;
      }
    }

    resetButton.addEventListener("click", update);
    const list = createTrainerList(
      "grid profile-choices",
      save.cards,
      save.profile.showcase[0],
      (trainer) => {
        const button = createTrainerChoice(trainer, save, false, () => {
          const { showcase } = save.profile;
          const next = showcase.includes(trainer.id)
            ? showcase.filter((id) => id !== trainer.id)
            : [...showcase, trainer.id];
          onChoose({ showcase: next }, "showcase");
          update();
        });
        buttons.set(trainer.id, button);
        return button;
      },
    );
    update();
    return [count, ...list];
  }

  function createFrameList(save: SaveData): HTMLElement[] {
    const earned = getBadges(pokedex, trainers, save).filter((badge) => badge.earned);
    if (earned.length === 0) {
      return [createElement("p", "grid-empty", "Gagne un badge pour débloquer son cadre.")];
    }
    const createCell = (badge: Badge): HTMLLIElement =>
      createElement(
        "li",
        "grid-item",
        createChoice(
          "cell",
          badge.id === save.profile.frame,
          choose("frame", { frame: badge.id }),
          createMedal(badge),
          createElement("span", "badge-name", badge.name),
        ),
      );
    const items = BADGE_FAMILIES.flatMap((family) => {
      const badges = earned.filter((badge) => badge.family === family);
      if (badges.length === 0) return [];
      const title = createElement("h3", "grid-title", FAMILY_TEXTS[family].title);
      return [createElement("li", "grid-heading", title), ...badges.map(createCell)];
    });
    return [createElement("ul", "grid badge-grid", ...items)];
  }

  function createPageContent(
    page: ProfilePage,
    save: SaveData,
    resetButton: HTMLButtonElement,
  ): HTMLElement[] {
    switch (page) {
      case "name":
        return [createNameForm(save.profile)];
      case "favorite":
        return createFavoriteList(save);
      case "title":
        return createTitleList(save);
      case "backdrop":
        return createBackdropList(save);
      case "frame":
        return createFrameList(save);
      case "showcase":
        return createShowcaseList(save, resetButton);
    }
  }

  function showPage(page: ProfilePage, save: SaveData): void {
    const { title, reset } = PAGE_TEXTS[page];
    const backButton = createElement("button", "details-back", "‹ Retour");
    backButton.type = "button";
    backButton.addEventListener("click", onBack);
    const resetButton = createChoice(
      "panel-button profile-reset",
      isDefault(save.profile, page),
      choose(page, DEFAULT_CHOICES[page]),
      reset,
    );
    pageView.replaceChildren(
      createElement(
        "div",
        "profile-bar",
        backButton,
        createElement("h2", "profile-page-title", title),
        resetButton,
      ),
      ...createPageContent(page, save, resetButton),
    );
  }

  return {
    show(save, page) {
      cardView.hidden = page !== null;
      pageView.hidden = page === null;
      if (page !== null) {
        showPage(page, save);
        return;
      }
      cardView.replaceChildren(
        createCard(pokedex, trainers, save),
        createElement(
          "div",
          "panel-row profile-actions",
          ...PROFILE_PAGES.map((target) => {
            const button = createElement("button", "panel-button", PAGE_TEXTS[target].button);
            button.type = "button";
            button.addEventListener("click", () => onOpenPage(target));
            return button;
          }),
        ),
      );
    },
  };
}
