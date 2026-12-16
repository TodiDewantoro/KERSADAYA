"use client";

import { useState } from "react";
import { CalendarIcon, ExternalLinkIcon, RssIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PROVINCES } from "@/lib/data";
import { DEADLINE_LABEL, DEADLINE_LABEL_EN, upcoming } from "@/lib/deadlines";
import { tr, type Lang } from "@/lib/lang";
import type { TickerItem } from "@/lib/feed-parsers";

const day = (iso: string, lang: Lang) => new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso));

const ROLES = [
  { id: "peserta", label: "Peserta", does: "Ikut belajar atau hadir di kegiatan.", prepare: "Nama organisasi dan jumlah orang yang ikut." },
  { id: "narasumber", label: "Narasumber", does: "Berbagi pengalaman atau memfasilitasi sesi.", prepare: "Topik yang dikuasai dan contoh kegiatan sebelumnya." },
  { id: "pengetahuan", label: "Pengetahuan", does: "Menyumbang modul, data, atau catatan lapangan.", prepare: "Judul dan tautan materi yang boleh dibagikan." },
  { id: "dana", label: "Dana", does: "Ikut membiayai kegiatan.", prepare: "Bentuk dukungan dan syarat dari organisasi Anda." },
] as const;
const ROLES_EN = [
  { id: "peserta", label: "Participant", does: "Learn or attend the event.", prepare: "Your organisation's name and how many people will join." },
  { id: "narasumber", label: "Speaker", does: "Share experience or facilitate a session.", prepare: "Your topics and examples of earlier events." },
  { id: "pengetahuan", label: "Knowledge", does: "Contribute a module, data or field notes.", prepare: "Title and link of material you may share." },
] as const;

// Ambil Peran prepares people and sends them to the organiser's own page. KERSADAYA stores nothing.
function TakeRole({ item, lang }: { item: TickerItem; lang: Lang }) {
  const say = tr(lang);
  // Funding is offered on the Indonesian page only (rule 10).
  const roles = lang === "en" ? ROLES_EN : item.type === "campaign" ? ROLES.filter((r) => r.id === "dana") : ROLES;
  const [role, setRole] = useState<string>(roles[0].id);
  const chosen = roles.find((r) => r.id === role)!;
  return (
    <Dialog>
      <DialogTrigger render={<Button size="lg" />}>{say("Ambil peran", "Take part")}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="pr-8 leading-snug">{say("Ambil peran", "Take part")}</DialogTitle>
          <DialogDescription>{item.title}</DialogDescription>
        </DialogHeader>
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-medium text-text-strong">{say("Peran Anda", "Your role")}</legend>
          {roles.map((r) => (
            <label key={r.id} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 ${role === r.id ? "border-teal bg-accent" : "border-border-control"}`}>
              <input type="radio" name={`role-${item.url}`} value={r.id} checked={role === r.id} onChange={() => setRole(r.id)} className="mt-0.5 accent-teal" />
              <span><span className="block font-medium text-text-ink">{r.label}</span><span className="text-xs text-text-muted">{r.does}</span></span>
            </label>
          ))}
        </fieldset>
        <p className="text-sm text-text-label"><span className="font-medium">{say("Siapkan:", "Prepare:")}</span> {chosen.prepare}</p>
        {item.access && <p className="text-sm text-text-label"><span className="font-medium">{say("Cara bergabung:", "How to join:")}</span> {item.access}</p>}
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-teal px-4 text-sm font-medium text-white hover:bg-teal-dark">
          {say("Lanjut ke halaman penyelenggara", "Continue to the organiser's page")} <ExternalLinkIcon className="size-3.5" aria-hidden />
        </a>
        <p className="text-xs text-text-muted">{say("Pendaftaran diurus penyelenggara. KERSADAYA tidak menyimpan data Anda.", "The organiser handles registration. KERSADAYA does not store your data.")}</p>
      </DialogContent>
    </Dialog>
  );
}

export function SynergyRoom({ items, past, today, lang = "id" }: { lang?: Lang; items: TickerItem[]; past: TickerItem[]; today: string }) {
  const say = tr(lang);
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
        <CardTitle>{say("Ruang Sinergi", "Synergy Room")}</CardTitle>
        <CardDescription>{say("Agenda, peluang, dan galang dana dari situs mitra. Pilih peran Anda, lalu lanjut ke halaman penyelenggara.", "Events, opportunities and fundraising from partner websites. Choose your role, then continue to the organiser's page.")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div role="group" aria-label={say("Waktu", "Time")} className="flex gap-1 rounded-lg bg-surface-subtle p-1">
            {tab("next", say("Akan datang", "Upcoming"))}
            {tab("past", `${say("Sudah berlangsung", "Past")} (${past.length})`)}
          </div>
          {view === "next" && (
            <>
              <label className="flex items-center gap-2 text-sm text-text-label">
                {say("Wilayah", "Region")}
                <select value={prov} onChange={(e) => setProv(e.target.value)} className="h-8 rounded-lg border border-border-control bg-surface px-2 text-sm">
                  <option value="">{say("Semua provinsi", "All provinces")}</option>
                  {Object.entries(PROVINCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <span className="flex">
                <a href={`/feed/tenggat.ics${q}`} className={link}><CalendarIcon className="size-3.5" aria-hidden /> {say("Tambahkan ke kalender", "Add to calendar")}</a>
                <a href={`/feed/tenggat.xml${q}`} className={link}><RssIcon className="size-3.5" aria-hidden /> RSS</a>
              </span>
            </>
          )}
        </div>
        {view === "past" && <p className="text-xs text-text-muted">{say("Satu tahun terakhir. Kegiatan ini ikut dihitung dalam temanya di Pojok Belajar.", "The last year. These events also count towards their theme in the Learning Corner.")}</p>}
        {!list.length ? (
          <p className="text-sm text-text-muted">{view === "next" ? say("Belum ada agenda atau tenggat untuk wilayah ini.", "No events or deadlines for this region yet.") : say("Belum ada kegiatan yang tercatat.", "No events on record yet.")}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border-subtle">
            {list.map((i) => (
              <li key={i.url + i.deadline} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4">
                <span className="w-28 shrink-0 text-sm font-medium tabular-nums text-text-ink">{day(i.deadline, lang)}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <a href={i.url} target="_blank" rel="noopener noreferrer" className="text-sm text-text-ink hover:underline">{i.title}</a>
                  <span className="text-xs text-text-muted">
                    {(lang === "en" ? DEADLINE_LABEL_EN : DEADLINE_LABEL)[i.type]} · {i.type === "event" ? say("mulai", "starts") : say("tenggat", "deadline")} · {i.source}
                    {i.is_sample && <span className="text-status-amber-fg"> · {say("Ilustrasi", "Illustrative")}</span>}
                  </span>
                </span>
                {view === "past" ? (
                  <Badge variant="outline" className="text-text-muted">{say("Sudah berlangsung", "Past")}</Badge>
                ) : i.type === "opportunity" || (i.type === "campaign" && lang === "en") ? (
                  <a href={i.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 w-fit items-center gap-1.5 rounded-lg border border-border-control px-2.5 text-sm font-medium text-text-strong hover:bg-surface-hover">{i.type === "campaign" ? say("Buka", "Open") : say("Lihat syarat", "See requirements")} <ExternalLinkIcon className="size-3.5" aria-hidden /></a>
                ) : (
                  <TakeRole item={i} lang={lang} />
                )}
              </li>
            ))}
          </ul>
        )}
        {full.length > 6 && (
          <button type="button" onClick={() => setAll((a) => !a)} className="h-9 w-fit rounded-lg border border-border-control bg-surface px-3 text-sm text-text-strong hover:bg-surface-hover">
            {all ? say("Tampilkan lebih sedikit", "Show less") : `${say("Lihat semua", "Show all")} (${full.length})`}
          </button>
        )}
      </CardContent>
    </Card>
  );
}
