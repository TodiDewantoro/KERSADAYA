import "server-only";

import { NETWORKS, OWNER, getDashboard, type Dashboard, type Region } from "@/lib/data";
import { findPhoto } from "@/lib/activity-photos";
import { STORE_TAG, cached, getHazards, kabName, readableUrl } from "@/lib/hazards";
import { getOmsDirectory } from "@/lib/oms-directory";
import { getPartnerActivities } from "@/lib/partner-activities";
import { getPartnerLearning, getPartnerTicker } from "@/lib/partner-feeds";
import { mergeWithSamples, wibDate } from "@/lib/feed-parsers";
import type { PageRecord } from "@/lib/extraction";
import { downDays } from "@/lib/network-stats";
import { allNetworkStats, getStored, memberList } from "@/lib/pipeline";
import { ACTORS } from "@/lib/actors";
import { PHASES, levelOf, phaseOf, themesOf, type Phase } from "@/lib/classify";
import { networkInsight, type Published } from "@/lib/insights";

// The activity's own documentation photo, checked once a day; failures retried after an hour.
const photo = (url: string) => cached(`photo-v1:${url}`, () => findPhoto(url))().catch(() => null);

// No photo on the page: an illustration per activity type, clearly not documentation.
const PLACEHOLDER: Record<string, string> = {
  Pelatihan: "/contoh/pelatihan.svg",
  Simulasi: "/contoh/simulasi.svg",
  Respons: "/contoh/respons.svg",
  Diskusi: "/contoh/diskusi.svg",
  Pendanaan: "/contoh/pendanaan.svg",
  Liputan: "/contoh/diskusi.svg",
  Berita: "/contoh/diskusi.svg",
};

// Network items lead; one disaster after every two of them, so the ticker stays about the networks.
function interleave<T>(network: T[], disasters: T[]) {
  const out: T[] = [];
  network.forEach((n, i) => {
    out.push(n);
    if (i % 2 === 1 && disasters.length) out.push(disasters.shift()!);
  });
  return [...out, ...disasters];
}

// What the daily run stored (history, AI extraction). Missing or unreadable: the dashboard works without it.
const stored = cached("store-v1", getStored, STORE_TAG);
const EMPTY = { history: { days: [], hazards: [], items: {} }, pages: {} as Record<string, PageRecord>, titles: {} as Record<string, string> };

// Sample network data + live data: disasters (BMKG, GDACS), partner posts, ticker, Pojok Belajar,
// and what the daily run extracted and stored.
export async function getLiveDashboard(): Promise<Dashboard> {
  const [data, feed, partnerRes, ticker, learning, store, oms] = await Promise.all([
    getDashboard(),
    getHazards(),
    getPartnerActivities(),
    getPartnerTicker(),
    getPartnerLearning(),
    stored().catch((e) => (console.error("store:", e), EMPTY)),
    getOmsDirectory().catch((e) => (console.error("oms directory:", e), null)),
  ]);
  const { byNet: partner, fetched_at: activities_fetched_at } = partnerRes;
  const pages = store.pages;
  // A sensitive story's title with the name taken out by AI (checked); until then the neutral one.
  const shownTitle = (url: string, title: string) => store.titles[url] || title;
  const today = wibDate(new Date());
  const source_checks: Record<string, boolean> = {
    ...Object.fromEntries(feed.sources.map((s) => [s.name, s.ok])),
    ...partnerRes.sources,
    ...ticker.sources,
    ...learning.sources,
    "data.lokadaya.id": !!oms,
  };

  // Real posts replace a network's sample cards; networks without a live source keep theirs.
  const samples = data.activity_items.filter((a) => !partner.has(a.network)).map((a) => ({ ...a, is_sample: true }));
  // Kabupaten from AI extraction, only when the page names exactly one (rule 4).
  // Level and themes: AI once the page is read, keywords in the title and excerpt until then.
  const tagged = <T extends { network: string; title: string; summary: string; url: string }>(a: T) => ({
    ...a,
    level: pages[a.url]?.level ?? levelOf(a),
    // A sensitive page has no title or excerpt to read themes from (its title is neutral): none, so "perempuan" in it never counts.
    themes: pages[a.url]?.themes ?? ("sensitive" in a && a.sensitive ? [] : themesOf(`${a.title} ${a.summary}`)),
  });
  // A page AI read as sensitive (rule 5): no photo, the anonymous overview instead of the excerpt, and the class of the case.
  const onSite = (a: (typeof partnerRes.recent)[number]) => {
    const sp = pages[a.url]?.status === "sensitive" ? pages[a.url] : null;
    return sp
      ? tagged({ ...a, title: shownTitle(a.url, a.title), summary: sp.overview ?? "", image: undefined, photo_source: undefined, sensitive: true, case_kind: sp.case_kind, kode_wilayah: sp.kode_wilayah ?? null })
      : tagged({ ...a, ...("sensitive" in a && a.sensitive ? { title: shownTitle(a.url, a.title) } : {}), image: a.image ?? PLACEHOLDER[a.type], kode_wilayah: pages[a.url]?.kode_wilayah ?? null });
  };
  const live = [...partner.values()].flat().map(onSite);
  const activity_items = [
    ...live,
    // Photos of sensitive pages are never fetched (rule 5).
    ...(await Promise.all(
      samples.map(async (a) => {
        const found = "sensitive" in a && a.sensitive ? null : await photo(a.url);
        return { ...tagged(a), image: found ?? PLACEHOLDER[a.type], photo_source: found ? new URL(a.url).hostname : undefined };
      }),
    )),
  ];

  // Disasters: today's feeds plus the stored history (BMKG's feeds hold only the 15 latest each).
  const windowStart = Date.now() - Number(process.env.KERSADAYA_HAZARD_DAYS ?? 30) * 864e5;
  const allHazards = [...new Map([...store.history.hazards, ...feed.hazards].map((h) => [h.id, { ...h, url: readableUrl(h.url) }])).values()]
    .filter((h) => new Date(h.date).getTime() >= windowStart)
    .sort((a, z) => z.date.localeCompare(a.date));
  // Work areas: kabupaten named in each network's pages (AI). Until there are any, the sample (labelled).
  const located = Object.values(pages).filter((p) => p.status === "done" && p.kode_wilayah);
  const workLive = located.length > 0;
  const regions = new Map<string, Region>(
    workLive ? [] : data.regions.map((r) => [r.kode_wilayah, { ...r, hazards: [] }]),
  );
  for (const p of located) {
    const r = regions.get(p.kode_wilayah!) ?? { kode_wilayah: p.kode_wilayah!, name: kabName(p.kode_wilayah!), networks: [], has_data: true, hazards: [] };
    if (!r.networks.includes(p.network)) r.networks.push(p.network);
    regions.set(r.kode_wilayah, r);
  }
  // Disaster responses the networks published, per district and phase.
  const expired: Record<string, number> = {};
  for (const p of located) {
    if (!p.disaster_response) continue;
    const phase: Phase = p.disaster_response.phase ?? phaseOf(p.title) ?? "respons";
    if (Date.parse(today) - Date.parse(p.date) > PHASES.find((x) => x.id === phase)!.days * 864e5) {
      expired[phase] = (expired[phase] ?? 0) + 1;
      continue;
    }
    const r = regions.get(p.kode_wilayah!)!;
    (r.responses ??= []).push({ network: p.network, phase, title: p.title, url: p.url, date: p.date });
  }
  // Sensitive pages: the class of the case per kabupaten, with page title and link (rule 5). Never a name or a detail.
  for (const p of Object.values(pages)) {
    if (p.status !== "sensitive" || !p.kode_wilayah || !p.case_kind) continue;
    const r = regions.get(p.kode_wilayah) ?? { kode_wilayah: p.kode_wilayah, name: kabName(p.kode_wilayah), networks: [], has_data: true, hazards: [] };
    regions.set(r.kode_wilayah, r);
    const cases = (r.cases ??= []);
    const group = cases.find((g) => g.kind === p.case_kind) ?? cases[cases.push({ kind: p.case_kind, reports: [] }) - 1];
    group.reports.push({ network: p.network, title: shownTitle(p.url, p.title), url: p.url, date: p.date, villages: p.villages });
  }
  const unlocated: NonNullable<Dashboard["hazard_feed"]>["unlocated"] = [];

  for (const h of allHazards) {
    const item = { type: h.type, date: h.date, source: h.source, url: h.url, place: h.place, lat: h.lat, lng: h.lng };
    if (!h.kode_wilayah) {
      unlocated.push(item);
      continue;
    }
    // A district we hold no network data for: "belum ada data", not "tidak ada kegiatan".
    if (!regions.has(h.kode_wilayah))
      regions.set(h.kode_wilayah, { kode_wilayah: h.kode_wilayah, name: kabName(h.kode_wilayah), networks: [], has_data: false, hazards: [] });
    regions.get(h.kode_wilayah)!.hazards.push(item);
  }

  const latest = feed.hazards.slice(0, 3).map((h) => ({
    type: "disaster" as const,
    title: `${h.type}: ${h.place}`,
    deadline: "",
    source: h.source,
    url: readableUrl(h.url),
  }));

  // Grant calls: the deadline AI found on the page (quote checked). A call past its deadline is closed: left out.
  const opportunities = ticker.items.flatMap((t) => {
    const d = t.source === "lokadana" ? pages[t.url]?.deadline : null;
    if (!d) return [t];
    return d.date >= today ? [{ ...t, deadline: d.date }] : [];
  });
  // Running banner leads with learning: agenda (with how to join, when AI found it) and new materials.
  const learningTicker = [
    ...opportunities.filter((t) => t.type === "event").map((t) => ({ ...t, access: pages[t.url]?.access?.how })),
    ...learning.items
      .filter((l) => l.date)
      .sort((a, b) => b.date!.localeCompare(a.date!))
      .slice(0, 3)
      .map((l) => ({ type: "resource" as const, title: l.title, deadline: "", date: l.date, source: l.source, url: l.url, access: `Buka atau unduh di ${new URL(l.url).hostname}` })),
  ];
  const liveTicker = [...learningTicker, ...opportunities.filter((t) => t.type !== "event")];

  // AI facts, once there are any; until then the sample stays (labelled).
  const done = Object.values(pages).filter((p) => p.status === "done");
  const facts = done.flatMap((p) => p.beneficiaries ?? []);
  const signals = done
    .filter((p) => p.innovation)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)
    .map((p) => ({ text: p.innovation!.text, ai_confidence: p.innovation!.ai_confidence, sources: [{ label: `${p.network} · ${p.title}`, url: p.url, quote: p.innovation!.quote }] }));

  const days = store.history.days;
  // Networks with a readable site today; ILL shows "belum ada sumber" instead of zero.
  const network_sources = [...new Set([...partner.keys(), ...[...ticker.items, ...learning.items].map((i) => OWNER[i.source])])];
  const member_lists = Object.fromEntries(Object.entries(partnerRes.members).map(([n, names]) => [n, { names, source: new URL(NETWORKS[n].url).hostname }]));
  const network_stats = allNetworkStats(today, Object.values(pages), store.history, network_sources, member_lists);

  // Publications JMK lists on its homepage join Pojok Belajar.
  const learningLive: typeof learning.items = [
    ...learning.items,
    ...partnerRes.publications.map((p, i) => ({ id: `${p.network}-pub-${i}`, title: p.title, category: "E", region: "Nasional", source: p.network, url: p.url })),
  ];
  const published: Published[] = [
    ...partnerRes.recent.map((a) => ({ ...onSite(a), kind: "kegiatan" as const })),
    ...[...learningLive, ...ticker.past_events, ...opportunities.filter((t) => t.type === "event")]
      .filter((i) => (ACTORS as readonly string[]).includes(OWNER[i.source]))
      .map((i) => ({ network: OWNER[i.source], title: i.title, url: i.url, date: i.date, kind: "type" in i && i.type === "event" ? ("kegiatan" as const) : ("produk" as const) })),
  ];
  const insights = ACTORS.map((n) =>
    networkInsight(n, published, memberList(n, member_lists), today, network_sources.includes(n), network_stats.find((s) => s.network === n)),
  );

  const source_status = Object.keys(source_checks).map((name) => ({
    name,
    ok: source_checks[name],
    down_days: source_checks[name] ? 0 : Math.max(1, downDays(days, name)),
  }));

  // When the AI last read pages and when it reads next (AI_DAYS, WIB dates; empty = every day).
  const read = Object.values(pages).filter((p) => p.status !== "pending" && p.extracted_at);
  const aiDays = (process.env.AI_DAYS?.split(",").map((d) => d.trim()).filter(Boolean) ?? []).sort();
  const ai_status = {
    last_read: read.map((p) => p.extracted_at as string).sort().pop() ?? null,
    pages_read: read.length,
    waiting: Object.values(pages).filter((p) => p.status === "pending").length,
    next_day: aiDays.find((d) => d >= today) ?? null,
    every_day: aiDays.length === 0,
  };
  return {
    ...data,
    ai_status,
    oms_directory: oms,
    // Oldest live fetch, so "Diperbarui" never overstates freshness (rule 7).
    updated_at: [activities_fetched_at, feed.fetched_at].filter(Boolean).sort()[0] ?? new Date().toISOString(),
    // Badge only while some part still shows sample data (rule 6).
    is_sample: samples.length > 0 || !workLive || !facts.length || !signals.length,
    today,
    activity_items,
    recent_items: partnerRes.recent.map(onSite),
    past_events: ticker.past_events.filter((t) => Date.parse(today) - Date.parse(t.deadline) <= 365 * 864e5).sort((a, b) => b.deadline.localeCompare(a.deadline)),
    member_lists,
    published,
    insights,
    activities_fetched_at,
    ticker: interleave(mergeWithSamples(liveTicker, data.ticker), latest),
    learning: mergeWithSamples(learningLive, data.learning),
    beneficiaries_sample: !facts.length,
    beneficiaries: facts.length ? facts : data.beneficiaries,
    signals: signals.length ? signals : data.signals.map((s) => ({ ...s, is_sample: true })),
    network_stats,
    history_days: days.length,
    network_sources,
    work_area_live: workLive,
    response_expired: expired,
    source_status,
    source_checks,
    regions: [...regions.values()],
    hazard_feed: { fetched_at: feed.fetched_at, sources: feed.sources, unlocated },
  };
}
