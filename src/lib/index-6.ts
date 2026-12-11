// Indeks KERSADAYA, draft formula (keputusan terbuka #12). Every pillar is a count over the last
// 30 days, compared only with its own past (rule 1). Pure module, tested.

import { isShown, type PageRecord } from "@/lib/extraction";
import type { Source } from "@/lib/data";

export type ItemSeen = { url: string; kind: "learning" | "event"; date: string; title: string; source: string };
export type DayEntry = { date: string; sources: Record<string, boolean>; pillars: Record<string, number> };

export const PILLAR_UNITS: Record<string, string> = {
  inovasi: "sinyal inovasi",
  kolaborasi: "kegiatan lintas lembaga",
  kapasitas: "materi & agenda belajar",
  dampak: "laporan penerima manfaat",
  agilitas: "tanggapan bencana",
  rtm: "% sumber terbarui",
};

export const PILLAR_FORMULA: Record<string, string> = {
  inovasi: "Halaman mitra 30 hari terakhir yang memuat cara kerja baru (Analisis AI, keyakinan ≥ ambang).",
  kolaborasi: "Kegiatan 30 hari terakhir yang melibatkan 2 organisasi atau lebih (Analisis AI).",
  kapasitas: "Materi Pojok Belajar dan agenda yang terbit 30 hari terakhir.",
  dampak: "Jumlah laporan penerima manfaat 30 hari terakhir (jumlah laporan, bukan jumlah orang).",
  agilitas: "Halaman mitra 30 hari terakhir yang menceritakan tanggapan atas bencana tertentu (Analisis AI).",
  rtm: "Persentase sumber yang berhasil diperbarui hari ini.",
};

const daysBefore = (iso: string, n: number) => new Date(Date.parse(iso) - n * 864e5).toISOString().slice(0, 10);
const cap = (list: Source[]) => list.slice(0, 10);

export function computePillars(today: string, pages: PageRecord[], items: ItemSeen[], sources: Record<string, boolean>) {
  const from = daysBefore(today, 30);
  const recent = pages.filter((p) => p.status === "done" && p.date > from && p.date <= today);
  const src = (p: PageRecord, quote?: string): Source => ({ label: `${p.network} · ${p.title}`, url: p.url, quote });

  const inovasi = recent.filter((p) => p.innovation && isShown(p.innovation.ai_confidence));
  const kolaborasi = recent.filter((p) => (p.org_count ?? 0) >= 2);
  const kapasitas = items.filter((i) => i.date > from && i.date <= today);
  const dampak = recent.flatMap((p) => (p.beneficiaries ?? []).filter((b) => isShown(b.ai_confidence) && !b.duplicate_of).map((b) => ({ p, b })));
  const agilitas = recent.filter((p) => p.disaster_response);
  const names = Object.keys(sources);
  const ok = names.filter((n) => sources[n]);

  return {
    inovasi: { value: inovasi.length, sources: cap(inovasi.map((p) => src(p, p.innovation!.quote))) },
    kolaborasi: { value: kolaborasi.length, sources: cap(kolaborasi.map((p) => src(p))) },
    kapasitas: { value: kapasitas.length, sources: cap(kapasitas.map((i) => ({ label: `${i.source} · ${i.title}`, url: i.url }))) },
    dampak: { value: dampak.length, sources: cap(dampak.map(({ p, b }) => src(p, b.source_quote))) },
    agilitas: { value: agilitas.length, sources: cap(agilitas.map((p) => src(p, p.disaster_response!.quote))) },
    rtm: { value: names.length ? Math.round((ok.length / names.length) * 100) : 0, sources: names.map((n) => ({ label: `${n}: ${sources[n] ? "terbarui" : "gagal"}`, url: "" })) },
  };
}

// Series of the last 30 days and the change against the value 30 days ago (null until there is that much history).
export function pillarHistory(days: DayEntry[], id: string, today: string) {
  const from = daysBefore(today, 30);
  const window = days.filter((d) => d.date > from && d.date <= today && id in d.pillars);
  const past = days.filter((d) => d.date <= from && id in d.pillars).at(-1);
  const series = window.map((d) => d.pillars[id]);
  return { series, change_30d: past && series.length ? series.at(-1)! - past.pillars[id] : null, days: window.length };
}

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
