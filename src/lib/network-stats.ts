// Per-network picture for the landing page: activity, members named on the site, disaster response.
// Each network is shown on its own and compared only with its own past (rule 1). Pure module, tested.

import type { PageRecord } from "@/lib/extraction";

export type ItemSeen = { url: string; kind: "learning" | "event"; date: string; title: string; source: string; network?: string };
export type NetworkDay = { active: number; affected: number; responded: number; members_named: number };
export type DayEntry = { date: string; sources: Record<string, boolean>; networks?: Record<string, NetworkDay> };
export type HazardLite = { kode_wilayah: string | null; date: string };

export type NetworkStats = {
  network: string;
  has_source: boolean; // false: no partner site of this network can be read yet ("belum ada sumber")
  active: number; // pages, materials and agenda published in the last 30 days
  active_change: number | null; // vs 30 days ago, null until there is that much history
  work_area: string[]; // kabupaten named in the network's pages (AI, last year)
  affected: string[]; // work-area kabupaten hit by a disaster in the last 30 days
  responded: string[]; // of those, where the network published about that kabupaten on or after the event
  orgs_named: string[]; // organisations named on the network's pages (AI)
  members_total: number | null; // official member list size, null until the network sends it
  members_named: number | null; // members found among orgs_named
  pages: { title: string; url: string }[]; // what was counted, for the source drawer
};

const daysBefore = (iso: string, n: number) => new Date(Date.parse(iso) - n * 864e5).toISOString().slice(0, 10);
// "Yayasan Penabulu" and "Penabulu" match; punctuation and case are ignored.
const orgKey = (s: string) => s.toLowerCase().replace(/\b(yayasan|perkumpulan|lembaga|perhimpunan|komunitas)\b/g, "").replace(/[^a-z0-9]/g, "");
export function matchMembers(members: string[], named: string[]) {
  const ids = members.map(orgKey);
  // "PKBI" fits several members: a shorter name counts only when it fits exactly one.
  const keys = named.map(orgKey).filter((n) => n.length >= 4 && ids.filter((k) => k !== n && k.includes(n)).length <= 1);
  return members.filter((_, i) => ids[i].length >= 4 && keys.some((n) => n.includes(ids[i]) || ids[i].includes(n)));
}

export function networkStats(
  network: string,
  today: string,
  pages: PageRecord[],
  items: ItemSeen[],
  hazards: HazardLite[],
  members: string[],
  has_source: boolean,
  past?: NetworkDay,
): NetworkStats {
  const from30 = daysBefore(today, 30);
  const own = pages.filter((p) => p.network === network);
  const recent = own.filter((p) => p.date > from30 && p.date <= today);
  const recentItems = items.filter((i) => i.network === network && i.date > from30 && i.date <= today);
  const done = own.filter((p) => p.status === "done");

  const work_area = [...new Set(done.map((p) => p.kode_wilayah).filter((k): k is string => !!k))].sort();
  const hits = hazards.filter((h) => h.kode_wilayah && h.date.slice(0, 10) > from30 && work_area.includes(h.kode_wilayah));
  const affected = [...new Set(hits.map((h) => h.kode_wilayah!))].sort();
  const responded = affected.filter((k) => {
    const first = hits.filter((h) => h.kode_wilayah === k).map((h) => h.date.slice(0, 10)).sort()[0];
    return done.some((p) => p.kode_wilayah === k && p.date >= first);
  });

  const orgs_named = [...new Set(done.flatMap((p) => p.organisations ?? []))].sort();
  const active = recent.length + recentItems.length;
  return {
    network,
    has_source,
    active,
    active_change: past ? active - past.active : null,
    work_area,
    affected,
    responded,
    orgs_named,
    members_total: members.length ? members.length : null,
    members_named: members.length ? matchMembers(members, orgs_named).length : null,
    pages: [...recent.map((p) => ({ title: p.title, url: p.url })), ...recentItems.map((i) => ({ title: i.title, url: i.url }))],
  };
}

// The day entry from 30 or more days ago, for "vs 30 hari lalu".
export const dayAgo = (days: DayEntry[], today: string) => days.filter((d) => d.date <= daysBefore(today, 30)).at(-1);

// "Sumber tidak terjangkau sejak N hari": consecutive failed days, counting back from the latest.
export function downDays(days: DayEntry[], name: string) {
  let n = 0;
  for (const d of [...days].reverse()) {
    if (!(name in d.sources)) continue;
    if (d.sources[name]) break;
    n++;
  }
  return n;
}
