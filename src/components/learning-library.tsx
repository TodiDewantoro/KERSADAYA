"use client";

import { useState } from "react";
import { CheckIcon, ExternalLinkIcon, Share2Icon } from "lucide-react";

import { THEMES, THEME_LABEL, themesOf, type Theme } from "@/lib/classify";
import { CATEGORIES, OWNER } from "@/lib/data";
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

// Pojok Belajar: pick a category, see who it comes from, then the cards.
export function LearningLibrary({ items }: { items: LibraryItem[] }) {
  const [cat, setCat] = useState("");
  const [theme, setTheme] = useState<Theme | "">("");
  const [all, setAll] = useState(false);

  const themed = items
    .map((i) => ({ ...i, themes: i.sensitive ? [] : themesOf(`${i.title} ${i.summary ?? ""}`) }))
    .filter((i) => !theme || i.themes.includes(theme));
  const list = themed.filter((i) => !cat || i.category === cat);
  const shown = all ? list : list.slice(0, PAGE);
  const materials = list.filter((i) => !i.past_event).length;
  const events = list.length - materials;
  const owners = [...new Set(list.map((i) => OWNER[i.source] ?? i.source))];
  const pick = (c: string) => (setCat(c), setAll(false));
  const chip = (on: boolean) =>
    `rounded-lg border px-3 py-1.5 text-left text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${on ? "border-teal bg-teal text-white" : "border-border-control bg-surface text-text-label hover:border-teal"}`;

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Kategori" className="flex flex-wrap gap-1.5">
        <button type="button" className={chip(!cat)} aria-pressed={!cat} onClick={() => pick("")}>Semua ({themed.length})</button>
        {Object.entries(CATEGORIES).map(([id, label]) => (
          <button key={id} type="button" className={chip(cat === id)} aria-pressed={cat === id} onClick={() => pick(id)}>
            {label} ({themed.filter((i) => i.category === id).length})
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-2 rounded-lg bg-surface-subtle p-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-text-strong" aria-live="polite">
          <span className="font-medium">{cat ? CATEGORIES[cat] : "Semua kategori"}{theme ? `, tema ${THEME_LABEL[theme]}` : ""}:</span>{" "}
          {list.length ? `${materials} materi${events ? ` dan ${events} kegiatan yang sudah berlangsung` : ""}, dari ${owners.join(", ")}.` : "belum ada isi."}
        </p>
        <label className="flex shrink-0 items-center gap-2 text-xs text-text-label">
          Tema
          <select value={theme} onChange={(e) => (setTheme(e.target.value as Theme | ""), setAll(false))} className="h-9 min-w-0 rounded-lg border border-border-control bg-surface px-2 text-sm">
            <option value="">Semua tema</option>
            {THEMES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </label>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((l, i) => (
          <li key={l.url + i} className="flex flex-col gap-1.5 rounded-lg border border-border-subtle p-3">
            <p className="text-xs text-text-muted">
              {l.past_event ? "Kegiatan selesai" : CATEGORIES[l.category]}
              {l.is_sample && <span className="text-status-amber-fg"> · Data contoh</span>}
            </p>
            <h3 className="text-sm leading-snug font-medium text-text-ink">{l.title}</h3>
            {/* Sensitive content: title + link only (rule 5). */}
            {!l.sensitive && l.summary && <p className="line-clamp-2 text-xs text-text-muted">{l.summary}</p>}
            <p className="text-xs text-text-label">
              {OWNER[l.source] ?? l.source}{l.sensitive ? " · hanya judul dan tautan" : ` · ${l.region}`}{l.date ? ` · ${l.date}` : ""}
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
