import "server-only";

import { getDashboard, type Dashboard, type Region } from "@/lib/data";
import { getHazards, kabName } from "@/lib/hazards";

// Sample network data + live disaster data (BMKG, GDACS).
export async function getLiveDashboard(): Promise<Dashboard> {
  const [data, feed] = await Promise.all([getDashboard(), getHazards()]);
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
    ticker: [...latest, ...data.ticker],
    regions: [...regions.values()],
    hazard_feed: { fetched_at: feed.fetched_at, sources: feed.sources, unlocated },
  };
}
