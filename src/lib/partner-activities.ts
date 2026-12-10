import "server-only";

import { cached } from "@/lib/hazards";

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

const ENTITIES: Record<string, string> = { amp: "&", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", lt: "<", gt: ">" };
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) =>
    e[0] === "#" ? String.fromCodePoint(parseInt(e[1] === "x" || e[1] === "X" ? e.slice(2) : e.slice(1), e[1] === "x" || e[1] === "X" ? 16 : 10)) : (ENTITIES[e.toLowerCase()] ?? m),
  );
const text = (html: string) => decode(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
// A short excerpt, not a copy of the article (rule 8).
const clip = (s: string, n = 180) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(" ", n)).replace(/[,.;:]$/, "") + "…");

type Post = {
  id: number;
  date: string;
  link: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  categories: number[];
  _embedded?: { "wp:featuredmedia"?: { source_url?: string }[] };
};

async function fetchSource(s: Source): Promise<PartnerActivity[]> {
  const url = `${s.site}/wp-json/wp/v2/posts?per_page=${PER_NETWORK}&_embed=wp:featuredmedia${s.query ? "&" + s.query : ""}`;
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

const fetchers = SOURCES.map((s) => cached(`wp-v1:${s.site}`, () => fetchSource(s)));

// Newest PER_NETWORK posts per network. A network whose sites all failed is left out,
// so the caller keeps its sample cards.
export async function getPartnerActivities(): Promise<Map<string, PartnerActivity[]>> {
  const results = await Promise.allSettled(fetchers.map((f) => f()));
  const byNet = new Map<string, PartnerActivity[]>();
  results.forEach((r, i) => {
    if (r.status === "rejected") return console.error("partner activities:", r.reason);
    const net = SOURCES[i].network;
    byNet.set(net, [...(byNet.get(net) ?? []), ...r.value]);
  });
  for (const [net, list] of byNet) byNet.set(net, list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, PER_NETWORK));
  return byNet;
}
