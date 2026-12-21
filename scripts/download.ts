// Shared by the scripts that download data and images. The images need ImageMagick (the "magick"
// command).
import { execFile } from "node:child_process";
import { rename, writeFile } from "node:fs/promises";
import { promisify } from "node:util";

const REQUEST_TIMEOUT_MS = 30_000;
const WEBP_QUALITY = 75;

const execFileAsync = promisify(execFile);

/** Downloads a resource completely. Any failure mentions the URL. */
export async function download(url: string): Promise<Buffer> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  } catch (error) {
    throw new Error(`Request failed: ${url}`, { cause: error });
  }
}

export async function fetchJson(url: string): Promise<unknown> {
  const body = await download(url);
  try {
    return JSON.parse(body.toString("utf8"));
  } catch (error) {
    throw new Error(`Invalid JSON: ${url}`, { cause: error });
  }
}

/** Writes to a temporary file first, so an interrupted write never looks complete. */
export async function writeFileAtomic(path: string, data: string | Buffer): Promise<void> {
  const temporaryPath = `${path}.tmp`;
  await writeFile(temporaryPath, data);
  await rename(temporaryPath, path);
}

/** Reads a property of an untyped API value, or undefined if it does not exist. */
export function getProperty(value: unknown, key: string): unknown {
  if (typeof value !== "object" || value === null) return undefined;
  return Object.getOwnPropertyDescriptor(value, key)?.value;
}

export function requireText(value: unknown, label: string): string {
  if (typeof value !== "string" || value === "") throw new Error(`Missing ${label}`);
  return value;
}

/** Keeps the size of the image, unless it is higher than the given height. */
export async function convertToWebp(png: Buffer, maxHeight?: number): Promise<Buffer> {
  const resize = maxHeight === undefined ? [] : ["-resize", `x${maxHeight}>`];
  const conversion = execFileAsync(
    "magick",
    ["png:-", "-strip", ...resize, "-quality", String(WEBP_QUALITY), "webp:-"],
    { encoding: "buffer" },
  );
  // If magick stops early, its own error below says more than the broken pipe.
  conversion.child.stdin?.on("error", () => {});
  conversion.child.stdin?.end(png);
  return (await conversion).stdout;
}
