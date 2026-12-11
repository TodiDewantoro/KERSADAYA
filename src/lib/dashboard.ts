import "server-only";

import { getDashboard, type Dashboard, type Pillar, type Region } from "@/lib/data";
import { findPhoto } from "@/lib/activity-photos";
import { STORE_TAG, cached, getHazards, kabName } from "@/lib/hazards";
import { getPartnerActivities } from "@/lib/partner-activities";
import { getPartnerLearning, getPartnerTicker } from "@/lib/partner-feeds";
import { mergeWithSamples, wibDate } from "@/lib/feed-parsers";
import type { PageRecord } from "@/lib/extraction";
import { PILLAR_FORMULA, PILLAR_UNITS, computePillars, downDays, pillarHistory } from "@/lib/index-6";
import { getStored } from "@/lib/pipeline";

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
const EMPTY = { history: { days: [], hazards: [], items: {} }, pages: {} as Record<string, PageRecord> };

// Sample network data + live data: disasters (BMKG, GDACS), partner posts, ticker, Pojok Belajar,
// and what the daily run extracted and stored.
export async function getLiveDashboard(): Promise<Dashboard> {
  const [data, feed, partnerRes, ticker, learning, store] = await Promise.all([
    getDashboard(),
    getHazards(),
    getPartnerActivities(),
    getPartnerTicker(),
    getPartnerLearning(),
    stored().catch((e) => (console.error("store:", e), EMPTY)),
  ]);
  const { byNet: partner, fetched_at: activities_fetched_at } = partnerRes;
  const pages = store.pages;
  const today = wibDate(new Date());
  const source_checks = {
    ...Object.fromEntries(feed.sources.map((s) => [s.name, s.ok])),
    ...partnerRes.sources,
    ...ticker.sources,
    ...learning.sources,
  };

  // Real posts replace a network's sample cards; networks without a live source keep theirs.
  const samples = data.activity_items.filter((a) => !partner.has(a.network)).map((a) => ({ ...a, is_sample: true }));
  // Kabupaten from AI extraction, only when the page names exactly one (rule 4).
  const live = [...partner.values()].flat().map((a) => ({ ...a, kode_wilayah: pages[a.url]?.kode_wilayah ?? null }));
  const activity_items = [
    ...live.map((a) => ({ ...a, image: a.image ?? PLACEHOLDER[a.type] })),
    // Sensitive pages are never fetched (rule 5).
    ...(await Promise.all(
      samples.map(async (a) => {
        const found = "sensitive" in a && a.sensitive ? null : await photo(a.url);
        return { ...a, image: found ?? PLACEHOLDER[a.type], photo_source: found ? new URL(a.url).hostname : undefined };
      }),
    )),
  ];

  // Disasters: today's feeds plus the stored history (BMKG's feeds hold only the 15 latest each).
  const windowStart = Date.now() - Number(process.env.KERSADAYA_HAZARD_DAYS ?? 30) * 864e5;
  const allHazards = [...new Map([...store.history.hazards, ...feed.hazards].map((h) => [h.id, h])).values()]
    .filter((h) => new Date(h.date).getTime() >= windowStart)
    .sort((a, z) => z.date.localeCompare(a.date));
  const regions = new Map<string, Region>(data.regions.map((r) => [r.kode_wilayah, { ...r, hazards: [] }]));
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
    url: h.url,
  }));

  // Grant calls: the deadline AI found on the page (quote checked). A call past its deadline is closed: left out.
  const liveTicker = ticker.items.flatMap((t) => {
    const d = t.source === "lokadana" ? pages[t.url]?.deadline : null;
    if (!d) return [t];
    return d.date >= today ? [{ ...t, deadline: d.date }] : [];
  });

  // AI facts, once there are any; until then the sample stays (labelled).
  const done = Object.values(pages).filter((p) => p.status === "done");
  const facts = done.flatMap((p) => p.beneficiaries ?? []);
  const signals = done
    .filter((p) => p.innovation)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)
    .map((p) => ({ text: p.innovation!.text, ai_confidence: p.innovation!.ai_confidence, sources: [{ label: `${p.network} · ${p.title}`, url: p.url, quote: p.innovation!.quote }] }));

  // Index: the draft formula once the daily run has stored at least one day.
  const days = store.history.days;
  const lastDay = days.at(-1);
  const counted = lastDay && computePillars(lastDay.date, done, Object.values(store.history.items), lastDay.sources);
  const pillars: Pillar[] = lastDay
    ? data.pillars.map((p) => {
        const h = pillarHistory(days, p.id, lastDay.date);
        return {
          id: p.id,
          value: lastDay.pillars[p.id] ?? 0,
          change_30d: h.change_30d,
          series: h.series,
          days: h.days,
          unit: PILLAR_UNITS[p.id],
          formula: PILLAR_FORMULA[p.id],
          sources: (counted as Record<string, { sources: Pillar["sources"] }>)[p.id]?.sources ?? [],
        };
      })
    : data.pillars;

  const source_status = Object.keys(source_checks).map((name) => ({
    name,
    ok: source_checks[name],
    down_days: source_checks[name] ? 0 : Math.max(1, downDays(days, name)),
  }));

  return {
    ...data,
    is_sample: true, // parts of the page still use sample data
    today,
    activity_items,
    activities_fetched_at,
    ticker: interleave(mergeWithSamples(liveTicker, data.ticker), latest),
    learning: mergeWithSamples(learning.items, data.learning),
    beneficiaries: facts.length ? facts : data.beneficiaries,
    signals: signals.length ? signals : data.signals,
    pillars,
    pillars_draft: !!lastDay,
    source_status,
    source_checks,
    regions: [...regions.values()],
    hazard_feed: { fetched_at: feed.fetched_at, sources: feed.sources, unlocated },
  };
}
