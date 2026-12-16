"use client";

import { useState } from "react";
import { CheckIcon, ExternalLinkIcon, Share2Icon } from "lucide-react";

import { THEMES, themesOf, type Theme } from "@/lib/classify";
import { ACTORS, CATEGORIES, LIBRARY_CATEGORIES, OWNER } from "@/lib/data";
import type { LearningItem } from "@/lib/feed-parsers";

export type LibraryItem = LearningItem & { past_event?: boolean };
const PAGE = 9;

function Share({ title, url }: { title: string; url: string }) {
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
      <span aria-live="polite">{copied ? "Tautan disalin" : "Bagikan"}</span>
    </button>
  );
}

const owner = (i: LibraryItem) => OWNER[i.source] ?? i.source;

// Pojok Belajar: three dropdowns. Each one counts what is left after the other two.
export function LearningLibrary({ items }: { items: LibraryItem[] }) {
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
  const list = without();
  const shown = all ? list : list.slice(0, PAGE);
  const materials = list.filter((i) => !i.past_event).length;
  const events = list.length - materials;
  const owners = [...ACTORS, ...[...new Set(rows.map(owner))].filter((o) => !(ACTORS as readonly string[]).includes(o)).sort()];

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
        {pick("Kategori", "cat", cat, setCat, "Semua kategori", Object.entries(LIBRARY_CATEGORIES), (i, id) => i.category === id)}
        {pick("Pengampu utama", "by", by, setBy, "Semua pengampu", owners.map((o) => [o, o]), (i, id) => owner(i) === id)}
        {pick("Tema", "theme", theme, setTheme, "Semua tema", THEMES.map((t) => [t.id, t.label]), (i, id) => i.themes.includes(id as Theme))}
      </div>
      <p className="text-sm text-text-strong" aria-live="polite">
        {list.length ? `${materials} materi${events ? ` dan ${events} kegiatan yang sudah berlangsung` : ""}.` : "Belum ada isi untuk pilihan ini."}
      </p>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((l, i) => (
          <li key={l.url + i} className="flex flex-col gap-1.5 rounded-xl border border-border-subtle bg-surface p-4">
            <p className="text-xs text-text-muted">
              {l.past_event ? "Kegiatan selesai" : CATEGORIES[l.category]}
              {l.is_sample && <span className="text-status-amber-fg"> · Ilustrasi</span>}
            </p>
            <h3 className="text-sm leading-snug font-medium text-text-ink">{l.title}</h3>
            {/* Sensitive content: title + link only (rule 5). */}
            {!l.sensitive && l.summary && <p className="line-clamp-2 text-xs text-text-muted">{l.summary}</p>}
            <p className="text-xs text-text-label">
              {owner(l)}{l.sensitive ? " · hanya judul dan tautan" : ` · ${l.region}`}{l.date ? ` · ${l.date}` : ""}
            </p>
            <div className="mt-auto -ml-2 flex items-center gap-1 pt-1">
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-teal hover:bg-surface-hover">
                Buka <ExternalLinkIcon className="size-3.5" aria-hidden />
              </a>
              <Share title={l.title} url={l.url} />
            </div>
          </li>
        ))}
      </ul>
      {list.length > PAGE && (
        <button type="button" onClick={() => setAll((a) => !a)} className="h-9 w-fit rounded-lg border border-border-control bg-surface px-3 text-sm text-text-strong hover:bg-surface-hover">
          {all ? "Tampilkan lebih sedikit" : `Lihat semua (${list.length})`}
        </button>
      )}
    </div>
  );
}
