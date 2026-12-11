import Link from "next/link";
import { ArrowDownRightIcon, ArrowRightIcon, ArrowUpRightIcon, LockIcon, SparklesIcon, TriangleAlertIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ActivityCarousel } from "@/components/activity-carousel";
import { Deadlines } from "@/components/deadlines";
import { Finder } from "@/components/finder";
import { RegionMap } from "@/components/region-map";
import { SourceDrawer } from "@/components/source-drawer";
import {
  ACTORS, CATEGORIES, CONFIDENCE_THRESHOLD, PILLAR_NAMES, PROVINCES,
  fmt, formatWIB, mergeDuplicates, recentHazards, splitBeneficiaries,
  type Dashboard,
} from "@/lib/data";
import { kabName } from "@/lib/hazards";

type Lang = "id" | "en";
export const LENSES = [
  { id: "mikro", label: "Mikro" },
  { id: "meso", label: "Meso" },
  { id: "makro", label: "Makro" },
  { id: "global", label: "Global" },
] as const;
export type Lens = (typeof LENSES)[number]["id"];

/* ---------- Header ---------- */

export function Header({ data, lens, base }: { data: Dashboard; lens: Lens; base: string }) {
  const en = lens === "global";
  return (
    <header className="flex flex-col gap-3 border-b border-border-default bg-surface px-4 py-3 md:flex-row md:items-center md:justify-between md:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-lg font-semibold tracking-tight text-teal">KERSADAYA</span>
        {data.is_sample && (
          <Badge className="bg-status-amber-bg text-status-amber-fg">{en ? "Sample data" : "Data contoh"}</Badge>
        )}
        <span className="text-xs text-text-meta">
          {en ? "Updated" : "Diperbarui"} {formatWIB(data.updated_at, en ? "en" : "id")}
        </span>
      </div>
      <nav aria-label={en ? "Audience lens" : "Lensa audiens"} className="flex gap-1 rounded-lg bg-surface-subtle p-1">
        {LENSES.map((l) => (
          <Link
            key={l.id}
            href={`${base}?lens=${l.id}`}
            aria-current={lens === l.id ? "page" : undefined}
            className={`rounded-md px-3 py-1 text-sm ${lens === l.id ? "bg-surface font-medium text-teal shadow-button" : "text-text-muted hover:text-text-strong"}`}
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

/* ---------- Ticker ---------- */

const TICKER_TYPE: Record<string, string> = {
  opportunity: "Peluang", event: "Agenda", resource: "Sumber daya baru", campaign: "Galang dana", disaster: "Bencana",
};

export function Ticker({ items }: { items: Dashboard["ticker"] }) {
  const row = (dup: boolean) =>
    items.map((it, i) => (
      <li key={`${dup}-${i}`} className={`shrink-0 ${dup ? "ticker-dup" : ""}`} aria-hidden={dup || undefined}>
        <a
          href={it.url}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={dup ? -1 : undefined}
          className="inline-flex items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-surface-hover"
        >
          <span className={`text-xs font-medium ${it.type === "disaster" ? "text-status-amber-fg" : "text-teal"}`}>
            {TICKER_TYPE[it.type]}
          </span>
          <span>{it.title}</span>
          {it.deadline ? (
            <span className="text-xs text-text-meta">· {it.type === "event" ? "mulai" : "s.d."} {it.deadline}</span>
          ) : (
            it.date && <span className="text-xs text-text-meta">· diumumkan {it.date}</span>
          )}
          <span className="text-xs text-text-meta">· {it.source}</span>
          {it.is_sample && <span className="text-xs text-status-amber-fg">· contoh</span>}
        </a>
      </li>
    ));
  return (
    <section aria-label="Kabar terkini" className="overflow-hidden border-b border-border-default bg-surface">
      <ul className="ticker-track flex w-max gap-4 px-4 py-1.5">
        {row(false)}
        {row(true)}
      </ul>
    </section>
  );
}

/* ---------- Indeks KERSADAYA ---------- */

function Sparkline({ series }: { series: number[] }) {
  const min = Math.min(...series), max = Math.max(...series), span = max - min || 1;
  const pts = series.map((v, i) => `${(i / (series.length - 1)) * 100},${28 - ((v - min) / span) * 24}`).join(" ");
  return (
    <svg viewBox="0 0 100 30" className="h-8 w-full" preserveAspectRatio="none" aria-hidden>
      <polyline points={pts} fill="none" stroke="var(--teal)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Change({ n, en, days }: { n: number | null; en?: boolean; days?: number }) {
  if (n === null)
    return <span className="text-xs text-text-meta">{en ? `${days ?? 0} days of history` : `riwayat baru ${days ?? 0} hari`}</span>;
  // Neutral styling: a network is only compared to its own past (rule 1).
  const Icon = n > 0 ? ArrowUpRightIcon : n < 0 ? ArrowDownRightIcon : ArrowRightIcon;
  return (
    <span className="inline-flex items-center gap-0.5 text-xs text-text-muted">
      <Icon className="size-3" aria-hidden />
      {n > 0 ? "+" : ""}
      {n} {en ? "vs 30 days ago" : "vs 30 hari lalu"}
    </span>
  );
}

export function PillarIndex({ pillars, draft }: { pillars: Dashboard["pillars"]; draft?: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Indeks KERSADAYA</CardTitle>
        <CardDescription>
          Enam pilar kekuatan kolektif, 30 hari terakhir. Ketuk angka untuk melihat sumbernya.
          {draft && " Rumus masih draf dan menunggu keputusan PM; angka dibandingkan hanya dengan masa lalunya sendiri."}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        {pillars.map((p) => (
          <SourceDrawer key={p.id} title={`Pilar ${PILLAR_NAMES[p.id]}`} sources={p.sources} meta={p.formula && `Rumus draf: ${p.formula}`} className="flex flex-col gap-1 border border-border-subtle p-3">
            <span className="text-xs text-text-label">{PILLAR_NAMES[p.id]}</span>
            <span className="text-2xl font-semibold text-text-ink">{p.value}</span>
            {p.unit && <span className="text-xs text-text-muted">{p.unit}</span>}
            <Change n={p.change_30d} days={p.days} />
            {p.series.length > 1 && <Sparkline series={p.series} />}
          </SourceDrawer>
        ))}
      </CardContent>
    </Card>
  );
}

/* ---------- Aktivitas ---------- */

export function Activities({ items }: { items: Dashboard["activities"] }) {
  const max = Math.max(...items.map((a) => a.count));
  const month = (m: string) =>
    new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" }).format(new Date(`${m}-01T00:00:00Z`));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Aktivitas & program kolektif</CardTitle>
        <CardDescription>Jumlah kegiatan per bulan, dengan tema yang paling sering muncul.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex h-44 items-end gap-2">
          {items.map((a) => (
            <li key={a.month} className="flex h-full flex-1 flex-col justify-end">
              <SourceDrawer
                title={`Aktivitas ${month(a.month)} ${a.month.slice(0, 4)}`}
                sources={a.sources}
                className="flex h-full flex-col justify-end gap-1 p-1"
                meta={`${a.count} kegiatan dalam ${a.programs} program · tema utama: ${a.theme}`}
              >
                <span className="text-center text-xs font-medium">{a.count}</span>
                <span className="w-full rounded-t-sm bg-teal" style={{ height: `${(a.count / max) * 100}%` }} />
                <span className="text-center text-xs text-text-muted">{month(a.month)}</span>
              </SourceDrawer>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

/* ---------- Penerima manfaat ---------- */

const UNIT_EN: Record<string, string> = { orang: "people", OMS: "CSOs" };
const unit = (u: string, en: boolean) => (en ? UNIT_EN[u] ?? u : u);

function placeName(kode: string | null, data: Dashboard, en: boolean) {
  if (!kode) return en ? "location uncertain" : "lokasi tidak pasti";
  return data.regions.find((r) => r.kode_wilayah === kode)?.name ?? PROVINCES[kode.slice(0, 2)] ?? kode;
}

export function Beneficiaries({ data, lang = "id" }: { data: Dashboard; lang?: Lang }) {
  const en = lang === "en";
  const { shown, held } = splitBeneficiaries(data.beneficiaries);
  const rows = mergeDuplicates(shown);
  const sourceCount = new Set(shown.map((b) => b.source_url)).size;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{en ? "People reached (as reported)" : "Penerima manfaat (dilaporkan)"}</CardTitle>
        <CardDescription>
          {en
            ? `Reported by ${sourceCount} sources. Figures are shown per report and are not added up across networks.`
            : `Dilaporkan oleh ${sourceCount} sumber. Angka ditampilkan per laporan dan tidak dijumlahkan antarjaringan.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <ul className="flex flex-col gap-1">
          {rows.map((group) => {
            const b = group[0];
            return (
              <li key={b.source_url + b.group + b.kode_wilayah}>
                <SourceDrawer
                  lang={lang}
                  title={`${fmt(b.value, lang)} ${unit(b.unit, en)} · ${b.group}`}
                  sources={group.map((g) => ({ label: `${g.network} · ${new URL(g.source_url).hostname}`, url: g.source_url, quote: g.source_quote }))}
                  meta={`${en ? "AI confidence" : "Keyakinan AI"}: ${group.map((g) => g.ai_confidence.toFixed(2)).join(", ")} · ${b.period}`}
                  className="grid w-full grid-cols-[auto_1fr] items-baseline gap-x-3 px-2 py-1.5"
                >
                  <span className="text-lg font-semibold tabular-nums text-text-ink">
                    {fmt(b.value, lang)} <span className="text-sm font-normal text-text-muted">{unit(b.unit, en)}</span>
                  </span>
                  <span className="text-sm">
                    {b.group}
                    <span className="block text-xs text-text-muted">
                      {placeName(b.kode_wilayah, data, en)} · {b.period} · {group.map((g) => g.network).join(", ")}
                      {group.length > 1 && (en ? ` · ${group.length} sources, counted once` : ` · ${group.length} sumber, dihitung sekali`)}
                    </span>
                  </span>
                </SourceDrawer>
              </li>
            );
          })}
        </ul>
        {held > 0 && (
          <p className="text-xs text-text-meta">
            {en
              ? `${held} report(s) held for review (AI confidence below ${CONFIDENCE_THRESHOLD}).`
              : `${held} laporan ditahan untuk ditinjau (keyakinan AI di bawah ${CONFIDENCE_THRESHOLD}).`}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/* ---------- Peta ---------- */

export function MapCard({ data, lang = "id" }: { data: Dashboard; lang?: Lang }) {
  const en = lang === "en";
  const feed = data.hazard_feed;
  const down = feed?.sources.filter((s) => !s.ok) ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>{en ? "Coverage and disasters" : "Peta wilayah kerja & bencana"}</CardTitle>
        <CardDescription>
          {en
            ? "By district. Outlined districts are affected by a disaster and have no network recorded."
            : "Per kabupaten/kota. Wilayah bergaris tepi oranye: terdampak bencana dan belum ada jaringan tercatat."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge className="h-auto whitespace-normal bg-status-amber-bg text-status-amber-fg">
            {en ? "Network areas: sample data" : "Wilayah kerja: data contoh"}
          </Badge>
          <Badge variant="outline" className="h-auto whitespace-normal">
            {feed?.fetched_at
              ? `${en ? "Disasters: BMKG & GDACS, updated" : "Bencana: BMKG & GDACS, diperbarui"} ${formatWIB(feed.fetched_at, lang)}`
              : en ? "Disaster data unavailable" : "Data bencana belum tersedia"}
          </Badge>
        </div>
        {down.map((s) => (
          <p key={s.name} className="flex items-center gap-2 text-xs text-status-amber-fg">
            <TriangleAlertIcon className="size-3.5" aria-hidden />
            {en ? `${s.name} could not be reached at the last update.` : `${s.name} tidak terjangkau saat pembaruan terakhir.`}
          </p>
        ))}
        <RegionMap regions={data.regions} now={new Date().toISOString()} lang={lang} unlocated={feed?.unlocated} />
        {feed && feed.unlocated.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer text-text-label">
              {en ? `Location uncertain (${feed.unlocated.length})` : `Lokasi tidak pasti (${feed.unlocated.length})`}
              <span className="text-xs text-text-meta">
                {en ? ": mostly at sea or not matched to one district" : ": umumnya di laut atau tidak cocok dengan satu kabupaten"}
              </span>
            </summary>
            <ul className="mt-2 flex flex-col gap-1 text-xs">
              {feed.unlocated.map((h, i) => (
                <li key={i}>
                  {h.type}, {formatWIB(h.date, lang)} · {h.place} ·{" "}
                  <a href={h.url} target="_blank" rel="noopener noreferrer" className="text-teal underline underline-offset-2">{h.source}</a>
                </li>
              ))}
            </ul>
          </details>
        )}
      </CardContent>
    </Card>
  );
}

/* ---------- Pojok Belajar ---------- */

export function Learning({ items, embed = false }: { items: Dashboard["learning"]; embed?: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pojok Belajar</CardTitle>
        <CardDescription>Belajar lintas provinsi (1.2.3c). Ringkasan dan tautan ke halaman asli milik mitra.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y divide-border-subtle">
          {items.map((l, i) => (
            <li key={i} className="flex flex-col gap-0.5 py-2">
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-text-ink hover:underline">
                {l.title}
              </a>
              {/* Sensitive content: title + link only (rule 5). */}
              {l.sensitive ? (
                <span className="text-xs text-text-meta">{l.source} · hanya judul dan tautan</span>
              ) : (
                <span className="text-xs text-text-muted">
                  {l.category} · {CATEGORIES[l.category]} · {l.region} · {l.source}
                  {l.is_sample && <span className="text-status-amber-fg"> · contoh</span>}
                </span>
              )}
            </li>
          ))}
        </ul>
        {/* In an iframe, open on the KERSADAYA domain in a new tab: third-party cookies are blocked. */}
        <a
          href="/gabungkan"
          target={embed ? "_blank" : undefined}
          rel={embed ? "noopener" : undefined}
          className="mt-3 flex items-center gap-2 rounded-lg bg-surface-subtle p-3 text-sm text-text-label hover:bg-accent"
        >
          <LockIcon className="size-4 shrink-0" aria-hidden />
          <span>
            <span className="font-medium text-teal">Gabungkan knowledge</span>: bandingkan 2 modul atau lebih untuk wilayah Anda. Perlu masuk dengan Google.
          </span>
        </a>
      </CardContent>
    </Card>
  );
}

/* ---------- Sinyal inovasi ---------- */

export function Signals({ items }: { items: Dashboard["signals"] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Sinyal inovasi
          <Badge variant="outline" className="gap-1">
            <SparklesIcon aria-hidden /> Analisis AI
          </Badge>
        </CardTitle>
        <CardDescription>Pola yang ditemukan AI dari konten mitra. Periksa sumbernya sebelum mengutip.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-2">
          {items.filter((s) => s.ai_confidence >= CONFIDENCE_THRESHOLD).map((s, i) => (
            <li key={i}>
              <SourceDrawer title="Sinyal inovasi" sources={s.sources} className="block w-full p-2 text-sm">
                {s.text}
                <span className="mt-1 block text-xs text-teal">
                  {s.sources.length} sumber · keyakinan AI {s.ai_confidence.toFixed(2).replace(".", ",")}
                </span>
              </SourceDrawer>
            </li>
          ))}
        </ul>
        {items.some((s) => s.ai_confidence < CONFIDENCE_THRESHOLD) && (
          <p className="mt-2 text-xs text-text-meta">
            {items.filter((s) => s.ai_confidence < CONFIDENCE_THRESHOLD).length} sinyal ditahan untuk ditinjau (keyakinan AI di bawah {CONFIDENCE_THRESHOLD}).
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/* ---------- Footer: actors + source status ---------- */

export function Footer({ data, lang = "id" }: { data: Dashboard; lang?: Lang }) {
  const en = lang === "en";
  const down = data.source_status.filter((s) => !s.ok);
  return (
    <footer className="flex flex-col gap-4 border-t border-border-default bg-surface px-4 py-6 md:px-6">
      {/* Equal strip: same size and weight for every actor (rule 1). */}
      <ul className="grid grid-cols-5 gap-2" aria-label={en ? "Core actors" : "Aktor inti"}>
        {ACTORS.map((a) => (
          <li key={a} className="flex h-12 items-center justify-center rounded-lg border border-border-subtle text-xs font-semibold tracking-wide text-text-label">
            {a}
          </li>
        ))}
      </ul>
      {down.map((s) => (
        <p key={s.name} className="flex items-center gap-2 text-xs text-status-amber-fg">
          <TriangleAlertIcon className="size-3.5" aria-hidden />
          {en ? `${s.name}: source unreachable for ${s.down_days} days` : `${s.name}: Sumber tidak terjangkau sejak ${s.down_days} hari`}
        </p>
      ))}
      <p className="text-xs text-text-meta">
        {en
          ? "Earthquake data: BMKG. Disaster alerts: GDACS. Partner content links to the original page."
          : "Data gempa: BMKG. Peringatan bencana: GDACS. Konten mitra ditautkan ke halaman aslinya."}
      </p>
    </footer>
  );
}

/* ---------- Lens views ---------- */

// Equal turns: newest item of each network first, then the next round (rule 1: no ranking).
function roundRobin(items: Dashboard["activity_items"]) {
  const byNet = new Map<string, typeof items>();
  for (const a of [...items].sort((x, y) => y.date.localeCompare(x.date)))
    byNet.set(a.network, [...(byNet.get(a.network) ?? []), a]);
  const out: typeof items = [];
  for (let round = 0; out.length < items.length; round++)
    for (const list of byNet.values()) if (list[round]) out.push(list[round]);
  return out;
}

export function MikroView({ data, embed = false }: { data: Dashboard; embed?: boolean }) {
  const acts = roundRobin(data.activity_items);
  return (
    <div className="grid grid-cols-1 gap-4 p-4 md:p-6 xl:grid-cols-3 [&>*]:min-w-0">
      <div className="xl:col-span-3">
        <Finder
          opportunities={data.ticker.filter((t) => t.type === "opportunity" || t.type === "campaign").map((t) => ({ ...t, provinces: t.provinces ?? [] }))}
          activities={acts.map((a) => ({ title: a.title, summary: a.summary, network: a.network, url: a.url, kode: a.kode_wilayah, sensitive: "sensitive" in a ? !!a.sensitive : false }))}
          learning={data.learning}
        />
      </div>
      <div className="xl:col-span-3">
        <ActivityCarousel
          updated={data.activities_fetched_at ? formatWIB(data.activities_fetched_at) : undefined}
          items={acts.map((a) => ({
            id: a.id, network: a.network, type: a.type, title: a.title, date: a.date, url: a.url,
            summary: a.summary, isSample: a.is_sample,
            // Sample cards with no kabupaten are national; a live post simply doesn't say.
            place: a.kode_wilayah ? kabName(a.kode_wilayah) : a.is_sample ? "Nasional" : null,
            image: a.image, photoSource: a.photo_source,
            sensitive: "sensitive" in a ? !!a.sensitive : false,
          }))}
        />
      </div>
      <div className="xl:col-span-3"><Deadlines items={data.ticker} today={data.today ?? data.updated_at.slice(0, 10)} /></div>
      <div className="xl:col-span-3"><PillarIndex pillars={data.pillars} draft={data.pillars_draft} /></div>
      <div className="xl:col-span-2"><MapCard data={data} /></div>
      <Beneficiaries data={data} />
      <Activities items={data.activities} />
      <Learning items={data.learning} embed={embed} />
      <Signals items={data.signals} />
    </div>
  );
}

export function GlobalView({ data }: { data: Dashboard }) {
  const now = new Date();
  const gaps = data.regions.filter((r) => r.networks.length === 0 && recentHazards(r, now).length > 0);
  const provinces = new Set(data.regions.filter((r) => r.networks.length).map((r) => r.kode_wilayah.slice(0, 2)));
  const byCat = Object.keys(CATEGORIES).map((c) => ({ c, n: data.learning.filter((l) => l.category === c).length }));
  return (
    <div className="grid grid-cols-1 gap-4 p-4 md:p-6 xl:grid-cols-3 [&>*]:min-w-0">
      <Card className="xl:col-span-3">
        <CardHeader>
          <CardTitle>Needs and collective capacity</CardTitle>
          <CardDescription>A screening view for donors and international partners. It shows gaps and what the networks can do together.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <SourceDrawer lang="en" title="Affected districts with no network recorded" className="border border-border-subtle p-3"
            sources={gaps.flatMap((r) => recentHazards(r, now).map((h) => ({ label: `${r.name}: ${h.type} (${h.source})`, url: h.url })))}>
            <span className="block text-2xl font-semibold">{gaps.length}</span>
            <span className="text-sm text-text-muted">affected districts with no network recorded (last 30 days)</span>
          </SourceDrawer>
          <div className="border border-border-subtle p-3 text-sm">
            {/* Listed, not counted: regions carry no source_url in the contract yet. */}
            <span className="mb-1 block text-text-muted">Provinces with recorded network activity</span>
            <span>{[...provinces].map((p) => PROVINCES[p]).join(", ")}</span>
          </div>
          <div className="border border-border-subtle p-3 text-sm">
            <span className="mb-1 block text-text-muted">Shared resources by type</span>
            <ul className="grid grid-cols-2 gap-x-3 text-xs">
              {byCat.map(({ c, n }) => (
                <li key={c} className="flex justify-between"><span>{c} · {CATEGORIES[c].split(" ")[0]}</span><span className="tabular-nums">{n}</span></li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>
      <div className="xl:col-span-2"><MapCard data={data} lang="en" /></div>
      <Beneficiaries data={data} lang="en" />
    </div>
  );
}

export function ComingSoon({ lens }: { lens: Lens }) {
  return (
    <div className="p-4 md:p-6">
      <Card>
        <CardHeader>
          <CardTitle>Lensa {lens === "meso" ? "Meso" : "Makro"}: segera hadir</CardTitle>
          <CardDescription>
            {lens === "meso"
              ? "Untuk jaringan dan simpul wilayah: peta per wilayah, kegiatan, dan wilayah terdampak yang belum terjangkau."
              : "Untuk tingkat nasional: indeks enam pilar, tren nasional, dan kesenjangan per provinsi."}
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
