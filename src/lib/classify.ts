// Level, theme, phase and context of partner content, from words in its title and summary.
// Keyword rules until the AI result for a page exists (pipeline.ts). Pure module, tested.

import { ACTORS } from "@/lib/actors";

export type Level = "lokal" | "regional" | "nasional" | "global";
export const LEVELS: { id: Level; label: string; about: string }[] = [
  { id: "lokal", label: "Lokal", about: "Kegiatan tiap jaringan." },
  { id: "regional", label: "Regional", about: "Kegiatan lintas jaringan atau satu lanskap wilayah." },
  { id: "nasional", label: "Nasional", about: "Kebijakan, dialog, dan agenda di tingkat nasional." },
  { id: "global", label: "Global", about: "Kegiatan jaringan di luar Indonesia atau bersama mitra internasional." },
];
export const isLevel = (s: unknown): s is Level => LEVELS.some((l) => l.id === s);

const GLOBAL = /\b(bangkok|jenewa|geneva|manila|new york|asia|asean|internasional|international|global)\b/i;
// "Jakarta" alone is not enough: local activities in DKI Jakarta name it too.
const NATIONAL = /\b(nasional|kementerian|bnpb|bappenas|dpr ri|presiden)\b/i;
const REGIONAL = /\b(regional|lintas (jaringan|provinsi|wilayah)|(sumatera|sumatra) bagian (utara|selatan))\b/i;

// KSO works by landscape (pooled fund), so its content is regional unless it says wider.
export function levelOf(a: { network?: string; title: string; summary?: string }): Level {
  const s = `${a.title} ${a.summary ?? ""}`;
  if (GLOBAL.test(s)) return "global";
  if (NATIONAL.test(s)) return "nasional";
  const named = new Set(ACTORS.filter((n) => new RegExp(`\\b${n}\\b`, n === "LOKADAYA" ? "i" : "").test(s)));
  if (a.network) named.add(a.network as (typeof ACTORS)[number]);
  return a.network === "KSO" || REGIONAL.test(s) || named.size > 1 ? "regional" : "lokal";
}

export type Theme = "gender" | "livelihood" | "wash" | "pengorganisasian" | "advokasi";
export const THEMES: { id: Theme; label: string; words: RegExp }[] = [
  { id: "gender", label: "Penguatan gender", words: /\b(gender|gedsi|perempuan|kbgo?|psea|(pelecehan|eksploitasi) seksual)\b/i },
  { id: "livelihood", label: "Livelihood (penghidupan)", words: /\b(livelihood|penghidupan|usaha|bisnis|pertanian|budidaya|irigasi|ekonomi|umkm|mata pencaharian)\b/i },
  { id: "wash", label: "WASH (air, sanitasi, kebersihan)", words: /\b(wash|air bersih|air minum|sanitasi|higiene|hygiene|kebersihan|jamban)\b/i },
  { id: "pengorganisasian", label: "Pengorganisasian", words: /\b(pengorganisasian|kader|kaderisasi|oms|organisasi masyarakat sipil|komunitas|relawan|jejaring|pemimpin muda|kepemimpinan)\b/i },
  { id: "advokasi", label: "Advokasi kebijakan", words: /\b(advokasi|kebijakan|regulasi|undang-undang|perda|apbd|dprd?|pernyataan sikap|transformasi sistem)\b/i },
];
export const THEME_LABEL = Object.fromEntries(THEMES.map((t) => [t.id, t.label])) as Record<Theme, string>;
export const themesOf = (s: string): Theme[] => THEMES.filter((t) => t.words.test(s)).map((t) => t.id);

// Disaster and social contexts, for the theme x context table.
export type Context = "gempa" | "banjir" | "kekeringan" | "gunungapi" | "konflik" | "disabilitas";
export const CONTEXTS: { id: Context; label: string; words: RegExp }[] = [
  { id: "gempa", label: "Gempa & tsunami", words: /\b(gempa|tsunami|likuefaksi)\b/i },
  { id: "banjir", label: "Banjir & longsor", words: /\b(banjir|longsor)\b/i },
  { id: "kekeringan", label: "Kekeringan", words: /\b(kekeringan|lahan kering|krisis air)\b/i },
  { id: "gunungapi", label: "Gunung api", words: /\b(erupsi|gunung api|gunungapi)\b/i },
  { id: "konflik", label: "Konflik sosial", words: /\bkonflik sosial\b/i }, // "konflik" alone is often about an organisation
  { id: "disabilitas", label: "Disabilitas", words: /\b(disabilitas|difabel)\b/i },
];
export const contextsOf = (s: string): Context[] => CONTEXTS.filter((c) => c.words.test(s)).map((c) => c.id);

// Draft keywords, to be replaced by the programme team's list.
export type Phase = "respons" | "rehab" | "rekon";
export const PHASES: { id: Phase; label: string; days: number; words: RegExp }[] = [
  { id: "respons", label: "Respons", days: 30, words: /\b(respons?|tanggap darurat|evakuasi|posko|pengungsi|bantuan darurat|hibah darurat)\b/i },
  { id: "rehab", label: "Rehabilitasi", days: 365, words: /\b(rehabilitasi|pemulihan|pasca ?(bencana|gempa|banjir)|dukungan psikososial)\b/i },
  { id: "rekon", label: "Rekonstruksi", days: 365, words: /\b(rekonstruksi|pembangunan kembali|hunian tetap|huntap)\b/i },
];
// The latest phase named wins: a recovery post usually mentions the response too.
export const phaseOf = (s: string): Phase | null => [...PHASES].reverse().find((p) => p.words.test(s))?.id ?? null;

// Small quakes stay on the map, but only M5 and up (or a GDACS alert) counts as needing a response.
export function needsResponse(type: string) {
  const m = /^Gempa M(\d+(?:,\d+)?)/.exec(type);
  return !m || Number(m[1].replace(",", ".")) >= 5;
}

// Fixed, published criteria, the same for every network. Never a ranking.
export type Grade = "tinggi" | "sedang" | "rendah";
export const FRESHNESS_RULE = "Tinggi: terbitan terakhir 30 hari atau kurang. Sedang: 31–90 hari. Rendah: lebih dari 90 hari.";
export const daysBetween = (from: string, to: string) => Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 864e5));
export function freshness(latest: string, today: string): Grade {
  const d = daysBetween(latest, today);
  return d <= 30 ? "tinggi" : d <= 90 ? "sedang" : "rendah";
}

// Working split until KSO confirms its own landscapes.
export const LANDSCAPES: { id: string; label: string; provinces: string[] }[] = [
  { id: "sumbagut", label: "Sumatera Bagian Utara", provinces: ["11", "12", "13", "14", "21"] },
  { id: "sumbagsel", label: "Sumatera Bagian Selatan", provinces: ["15", "16", "17", "18", "19"] },
  { id: "ntt", label: "Nusa Tenggara Timur", provinces: ["53"] },
  { id: "papua", label: "Papua", provinces: ["91", "92", "93", "94", "95", "96"] },
];
