import "server-only";

import { createHash } from "node:crypto";

import Anthropic from "@anthropic-ai/sdk";

import type { Dashboard } from "@/lib/data";
import {
  EXTRACTION_MODEL, EXTRACTION_VERSION, OUTPUT_SCHEMA, SYSTEM_PROMPT, TITLE_SCHEMA, TITLE_SYSTEM, checkExtraction, markDuplicates, safeTitle, userMessage,
  type Extraction, type PageRecord,
} from "@/lib/extraction";
import { wibDate } from "@/lib/feed-parsers";
import { isBlocked, safeUrl, scanHtml, scanText } from "@/lib/guard";
import { getHazards, kabNames, kodeByPlace, type Hazard } from "@/lib/hazards";
import anggota from "@/data/anggota.json";
import { ACTORS, OWNER } from "@/lib/data";
import { dayAgo, networkStats, type DayEntry, type ItemSeen } from "@/lib/network-stats";
import { extractionCandidates, sensitiveTitles } from "@/lib/partner-activities";
import { safeFetch } from "@/lib/safe-fetch";
import { readJSON, writeJSON } from "@/lib/store";
import { text } from "@/lib/text";

// The daily run (cron, /api/refresh), without a database: three JSON files in Vercel Blob.
//   history.json      one entry per day (source status, index values), BMKG/GDACS events, learning items seen
//   extractions.json  AI extraction per partner page, plus the batch in flight
//   batch-texts.json  page texts of the batch in flight, to check quotes when results come back

export type History = { days: DayEntry[]; hazards: Hazard[]; items: Record<string, ItemSeen> };
export type ExtractionStore = { pages: Record<string, PageRecord>; titles?: Record<string, string>; batch: { id: string; urls: Record<string, string>; submitted_at: string } | null };
export const HISTORY_KEY = "history.json";
export const EXTRACTIONS_KEY = "extractions.json";
const TEXTS_KEY = "batch-texts.json";
const KEEP_DAYS = 120; // how old a page may be when first read by AI
const HISTORY_DAYS = 365; // stored pages, events and disasters: Ruang Sinergi and rehab/rekon look back a year
const MAX_PAGES_PER_BATCH = 30;

const daysAgo = (today: string, n: number) => new Date(Date.parse(today) - n * 864e5).toISOString().slice(0, 10);

// Article text of a partner page. JMK (Inertia) carries its content as JSON in the page.
async function pageText(url: string) {
  const res = await safeFetch(url, 15000);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const html = await res.text();
  // Malicious code: not read. Gambling links alone do not count here: on a hacked site they sit in the template of every page,
  // also around honest articles; the article itself is screened by its own text and content.
  if (isBlocked(scanHtml(html).filter((f) => f.kind === "malware"))) throw new Error(`guard: page held back (${new URL(url).hostname})`);
  const inertia = /<script data-page="app" type="application\/json">([\s\S]*?)<\/script>/.exec(html)?.[1];
  if (inertia) {
    const strings: string[] = [];
    const walk = (v: unknown): void => {
      if (typeof v === "string") {
        if (v.length > 40 && !/^https?:\/\//.test(v)) strings.push(text(v));
      }
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(JSON.parse(inertia).props);
    return strings.join("\n");
  }
  const body = html.replace(/<(script|style|noscript|svg|nav|header|footer|form)\b[\s\S]*?<\/\1>/gi, " ");
  // Page builders such as Elementor (KSO) keep the article text outside <article>, which then holds only a few lines:
  // take the first container with enough text, else the longest.
  const tries = [/<article[\s\S]*<\/article>/i.exec(body)?.[0], /<main[\s\S]*<\/main>/i.exec(body)?.[0], body].filter((x): x is string => !!x).map(text);
  return tries.find((t) => t.length >= 400) ?? tries.reduce((a, b) => (b.length > a.length ? b : a), "");
}

const sha1 = (s: string) => createHash("sha1").update(s).digest("hex");

// Facts and items stored before a page was hacked, or before the guard existed: dropped when title or address fails the check.
const passes = (i: { title: string; url: string }) => !!safeUrl(i.url) && !isBlocked(scanText(i.title));

// 1. Collect the batch submitted on an earlier run, if it has ended.
async function collectBatch(client: Anthropic, store: ExtractionStore) {
  if (!store.batch) return { collected: 0, pending: false };
  const batch = await client.messages.batches.retrieve(store.batch.id);
  if (batch.processing_status !== "ended") return { collected: 0, pending: true };
  const texts = await readJSON<Record<string, string>>(TEXTS_KEY, {});
  let collected = 0;
  for await (const r of await client.messages.batches.results(store.batch.id)) {
    const url = store.batch.urls[r.custom_id];
    const page = url && store.pages[url];
    if (!page) continue;
    if (r.result.type === "succeeded" && r.result.message.stop_reason === "refusal") {
      Object.assign(page, { status: "refused" }); // keeps its hash: not resent until the page changes
      continue;
    }
    const block = r.result.type === "succeeded" ? r.result.message.content.find((b) => b.type === "text") : undefined;
    if (r.result.type !== "succeeded" || r.result.message.stop_reason !== "end_turn" || !block || !texts[url]) {
      // Errored, expired, refused or cut off: try again on the next run.
      Object.assign(page, { status: "failed", hash: "" });
      continue;
    }
    try {
      const x = JSON.parse(block.text) as Extraction;
      Object.assign(page, checkExtraction(page.force_sensitive ? { ...x, sensitive: true } : x, page, texts[url], kodeByPlace), { extracted_at: new Date().toISOString() });
      collected++;
    } catch (e) {
      console.error(`extraction: ${url}:`, e);
      Object.assign(page, { status: "failed", hash: "" });
    }
  }
  store.batch = null;
  // The page texts were only for checking quotes. Sensitive pages hold names, so they do not stay on the server.
  await writeJSON(TEXTS_KEY, {});
  return { collected, pending: false };
}

// 2. Submit new or changed pages as one batch: half price, done within 24 hours. Sensitive pages are read too (rule 5);
//    only a class, an anonymous overview and a village count are kept.
async function submitBatch(client: Anthropic, store: ExtractionStore, data: Dashboard, today: string) {
  const activities = await extractionCandidates();
  const calls = data.ticker.filter((t) => (t.type === "event" || t.source === "lokadana") && t.type !== "disaster" && !t.is_sample);
  const candidates = [
    ...activities.map((a) => ({ url: a.url, network: a.network, title: a.title, date: a.date, ...(a.sensitive ? { force_sensitive: true } : {}) })),
    ...calls.map((c) => ({ url: c.url, network: OWNER[c.source] ?? c.source, title: c.title, date: c.date ?? today })),
  ].filter((c, i, all) => (c.date >= daysAgo(today, KEEP_DAYS) || ("force_sensitive" in c && c.force_sensitive)) && all.findIndex((o) => o.url === c.url) === i);

  // Pages are marked pending only once the batch is accepted: a refused key or a network error
  // must leave the earlier results on screen.
  const texts: Record<string, string> = {};
  const queued: Record<string, PageRecord> = {};
  await Promise.all(
    candidates.map(async (c) => {
      try {
        const t = await pageText(c.url);
        if (isBlocked(scanText(t, "long"))) throw new Error(`guard: page text held back (${new URL(c.url).hostname})`);
        const old = store.pages[c.url];
        if (t.length < 200 || (old && old.hash === sha1(t) && (old.v ?? 1) >= EXTRACTION_VERSION && (old.status === "done" || old.status === "sensitive" || old.status === "refused"))) return;
        if (Object.keys(texts).length >= MAX_PAGES_PER_BATCH) return;
        texts[c.url] = t;
        queued[c.url] = { ...old, ...c, hash: sha1(t), v: EXTRACTION_VERSION, status: "pending" };
      } catch (e) {
        console.error("extraction: page", e);
      }
    }),
  );
  const urls = Object.keys(texts);
  if (!urls.length) return 0;

  const ids = Object.fromEntries(urls.map((u, i) => [`p${i}`, u]));
  const batch = await client.messages.batches.create({
    requests: Object.entries(ids).map(([custom_id, url]) => ({
      custom_id,
      params: {
        model: EXTRACTION_MODEL,
        max_tokens: 16000,
        output_config: { effort: "medium", format: { type: "json_schema", schema: OUTPUT_SCHEMA } },
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: userMessage(queued[url], texts[url]) }],
      },
    })),
  });
  Object.assign(store.pages, queued);
  await writeJSON(TEXTS_KEY, texts);
  store.batch = { id: batch.id, urls: ids, submitted_at: new Date().toISOString() };
  return urls.length;
}

// Story titles without the person's name (rule 5). Only the rewritten title is stored, never the original. A rewrite that fails
// the name check is stored as "" and the neutral title stays; a story whose page cannot be read is tried again next run.
async function anonymiseTitles(client: Anthropic, store: ExtractionStore) {
  const have = (store.titles ??= {});
  const todo = (await sensitiveTitles()).filter((s) => !(s.url in have));
  if (!todo.length) return;
  const texts = await Promise.all(todo.map((s) => pageText(s.url).catch(() => "")));
  const items = todo.map((s, i) => ({ ...s, text: texts[i] })).filter((s) => s.text.length >= 200);
  if (!items.length) return;
  const res = await client.messages.create({
    model: EXTRACTION_MODEL,
    max_tokens: 4000,
    output_config: { effort: "low", format: { type: "json_schema", schema: TITLE_SCHEMA } },
    system: TITLE_SYSTEM,
    messages: [{ role: "user", content: JSON.stringify(items.map((s, i) => ({ id: `t${i}`, title: s.raw_title }))) }],
  });
  const block = res.content.find((b) => b.type === "text");
  const out = new Map(((block ? JSON.parse(block.text).titles : []) as { id: string; title: string }[]).map((t) => [t.id, t.title]));
  const places = kabNames();
  items.forEach((s, i) => {
    have[s.url] = safeTitle(out.get(`t${i}`) ?? "", s.raw_title, s.text, places) ?? "";
  });
}

export async function runPipeline(data: Dashboard) {
  const now = new Date();
  const today = wibDate(now);
  const [history, store, feed] = await Promise.all([
    readJSON<History>(HISTORY_KEY, { days: [], hazards: [], items: {} }),
    readJSON<ExtractionStore>(EXTRACTIONS_KEY, { pages: {}, batch: null }),
    getHazards(),
  ]);

  // AI extraction. Without a key (or on an API error) the rest of the run still happens.
  let ai: Record<string, unknown> = {};
  try {
    const client = new Anthropic();
    await anonymiseTitles(client, store).catch((e) => console.error("titles:", e));
    const { collected, pending } = await collectBatch(client, store);
    // AI_DAYS (WIB dates, comma-separated): submit new pages only on those days. Collecting is always on.
    const days = process.env.AI_DAYS?.split(",").map((d) => d.trim()).filter(Boolean) ?? [];
    const submitToday = !days.length || days.includes(today);
    ai = { collected, pending, submitted: pending || !submitToday ? 0 : await submitBatch(client, store, data, today) };
  } catch (e) {
    console.error("extraction:", e);
    ai = { error: e instanceof Error ? e.message : String(e) };
  }

  for (const [url, p] of Object.entries(store.pages)) if (p.status !== "pending" && !passes(p)) delete store.pages[url];
  for (const [url, i] of Object.entries(history.items)) if (!passes(i)) delete history.items[url];

  // Same figure on several pages: one fact, several sources (rule 2).
  // Stories read on purpose although old (force_sensitive, rule 5) stay too, or each AI day would read them again.
  const pages = Object.values(store.pages).filter((p) => p.date >= daysAgo(today, HISTORY_DAYS) || p.status === "pending" || p.force_sensitive);
  const dedup = markDuplicates(pages.flatMap((p) => p.beneficiaries ?? []));
  for (const p of pages) if (p.beneficiaries) p.beneficiaries = dedup.filter((b) => b.source_url === p.url);
  store.pages = Object.fromEntries(pages.map((p) => [p.url, p]));

  // History: disaster events beyond BMKG's 15 latest, learning items and agenda by publication date.
  const hazards = new Map([...history.hazards, ...feed.hazards].map((h) => [h.id, h]));
  history.hazards = [...hazards.values()].filter((h) => h.date.slice(0, 10) >= daysAgo(today, HISTORY_DAYS));
  for (const l of data.learning) if (!l.is_sample && l.date) history.items[l.url] = { url: l.url, kind: "learning", date: l.date, title: l.title, source: l.source, network: OWNER[l.source] };
  for (const t of data.ticker) if (t.type === "event" && !t.is_sample && t.date) history.items[t.url] = { url: t.url, kind: "event", date: t.date, title: t.title, source: t.source, network: OWNER[t.source] };
  history.items = Object.fromEntries(Object.entries(history.items).filter(([, i]) => i.date >= daysAgo(today, HISTORY_DAYS)));

  const sources = data.source_checks ?? {};
  const stats = allNetworkStats(today, pages, history, data.network_sources ?? [], data.member_lists);
  const entry: DayEntry = {
    date: today,
    sources,
    networks: Object.fromEntries(stats.map((s) => [s.network, { active: s.active, affected: s.affected.length, responded: s.responded.length, members_named: s.members_named ?? 0 }])),
  };
  history.days = [...history.days.filter((d) => d.date !== today), entry].filter((d) => d.date >= daysAgo(today, 400));

  await Promise.all([writeJSON(HISTORY_KEY, history), writeJSON(EXTRACTIONS_KEY, store)]);
  return { date: today, ai, pages: pages.length, networks: entry.networks, sources_down: Object.keys(sources).filter((s) => !sources[s]) };
}

// The list a network sent us, else the one it publishes on its own site.
const OFFICIAL = anggota as unknown as Record<string, { source: string; members: string[] }>;
export function memberList(network: string, published: Dashboard["member_lists"] = {}) {
  const sent = OFFICIAL[network]?.members ?? [];
  return sent.length ? { names: sent, source: OFFICIAL[network].source } : { names: published[network]?.names ?? [], source: published[network]?.source ?? "" };
}

// Networks that have at least one readable partner site; the others show "belum ada sumber".
export function allNetworkStats(today: string, pages: PageRecord[], history: History, withSource: string[], published: Dashboard["member_lists"] = {}) {
  const past = dayAgo(history.days, today);
  return ACTORS.map((n) =>
    networkStats(n, today, pages, Object.values(history.items), history.hazards, memberList(n, published).names, withSource.includes(n), past?.networks?.[n]),
  );
}

// For the dashboard: the stored files, read once a day (refreshed by the cron after writing).
export const getStored = async () => {
  const [history, store] = await Promise.all([
    readJSON<History>(HISTORY_KEY, { days: [], hazards: [], items: {} }),
    readJSON<ExtractionStore>(EXTRACTIONS_KEY, { pages: {}, batch: null }),
  ]);
  history.items = Object.fromEntries(Object.entries(history.items).filter(([, i]) => passes(i)));
  return { history, pages: Object.fromEntries(Object.entries(store.pages).filter(([, p]) => passes(p))), titles: store.titles ?? {} };
};
