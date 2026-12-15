import "server-only";

import { cached } from "@/lib/hazards";
import { cleanUrl, downloadCategory, parseEventDate, parseGalangdaya, wibDate, type LearningItem, type TickerItem } from "@/lib/feed-parsers";
import { clip, text } from "@/lib/text";

// Ticker (peluang, agenda, galang dana) and Pojok Belajar items from partner sites.
// Each fetch is cached a day; a failed source is left out and its sample items stay, labelled.

const UA = { "User-Agent": "KERSADAYA-prototype/0.1" };
const get = async (url: string) => {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(10000), cache: "no-store" });
  if (!res.ok) throw new Error(`${new URL(url).hostname}: HTTP ${res.status}`);
  return res;
};
type WP = { id: number; date: string; link: string; title: { rendered: string }; excerpt?: { rendered: string }; dlm_download_category?: number[] };
const wp = async (url: string) => (await (await get(url)).json()) as WP[];

// lokadana: newest calls for grants (category 8 = panggilan-hibah). The post states no deadline field;
// the deadline sits in the text and needs AI extraction, so only the announcement date is shown.
async function lokadanaCalls(): Promise<TickerItem[]> {
  const posts = await wp("https://lokadana.lokadaya.id/wp-json/wp/v2/posts?categories=8&per_page=2&_fields=id,date,link,title");
  return posts.map((p) => ({ type: "opportunity", title: text(p.title.rendered), deadline: "", date: p.date.slice(0, 10), source: "lokadana", url: p.link }));
  // The deadline comes from AI extraction (dashboard.ts), checked against the page text.
}

// lokadaya.id agenda: the newest events with a start date.
// Events that already happened come back separately, for Ruang Sinergi and Pojok Belajar.
async function lokadayaEvents(): Promise<TickerItem[]> {
  const posts = await wp("https://lokadaya.id/wp-json/wp/v2/mec-events?per_page=12&_fields=id,date,link,title");
  const items = await Promise.all(
    posts.map(async (p) => {
      const start = parseEventDate(await (await get(p.link)).text());
      return start ? [{ type: "event" as const, title: text(p.title.rendered), deadline: start, date: p.date.slice(0, 10), source: "lokadaya", url: p.link }] : [];
    }),
  );
  return items.flat();
}

async function galangdayaCampaigns(now: Date): Promise<TickerItem[]> {
  const items = parseGalangdaya(await (await get("https://galangdaya.id/galang_daya")).text(), now);
  if (!items.length) throw new Error("galangdaya.id: no campaign cards found"); // page changed: keep sample
  return items.sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 3);
}

// lokadaya.id pustaka (Download Monitor): the 50 newest of about 345 materials. Downloads have no excerpt, so no summary.
async function lokadayaLibrary(): Promise<LearningItem[]> {
  const posts = await wp("https://lokadaya.id/wp-json/wp/v2/dlm_download?per_page=50&_fields=id,date,link,title,dlm_download_category");
  // "IMG-…" uploads are photos, some named after a person (rule 5).
  return posts.filter((p) => !/^IMG[-_]/i.test(p.title.rendered)).map((p) => ({
    id: `lokadaya-dl-${p.id}`,
    title: text(p.title.rendered),
    category: downloadCategory(p.dlm_download_category ?? []),
    region: "Nasional",
    source: "lokadaya",
    url: cleanUrl(p.link),
    date: p.date.slice(0, 10),
  }));
}

// sadaya.network: facilitation reports, i.e. expertise on offer (B). Owner still to confirm.
async function sadayaFacilitation(): Promise<LearningItem[]> {
  const posts = await wp("https://sadaya.network/wp-json/wp/v2/posts?per_page=2&_fields=id,date,link,title,excerpt");
  return posts.map((p) => ({
    id: `sadaya-${p.id}`,
    title: text(p.title.rendered),
    category: "B",
    region: "Nasional",
    source: "sadaya",
    url: p.link,
    date: p.date.slice(0, 10),
    summary: clip(text(p.excerpt?.rendered ?? "")) || undefined,
  }));
}

// WLHL (lbhapik.or.id/wlh/) is not here: the section has only profile pages, no stories feed.
// SHERPA is not here: its sitemap lists 5 section pages and articles are still placeholder text.
const at = <T>(fn: () => Promise<T[]>) => async () => ({ at: new Date().toISOString(), items: await fn() });
const tickerFeeds = [
  { name: "lokadana.lokadaya.id (hibah)", get: cached("lokadana-calls-v1", at(lokadanaCalls)) },
  { name: "lokadaya.id (agenda)", get: cached("lokadaya-events-v2", at(lokadayaEvents)) },
  { name: "galangdaya.id", get: cached("galangdaya-v1", at(() => galangdayaCampaigns(new Date()))) },
];
const learningFeeds = [
  { name: "lokadaya.id (pustaka)", get: cached("lokadaya-library-v2", at(lokadayaLibrary)) },
  { name: "sadaya.network", get: cached("sadaya-v1", at(sadayaFacilitation)) },
];

async function collect<T>(feeds: { name: string; get: () => Promise<{ at: string; items: T[] }> }[]) {
  const results = await Promise.allSettled(feeds.map((f) => f.get()));
  const sources: Record<string, boolean> = {};
  const items = results.flatMap((r, i) => {
    sources[feeds[i].name] = r.status === "fulfilled";
    return r.status === "fulfilled" ? r.value.items : (console.error("partner feeds:", r.reason), []);
  });
  return { items, sources };
}

export async function getPartnerTicker() {
  const { items, sources } = await collect(tickerFeeds);
  const today = wibDate(new Date());
  const past = (t: TickerItem) => t.type === "event" && t.deadline < today;
  return { items: items.filter((t) => !past(t)), past_events: items.filter(past), sources };
}
export const getPartnerLearning = () => collect(learningFeeds);
