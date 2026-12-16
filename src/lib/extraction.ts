// AI extraction: prompt, output schema, and the checks every answer must pass before it is kept.
// Pure module (no fetch, no server-only), so the checks are tested.

import { LEVELS, PHASES, THEMES, isLevel, type Level, type Phase, type Theme } from "@/lib/classify";
import { CONFIDENCE_THRESHOLD, quoteHasValue, type Beneficiary } from "@/lib/data";

export const EXTRACTION_MODEL = "claude-opus-5-5";
// Raise when the schema gains a field: pages read under an older version are read once more.
export const EXTRACTION_VERSION = 2;

export type PageRecord = {
  url: string;
  network: string;
  title: string;
  date: string; // publication date
  hash: string; // of the page text, to process only new or changed pages
  status: "pending" | "done" | "sensitive" | "refused" | "failed"; // refused: not resent until the page changes
  extracted_at?: string;
  kode_wilayah?: string | null;
  place_uncertain?: boolean; // places named, but not exactly one kabupaten resolved
  deadline?: { date: string; quote: string } | null;
  beneficiaries?: Beneficiary[];
  organisations?: string[]; // organisation names only, never people
  access?: { mode: string; how: string; quote: string } | null; // events: how to join
  innovation?: { text: string; quote: string; ai_confidence: number } | null;
  disaster_response?: { quote: string; phase?: Phase | null } | null;
  themes?: Theme[];
  level?: Level;
  v?: number; // EXTRACTION_VERSION it was read under
  discarded?: number; // facts dropped because the quote was not on the page or lacked the value
};

export const SYSTEM_PROMPT = `Anda mengekstrak fakta dari satu halaman situs organisasi masyarakat sipil Indonesia untuk KERSADAYA, dasbor pengetahuan bersama jaringan LOKADAYA, JMK, WLHL, ILL, dan KSO.

Aturan:
- Setiap fakta wajib disertai "quote": satu kalimat yang disalin persis, huruf demi huruf, dari teks halaman. Jangan merangkum atau mengubah kutipan. Fakta tanpa kalimat pendukung jangan ditulis.
- Jangan menebak. Bila halaman tidak menyebutkan sesuatu, kembalikan daftar kosong.
- sensitive = true bila halaman menceritakan penyintas kekerasan, kasus kekerasan berbasis gender, atau orang yang bisa dikenali. Pengumuman program atau hibah untuk penyintas bukan cerita kasus; itu tidak sensitif.
- places: kabupaten atau kota tempat kegiatan berlangsung, ditulis seperti di halaman ("Kabupaten Sigi", "Kota Kupang"), beserta provinsinya bila disebut. Jangan sebut desa, alamat, atau koordinat. Nama tempat yang hanya disebut sambil lalu jangan dimasukkan.
- deadlines: tanggal penutupan pendaftaran atau batas pengiriman (format YYYY-MM-DD).
- beneficiaries: jumlah penerima manfaat yang dilaporkan halaman. value berupa bilangan bulat yang tertulis di kutipan; unit seperti "orang", "keluarga", "desa", "organisasi"; period seperti "2026-Q3" atau "2026" bila jelas, selain itu ""; group adalah kelompok sasaran; kabupaten diisi bila disebut, selain itu "".
- organisations: nama organisasi atau lembaga yang terlibat dalam kegiatan. Jangan pernah menulis nama orang.
- innovations: cara kerja baru yang bisa ditiru jaringan lain, ditulis dalam satu kalimat bahasa Indonesia yang sederhana.
- access: untuk agenda atau pelatihan, cara mengikutinya. mode "daring", "luring", "hybrid", atau "tidak disebut"; how berisi satu kalimat singkat cara mendaftar atau bergabung (misalnya "Daftar lewat formulir di halaman, tautan Zoom dikirim lewat email"). Bila bukan agenda, mode "tidak disebut" dan how serta quote kosong.
- disaster_response: is_response = true bila halaman menceritakan tanggapan terhadap satu bencana tertentu (gempa, banjir, longsor, kekeringan, kabut asap, dan sejenisnya). phase: "respons" untuk tanggap darurat, "rehab" untuk pemulihan layanan dan penghidupan, "rekon" untuk pembangunan kembali, "tidak disebut" bila tidak jelas atau bukan tanggapan bencana.
- themes: tema utama halaman, paling banyak dua: gender (penguatan GEDSI: kesetaraan gender, disabilitas, dan inklusi sosial), livelihood (penghidupan), wash (air, sanitasi, kebersihan), pengorganisasian (pengorganisasian warga atau organisasi masyarakat sipil), advokasi (advokasi kebijakan). Kosongkan bila tidak ada yang cocok.
- level: "global" bila kegiatan berlangsung di luar Indonesia atau bersama forum internasional; "nasional" bila tentang kebijakan, dialog, atau agenda tingkat nasional (berlangsung di Jakarta saja belum berarti nasional); "regional" bila melibatkan lebih dari satu jaringan atau satu lanskap wilayah lintas kabupaten; selain itu "lokal".
- confidence: 0 sampai 1, seberapa yakin fakta itu benar menurut halaman.`;

const str = { type: "string" };
const obj = (properties: Record<string, unknown>) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
export const OUTPUT_SCHEMA = obj({
  sensitive: { type: "boolean" },
  places: { type: "array", items: obj({ kabupaten: str, province: str, quote: str }) },
  deadlines: { type: "array", items: obj({ date: str, quote: str }) },
  beneficiaries: {
    type: "array",
    items: obj({ value: { type: "integer" }, unit: str, period: str, group: str, kabupaten: str, quote: str, confidence: { type: "number" } }),
  },
  organisations: { type: "array", items: str },
  innovations: { type: "array", items: obj({ text: str, quote: str, confidence: { type: "number" } }) },
  disaster_response: obj({ is_response: { type: "boolean" }, phase: { type: "string", enum: [...PHASES.map((p) => p.id), "tidak disebut"] }, quote: str }),
  themes: { type: "array", items: { type: "string", enum: THEMES.map((t) => t.id) } },
  level: { type: "string", enum: LEVELS.map((l) => l.id) },
  access: obj({ mode: { type: "string", enum: ["daring", "luring", "hybrid", "tidak disebut"] }, how: str, quote: str }),
});

export type Extraction = {
  sensitive: boolean;
  places: { kabupaten: string; province: string; quote: string }[];
  deadlines: { date: string; quote: string }[];
  beneficiaries: { value: number; unit: string; period: string; group: string; kabupaten: string; quote: string; confidence: number }[];
  organisations: string[];
  innovations: { text: string; quote: string; confidence: number }[];
  disaster_response: { is_response: boolean; phase: string; quote: string };
  themes: string[];
  level: string;
  access: { mode: string; how: string; quote: string };
};

export const userMessage = (p: Pick<PageRecord, "url" | "title" | "date">, text: string) =>
  `URL: ${p.url}\nJudul: ${p.title}\nTanggal terbit: ${p.date}\n\n<halaman>\n${text}\n</halaman>`;

// Quotes are compared ignoring case, spacing and quote-mark style.
const flat = (s: string) => s.toLowerCase().replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export type PlaceLookup = (name: string, province?: string) => string | null;

// Keep only what the page itself supports (rule 3), at kabupaten level (rule 4); sensitive pages keep nothing (rule 5).
export function checkExtraction(x: Extraction, page: Pick<PageRecord, "url" | "network">, pageText: string, lookup: PlaceLookup) {
  if (x.sensitive) return { status: "sensitive" as const };
  const body = flat(pageText);
  let discarded = 0;
  const onPage = (q: string) => {
    const ok = q.trim().length >= 10 && body.includes(flat(q));
    if (!ok) discarded++;
    return ok;
  };

  const placeCodes = new Set(x.places.filter((p) => onPage(p.quote)).map((p) => lookup(p.kabupaten, p.province)));
  const resolved = [...placeCodes].filter((c): c is string => !!c);
  const kode_wilayah = resolved.length === 1 && !placeCodes.has(null) ? resolved[0] : null;

  const deadlines = x.deadlines.filter((d) => ISO_DATE.test(d.date) && onPage(d.quote)).sort((a, b) => b.date.localeCompare(a.date));

  const beneficiaries: Beneficiary[] = x.beneficiaries
    .filter((b) => onPage(b.quote) && (quoteHasValue({ value: b.value, source_quote: b.quote }) || (discarded++, false)))
    .map((b) => ({
      value: b.value,
      unit: b.unit,
      period: b.period,
      group: b.group,
      kode_wilayah: b.kabupaten ? lookup(b.kabupaten) : null,
      network: page.network,
      source_url: page.url,
      source_quote: b.quote,
      ai_confidence: b.confidence,
      duplicate_of: null,
    }));

  const innovation = x.innovations.filter((i) => onPage(i.quote)).sort((a, b) => b.confidence - a.confidence)[0];

  return {
    status: "done" as const,
    kode_wilayah,
    place_uncertain: x.places.length > 0 && !kode_wilayah,
    deadline: deadlines[0] ?? null,
    beneficiaries,
    organisations: [...new Map(x.organisations.map((o) => o.trim()).filter(Boolean).map((o) => [o.toLowerCase(), o])).values()],
    access: x.access.mode !== "tidak disebut" && x.access.how && onPage(x.access.quote) ? x.access : null,
    innovation: innovation ? { text: innovation.text, quote: innovation.quote, ai_confidence: innovation.confidence } : null,
    disaster_response: x.disaster_response.is_response && onPage(x.disaster_response.quote) 
      ? { quote: x.disaster_response.quote, phase: PHASES.find((p) => p.id === x.disaster_response.phase)?.id ?? null }
      : null,
    themes: THEMES.map((t) => t.id).filter((t) => x.themes.includes(t)).slice(0, 2),
    level: isLevel(x.level) ? x.level : undefined,
    discarded,
  };
}

// The same figure reported by several pages is one fact with several sources (rule 2):
// later reports point at the first with duplicate_of, so they are never added up.
export function markDuplicates(all: Beneficiary[]) {
  const first = new Map<string, string>();
  return all.map((b) => {
    const key = [b.value, b.unit, b.period, b.group, b.kode_wilayah].join("|");
    const orig = first.get(key);
    if (!orig) {
      first.set(key, b.source_url);
      return b;
    }
    return orig === b.source_url ? b : { ...b, duplicate_of: orig };
  });
}

export const isShown = (confidence: number) => confidence >= CONFIDENCE_THRESHOLD;
