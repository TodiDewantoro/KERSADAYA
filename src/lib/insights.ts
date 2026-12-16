// "Gambaran umum kerja jaringan" and "Gambaran umum kontribusi kerja jaringan": one picture per network. Pure module, tested.

import { contextsOf, freshness, THEMES, themesOf, type Context, type Grade, type Level, type Theme } from "@/lib/classify";
import type { NetworkStats } from "@/lib/network-stats";
import { membersInText } from "@/lib/members";

// Anything a network published that carries a title: post, material or event.
export type Published = { network: string; title: string; summary?: string; url: string; date?: string; themes?: Theme[]; level?: Level; members?: string[]; kind: "kegiatan" | "produk" };
export type Link = { title: string; url: string; date?: string };
export type NetworkInsight = {
  network: string;
  has_source: boolean;
  latest: Link | null;
  grade: Grade | null; // from the newest publication date only (FRESHNESS_RULE)
  themes: { id: Theme; items: Link[] }[]; // up to three, most published first
  members: { names: string[]; source: string };
  member_rows: { name: string; items: Link[]; themes: Theme[] }[]; // alphabetical, never ranked
  posts_read: number;
  stats?: NetworkStats;
};

const link = ({ title, url, date }: Published): Link => ({ title, url, date });
export const themesFor = (p: Pick<Published, "title" | "summary" | "themes">) => p.themes ?? themesOf(`${p.title} ${p.summary ?? ""}`);

export function networkInsight(network: string, all: Published[], members: NetworkInsight["members"], today: string, has_source: boolean, stats?: NetworkStats): NetworkInsight {
  const own = all.filter((p) => p.network === network);
  const latest = own.filter((p) => p.date && p.date <= today).sort((a, b) => b.date!.localeCompare(a.date!))[0];
  const posts = own.filter((p) => p.kind === "kegiatan");
  const named = new Map(posts.map((p) => [p, new Set([...(p.members ?? []), ...membersInText(members.names, `${p.title} ${p.summary ?? ""}`)])]));
  return {
    network,
    has_source,
    latest: latest ? link(latest) : null,
    grade: latest ? freshness(latest.date!, today) : null,
    themes: THEMES.map((t) => ({ id: t.id, items: own.filter((p) => themesFor(p).includes(t.id)).map(link) }))
      .filter((t) => t.items.length)
      .sort((a, b) => b.items.length - a.items.length)
      .slice(0, 3),
    members,
    member_rows: [...members.names].sort((a, b) => a.localeCompare(b, "id")).map((name) => {
      const hits = posts.filter((p) => named.get(p)!.has(name));
      return { name, items: hits.map(link), themes: THEMES.map((t) => t.id).filter((t) => hits.some((p) => themesFor(p).includes(t))) };
    }),
    posts_read: posts.length,
    stats,
  };
}

// Theme x context: how many materials and posts touch both. Empty cells are candidates for new modules.
export function crosstab(all: Published[]) {
  const rows = all.map((p) => ({ p, themes: themesFor(p), contexts: contextsOf(`${p.title} ${p.summary ?? ""}`) }));
  return (theme: Theme, context: Context) => rows.filter((r) => r.themes.includes(theme) && r.contexts.includes(context)).map((r) => link(r.p));
}

// Themes two or more networks publish on: where they could work together.
export function sharedThemes(all: Published[]) {
  return THEMES.map((t) => {
    const by = new Map<string, Link[]>();
    for (const p of all) if (themesFor(p).includes(t.id)) by.set(p.network, [...(by.get(p.network) ?? []), link(p)]);
    return { id: t.id, networks: [...by].map(([network, items]) => ({ network, items })) };
  }).filter((t) => t.networks.length > 1);
}
