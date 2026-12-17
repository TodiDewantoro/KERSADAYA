"use client";

import { useState } from "react";
import { CheckIcon, ExternalLinkIcon, Share2Icon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { tr, regionName, type Lang } from "@/lib/lang";
import { THEMES, named, themesOf, type Theme } from "@/lib/classify";
import { ACTORS, CATEGORIES, CATEGORIES_EN, LIBRARY_CATEGORIES, OWNER, shortDate } from "@/lib/data";
import type { LearningItem } from "@/lib/feed-parsers";

export type LibraryItem = LearningItem & { past_event?: boolean };
const PAGE = 9;

function Share({ title, url, lang }: { title: string; url: string; lang: Lang }) {
  const say = tr(lang);
  const [copied, setCopied] = useState(false);
  const share = async () => {
    try {
      if (navigator.share) return await navigator.share({ title, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The reader closed the share sheet.
    }
  };
  return (
    <button type="button" onClick={share} className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs text-teal outline-none hover:bg-surface-hover focus-visible:ring-3 focus-visible:ring-ring/50">
      {copied ? <CheckIcon className="size-3.5" aria-hidden /> : <Share2Icon className="size-3.5" aria-hidden />}
      <span aria-live="polite">{copied ? say("Tautan disalin", "Link copied") : say("Bagikan", "Share")}</span>
    </button>
  );
}

const owner = (i: LibraryItem) => OWNER[i.source] ?? i.source;

// Organisations take turns, so one with many materials does not fill the first screen (rule 1).
// Within an organisation: real items before illustrations, newest first.
export function inTurns<T extends LibraryItem>(items: T[], owners: string[]): T[] {
  const lists = owners.map((o) => items.filter((i) => owner(i) === o)
    .sort((a, b) => Number(!!a.is_sample) - Number(!!b.is_sample) || (b.date ?? "").localeCompare(a.date ?? "")));
  return Array.from({ length: Math.max(0, ...lists.map((l) => l.length)) }, (_, n) => lists.flatMap((l) => l.slice(n, n + 1))).flat();
}

// Pojok Belajar: three dropdowns. Each one counts what is left after the other two.
export function LearningLibrary({ items, lang = "id" }: { items: LibraryItem[]; lang?: Lang }) {
  const say = tr(lang);
  const ownerName = (o: string) => (lang === "en" ? o.replace("pemilik belum dikonfirmasi", "owner not confirmed") : o);
  const [cat, setCat] = useState("");
  const [by, setBy] = useState("");
  const [theme, setTheme] = useState("");
  const [all, setAll] = useState(false);

  const rows = items.map((i) => ({ ...i, themes: i.sensitive ? [] : themesOf(`${i.title} ${i.summary ?? ""}`) }));
  type Row = (typeof rows)[number];
  const test: Record<string, (i: Row) => boolean> = {
    cat: (i) => !cat || i.category === cat,
    by: (i) => !by || owner(i) === by,
    theme: (i) => !theme || i.themes.includes(theme as Theme),
  };
  const without = (key?: string) => rows.filter((i) => Object.entries(test).every(([k, ok]) => k === key || ok(i)));
  const owners = [...ACTORS, ...[...new Set(rows.map(owner))].filter((o) => !(ACTORS as readonly string[]).includes(o)).sort()];
  const list = inTurns(without(), owners);
  const shown = all ? list : list.slice(0, PAGE);
  const materials = list.filter((i) => !i.past_event).length;
  const events = list.length - materials;

  const pick = (label: string, key: string, value: string, set: (v: string) => void, every: string, options: [string, string][], match: (i: Row, id: string) => boolean) => (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-text-label">
      {label}
      <select value={value} onChange={(e) => (set(e.target.value), setAll(false))} className="h-10 w-full min-w-0 rounded-lg border border-border-control bg-surface px-2 text-sm font-normal text-text-strong">
        <option value="">{every} ({without(key).length})</option>
        {options.map(([id, name]) => <option key={id} value={id}>{name} ({without(key).filter((i) => match(i, id)).length})</option>)}
      </select>
    </label>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 rounded-xl bg-surface p-4 sm:grid-cols-3">
        {pick(say("Kategori", "Category"), "cat", cat, setCat, say("Semua kategori", "All categories"), Object.keys(LIBRARY_CATEGORIES).map((c) => [c, (lang === "en" ? CATEGORIES_EN : CATEGORIES)[c]]), (i, id) => i.category === id)}
        {pick(say("Pengampu utama", "Lead organisation"), "by", by, setBy, say("Semua pengampu", "All organisations"), owners.map((o) => [o, ownerName(o)]), (i, id) => owner(i) === id)}
        {pick(say("Tema", "Theme"), "theme", theme, setTheme, say("Semua tema", "All themes"), THEMES.map((t) => [t.id, named(t, lang)]), (i, id) => i.themes.includes(id as Theme))}
      </div>
      <p className="text-sm text-text-strong" aria-live="polite">
        {list.length ? `${materials} ${say("materi", "materials")}${events ? ` ${say("dan", "and")} ${events} ${say("kegiatan yang sudah berlangsung", "past events")}` : ""}.` : say("Belum ada isi untuk pilihan ini.", "Nothing here for this choice yet.")}
      </p>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((l, i) => (
          <li key={l.url + i} className="flex flex-col gap-1.5 rounded-xl border border-border-subtle bg-surface p-4">
            <p className="flex items-center justify-between gap-2 text-xs text-text-muted">
              {l.past_event ? say("Kegiatan selesai", "Past event") : (lang === "en" ? CATEGORIES_EN : CATEGORIES)[l.category]}
              {l.is_sample && <Badge className="bg-status-amber-bg text-status-amber-fg">{say("Ilustrasi", "Illustrative")}</Badge>}
            </p>
            <h3 className="text-sm leading-snug font-medium text-text-ink">{l.title}</h3>
            {/* Sensitive content: title + link only (rule 5). */}
            {!l.sensitive && l.summary && <p className="line-clamp-2 text-xs text-text-muted">{l.summary}</p>}
            <p className="text-xs text-text-label">
              {ownerName(owner(l))}{l.sensitive ? say(" · hanya judul dan tautan", " · title and link only") : ` · ${regionName(l.region, lang)}`}{l.date ? ` · ${shortDate(l.date, lang)}` : ""}
            </p>
            <div className="mt-auto -ml-2 flex items-center gap-1 pt-1">
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-teal hover:bg-surface-hover">
                {say("Buka", "Open")} <ExternalLinkIcon className="size-3.5" aria-hidden />
              </a>
              <Share title={l.title} url={l.url} lang={lang} />
            </div>
          </li>
        ))}
      </ul>
      {list.length > PAGE && (
        <button type="button" onClick={() => setAll((a) => !a)} className="h-9 w-fit rounded-lg border border-border-control bg-surface px-3 text-sm text-text-strong hover:bg-surface-hover">
          {all ? say("Tampilkan lebih sedikit", "Show less") : `${say("Lihat semua", "Show all")} (${list.length})`}
        </button>
      )}
    </div>
  );
}
