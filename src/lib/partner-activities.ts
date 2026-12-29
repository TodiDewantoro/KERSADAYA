import "server-only";

import { isBlocked, safeUrl, screen, sift, type Alert, type Flag } from "@/lib/guard";
import { cached } from "@/lib/hazards";
import { membersInText } from "@/lib/members";
import { safeFetch } from "@/lib/safe-fetch";
import { clip, text } from "@/lib/text";

// Real activity posts from partner WordPress sites, through their public REST API (wp-json).
// Title, date, link, excerpt and featured photo come from the site as published.

export type PartnerActivity = {
  id: string;
  network: string;
  type: string;
  title: string;
  date: string;
  kode_wilayah: null; // a post does not state its kabupaten in a field; not guessed
  summary: string;
  url: string;
  image?: string;
  photo_source?: string;
  members?: string[]; // member organisations named in the article (exact names, no AI)
  raw_title?: string; // only on the daily run, to rewrite it without names; never stored, never sent to the page
  sensitive?: boolean; // survivor stories (rule 5): neutral title, no excerpt, no photo until AI has read the page
  flags?: Flag[]; // from the guard; removed by sift() before anything is shown
};

type Source = { network: string; site: string; query: string; type: (categories: number[], link: string) => string; sensitive?: (link: string) => boolean; photos?: false; timeout?: number };

const SOURCES: Source[] = [
  { network: "LOKADAYA", site: "https://lokadaya.id", query: "categories=884", type: () => "Liputan" }, // liputan-kegiatan
  { network: "LOKADAYA", site: "https://lokadana.lokadaya.id", query: "", type: (c) => (c.includes(8) ? "Pendanaan" : "Liputan") }, // 8 = panggilan-hibah
  { network: "KSO", site: "https://simpulpfb.id", query: "", type: () => "Liputan" },
  // KSO's regional sites, linked from simpulpfb.id (found 17 Dec 2026). Their posts overlap: the same four appear on
  // every site, so posts are de-duplicated by title and date, keeping the first site listed here.
  // WLHL's own site (found 20 Dec 2026; lbhapik.or.id/wlh/ is only an old profile page). Its "Cerita Perempuan" are survivor
  // and leader stories: sensitive from the start (rule 5). Titles carry people's names, so they are replaced by a neutral one.
  {
    network: "WLHL", site: "https://wlhl.lbhapik.or.id", query: "", photos: false, timeout: 60000, // this server answers in 1.5 s to 57 s (measured 20 Dec); the daily refresh warms the cache, visitors never wait for it
    type: (_c, link) => (/\/cerita-perempuan\//.test(link) ? "Cerita" : /\/kegiatan\//.test(link) ? "Kegiatan" : /\/publikasi\//.test(link) ? "Kajian" : "Artikel"),
    sensitive: (link) => /\/cerita-perempuan\//.test(link),
  },
  ...["ksosumbagsel", "ksosumbagut", "ksotanahpapua", "ksojawa", "ksoborneo", "ksobalinusra"].map(
    (h): Source => ({ network: "KSO", site: `https://${h}.simpulpfb.id`, query: "", type: () => "Liputan" }),
  ),
];
const PER_NETWORK = 2; // on the mixed carousel
const PER_SITE = 10; // for one network's own view, freshness and themes

type Post = {
  id: number;
  date: string;
  link: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  content?: { rendered: string }; // screened, never kept (rule 8)
  categories: number[];
  _embedded?: { "wp:featuredmedia"?: { source_url?: string }[] };
};

// The same post on several sites of one network is one post.
const sameTitle = (p: PartnerActivity) => `${p.title.toLowerCase().replace(/\s+/g, " ")}|${p.date}`;
export const dedupe = (list: PartnerActivity[]) => [...new Map(list.map((p) => [sameTitle(p), p] as const).reverse()).values()].reverse();

async function fetchSource(s: Source, n = PER_SITE, keepRaw = false): Promise<PartnerActivity[]> {
  const url = `${s.site}/wp-json/wp/v2/posts?per_page=${n}${s.photos === false ? "&_fields=id,date,link,title,excerpt,categories,content" : "&_embed=wp:featuredmedia"}${s.query ? "&" + s.query : ""}`;
  const res = await safeFetch(url, s.timeout);
  if (!res.ok) throw new Error(`${s.site}: HTTP ${res.status}`);
  const posts = (await res.json()) as Post[];
  const host = new URL(s.site).hostname;
  const turn: Record<string, number> = {};
  return posts.map((p) => {
    const hidden = !!s.sensitive?.(p.link);
    const image = hidden ? undefined : (safeUrl(p._embedded?.["wp:featuredmedia"]?.[0]?.source_url) ?? undefined);
    const date = p.date.slice(0, 10);
    // Stories of one day get a number, so they stay apart when de-duplicated by title and date.
    const title = hidden ? `Cerita perempuan pemimpin ${s.network}${(turn[date] = (turn[date] ?? 0) + 1) > 1 ? ` (${turn[date]})` : ""}` : text(p.title.rendered);
    const flags = screen({ title: text(p.title.rendered), url: p.link, summary: text(p.excerpt.rendered), html: p.content?.rendered });
    return {
      id: `${host}-${p.id}`,
      network: s.network,
      type: s.type(p.categories, p.link),
      title,
      date,
      kode_wilayah: null,
      summary: hidden ? "" : clip(text(p.excerpt.rendered).replace(/\s*(\[…\]|…)?\s*(Baca selengkapnya|Read more).*$/i, "")),
      url: p.link,
      ...(hidden ? { sensitive: true, ...(keepRaw ? { raw_title: text(p.title.rendered) } : {}) } : {}),
      ...(image ? { image, photo_source: host } : {}),
      ...(flags.length ? { flags } : {}),
    };
  });
}

// JMK (Laravel + Inertia): the homepage carries its latest news as JSON in <script data-page="app">.
// Its "members" list is the network's own published member list.
type JmkNews = { id: number; title: string; url: string; excerpt: string; featured_image_url?: string; published_at: string };
type JmkPublication = { id: number; title: string; file_url: string; year?: string };
async function jmkProps(url: string) {
  const res = await safeFetch(url);
  if (!res.ok) throw new Error(`jmk-indonesia.org: HTTP ${res.status}`);
  const json = /<script data-page="app" type="application\/json">([\s\S]*?)<\/script>/.exec(await res.text())?.[1];
  return json ? JSON.parse(json).props : undefined;
}
type Site = { items: PartnerActivity[]; members?: string[]; publications?: { title: string; url: string; flags?: Flag[] }[] };
async function fetchJMK(): Promise<Site> {
  const props = await jmkProps("https://jmk-indonesia.org/");
  const news = props?.latestNews as JmkNews[] | undefined;
  const members = ((props?.members ?? []) as { name: string }[]).map((m) => text(m.name));
  if (!news?.length) throw new Error("jmk-indonesia.org: latestNews not found"); // page changed: alert, keep sample
  const items = await Promise.all(news.map(async (n) => {
    // The article body names the members that took part. Unreadable: no names, never an error.
    const body = await jmkProps(n.url).then((p) => text(JSON.stringify(p?.article?.body ?? ""))).catch(() => "");
    const image = safeUrl(n.featured_image_url);
    const flags = screen({ title: text(n.title), url: n.url, summary: text(n.excerpt), html: body });
    return {
    id: `jmk-${n.id}`,
    network: "JMK",
    type: "Berita",
    title: text(n.title),
    date: n.published_at.slice(0, 10),
    kode_wilayah: null,
    summary: clip(text(n.excerpt)),
    url: n.url,
    ...(image ? { image, photo_source: "jmk-indonesia.org" } : {}),
    members: membersInText(members, `${n.title} ${body}`),
    ...(flags.length ? { flags } : {}),
    } satisfies PartnerActivity;
  }));
  const publications = ((props?.latestPublications ?? []) as JmkPublication[]).map((p) => {
    const flags = screen({ title: text(p.title), url: p.file_url }).filter((f) => f.kind !== "judul-diganti"); // a file name need not match
    return { title: text(p.title), url: p.file_url, ...(flags.length ? { flags } : {}) };
  });
  return { items, members, publications };
}

// ILL (near.ngo) is not here: the site answers automated requests with a captcha.
const fetchers = [
  ...SOURCES.map((s) => ({ network: s.network, name: new URL(s.site).hostname, get: cached(`wp-v5:${s.site}`, async (): Promise<Site & { at: string }> => ({ at: new Date().toISOString(), items: await fetchSource(s) })) })),
  { network: "JMK", name: "jmk-indonesia.org", get: cached("jmk-v5", async (): Promise<Site & { at: string }> => ({ at: new Date().toISOString(), ...(await fetchJMK()) })) },
];

// Newest PER_NETWORK posts per network. A network whose sites all failed is left out,
// so the caller keeps its sample cards.
// fetched_at: the oldest successful fetch, so "Diperbarui" never overstates freshness.
export type PartnerResult = {
  byNet: Map<string, PartnerActivity[]>;
  recent: PartnerActivity[]; // every post fetched, newest first
  members: Record<string, string[]>; // member lists the networks publish themselves
  publications: { network: string; title: string; url: string }[];
  fetched_at: string | null;
  sources: Record<string, boolean>;
  alerts: Alert[]; // for the team (guard-run.ts), never for the page
  counts: Record<string, number>; // posts read per site
};
export async function getPartnerActivities(): Promise<PartnerResult> {
  const results = await Promise.allSettled(fetchers.map((f) => f.get()));
  const byNet = new Map<string, PartnerActivity[]>();
  let fetched_at: string | null = null;
  const sources: Record<string, boolean> = {};
  const members: PartnerResult["members"] = {};
  const publications: PartnerResult["publications"] = [];
  const alerts: Alert[] = [];
  const counts: Record<string, number> = {};
  results.forEach((r, i) => {
    sources[fetchers[i].name] = r.status === "fulfilled";
    if (r.status === "rejected") return console.error("partner activities:", r.reason);
    const net = fetchers[i].network;
    const items = sift(r.value.items, fetchers[i].name);
    const files = sift(r.value.publications ?? [], fetchers[i].name);
    alerts.push(...items.alerts, ...files.alerts);
    counts[fetchers[i].name] = r.value.items.length;
    byNet.set(net, dedupe([...(byNet.get(net) ?? []), ...items.ok]));
    if (r.value.members?.length) members[net] = r.value.members;
    for (const p of files.ok) publications.push({ network: net, ...p });
    if (!fetched_at || r.value.at < fetched_at) fetched_at = r.value.at;
  });
  const recent = [...byNet.values()].flat().sort((a, b) => b.date.localeCompare(a.date));
  for (const [net, list] of byNet) byNet.set(net, list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, PER_NETWORK));
  return { byNet, recent, members, publications, fetched_at, sources, alerts, counts };
}

// Titles of the sources' sensitive stories as written, for the daily run only: AI rewrites each without the person's name.
export async function sensitiveTitles(): Promise<{ url: string; raw_title: string }[]> {
  const results = await Promise.allSettled(SOURCES.filter((s) => s.sensitive).map((s) => fetchSource(s, 50, true)));
  return results.flatMap((r) => (r.status === "fulfilled" ? r.value : [])).flatMap((a) => (a.raw_title && !isBlocked(a.flags) ? [{ url: a.url, raw_title: a.raw_title }] : []));
}

// For AI extraction (daily cron): the newest 10 posts per site, so the index has enough to count.
export async function extractionCandidates(): Promise<PartnerActivity[]> {
  const results = await Promise.allSettled([...SOURCES.map((s) => fetchSource(s)), fetchJMK().then((r) => r.items)]);
  return dedupe(sift(results.flatMap((r) => (r.status === "fulfilled" ? r.value : [])), "").ok);
}
