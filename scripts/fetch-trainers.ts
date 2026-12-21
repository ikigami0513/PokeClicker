// Downloads the artworks of the trainer cards from Poképédia into public/trainers, as WebP images.
// Requires ImageMagick (the "magick" command). An image already there is kept, so one put by hand
// is safe: to download it again, delete it first.
// Usage: npm run trainers
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { trainers } from "../src/trainers.ts";
import type { Trainer } from "../src/types.ts";
import {
  convertToWebp,
  download,
  fetchJson,
  getProperty,
  requireText,
  writeFileAtomic,
} from "./download.ts";

const API_URL = "https://www.pokepedia.fr/api.php";
/** Few, to go easy on the site */
const MAX_CONCURRENT_REQUESTS = 3;
/** The API takes up to 50 titles at once. */
const TITLES_PER_REQUEST = 40;
/** The site reduces the image to this size: some originals weigh several megabytes. */
const DOWNLOAD_SIZE = 600;
const MAX_HEIGHT = 400;

const TRAINERS_DIR = fileURLToPath(new URL("../public/trainers", import.meta.url));

function getPath({ id }: Trainer): string {
  return `${TRAINERS_DIR}/${id}.webp`;
}

function getTitle({ artwork }: Trainer): string {
  return `Fichier:${artwork}`;
}

function getList(value: unknown, key: string): unknown[] {
  const list = getProperty(value, key);
  return Array.isArray(list) ? list : [];
}

/** Addresses of the reduced images, by title. A file that does not exist is left out. */
async function fetchImageUrls(titles: readonly string[]): Promise<Map<string, string>> {
  const parameters = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    redirects: "1",
    prop: "imageinfo",
    iiprop: "url",
    iiurlwidth: String(DOWNLOAD_SIZE),
    iiurlheight: String(DOWNLOAD_SIZE),
    titles: titles.join("|"),
  });
  const query = getProperty(await fetchJson(`${API_URL}?${parameters}`), "query");
  const urls = new Map<string, string>();
  for (const page of getList(query, "pages")) {
    const info = getList(page, "imageinfo")[0];
    if (info === undefined) continue;
    const title = requireText(getProperty(page, "title"), "title of an artwork");
    urls.set(title, requireText(getProperty(info, "thumburl"), `address of "${title}"`));
  }
  // A renamed file is found under its new title.
  for (const redirect of getList(query, "redirects")) {
    const url = urls.get(requireText(getProperty(redirect, "to"), "new title of an artwork"));
    const title = requireText(getProperty(redirect, "from"), "old title of an artwork");
    if (url !== undefined) urls.set(title, url);
  }
  return urls;
}

async function main(): Promise<void> {
  await mkdir(TRAINERS_DIR, { recursive: true });
  const missing = trainers.filter((trainer) => !existsSync(getPath(trainer)));

  const urls = new Map<string, string>();
  for (let start = 0; start < missing.length; start += TITLES_PER_REQUEST) {
    const titles = missing.slice(start, start + TITLES_PER_REQUEST).map(getTitle);
    for (const [title, url] of await fetchImageUrls(titles)) urls.set(title, url);
  }

  const failures: string[] = [];
  let nextIndex = 0;
  let downloaded = 0;

  // Each worker sends one request at a time, so the worker count caps concurrency.
  async function worker(): Promise<void> {
    while (nextIndex < missing.length) {
      const trainer = missing[nextIndex++];
      try {
        const url = urls.get(getTitle(trainer));
        if (url === undefined) throw new Error(`No file "${trainer.artwork}" on Poképédia`);
        const image = await convertToWebp(await download(url), MAX_HEIGHT);
        await writeFileAtomic(getPath(trainer), image);
        downloaded++;
        if (downloaded % 50 === 0) console.log(`${downloaded}/${missing.length}`);
      } catch (error) {
        failures.push(`${trainer.id}.webp: ${error instanceof Error ? error.message : error}`);
      }
    }
  }
  await Promise.all(Array.from({ length: MAX_CONCURRENT_REQUESTS }, worker));

  console.log(
    `Done: ${downloaded} new artworks, ${trainers.length - missing.length} already there`,
  );
  if (failures.length === 0) return;
  // The game shows the emblematic Pokémon instead.
  console.error(`${failures.length} missing artworks:\n${failures.toSorted().join("\n")}`);
  process.exitCode = 1;
}

await main();
