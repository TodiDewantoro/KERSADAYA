import "server-only";

import { unstable_cache } from "next/cache";

import kabupaten from "@/data/kabupaten.json";
import { PROVINCES } from "@/lib/data";

export type Hazard = {
  id: string;
  type: string;
  date: string; // ISO
  source: "BMKG" | "GDACS";
  url: string;
  place: string; // the source's own description of where it happened
  kode_wilayah: string | null; // null = lokasi tidak pasti
  lat: number;
  lng: number;
};
export type HazardFeed = {
  fetched_at: string | null;
  hazards: Hazard[];
  sources: { name: string; ok: boolean }[];
};

const REFRESH = Number(process.env.KERSADAYA_REFRESH_SECONDS ?? 86400); // daily by default
const WINDOW_DAYS = Number(process.env.KERSADAYA_HAZARD_DAYS ?? 30);
const BMKG = "https://data.bmkg.go.id/DataMKG/TEWS/";
// Readers get BMKG's web page, not the data file behind it. BMKG has a page per quake too, but its
// number is not in the data, so these are the lists. GDACS's feed writes "&" as "&amp;", which its site rejects.
// Applied to the stored history as well, so old links are fixed.
export const readableUrl = (url: string) =>
  url.startsWith(BMKG) ? `https://www.bmkg.go.id/gempabumi/${url.endsWith("gempadirasakan.json") ? "gempabumi-dirasakan" : "gempabumi-m5"}` : url.replace(/&amp;/g, "&");
const KAB = kabupaten as { kode: string; nama: string; bbox: number[] | null; rings: number[][][] }[];

/* ---------- Location: kabupaten only (rule 4) ---------- */

function inRing(x: number, y: number, ring: number[][]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function kodeAt(lng: number, lat: number): string | null {
  for (const k of KAB) {
    if (!k.bbox || lng < k.bbox[0] || lat < k.bbox[1] || lng > k.bbox[2] || lat > k.bbox[3]) continue;
    if (k.rings.some((r) => inRing(lng, lat, r))) return k.kode;
  }
  return null;
}

const norm = (s: string) => s.toLowerCase().replace(/^(kabupaten|kab\.?|kota administrasi|kota)[\s-]+/, "").replace(/[^a-z]/g, "");

// BMKG names a reference kabupaten for offshore quakes ("87 km Tenggara PACITAN-JATIM").
// Use it only when exactly one kabupaten/kota has that name; otherwise leave it uncertain.
export function kodeByName(name: string): string | null {
  const n = norm(name);
  if (!n) return null;
  const hits = KAB.filter((k) => norm(k.nama) === n);
  return hits.length === 1 ? hits[0].kode : null;
}

// A place named by AI: the exact name ("Kota Kupang") first, then the bare name narrowed by province.
// Anything not exactly one kabupaten/kota stays null ("lokasi tidak pasti").
export function kodeByPlace(name: string, province?: string): string | null {
  const full = name.trim().toLowerCase().replace(/^kab\.?\s+/, "kabupaten ");
  const exact = KAB.filter((k) => k.nama.toLowerCase() === full);
  if (exact.length === 1) return exact[0].kode;
  const prov = province ? Object.entries(PROVINCES).find(([, v]) => v.toLowerCase() === province.trim().toLowerCase())?.[0] : undefined;
  const hits = KAB.filter((k) => norm(k.nama) === norm(name) && (!prov || k.kode.startsWith(`${prov}.`)));
  return hits.length === 1 ? hits[0].kode : null;
}

export const kabNames = () => KAB.map((k) => k.nama);
export const kabName = (kode: string) => KAB.find((k) => k.kode === kode)?.nama ?? kode;

/* ---------- Sources ---------- */

async function getJSON(url: string, timeoutMs = 8000) {
  // GDACS stalls requests that carry Node's default User-Agent.
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
    headers: { "User-Agent": "KERSADAYA-prototype/0.1" },
  });
  if (res.status === 204) return null;
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

// "87 km Tenggara PACITAN-JATIM" -> "PACITAN"; "... di laut 82 km Selatan Tanggamus" -> "Tanggamus";
// "... 47 km utara Ruteng, Manggarai" -> "Manggarai".
const DIRECTION = /^((utara|selatan|timur|barat|laut|daya|tenggara|timurlaut|baratlaut|baratdaya)\s+)+/i;
export function referencePlace(wilayah: string) {
  // "47 km utara Ruteng, Manggarai": the kabupaten comes after the town.
  const after = (wilayah.split(/\bkm\s+/i).pop() ?? "").split(",").pop() ?? "";
  return after.replace(DIRECTION, "").replace(/^KAB-/, "").replace(/-[A-Z]+$/, "").replace(/-/g, " ").trim();
}

type BmkgQuake = { DateTime: string; Coordinates: string; Magnitude: string; Wilayah: string };

async function fetchBMKG(): Promise<Hazard[]> {
  // Two calls per refresh; well under BMKG's 60 requests/minute limit.
  const feeds = await Promise.all(["gempaterkini.json", "gempadirasakan.json"].map((f) => getJSON(BMKG + f)));
  const seen = new Map<string, Hazard>();
  feeds.forEach((d, i) => {
    const list = d?.Infogempa?.gempa;
    for (const g of (Array.isArray(list) ? list : list ? [list] : []) as BmkgQuake[]) {
      if (seen.has(g.DateTime)) continue;
      const [lat, lng] = g.Coordinates.split(",").map(Number);
      const ref = referencePlace(g.Wilayah);
      seen.set(g.DateTime, {
        id: `bmkg-${g.DateTime}`,
        type: `Gempa M${g.Magnitude.replace(".", ",")}`,
        date: g.DateTime,
        source: "BMKG",
        url: BMKG + (i === 0 ? "gempaterkini.json" : "gempadirasakan.json"),
        place: g.Wilayah,
        kode_wilayah: kodeAt(lng, lat) ?? kodeByName(ref),
        lat,
        lng,
      });
    }
  });
  return [...seen.values()];
}

const GDACS_TYPE: Record<string, string> = {
  EQ: "Gempa", TC: "Siklon tropis", FL: "Banjir", VO: "Gunung api", DR: "Kekeringan", WF: "Kebakaran hutan", TS: "Tsunami",
};
const ALERT: Record<string, string> = { Green: "hijau", Orange: "oranye", Red: "merah" };

// GDACS RSS lists every current event worldwide. Its search API is often very slow, so we use the feed.
async function fetchGDACS(): Promise<Hazard[]> {
  const res = await fetch("https://www.gdacs.org/xml/rss.xml", {
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
    headers: { "User-Agent": "KERSADAYA-prototype/0.1" },
  });
  if (!res.ok) throw new Error(`GDACS RSS: HTTP ${res.status}`);
  const xml = await res.text();
  const tag = (item: string, name: string) =>
    item.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1]?.trim() ?? "";
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
    .map((m) => m[1])
    .filter((it) => tag(it, "gdacs:iso3").split(/[,\s]+/).includes("IDN") || /Indonesia/.test(tag(it, "gdacs:country")))
    .map((it) => {
      const [lat, lng] = tag(it, "georss:point").split(/\s+/).map(Number);
      const type = tag(it, "gdacs:eventtype");
      const alert = tag(it, "gdacs:alertlevel");
      return {
        id: `gdacs-${type}-${tag(it, "gdacs:eventid")}`,
        type: `${GDACS_TYPE[type] ?? type} (peringatan ${ALERT[alert] ?? alert})`,
        // Latest activity, so an event that is still going on counts as recent.
        date: new Date(tag(it, "gdacs:todate") || tag(it, "gdacs:fromdate")).toISOString(),
        source: "GDACS",
        url: tag(it, "link").replace(/^http:/, "https:"),
        place: tag(it, "title"),
        kode_wilayah: Number.isFinite(lat) && Number.isFinite(lng) ? kodeAt(lng, lat) : null,
        lat,
        lng,
      } satisfies Hazard;
    });
}

/* ---------- Daily cache ---------- */

// Each source is cached on its own for REFRESH seconds. A failed fetch is not cached;
// instead this server waits RETRY_AFTER before trying that source again, so pages stay fast.
const RETRY_AFTER = 3600e3;
const failedAt: Record<string, number> = {};
// Tag on every outside source; /api/refresh expires it so the daily cron refetches everything.
export const SOURCES_TAG = "sources";
export const STORE_TAG = "store";
export const cached = <T>(key: string, fn: () => Promise<T>, tag = SOURCES_TAG) => {
  const get = unstable_cache(fn, [key], { revalidate: REFRESH, tags: [tag] });
  return async () => {
    if (Date.now() - (failedAt[key] ?? 0) < RETRY_AFTER) throw new Error(`${key}: waiting before retry`);
    try {
      return await get();
    } catch (e) {
      failedAt[key] = Date.now();
      throw e;
    }
  };
};
const bmkg = cached("bmkg-v2", async () => ({ at: new Date().toISOString(), items: await fetchBMKG() }));
const gdacs = cached("gdacs-v2", async () => ({ at: new Date().toISOString(), items: await fetchGDACS() }));

export async function getHazards(): Promise<HazardFeed> {
  const [b, g] = await Promise.allSettled([bmkg(), gdacs()]);
  const ok = [b, g].filter((r) => r.status === "fulfilled").map((r) => r.value);
  for (const r of [b, g]) if (r.status === "rejected") console.error("hazards:", r.reason);
  const cutoff = Date.now() - WINDOW_DAYS * 864e5;
  return {
    // Honest freshness: the oldest successful fetch among the sources shown.
    fetched_at: ok.length ? ok.map((r) => r.at).sort()[0] : null,
    hazards: ok
      .flatMap((r) => r.items)
      .filter((h) => new Date(h.date).getTime() >= cutoff)
      .sort((a, z) => z.date.localeCompare(a.date)),
    sources: [
      { name: "BMKG", ok: b.status === "fulfilled" },
      { name: "GDACS", ok: g.status === "fulfilled" },
    ],
  };
}
