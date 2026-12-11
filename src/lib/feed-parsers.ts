// Parsers for partner pages and feeds. Pure functions (no fetch, no server-only), so they can be tested.

import { text } from "@/lib/text";

export type TickerItem = {
  type: "opportunity" | "event" | "resource" | "campaign" | "disaster";
  title: string;
  deadline: string; // ISO date the site states, or "" when it states none
  date?: string; // publication date, shown when there is no deadline
  source: string;
  url: string;
  provinces?: string[];
  access?: string; // how to join or open it
  is_sample?: boolean;
};

export type LearningItem = {
  title: string;
  category: string; // ILRH A–H
  region: string;
  source: string;
  url: string;
  id?: string;
  date?: string; // publication date
  summary?: string;
  sensitive?: boolean;
  is_sample?: boolean;
};

// Calendar date in WIB, so "today" matches what Indonesian readers see.
export const wibDate = (d: Date) => new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 10);
const addDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);

// galangdaya.id/galang_daya: server-rendered campaign cards. "N hari lagi" becomes a deadline date;
// a card without it (ended, or no end date) is left out.
export function parseGalangdaya(html: string, now: Date): TickerItem[] {
  const today = wibDate(now);
  return html
    .split('<article class="gd-card')
    .slice(1)
    .flatMap((card) => {
      const link = /<h3 class="gd-card-title"><a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(card);
      const days = /(\d+) hari lagi/.exec(card);
      if (!link || !days) return [];
      return [{ type: "campaign" as const, title: text(link[2]), deadline: addDays(today, Number(days[1])), source: "galangdaya", url: link[1] }];
    });
}

// Event pages (lokadaya.id, Modern Events Calendar) carry schema.org JSON-LD with the event dates.
export function parseEventDate(html: string): string | null {
  return /"startDate":\s*"(\d{4}-\d{2}-\d{2})/.exec(html)?.[1] ?? null;
}

// lokadaya.id download categories → ILRH resource category (A–H). Unknown topics are E.
const DOWNLOAD_CATEGORY: Record<number, string> = {
  879: "D", // Arsip Kajian
  908: "D", // Studi dan Riset
  902: "A", // Mobilisasi Sumber Daya
  916: "A", // Pendanaan Lestari
  904: "C", // Keuangan Nirlaba
  910: "C", // Tata Kelola Organisasi
  914: "F", // Kemitraan Publik-Swasta-Komunitas
};
export const downloadCategory = (ids: number[]) => ids.map((i) => DOWNLOAD_CATEGORY[i]).find(Boolean) ?? "E";

// Strip tracking/cache-busting query strings (lokadaya adds ?tmstv=…).
export const cleanUrl = (u: string) => u.split("?")[0];

// Live items replace a source's sample items; sources without a live feed keep theirs, labelled.
export function mergeWithSamples<T extends { source: string }>(live: T[], samples: T[]): (T & { is_sample?: boolean })[] {
  const liveSources = new Set(live.map((x) => x.source));
  return [...live, ...samples.filter((s) => !liveSources.has(s.source)).map((s) => ({ ...s, is_sample: true }))];
}
