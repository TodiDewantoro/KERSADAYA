"use client";

import { useState } from "react";
import { CalendarIcon, RssIcon } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PROVINCES } from "@/lib/data";
import { DEADLINE_LABEL, upcoming } from "@/lib/deadlines";
import type { TickerItem } from "@/lib/feed-parsers";

const day = (iso: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso));

// Pilar Agilitas: what is about to close, and feeds to follow it without opening the dashboard.
export function Deadlines({ items, today }: { items: TickerItem[]; today: string }) {
  const [prov, setProv] = useState("");
  const list = upcoming(items, today, prov || undefined).slice(0, 8);
  const q = prov ? `?provinsi=${prov}` : "";
  const link = "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-teal hover:bg-surface-hover";
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tenggat terdekat</CardTitle>
        <CardDescription>Peluang, galang dana, dan agenda dari situs mitra yang segera tutup atau dimulai. Periksa halaman aslinya sebelum mendaftar.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-text-label">
            Wilayah
            <select value={prov} onChange={(e) => setProv(e.target.value)} className="h-8 rounded-lg border border-border-control bg-surface px-2 text-sm">
              <option value="">Semua provinsi</option>
              {Object.entries(PROVINCES).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </label>
          <a href={`/feed/tenggat.ics${q}`} className={link}>
            <CalendarIcon className="size-3.5" aria-hidden /> Tambahkan ke kalender
          </a>
          <a href={`/feed/tenggat.xml${q}`} className={link}>
            <RssIcon className="size-3.5" aria-hidden /> RSS
          </a>
        </div>
        {list.length === 0 ? (
          <p className="text-sm text-text-meta">Belum ada tenggat yang tercatat untuk wilayah ini.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border-subtle">
            {list.map((i) => (
              <li key={i.url + i.deadline} className="grid grid-cols-[6.5rem_1fr] gap-3 py-2">
                <span className="text-sm font-medium tabular-nums text-text-ink">{day(i.deadline)}</span>
                <span className="flex flex-col gap-0.5">
                  <a href={i.url} target="_blank" rel="noopener noreferrer" className="text-sm hover:underline">{i.title}</a>
                  <span className="text-xs text-text-muted">
                    {DEADLINE_LABEL[i.type]} · {i.type === "event" ? "mulai" : "tenggat"} · {i.source}
                    {i.is_sample && <span className="text-status-amber-fg"> · contoh</span>}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
