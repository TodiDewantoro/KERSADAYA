import "server-only";

import { getDashboard, type Dashboard, type Region } from "@/lib/data";
import { findPhoto } from "@/lib/activity-photos";
import { cached, getHazards, kabName } from "@/lib/hazards";
import { getPartnerActivities } from "@/lib/partner-activities";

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

// Sample network data + live disaster data (BMKG, GDACS).
export async function getLiveDashboard(): Promise<Dashboard> {
  const [data, feed, { byNet: partner, fetched_at: activities_fetched_at }] = await Promise.all([getDashboard(), getHazards(), getPartnerActivities()]);
  // Real posts replace a network's sample cards; networks without a live source keep theirs.
  const samples = data.activity_items.filter((a) => !partner.has(a.network)).map((a) => ({ ...a, is_sample: true }));
  const live = [...partner.values()].flat();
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
  const regions = new Map<string, Region>(data.regions.map((r) => [r.kode_wilayah, { ...r, hazards: [] }]));
  const unlocated: NonNullable<Dashboard["hazard_feed"]>["unlocated"] = [];

  for (const h of feed.hazards) {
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
    type: "disaster",
    title: `${h.type}: ${h.place}`,
    deadline: "",
    source: h.source,
    url: h.url,
  }));

  return {
    ...data,
    activity_items,
    activities_fetched_at,
    ticker: interleave(data.ticker, latest),
    regions: [...regions.values()],
    hazard_feed: { fetched_at: feed.fetched_at, sources: feed.sources, unlocated },
  };
}
