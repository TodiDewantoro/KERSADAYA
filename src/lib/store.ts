import "server-only";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { get, put } from "@vercel/blob";

// Small JSON files instead of a database: Vercel Blob (private) when BLOB_READ_WRITE_TOKEN is set,
// otherwise .data/ on local disk for development.
const blobOn = () => !!process.env.BLOB_READ_WRITE_TOKEN;
const LOCAL = path.join(process.cwd(), ".data");

export async function readJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    if (blobOn()) {
      const r = await get(key, { access: "private", useCache: false });
      return r?.stream ? ((await new Response(r.stream).json()) as T) : fallback;
    }
    return JSON.parse(await readFile(path.join(LOCAL, key), "utf8")) as T;
  } catch (e) {
    // Missing file: start fresh. Any other failure throws, so a bad read never overwrites history.
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw e;
  }
}

export async function writeJSON(key: string, data: unknown) {
  const body = JSON.stringify(data);
  if (blobOn()) {
    await put(key, body, { access: "private", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true });
    return;
  }
  await mkdir(path.dirname(path.join(LOCAL, key)), { recursive: true });
  await writeFile(path.join(LOCAL, key), body);
}
