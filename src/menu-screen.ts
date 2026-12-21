// Display of the menu: player's own card, album of cards, badges, souvenirs, export and import of
// the game. The rules are in profile.ts, badges.ts and save.ts.
import { getBadges } from "./badges.ts";
import { createElement, formatMoney } from "./dom.ts";
import { getCardProgress, getPokedexProgress, isSouvenirOwned } from "./game.ts";
import { getProfileCard } from "./profile.ts";
import { formatSave, parseSave } from "./save.ts";
import type { Pokemon, SaveData, Souvenir, Trainer } from "./types.ts";

/** Time left to the browser to read the exported file before it is freed */
const FILE_LIFETIME_MS = 60_000;

export interface MenuScreen {
  /** The replaced game is null if there is none to take back. */
  show(save: SaveData, replaced: SaveData | null): void;
}

function createButton(label: string, onClick: () => void): HTMLButtonElement {
  const button = createElement("button", "panel-button", label);
  button.type = "button";
  button.addEventListener("click", onClick);
  return button;
}

function createMessage(): HTMLParagraphElement {
  const message = createElement("p", "menu-message");
  message.role = "status";
  return message;
}

function showMessage(element: HTMLElement, text: string, isError = false): void {
  element.textContent = text;
  element.classList.toggle("is-error", isError);
}

function downloadSave(save: SaveData): void {
  const url = URL.createObjectURL(new Blob([formatSave(save)], { type: "application/json" }));
  const link = createElement("a", "");
  link.href = url;
  // Swedish dates are written YYYY-MM-DD, in local time unlike toISOString.
  link.download = `pokeclicker-${new Date().toLocaleDateString("sv-SE")}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), FILE_LIFETIME_MS);
}

export function createMenuScreen(
  parent: HTMLElement,
  pokedex: readonly Pokemon[],
  trainers: readonly Trainer[],
  souvenirs: readonly Souvenir[],
  onOpenProfile: () => void,
  onOpenAlbum: () => void,
  onOpenBadges: () => void,
  onOpenSouvenirs: () => void,
  /** Returns false if the game could not be saved. */
  onImport: (imported: SaveData) => boolean,
): MenuScreen {
  let current: SaveData | null = null;
  let replacedGame: SaveData | null = null;

  const profileText = createElement("p", "menu-note");
  const profileBox = createElement(
    "section",
    "menu-box",
    createElement("h2", "menu-title", "Ma carte"),
    profileText,
    createButton("Voir ma carte", onOpenProfile),
  );

  const albumText = createElement("p", "menu-note");
  const albumBox = createElement(
    "section",
    "menu-box",
    createElement("h2", "menu-title", "Cartes de dresseurs"),
    albumText,
    createButton("Ouvrir l'album", onOpenAlbum),
  );

  const badgesText = createElement("p", "menu-note");
  const badgesBox = createElement(
    "section",
    "menu-box",
    createElement("h2", "menu-title", "Badges"),
    badgesText,
    createButton("Voir les badges", onOpenBadges),
  );

  const souvenirsText = createElement("p", "menu-note");
  const souvenirsBox = createElement(
    "section",
    "menu-box",
    createElement("h2", "menu-title", "Souvenirs de voyage"),
    souvenirsText,
    createButton("Ouvrir la vitrine", onOpenSouvenirs),
  );

  const exportMessage = createMessage();
  // Only shown if the browser refuses the copy
  const exportText = createElement("textarea", "menu-text");
  exportText.readOnly = true;
  exportText.ariaLabel = "Texte de la partie";
  const exportBox = createElement(
    "section",
    "menu-box",
    createElement("h2", "menu-title", "Exporter ma partie"),
    createElement(
      "div",
      "menu-actions",
      createButton("Copier le texte", () => {
        if (current !== null) void copySave(current);
      }),
      createButton("Enregistrer un fichier", () => {
        if (current === null) return;
        downloadSave(current);
        exportText.hidden = true;
        showMessage(exportMessage, "Fichier envoyé dans les téléchargements.");
      }),
    ),
    exportMessage,
    exportText,
  );

  const importMessage = createMessage();
  const importText = createElement("textarea", "menu-text");
  importText.placeholder = "Colle ici le texte d'une partie";
  importText.ariaLabel = "Texte de la partie à importer";
  importText.spellcheck = false;
  // Opened by its button. Any file can be chosen, because some phones hide the .json ones.
  const fileInput = createElement("input", "");
  fileInput.type = "file";
  fileInput.hidden = true;
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (file !== undefined) void readFile(file);
  });
  const restoreButton = createButton("Reprendre la partie remplacée", () => {
    if (replacedGame !== null) askConfirmation(replacedGame);
  });
  const importBox = createElement(
    "section",
    "menu-box",
    createElement("h2", "menu-title", "Importer une partie"),
    importText,
    createElement(
      "div",
      "menu-actions",
      createButton("Vérifier le texte", () => checkText(importText.value)),
      createButton("Choisir un fichier", () => fileInput.click()),
    ),
    fileInput,
    importMessage,
    restoreButton,
  );

  // Takes the place of the other boxes
  const confirmBox = createElement("section", "menu-box");
  const content = createElement(
    "main",
    "menu",
    profileBox,
    albumBox,
    badgesBox,
    souvenirsBox,
    exportBox,
    importBox,
    confirmBox,
  );
  parent.append(content);

  function countSpecies(save: SaveData): number {
    return getPokedexProgress(pokedex, save.collection).caught;
  }

  async function copySave(save: SaveData): Promise<void> {
    const text = formatSave(save);
    try {
      await navigator.clipboard.writeText(text);
      exportText.hidden = true;
      showMessage(exportMessage, "Texte copié.");
    } catch {
      exportText.value = text;
      exportText.hidden = false;
      exportText.select();
      showMessage(exportMessage, "Copie refusée : copie ce texte à la main.", true);
    }
  }

  async function readFile(file: File): Promise<void> {
    try {
      checkText(await file.text());
    } catch {
      showMessage(importMessage, "Ce fichier n'a pas pu être lu.", true);
    }
    // Otherwise, choosing the same file again would do nothing.
    fileInput.value = "";
  }

  function checkText(text: string): void {
    const imported = parseSave(text);
    if (imported === null) {
      showMessage(importMessage, "Partie invalide : rien n'a été changé.", true);
      return;
    }
    askConfirmation(imported);
  }

  function showForms(): void {
    const isNewGame = current === null || countSpecies(current) === 0;
    profileBox.hidden = isNewGame;
    albumBox.hidden = isNewGame;
    badgesBox.hidden = isNewGame;
    souvenirsBox.hidden = isNewGame;
    exportBox.hidden = isNewGame;
    importBox.hidden = false;
    restoreButton.hidden = replacedGame === null;
    confirmBox.hidden = true;
  }

  function createRow(label: string, ...values: string[]): HTMLTableRowElement {
    const header = createElement("th", "", label);
    header.scope = "row";
    return createElement("tr", "", header, ...values.map((value) => createElement("td", "", value)));
  }

  function askConfirmation(imported: SaveData): void {
    if (current === null) return;
    const games = [current, imported];
    const headers = ["", "Actuelle", "Nouvelle"].map((label) => createElement("th", "", label));
    const message = createMessage();
    const confirmButton = createButton("Remplacer ma partie", () => {
      if (onImport(imported)) return;
      showMessage(
        message,
        "Import impossible : le téléphone n'a pas pu enregistrer la partie. Ta partie actuelle n'a pas changé.",
        true,
      );
    });
    confirmButton.classList.add("is-main");
    const note =
      countSpecies(current) === 0
        ? "Le jeu va redémarrer avec cette partie."
        : "Ta partie actuelle sera mise de côté, à la place de la dernière partie remplacée. Un run en cours sera abandonné, mais ses gains sont déjà comptés.";
    confirmBox.replaceChildren(
      createElement("h2", "menu-title", "Remplacer ta partie ?"),
      createElement(
        "table",
        "menu-table",
        createElement("tr", "", ...headers),
        createRow("Argent", ...games.map(({ money }) => formatMoney(money))),
        createRow("Espèces", ...games.map((game) => countSpecies(game).toLocaleString("fr-FR"))),
      ),
      createElement("p", "menu-note", note),
      message,
      createElement("div", "menu-actions", createButton("Annuler", showForms), confirmButton),
    );
    showMessage(importMessage, "");
    profileBox.hidden = true;
    albumBox.hidden = true;
    badgesBox.hidden = true;
    souvenirsBox.hidden = true;
    exportBox.hidden = true;
    importBox.hidden = true;
    confirmBox.hidden = false;
    content.scrollTop = 0;
  }

  return {
    show(save, replaced) {
      current = save;
      replacedGame = replaced;
      const { name, title } = getProfileCard(pokedex, trainers, save);
      profileText.textContent = `${name} · ${title}`;
      const { owned, total } = getCardProgress(trainers, save.cards);
      albumText.textContent = `${owned} / ${total} cartes`;
      const badges = getBadges(pokedex, trainers, save);
      const earned = badges.filter((badge) => badge.earned).length;
      badgesText.textContent = `${earned} / ${badges.length} badges`;
      const bought = souvenirs.filter((souvenir) => isSouvenirOwned(save, souvenir)).length;
      souvenirsText.textContent = `${bought} / ${souvenirs.length} souvenirs`;
      exportText.hidden = true;
      importText.value = "";
      showMessage(exportMessage, "");
      showMessage(importMessage, "");
      showForms();
      content.scrollTop = 0;
    },
  };
}
