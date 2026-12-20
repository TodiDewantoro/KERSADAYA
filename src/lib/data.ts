import sample from "@/data/sample.json";
import type { LearningItem, TickerItem } from "@/lib/feed-parsers";
import type { NetworkStats } from "@/lib/network-stats";
import type { CaseKind, Level, Phase, Theme } from "@/lib/classify";
import type { NetworkInsight, Published } from "@/lib/insights";

export type Source = { label: string; url: string; quote?: string };
export type Beneficiary = {
  value: number;
  unit: string;
  period: string;
  group: string;
  kode_wilayah: string | null;
  network: string;
  source_url: string;
  source_quote: string;
  ai_confidence: number;
  duplicate_of: string | null;
};
export type Region = {
  kode_wilayah: string;
  name: string;
  networks: string[];
  has_data: boolean;
  responses?: { network: string; phase: Phase; title: string; url: string; date: string }[]; // network posts about a disaster here (AI)
  // Sensitive pages read by AI (rule 5): class and count of reports per kabupaten, the page title and link, never a name or detail.
  cases?: { kind: CaseKind; reports: { network: string; title: string; url: string; date: string; villages?: number }[] }[];
  hazards: { type: string; date: string; source: string; url: string; place?: string; lat?: number; lng?: number }[];
};
export type HazardMeta = {
  fetched_at: string | null;
  sources: { name: string; ok: boolean }[];
  unlocated: { type: string; date: string; source: string; url: string; place: string; lat: number; lng: number }[];
};
// image: the page's own photo, or a placeholder; photo_source is set only for a real photo.
export type ActivityItem = Omit<(typeof sample)["activity_items"][number], "kode_wilayah"> & {
  kode_wilayah: string | null;
  sensitive?: boolean;
  case_kind?: CaseKind; // sensitive pages: what AI classed the case as; summary then holds the anonymous overview
  image?: string;
  photo_source?: string;
  is_sample?: boolean; // card shows "Ilustrasi"
  level?: Level;
  themes?: Theme[];
};
export type Signal = { is_sample?: boolean; text: string; sources: Source[]; ai_confidence: number };
export type Dashboard = Omit<typeof sample, "regions" | "beneficiaries" | "activity_items" | "ticker" | "learning" | "signals" | "source_status"> & {
  today?: string; // WIB date of this build, for deadline filters
  recent_items?: ActivityItem[]; // every post read, for one network's or one level's own view
  past_events?: TickerItem[]; // agenda of the last year that already happened
  member_lists?: Record<string, { names: string[]; source: string }>; // published by the network itself
  published?: Published[]; // real posts, materials and events, for themes and gaps
  insights?: NetworkInsight[];
  network_stats?: NetworkStats[]; // per network, each against its own past (rule 1)
  history_days?: number; // days of stored history
  network_sources?: string[]; // networks with at least one readable partner site
  response_expired?: Record<string, number>; // located response posts too old for their phase window, per phase
  work_area_live?: boolean; // map work areas come from partner pages (AI), not the sample
  signals: Signal[];
  source_status: { name: string; ok: boolean; down_days: number }[];
  source_checks?: Record<string, boolean>; // today's fetch result per source, for the daily history
  ticker: TickerItem[];
  learning: LearningItem[];
  beneficiaries: Beneficiary[];
  beneficiaries_sample?: boolean; // no figure read from partner pages yet
  regions: Region[];
  activity_items: ActivityItem[];
  activities_fetched_at?: string | null; // last successful fetch of partner posts
  oms_directory?: import("@/lib/oms-directory-parse").OmsDirectory | null; // LOKADAYA's directory totals; null when its site could not be read
  ai_status?: { last_read: string | null; pages_read: number; waiting: number; next_day: string | null; every_day: boolean }; // what the AI has read, for the footer note (rule 7)
  hazard_feed?: HazardMeta;
};

export { ACTORS } from "@/lib/actors";
export const CONFIDENCE_THRESHOLD = Number(process.env.KERSADAYA_CONFIDENCE ?? 0.7);
export const HAZARD_WINDOW_DAYS = Number(process.env.KERSADAYA_HAZARD_DAYS ?? 30);

export async function getDashboard(): Promise<Dashboard> {
  // Prototype: sample data only. Swap for the daily pipeline output later.
  return sample as Dashboard;
}

// "1.240" and "1240" both count as the value appearing in the quote.
export const quoteHasValue = (b: Pick<Beneficiary, "value" | "source_quote">) =>
  b.source_quote.replace(/[.\s]/g, "").includes(String(b.value));

export function splitBeneficiaries(all: Beneficiary[]) {
  const shown: Beneficiary[] = [];
  let held = 0;
  for (const b of all) {
    if (!quoteHasValue(b)) continue; // discarded, not held
    if (b.ai_confidence < CONFIDENCE_THRESHOLD) held++;
    else shown.push(b);
  }
  return { shown, held };
}

// A row marked duplicate_of is folded into its original as an extra source,
// never added to it (rule 2).
export function mergeDuplicates(shown: Beneficiary[]) {
  const key = (b: Beneficiary) => [b.value, b.unit, b.period, b.group, b.kode_wilayah].join("|");
  const rows = new Map<string, Beneficiary[]>();
  for (const b of shown.filter((b) => !b.duplicate_of)) rows.set(key(b), [b]);
  for (const b of shown.filter((b) => b.duplicate_of)) {
    const row = rows.get(key(b));
    if (row) row.push(b);
    else rows.set(key(b), [b]);
  }
  return [...rows.values()];
}

export function recentHazards(r: Region, now: Date) {
  const cutoff = now.getTime() - HAZARD_WINDOW_DAYS * 864e5;
  return r.hazards.filter((h) => new Date(h.date).getTime() >= cutoff);
}

// "2026-09-29" as "29 Sep 2026": one way to write a day on every screen. A time stamp gives its day in WIB.
export function shortDate(iso: string, lang: "id" | "en" = "id") {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }).format(d);
}

export function formatWIB(iso: string, lang: "id" | "en" = "id") {
  const s = new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-GB", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
  return `${s} WIB`;
}

export const fmt = (n: number, lang: "id" | "en" = "id") =>
  n.toLocaleString(lang === "id" ? "id-ID" : "en-US");

export const PROVINCES: Record<string, string> = {
  "11": "Aceh", "12": "Sumatera Utara", "13": "Sumatera Barat", "14": "Riau", "15": "Jambi",
  "16": "Sumatera Selatan", "17": "Bengkulu", "18": "Lampung", "19": "Kep. Bangka Belitung",
  "21": "Kepulauan Riau", "31": "DKI Jakarta", "32": "Jawa Barat", "33": "Jawa Tengah",
  "34": "DI Yogyakarta", "35": "Jawa Timur", "36": "Banten", "51": "Bali",
  "52": "Nusa Tenggara Barat", "53": "Nusa Tenggara Timur", "61": "Kalimantan Barat",
  "62": "Kalimantan Tengah", "63": "Kalimantan Selatan", "64": "Kalimantan Timur",
  "65": "Kalimantan Utara", "71": "Sulawesi Utara", "72": "Sulawesi Tengah",
  "73": "Sulawesi Selatan", "74": "Sulawesi Tenggara", "75": "Gorontalo", "76": "Sulawesi Barat",
  "81": "Maluku", "82": "Maluku Utara", "91": "Papua", "92": "Papua Barat",
  "93": "Papua Selatan", "94": "Papua Tengah", "95": "Papua Pegunungan", "96": "Papua Barat Daya",
};


export const CATEGORIES: Record<string, string> = {
  A: "Pendanaan & peluang", B: "Keahlian & dukungan teknis", C: "Perangkat & templat",
  D: "Data & bukti", E: "Pengetahuan & pembelajaran", F: "Jejaring & kemitraan",
  G: "Operasional & logistik", H: "Ruang keputusan",
};

// Shown as a choice in Pojok Belajar. H stays a valid ILRH code but is not offered (client feedback, 16 Dec 2026).
export const LIBRARY_CATEGORIES = Object.fromEntries(Object.entries(CATEGORIES).filter(([id]) => id !== "H"));

export const CATEGORIES_EN: Record<string, string> = {
  A: "Funding", B: "Expertise", C: "Tools", D: "Data & evidence",
  E: "Knowledge", F: "Networks", G: "Logistics", H: "Decision spaces",
};

// Identity of each network, linked to its own site (3e). logo: an official file from the network
// in public/jaringan/, added once the network sends it; until then every network shows its name (equal, rule 1).
export const NETWORKS: Record<string, { name: string; url: string; logo?: string }> = {
  LOKADAYA: { name: "Jejaring Lokadaya Nusantara", url: "https://lokadaya.id" },
  JMK: { name: "Jejaring Mitra Kemanusiaan", url: "https://jmk-indonesia.org" },
  WLHL: { name: "Women Leadership in Humanitarian", url: "https://lbhapik.or.id/wlh/" },
  ILL: { name: "Indonesia Localisation Lab", url: "https://www.near.ngo/" },
  KSO: { name: "KSO · Simpul PFB", url: "https://simpulpfb.id" },
};

// Owner organisation of each content source, cited with every merged module (rule 9).
export const OWNER: Record<string, string> = {
  lokadaya: "LOKADAYA", lokadana: "LOKADAYA", galangdaya: "LOKADAYA", simpulpfb: "KSO",
  KSO: "KSO", JMK: "JMK", WLHL: "WLHL", ILL: "ILL", sherpa: "Penabulu-Oxfam",
  sadaya: "sadaya.network (pemilik belum dikonfirmasi)",
};

export type Module = LearningItem & { id: string; summary?: string };

// Modules that may go into an AI merge: never sensitive ones (rule 5).
export function mergeableModules(data: Dashboard) {
  return data.learning.filter((m): m is Module => !m.sensitive && !!m.id && !!m.summary);
}
