// Level, theme, phase and context of partner content, from words in its title and summary.
// Keyword rules until the AI result for a page exists (pipeline.ts). Pure module, tested.

import { ACTORS } from "@/lib/actors";
import type { Lang } from "@/lib/lang";

export type Level = "lokal" | "regional" | "nasional" | "global";
export const LEVELS: { id: Level; label: string; about: string; en: string; aboutEn: string }[] = [
  { id: "lokal", label: "Lokal", about: "Kegiatan tiap jaringan.", en: "Local", aboutEn: "Activities of each network." },
  { id: "regional", label: "Regional", about: "Kegiatan lintas jaringan atau satu lanskap wilayah.", en: "Regional", aboutEn: "Activities across networks or in one landscape." },
  { id: "nasional", label: "Nasional", about: "Kebijakan, dialog, dan agenda di tingkat nasional.", en: "National", aboutEn: "National policy, dialogue and agendas." },
  { id: "global", label: "Global", about: "Kegiatan jaringan di luar Indonesia atau bersama mitra internasional.", en: "Global", aboutEn: "Activities outside Indonesia or with international partners." },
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
export const THEMES: { id: Theme; label: string; en: string; words: RegExp }[] = [
  { id: "gender", label: "Penguatan GEDSI", en: "GEDSI (gender, disability, social inclusion)", words: /\b(gender|gedsi|perempuan|disabilitas|difabel|inklusi sosial|kbgo?|psea|(pelecehan|eksploitasi) seksual)\b/i },
  { id: "livelihood", label: "Livelihood (penghidupan)", en: "Livelihoods", words: /\b(livelihood|penghidupan|usaha|bisnis|pertanian|budidaya|irigasi|ekonomi|umkm|mata pencaharian)\b/i },
  { id: "wash", label: "WASH (air, sanitasi, kebersihan)", en: "WASH (water, sanitation, hygiene)", words: /\b(wash|air bersih|air minum|sanitasi|higiene|hygiene|kebersihan|jamban)\b/i },
  { id: "pengorganisasian", label: "Pengorganisasian", en: "Organising", words: /\b(pengorganisasian|kader|kaderisasi|oms|organisasi masyarakat sipil|komunitas|relawan|jejaring|pemimpin muda|kepemimpinan)\b/i },
  { id: "advokasi", label: "Advokasi kebijakan", en: "Policy advocacy", words: /\b(advokasi|kebijakan|regulasi|undang-undang|perda|apbd|dprd?|pernyataan sikap|transformasi sistem)\b/i },
];
export const named = (x: { label: string; en: string }, lang: Lang) => (lang === "en" ? x.en : x.label);
export const themeLabel = (id: Theme, lang: Lang) => named(THEMES.find((t) => t.id === id)!, lang);
export const themesOf = (s: string): Theme[] => THEMES.filter((t) => t.words.test(s)).map((t) => t.id);

// Disaster and social contexts, for the theme x context table.
export type Context = "gempa" | "banjir" | "kekeringan" | "gunungapi" | "konflik";
export const CONTEXTS: { id: Context; label: string; en: string; words: RegExp }[] = [
  { id: "gempa", label: "Gempa & tsunami", en: "Earthquake & tsunami", words: /\b(gempa|tsunami|likuefaksi)\b/i },
  { id: "banjir", label: "Banjir & longsor", en: "Flood & landslide", words: /\b(banjir|longsor)\b/i },
  { id: "kekeringan", label: "Kekeringan", en: "Drought", words: /\b(kekeringan|lahan kering|krisis air)\b/i },
  { id: "gunungapi", label: "Gunung api", en: "Volcano", words: /\b(erupsi|gunung api|gunungapi)\b/i },
  { id: "konflik", label: "Konflik sosial", en: "Social conflict", words: /\bkonflik sosial\b/i }, // "konflik" alone is often about an organisation
];
export const contextsOf = (s: string): Context[] => CONTEXTS.filter((c) => c.words.test(s)).map((c) => c.id);

// Keywords of the programme team (17 Dec 2026): emergency response, rehabilitation, reconstruction, in Indonesian and English.
// `terms` are specific to a phase. `weak` words (korban, jalan, PRB, resilience...) are everyday words that also turn up in posts
// about other phases, so each counts half. Used as a fallback when AI names no phase, and as the guide in the AI prompt.
export type Phase = "respons" | "rehab" | "rekon";
type PhaseDef = { id: Phase; label: string; days: number; terms: string[]; weak: string[] };
const PHASE_DEFS: PhaseDef[] = [
  {
    id: "respons", label: "Respons", days: 30,
    terms: [
      "tanggap darurat", "status darurat", "respon cepat", "respons cepat", "kaji cepat", "pencarian dan pertolongan", "evakuasi", "pengungsi",
      "logistik", "distribusi bantuan", "paket sembako", "dapur umum", "air bersih darurat", "hygiene kit", "posko pengungsian", "tenda darurat",
      "shelter darurat", "layanan kesehatan darurat", "dukungan psikososial", "DKP", "PFA", "perlindungan anak", "ruang ramah anak",
      "bantuan tunai darurat", "BLT darurat", "posko komando", "pos pendamping", "bantuan darurat", "hibah darurat",
      "emergency response", "rapid response", "rapid assessment", "emergency declaration", "search and rescue", "SAR", "evacuation", "casualties",
      "IDPs", "displaced", "relief distribution", "food assistance", "NFI", "emergency WASH", "emergency shelter", "evacuation center",
      "emergency health", "MHPSS", "child protection", "child-friendly space", "multipurpose cash assistance", "MPCA", "CVA",
      "cluster coordination", "EOC", "incident command",
    ],
    weak: ["respons", "respon", "korban", "klaster", "camp"],
  },
  {
    id: "rehab", label: "Rehabilitasi", days: 365,
    terms: [
      "rehabilitasi", "pemulihan awal", "transisi darurat ke pemulihan", "hunian sementara", "huntara", "perbaikan rumah rusak", "pemulihan layanan publik",
      "perbaikan sarana air bersih", "perbaikan sanitasi", "sekolah darurat", "pemulihan mata pencaharian", "cash for work", "padat karya",
      "bantuan modal usaha", "pemulihan psikososial", "pemulihan sosial ekonomi", "rekonsiliasi", "kajian kebutuhan pascabencana", "jitupasna",
      "pendataan kerusakan dan kerugian",
      "rehabilitation", "early recovery", "transitional shelter", "temporary housing", "shelter repair", "restoration of basic services",
      "WASH rehabilitation", "temporary learning space", "livelihood recovery", "income generation", "psychosocial recovery", "social cohesion",
      "post-disaster needs assessment", "PDNA", "damage and loss assessment",
    ],
    weak: ["pemulihan", "recovery", "transisi", "transition", "pasca bencana", "pascabencana", "pasca gempa", "pasca banjir"],
  },
  {
    id: "rekon", label: "Rekonstruksi", days: 365,
    terms: [
      "rekonstruksi", "pembangunan kembali", "R3P", "rencana rehabilitasi dan rekonstruksi pascabencana", "hunian tetap", "huntap", "relokasi",
      "rumah tahan gempa", "pembangunan infrastruktur", "fasilitas umum", "membangun kembali lebih baik", "pembangunan berbasis risiko",
      "tata ruang berbasis risiko", "penguatan kelembagaan", "tata kelola pemulihan",
      "reconstruction", "rebuilding", "recovery plan", "permanent housing", "resettlement", "earthquake-resistant housing",
      "infrastructure reconstruction", "public facilities", "build back better", "BBB", "risk-informed development", "land-use planning",
      "institutional strengthening", "recovery governance",
    ],
    weak: ["jalan", "jembatan", "ketahanan masyarakat", "pengurangan risiko bencana", "PRB", "adaptasi", "resilience", "DRR", "climate adaptation"],
  },
];
const termRe = (t: string) => new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")}\\b`, "i");
export const PHASES = PHASE_DEFS.map((p) => ({
  ...p,
  strong: p.terms.map((t) => ({ t, re: termRe(t), w: 1 })),
  weakRe: p.weak.map((t) => ({ t, re: termRe(t), w: 0.5 })),
  words: new RegExp(`\\b(${[...p.terms, ...p.weak].map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")).join("|")})\\b`, "i"),
}));
// The phase with most distinct keywords wins (specific ones count full, everyday ones half). On a tie the later phase wins:
// a recovery post usually mentions the response too.
export function phaseOf(s: string): Phase | null {
  let best: Phase | null = null;
  let top = 0;
  for (const p of PHASES) {
    const score = [...p.strong, ...p.weakRe].reduce((n, k) => n + (k.re.test(s) ? k.w : 0), 0);
    if (score > 0 && score >= top) {
      best = p.id;
      top = score;
    }
  }
  return best;
}
// Keywords of a phase for the AI prompt: the specific ones.
export const phaseTerms = (id: Phase) => PHASES.find((p) => p.id === id)!.terms.join(", ");

// Small quakes stay on the map, but only M5 and up (or a GDACS alert) counts as needing a response.
export function needsResponse(type: string) {
  const m = /^Gempa M(\d+(?:,\d+)?)/.exec(type);
  return !m || Number(m[1].replace(",", ".")) >= 5;
}

// Fixed, published criteria, the same for every network. Never a ranking.
export type Grade = "tinggi" | "sedang" | "rendah";
export const FRESHNESS_RULE: Record<Lang, string> = {
  id: "Tinggi: terbitan terakhir 30 hari atau kurang. Sedang: 31–90 hari. Rendah: lebih dari 90 hari.",
  en: "High: latest post 30 days old or less. Medium: 31–90 days. Low: more than 90 days.",
};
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

// Classes for sensitive pages (rule 5). Taken from the words LBH APIK and the WLHL profile use on their own site
// (counted in 118 post titles, 17 Dec 2026). A case is kept as one of these and nothing else about it.
export const CASE_KINDS = [
  { id: "kekerasan_seksual", label: "Kekerasan seksual", en: "Sexual violence" },
  { id: "kdrt", label: "Kekerasan dalam rumah tangga", en: "Domestic violence" },
  { id: "kbgo", label: "Kekerasan berbasis gender online", en: "Online gender-based violence" },
  { id: "pekerja_perempuan", label: "Kekerasan terhadap pekerja perempuan (termasuk PRT)", en: "Violence against women workers (incl. domestic workers)" },
  { id: "bph", label: "Perempuan berhadapan dengan hukum", en: "Women in conflict with the law" },
  { id: "disabilitas", label: "Kekerasan terhadap perempuan penyandang disabilitas", en: "Violence against women with disabilities" },
  { id: "bencana_konflik", label: "Kekerasan dalam situasi bencana atau konflik", en: "Violence in disaster or conflict" },
  { id: "kbg_lain", label: "Kekerasan berbasis gender, jenis lain", en: "Other gender-based violence" },
] as const;
export type CaseKind = (typeof CASE_KINDS)[number]["id"];
export const isCaseKind = (s: unknown): s is CaseKind => CASE_KINDS.some((k) => k.id === s);
export const caseLabel = (id: string, lang: Lang = "id") => {
  const k = CASE_KINDS.find((c) => c.id === id);
  return k ? (lang === "en" ? k.en : k.label) : id;
};
