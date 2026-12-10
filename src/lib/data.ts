import sample from "@/data/sample.json";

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
  hazards: { type: string; date: string; source: string; url: string; place?: string }[];
};
export type HazardMeta = {
  fetched_at: string | null;
  sources: { name: string; ok: boolean }[];
  unlocated: { type: string; date: string; source: string; url: string; place: string }[];
};
export type Dashboard = Omit<typeof sample, "regions" | "beneficiaries"> & { beneficiaries: Beneficiary[]; regions: Region[]; hazard_feed?: HazardMeta };

export const ACTORS = ["LOKADAYA", "JMK", "WLHL", "ILL", "KSO"] as const;
export const CONFIDENCE_THRESHOLD = Number(process.env.KERSADAYA_CONFIDENCE ?? 0.7);
export const HAZARD_WINDOW_DAYS = Number(process.env.KERSADAYA_HAZARD_DAYS ?? 30);

export async function getDashboard(): Promise<Dashboard> {
  // Prototype: sample data only. Swap for the daily pipeline output later.
  return sample as Dashboard;
}

// "1.240" and "1240" both count as the value appearing in the quote.
const quoteHasValue = (b: Beneficiary) =>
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

// Rough geographic tile positions [col, row] for a 17x8 grid map.
export const TILE: Record<string, [number, number]> = {
  "11": [0, 0], "12": [1, 1], "14": [2, 1], "21": [3, 1], "13": [1, 2], "15": [2, 2],
  "19": [3, 2], "17": [1, 3], "16": [2, 3], "18": [2, 4], "31": [4, 5], "36": [3, 6],
  "32": [4, 6], "33": [5, 6], "34": [5, 7], "35": [6, 6], "51": [7, 6], "52": [8, 6],
  "53": [9, 6], "61": [5, 2], "65": [7, 1], "64": [7, 2], "62": [6, 3], "63": [7, 4],
  "76": [8, 3], "73": [8, 4], "72": [9, 2], "74": [9, 4], "75": [10, 1], "71": [11, 1],
  "82": [12, 2], "81": [12, 4], "96": [13, 2], "92": [14, 2], "94": [15, 3], "91": [16, 2],
  "95": [16, 3], "93": [16, 4],
};

export const CATEGORIES: Record<string, string> = {
  A: "Pendanaan & peluang", B: "Keahlian & dukungan teknis", C: "Perangkat & templat",
  D: "Data & bukti", E: "Pengetahuan & pembelajaran", F: "Jejaring & kemitraan",
  G: "Operasional & logistik", H: "Ruang keputusan",
};

export const PILLAR_NAMES: Record<string, string> = {
  inovasi: "Inovasi", kolaborasi: "Kolaborasi", kapasitas: "Kapasitas",
  dampak: "Dampak", agilitas: "Agilitas", rtm: "RTM",
};

// Owner organisation of each content source, cited with every merged module (rule 9).
export const OWNER: Record<string, string> = {
  lokadaya: "LOKADAYA", lokadana: "LOKADAYA", galangdaya: "LOKADAYA", simpulpfb: "KSO",
  KSO: "KSO", JMK: "JMK", WLHL: "WLHL", ILL: "ILL", sherpa: "Penabulu-Oxfam",
  sadaya: "pemilik belum dikonfirmasi",
};

export type Module = Dashboard["learning"][number] & { id: string; summary?: string };

// Modules that may go into an AI merge: never sensitive ones (rule 5).
export function mergeableModules(data: Dashboard) {
  return (data.learning as Module[]).filter((m) => !("sensitive" in m && m.sensitive) && m.summary);
}
