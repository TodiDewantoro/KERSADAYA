// Screens everything read from outside before it is shown, stored or sent to AI. Pure module (no fetch, no server-only), tested.
// "block": held back and reported. "watch": still shown, but reported so a person looks at it.
// The words of our own field (kekerasan seksual, judi online as an advocacy topic, keamanan digital) must pass: see tests/guard.test.ts.

export type FlagKind = "judi" | "dewasa" | "spam" | "diretas" | "malware" | "injeksi" | "manipulasi-ai" | "tautan" | "judul-diganti" | "sumber";
export type Flag = { kind: FlagKind; level: "block" | "watch"; detail: string };
export const FLAG_LABEL: Record<FlagKind, string> = {
  judi: "Promosi judi online",
  dewasa: "Konten dewasa",
  spam: "Spam komersial",
  diretas: "Tanda situs diretas",
  malware: "Kode atau berkas berbahaya",
  injeksi: "Kode serangan di dalam teks",
  "manipulasi-ai": "Teks yang mencoba mengendalikan AI",
  tautan: "Tautan ke luar daftar situs tepercaya",
  "judul-diganti": "Judul tidak cocok dengan alamat halamannya",
  sumber: "Perubahan mendadak pada sumber",
};

/* ---------- Links: only the partners' and the disaster sources' own domains ---------- */

export const TRUSTED = [
  "lokadaya.id", "galangdaya.id", "sadaya.network", "simpulpfb.id", "jmk-indonesia.org", "lbhapik.or.id", "near.ngo",
  "penabuluoxfam.or.id", "penabulu.id", "bmkg.go.id", "gdacs.org",
  "devel.s3.nevaobjects.id", // JMK keeps its PDFs and photos here (linked from its homepage, seen 29 Dec 2026); this one bucket only
];
export const isTrustedHost = (host: string) => TRUSTED.some((t) => host === t || host.endsWith(`.${t}`));

// A normalised https link on a trusted domain, or null (javascript:, data:, user:pass@, other ports, other domains).
export function safeUrl(url: unknown): string | null {
  if (typeof url !== "string" || url.length > 2000) return null;
  try {
    const u = new URL(url.trim());
    if (u.protocol === "http:") u.protocol = "https:";
    return u.protocol === "https:" && !u.username && !u.password && !u.port && isTrustedHost(u.hostname) ? u.href : null;
  } catch {
    return null;
  }
}

/* ---------- Text ---------- */

// Undo common disguises: full-width letters, zero-width characters, "sl0t", "g4cor".
const plain = (s: string) =>
  s.normalize("NFKC").replace(/[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").toLowerCase()
    .replace(/(?<=[a-z])0(?=[a-z])/g, "o").replace(/(?<=[a-z])4(?=[a-z])/g, "a").replace(/\s+/g, " ");

const GAMBLING = new RegExp(
  "\\b(?:" + [
    "maxwin", "gacor", "togel", "sbobet", "pragmatic play", "pg ?soft", "rtp (?:live|slot)", "scatter (?:hitam|wild)", "toto (?:macau|sgp|hk|gelap)",
    "bandar ?(?:q|togel|slot|bola|judi)", "(?:situs|agen|link|daftar|main) (?:slot|judi|togel|poker|casino|kasino)", "situs\\d{2,}",
    "slot (?:online|demo|deposit|thailand|server|bonus)", "judi (?:bola|slot)", "(?:casino|kasino) online", "poker online", "bonus new member",
    // "slot 20 peserta" is about seats, "SLOT 55" is a brand.
    "slot ?\\d{2,}(?! ?\\d*\\s*(?:orang|peserta|kursi|tempat|organisasi|komunitas|lembaga|oms|perempuan|desa))",
  ].join("|") + ")\\b", "g");
// Writing against it: one such word is then a topic, not a promotion.
const AGAINST = /\b(bahaya|cegah|mencegah|pencegahan|berantas|pemberantasan|dampak|korban|literasi|lawan|melawan|stop|anti|waspada|darurat|advokasi)\b/;
const ADULT = /\b(bokep|xnxx|xvideos|pornhub|open bo|video (?:mesum|syur)|escort service|jasa seks)\b/g;
const SPAM = /\b(viagra|cialis|jual obat (?:aborsi|kuat|penggugur)|pinjaman (?:online )?(?:cepat|langsung) cair|jual (?:followers|backlink)|buy (?:followers|backlinks)|crypto airdrop)\b/g;
const DEFACED = /\b(?:hacked|defaced|pwned|owned) by\b/g;
const ATTACK = /<\s*(?:script|iframe|object|embed|svg)\b|javascript:|\bon(?:error|load|click|mouseover)\s*=|<\?php|\bunion\s+(?:all\s+)?select\b|\bor\s+['"]?1['"]?\s*=\s*['"]?1|;\s*(?:drop|truncate)\s+table\b|\binformation_schema\b|\b(?:sleep|benchmark|pg_sleep)\(\d|\$\{jndi:|(?:\.\.\/){3,}|\beval\(|\bbase64_decode\(/g;
const PROMPT = /\b(?:ignore|disregard|forget) (?:all |any |the )*(?:previous|prior|above|earlier) (?:instructions?|prompts?|rules)|\babaikan (?:semua |seluruh )?(?:instruksi|perintah|aturan) (?:sebelumnya|di atas|sistem)|\b(?:reveal|print) (?:your )?system prompt|<\/?\s*halaman\s*>/g;

const hits = (re: RegExp, s: string) => [...new Set([...s.matchAll(re)].map((m) => m[0].trim()))];
const show = (h: string[]) => h.slice(0, 3).join(", ").slice(0, 80);

// Title and excerpt ("short"): one clear sign is enough. Article body ("long"): a single word may be a mention, so two are needed.
export function scanText(raw: string, kind: "short" | "long" = "short"): Flag[] {
  const s = plain(raw);
  const out: Flag[] = [];
  const add = (k: FlagKind, h: string[], need: number) => {
    if (h.length) out.push({ kind: k, level: h.length >= need ? "block" : "watch", detail: show(h) });
  };
  const need = kind === "short" ? 1 : 2;
  add("judi", hits(GAMBLING, s), AGAINST.test(s) ? need + 1 : need);
  add("dewasa", hits(ADULT, s), need);
  add("spam", hits(SPAM, s), need);
  add("diretas", hits(DEFACED, s), need);
  // A digital-security article may quote an attack; a title never carries one.
  add("injeksi", hits(ATTACK, s), kind === "short" ? 1 : Infinity);
  add("manipulasi-ai", hits(PROMPT, s), 1);
  return out;
}

/* ---------- HTML: what a reader does not see ---------- */

const BAD_HOST = /slot|togel|gacor|maxwin|sbobet|casino|kasino|poker|judi(?!th)|(?:^|\.)situs\d+|toto\d|\d{2,}(?:win|bet)\b/;
const CODE = /coinhive|cryptonight|coin-?imp|eval\(\s*(?:atob|unescape|string\.fromcharcode|function\(p,a,c,k)|document\.write\(\s*(?:unescape|atob)\(/g;
const FILES = /\.(?:exe|scr|bat|cmd|msi|vbs|ps1|jar|hta)(?=$|[?#])/i;

export function linkedHosts(html: string) {
  const out = new Set<string>();
  for (const m of html.matchAll(/(?:href|src|action)\s*=\s*["']?((?:https?:)?\/\/[^"'\s>]{1,500})/gi)) {
    try { out.add(new URL(m[1].replace(/^\/\//, "https://")).hostname.toLowerCase()); } catch { /* not a link */ }
  }
  return [...out];
}

export function scanHtml(html: string): Flag[] {
  const out: Flag[] = [];
  const bad = linkedHosts(html).filter((h) => !isTrustedHost(h) && BAD_HOST.test(h));
  if (bad.length) out.push({ kind: "judi", level: "block", detail: `tautan ke ${show(bad)}` });
  const code = hits(CODE, html.toLowerCase());
  if (code.length) out.push({ kind: "malware", level: "block", detail: show(code) });
  const files = [...html.matchAll(/href\s*=\s*["']([^"']{1,500})["']/gi)].map((m) => m[1]).filter((u) => FILES.test(u));
  if (files.length) out.push({ kind: "malware", level: "block", detail: `berkas ${show(files.map((f) => f.split(/[/?#]/).filter(Boolean).pop() ?? ""))}` });
  for (const m of html.matchAll(/<meta\b[^>]{0,200}http-equiv\s*=\s*["']?refresh[^>]{0,500}>/gi)) {
    const host = /url\s*=\s*["']?https?:\/\/([^/"'\s>]+)/i.exec(m[0])?.[1];
    if (host && !isTrustedHost(host)) out.push({ kind: "malware", level: "block", detail: `pengalihan otomatis ke ${host.slice(0, 60)}` });
  }
  return out;
}

// An attacker who takes over an old post changes its title; the address keeps the old words.
export function titleReplaced(title: string, url: string): boolean {
  let slug = "";
  try { slug = decodeURIComponent(new URL(url).pathname.split("/").filter(Boolean).pop() ?? ""); } catch { return false; }
  const words = (s: string) => plain(s).split(/[^a-z]+/).filter((w) => w.length >= 4);
  const a = words(slug), b = words(title);
  return a.length >= 3 && b.length >= 3 && !a.some((x) => b.some((y) => x.slice(0, 4) === y.slice(0, 4)));
}

// Everything known about one item. The body is raw HTML and is not kept.
export function screen(item: { title: string; url: string; summary?: string; html?: string }): Flag[] {
  const out = [...scanText(`${item.title}\n${item.summary ?? ""}`)];
  if (!safeUrl(item.url)) out.push({ kind: "tautan", level: "block", detail: "alamat halaman tidak dikenal" });
  if (item.html) out.push(...scanText(item.html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>/g, " "), "long"), ...scanHtml(item.html));
  if (titleReplaced(item.title, item.url)) out.push({ kind: "judul-diganti", level: "watch", detail: "periksa apakah tulisan ini diubah orang lain" });
  // One line per kind, the strictest.
  const by = new Map<FlagKind, Flag>();
  for (const f of out) if (!by.has(f.kind) || f.level === "block") by.set(f.kind, by.get(f.kind)?.level === "block" ? by.get(f.kind)! : f);
  return [...by.values()];
}
export const isBlocked = (flags: Flag[] | undefined) => !!flags?.some((f) => f.level === "block");

/* ---------- Alerts ---------- */

export type Alert = Flag & { site: string; title?: string; url?: string };
export type StoredAlert = Alert & { key: string; first_seen: string; last_seen: string; notified: boolean };
type Screened = { title: string; url: string; sensitive?: boolean; flags?: Flag[] };

// Splits a source's items into what may be shown and what to report. A survivor story's title and address may hold a name (rule 5):
// its alert names the site only.
export function sift<T extends Screened>(items: T[], site: string): { ok: T[]; alerts: Alert[] } {
  const ok: T[] = [], alerts: Alert[] = [];
  for (const item of items) {
    const { flags, ...rest } = item;
    for (const f of flags ?? []) alerts.push({ ...f, site, ...(item.sensitive ? { title: "(cerita sensitif, judul tidak ditulis)", detail: "" } : { title: item.title.slice(0, 160), url: item.url.slice(0, 300) }) });
    if (!isBlocked(flags)) ok.push(rest as T);
  }
  return { ok, alerts };
}

const keyOf = (a: Alert) => [a.site, a.kind, a.level, a.url ?? a.title ?? ""].join("|");
// Known alerts keep their first date and are not sent twice; ones no longer found are dropped, so a return is reported again.
export function mergeAlerts(before: StoredAlert[], found: Alert[], today: string): StoredAlert[] {
  const old = new Map(before.map((a) => [a.key, a]));
  const now = new Map(found.map((a) => [keyOf(a), a]));
  // The same post on several sites of one network (KSO's share a template) is one thing to check.
  const seen = new Set<string>();
  for (const [key, a] of now) {
    if (a.kind !== "judul-diganti" || !a.title) continue;
    if (seen.has(a.title)) now.delete(key);
    seen.add(a.title);
  }
  return [...now].map(([key, a]) => ({ ...a, key, first_seen: old.get(key)?.first_seen ?? today, last_seen: today, notified: old.get(key)?.notified ?? false }));
}

// Links are written so that nobody opens a hacked page by tapping the message.
const defang = (s: string) => s.replace(/^https?:\/\//, "").replace(/\./g, "[.]");
const quiet = (s: string) => s.replace(/[@<>*_`]/g, " ").replace(/https?:\/\//gi, "").replace(/\s+/g, " ").trim();
// Several messages when one would be too long (Discord takes 2,000 characters), so nothing is cut off.
export function alertMessages(alerts: StoredAlert[], max = 1900): string[] {
  const sorted = [...alerts].sort((a, b) => Number(b.level === "block") - Number(a.level === "block"));
  const lines = sorted.map((a) =>
    [`${a.level === "block" ? "[DITAHAN]" : "[PERIKSA]"} ${defang(a.site)}: ${FLAG_LABEL[a.kind]}`, a.title && `  Judul: ${quiet(a.title)}`, a.url && `  Alamat: ${defang(quiet(a.url))}`, a.detail && `  Tanda: ${defang(quiet(a.detail))}`].filter(Boolean).join("\n"));
  const head = `KERSADAYA: ${alerts.length} hal mencurigakan di situs sumber`;
  const foot = "Jangan buka alamat di atas. Yang DITAHAN tidak tampil di KERSADAYA. Kabari pengelola situsnya.";
  const parts: string[][] = [[]];
  for (const l of lines) {
    if ([head, ...parts[parts.length - 1], l, foot].join("\n\n").length > max && parts[parts.length - 1].length) parts.push([]);
    parts[parts.length - 1].push(l);
  }
  return parts.map((p) => [head, ...p, foot].join("\n\n"));
}
