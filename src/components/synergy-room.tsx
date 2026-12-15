"use client";

import { useState } from "react";
import { CalendarIcon, ExternalLinkIcon, RssIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PROVINCES } from "@/lib/data";
import { DEADLINE_LABEL, upcoming } from "@/lib/deadlines";
import type { TickerItem } from "@/lib/feed-parsers";

const day = (iso: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso));

const ROLES = [
  { id: "peserta", label: "Peserta", does: "Ikut belajar atau hadir di kegiatan.", prepare: "Nama organisasi dan jumlah orang yang ikut." },
  { id: "narasumber", label: "Narasumber", does: "Berbagi pengalaman atau memfasilitasi sesi.", prepare: "Topik yang dikuasai dan contoh kegiatan sebelumnya." },
  { id: "pengetahuan", label: "Pengetahuan", does: "Menyumbang modul, data, atau catatan lapangan.", prepare: "Judul dan tautan materi yang boleh dibagikan." },
  { id: "dana", label: "Dana", does: "Ikut membiayai kegiatan.", prepare: "Bentuk dukungan dan syarat dari organisasi Anda." },
] as const;

// Ambil Peran prepares people and sends them to the organiser's own page. KERSADAYA stores nothing.
function TakeRole({ item }: { item: TickerItem }) {
  const roles = item.type === "campaign" ? ROLES.filter((r) => r.id === "dana") : ROLES;
  const [role, setRole] = useState<string>(roles[0].id);
  const chosen = roles.find((r) => r.id === role)!;
  return (
    <Dialog>
      <DialogTrigger render={<Button size="lg" />}>Ambil peran</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="pr-8 leading-snug">Ambil peran</DialogTitle>
          <DialogDescription>{item.title}</DialogDescription>
        </DialogHeader>
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-medium text-text-strong">Peran Anda</legend>
          {roles.map((r) => (
            <label key={r.id} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 ${role === r.id ? "border-teal bg-accent" : "border-border-control"}`}>
              <input type="radio" name={`role-${item.url}`} value={r.id} checked={role === r.id} onChange={() => setRole(r.id)} className="mt-0.5 accent-teal" />
              <span><span className="block font-medium text-text-ink">{r.label}</span><span className="text-xs text-text-muted">{r.does}</span></span>
            </label>
          ))}
        </fieldset>
        <p className="text-sm text-text-label"><span className="font-medium">Siapkan:</span> {chosen.prepare}</p>
        {item.access && <p className="text-sm text-text-label"><span className="font-medium">Cara bergabung (Analisis AI):</span> {item.access}</p>}
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-teal px-4 text-sm font-medium text-white hover:bg-teal-dark">
          Lanjut ke halaman penyelenggara <ExternalLinkIcon className="size-3.5" aria-hidden />
        </a>
        <p className="text-xs text-text-muted">Pendaftaran diurus penyelenggara. KERSADAYA tidak menyimpan data Anda.</p>
      </DialogContent>
    </Dialog>
  );
}

export function SynergyRoom({ items, past, today }: { items: TickerItem[]; past: TickerItem[]; today: string }) {
  const [prov, setProv] = useState("");
  const [view, setView] = useState<"next" | "past">("next");
  const [all, setAll] = useState(false);
  const full = view === "next" ? upcoming(items, today, prov || undefined) : past;
  const list = all ? full : full.slice(0, 6);
  const q = prov ? `?provinsi=${prov}` : "";
  const link = "inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs text-teal hover:bg-surface-hover";
  const tab = (v: typeof view, label: string) => (
    <button type="button" aria-pressed={view === v} onClick={() => (setView(v), setAll(false))}
      className={`h-8 rounded-md px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${view === v ? "bg-surface font-medium text-teal shadow-button" : "text-text-muted hover:text-text-strong"}`}>
      {label}
    </button>
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>Ruang Sinergi</CardTitle>
        <CardDescription>Agenda, peluang, dan galang dana dari situs mitra. Pilih peran Anda, lalu lanjut ke halaman penyelenggara.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div role="group" aria-label="Waktu" className="flex gap-1 rounded-lg bg-surface-subtle p-1">
            {tab("next", "Akan datang")}
            {tab("past", `Sudah berlangsung (${past.length})`)}
          </div>
          {view === "next" && (
            <>
              <label className="flex items-center gap-2 text-sm text-text-label">
                Wilayah
                <select value={prov} onChange={(e) => setProv(e.target.value)} className="h-8 rounded-lg border border-border-control bg-surface px-2 text-sm">
                  <option value="">Semua provinsi</option>
                  {Object.entries(PROVINCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <span className="flex">
                <a href={`/feed/tenggat.ics${q}`} className={link}><CalendarIcon className="size-3.5" aria-hidden /> Tambahkan ke kalender</a>
                <a href={`/feed/tenggat.xml${q}`} className={link}><RssIcon className="size-3.5" aria-hidden /> RSS</a>
              </span>
            </>
          )}
        </div>
        {view === "past" && <p className="text-xs text-text-muted">Satu tahun terakhir. Kegiatan ini ikut dihitung dalam temanya di Pojok Belajar.</p>}
        {!list.length ? (
          <p className="text-sm text-text-muted">{view === "next" ? "Belum ada agenda atau tenggat untuk wilayah ini." : "Belum ada kegiatan yang tercatat."}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border-subtle">
            {list.map((i) => (
              <li key={i.url + i.deadline} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4">
                <span className="w-28 shrink-0 text-sm font-medium tabular-nums text-text-ink">{day(i.deadline)}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <a href={i.url} target="_blank" rel="noopener noreferrer" className="text-sm text-text-ink hover:underline">{i.title}</a>
                  <span className="text-xs text-text-muted">
                    {DEADLINE_LABEL[i.type]} · {i.type === "event" ? "mulai" : "tenggat"} · {i.source}
                    {i.is_sample && <span className="text-status-amber-fg"> · Data contoh</span>}
                  </span>
                </span>
                {view === "past" ? (
                  <Badge variant="outline" className="text-text-muted">Sudah berlangsung</Badge>
                ) : i.type === "opportunity" ? (
                  <a href={i.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 w-fit items-center gap-1.5 rounded-lg border border-border-control px-2.5 text-sm font-medium text-text-strong hover:bg-surface-hover">Lihat syarat <ExternalLinkIcon className="size-3.5" aria-hidden /></a>
                ) : (
                  <TakeRole item={i} />
                )}
              </li>
            ))}
          </ul>
        )}
        {full.length > 6 && (
          <button type="button" onClick={() => setAll((a) => !a)} className="h-9 w-fit rounded-lg border border-border-control bg-surface px-3 text-sm text-text-strong hover:bg-surface-hover">
            {all ? "Tampilkan lebih sedikit" : `Lihat semua (${full.length})`}
          </button>
        )}
      </CardContent>
    </Card>
  );
}
