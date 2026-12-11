import "server-only";

import { cached } from "@/lib/hazards";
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
};

type Source = { network: string; site: string; query: string; type: (categories: number[]) => string };

const SOURCES: Source[] = [
  { network: "LOKADAYA", site: "https://lokadaya.id", query: "categories=884", type: () => "Liputan" }, // liputan-kegiatan
  { network: "LOKADAYA", site: "https://lokadana.lokadaya.id", query: "", type: (c) => (c.includes(8) ? "Pendanaan" : "Liputan") }, // 8 = panggilan-hibah
  { network: "KSO", site: "https://simpulpfb.id", query: "", type: () => "Liputan" },
];
const PER_NETWORK = 2;

type Post = {
  id: number;
  date: string;
  link: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  categories: number[];
  _embedded?: { "wp:featuredmedia"?: { source_url?: string }[] };
};

async function fetchSource(s: Source, n = PER_NETWORK): Promise<PartnerActivity[]> {
  const url = `${s.site}/wp-json/wp/v2/posts?per_page=${n}&_embed=wp:featuredmedia${s.query ? "&" + s.query : ""}`;
  const res = await fetch(url, { headers: { "User-Agent": "KERSADAYA-prototype/0.1" }, signal: AbortSignal.timeout(10000), cache: "no-store" });
  if (!res.ok) throw new Error(`${s.site}: HTTP ${res.status}`);
  const posts = (await res.json()) as Post[];
  const host = new URL(s.site).hostname;
  return posts.map((p) => {
    const image = p._embedded?.["wp:featuredmedia"]?.[0]?.source_url;
    return {
      id: `${host}-${p.id}`,
      network: s.network,
      type: s.type(p.categories),
      title: text(p.title.rendered),
      date: p.date.slice(0, 10),
      kode_wilayah: null,
      summary: clip(text(p.excerpt.rendered).replace(/\s*(\[…\]|…)?\s*(Baca selengkapnya|Read more).*$/i, "")),
      url: p.link,
      ...(image ? { image, photo_source: host } : {}),
    };
  });
}

// JMK (Laravel + Inertia): the homepage carries its latest news as JSON in <script data-page="app">.
type JmkNews = { id: number; title: string; url: string; excerpt: string; featured_image_url?: string; published_at: string };
async function fetchJMK(): Promise<PartnerActivity[]> {
  const res = await fetch("https://jmk-indonesia.org/", { headers: { "User-Agent": "KERSADAYA-prototype/0.1" }, signal: AbortSignal.timeout(10000), cache: "no-store" });
  if (!res.ok) throw new Error(`jmk-indonesia.org: HTTP ${res.status}`);
  const json = /<script data-page="app" type="application\/json">([\s\S]*?)<\/script>/.exec(await res.text())?.[1];
  const news = json ? (JSON.parse(json).props?.latestNews as JmkNews[] | undefined) : undefined;
  if (!news?.length) throw new Error("jmk-indonesia.org: latestNews not found"); // page changed: alert, keep sample
  return news.map((n) => ({
    id: `jmk-${n.id}`,
    network: "JMK",
    type: "Berita",
    title: text(n.title),
    date: n.published_at.slice(0, 10),
    kode_wilayah: null,
    summary: clip(text(n.excerpt)),
    url: n.url,
    ...(n.featured_image_url ? { image: n.featured_image_url, photo_source: "jmk-indonesia.org" } : {}),
  }));
}

// ILL (near.ngo) is not here: the site answers automated requests with a captcha.
const fetchers = [
  ...SOURCES.map((s) => ({ network: s.network, name: new URL(s.site).hostname, get: cached(`wp-v2:${s.site}`, async () => ({ at: new Date().toISOString(), items: await fetchSource(s) })) })),
  { network: "JMK", name: "jmk-indonesia.org", get: cached("jmk-v2", async () => ({ at: new Date().toISOString(), items: await fetchJMK() })) },
];

// Newest PER_NETWORK posts per network. A network whose sites all failed is left out,
// so the caller keeps its sample cards.
// fetched_at: the oldest successful fetch, so "Diperbarui" never overstates freshness.
export async function getPartnerActivities(): Promise<{ byNet: Map<string, PartnerActivity[]>; fetched_at: string | null; sources: Record<string, boolean> }> {
  const results = await Promise.allSettled(fetchers.map((f) => f.get()));
  const byNet = new Map<string, PartnerActivity[]>();
  let fetched_at: string | null = null;
  const sources: Record<string, boolean> = {};
  results.forEach((r, i) => {
    sources[fetchers[i].name] = r.status === "fulfilled";
    if (r.status === "rejected") return console.error("partner activities:", r.reason);
    const net = fetchers[i].network;
    byNet.set(net, [...(byNet.get(net) ?? []), ...r.value.items]);
    if (!fetched_at || r.value.at < fetched_at) fetched_at = r.value.at;
  });
  for (const [net, list] of byNet) byNet.set(net, list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, PER_NETWORK));
  return { byNet, fetched_at, sources };
}

// For AI extraction (daily cron): the newest 10 posts per site, so the index has enough to count.
export async function extractionCandidates(): Promise<PartnerActivity[]> {
  const results = await Promise.allSettled([...SOURCES.map((s) => fetchSource(s, 10)), fetchJMK()]);
  return results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
}
