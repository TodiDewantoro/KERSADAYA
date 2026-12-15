import Link from "next/link";

import { DEV_LOGIN } from "@/auth";
import { LockIcon, MapPinIcon, TriangleAlertIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ActivityCarousel, type ActivityCard } from "@/components/activity-carousel";
import { MemberAnalysis, WorkAnalysis } from "@/components/analysis";
import { Finder } from "@/components/finder";
import { HeroBanner, type Slide } from "@/components/hero-banner";
import { LearningLibrary } from "@/components/learning-library";
import { NetworkShowcase } from "@/components/network-showcase";
import { PendingList, PendingNote } from "@/components/pending";
import { RegionMap } from "@/components/region-map";
import { SourceDrawer } from "@/components/source-drawer";
import { InnovationSynergy, SharedThemes, responseGaps } from "@/components/synergy";
import { SynergyRoom } from "@/components/synergy-room";
import nationalDisasters from "@/data/bencana-nasional.json";
import { LANDSCAPES, LEVELS, levelOf, type Level } from "@/lib/classify";
import {
  ACTORS, CATEGORIES, CATEGORIES_EN, CONFIDENCE_THRESHOLD, NETWORKS, OWNER, PROVINCES,
  fmt, formatWIB, mergeDuplicates, recentHazards, splitBeneficiaries,
  type Dashboard,
} from "@/lib/data";
import { kabName } from "@/lib/hazards";

type Lang = "id" | "en";
// Four levels of content, plus a separate English screening page for donors.
export type Lens = Level | "donor";
export function lensOf(raw?: string): Lens {
  const old: Record<string, Lens> = { mikro: "lokal", meso: "regional", makro: "nasional" }; // links shared before the rename
  if (raw === "donor") return "donor";
  return LEVELS.find((l) => l.id === raw)?.id ?? old[raw ?? ""] ?? "lokal";
}

/* ---------- Header ---------- */

export function Header({ data, lens, base }: { data: Dashboard; lens: Lens; base: string }) {
  const en = lens === "donor";
  return (
    <header className="flex flex-col gap-3 border-b border-border-default bg-surface px-4 py-3 md:flex-row md:items-center md:justify-between md:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-lg font-semibold tracking-tight text-teal">KERSADAYA</span>
        {data.is_sample && (
          <Badge className="bg-status-amber-bg text-status-amber-fg">{en ? "Partly sample data" : "Sebagian data contoh"}</Badge>
        )}
        <span className="text-xs text-text-meta">
          {en ? "Updated" : "Diperbarui"} {formatWIB(data.updated_at, en ? "en" : "id")}
        </span>
      </div>
      <div className="flex items-center justify-between gap-1 sm:gap-2">
        <nav aria-label={en ? "Level" : "Tingkat"} className="flex gap-1 rounded-lg bg-surface-subtle p-1">
          {LEVELS.map((l) => (
            <Link
              key={l.id}
              href={`${base}?lens=${l.id}`}
              aria-current={lens === l.id ? "page" : undefined}
              className={`rounded-md px-2 py-1 text-sm sm:px-3 ${lens === l.id ? "bg-surface font-medium text-teal shadow-button" : "text-text-muted hover:text-text-strong"}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <Link href={`${base}?lens=${en ? "lokal" : "donor"}`} lang={en ? "id" : "en"} className="shrink-0 rounded-md px-1 py-1 text-sm text-teal underline sm:px-2 underline-offset-4 hover:bg-surface-hover">
          {en ? "Indonesia" : "For donors"}
        </Link>
      </div>
    </header>
  );
}

/* ---------- Banner ---------- */

const ILLUSTRATION: Record<Slide["kind"], string> = {
  event: "/contoh/pelatihan.svg", resource: "/contoh/diskusi.svg", activity: "/contoh/diskusi.svg",
  opportunity: "/contoh/pendanaan.svg", campaign: "/contoh/pendanaan.svg", disaster: "/contoh/respons.svg",
};

// Up to seven slides: learning first, then the networks in turn, with one current disaster.
// Sample items fill in only when there is too little real news.
function bannerSlides(data: Dashboard, level?: Level): Slide[] {
  const at = (title: string, network?: string) => !level || levelOf({ title, network }) === level;
  const tick = data.ticker.filter((t) => t.type !== "disaster" && at(t.title, OWNER[t.source]));
  const take = (type: string, n: number, sample: boolean): Slide[] =>
    tick.filter((t) => t.type === type && !!t.is_sample === sample).slice(0, n).map((t) => ({
      id: `${t.type}-${t.url}-${t.title}`, kind: t.type, title: t.title, url: t.url, image: ILLUSTRATION[t.type], isSample: t.is_sample,
      meta: [t.deadline ? `${t.type === "event" ? "Mulai" : "Tenggat"} ${t.deadline}` : t.date ? `Terbit ${t.date}` : "", t.access, OWNER[t.source] ?? t.source].filter(Boolean).join(" · "),
    }));
  const acts = roundRobin((data.recent_items ?? []).filter((a) => !level || a.level === level)).slice(0, 3).map((a): Slide => ({
    id: a.id, kind: "activity", title: a.title, url: a.url, image: ILLUSTRATION.activity, meta: `${a.network} · ${a.date}`,
  }));
  const dis = data.ticker.filter((t) => t.type === "disaster" && !level).slice(0, 1).map((t): Slide => ({
    id: `d-${t.title}`, kind: "disaster", title: t.title, url: t.url, image: ILLUSTRATION.disaster, meta: `Sumber: ${t.source}`,
  }));
  const real = [...take("event", 1, false), ...acts.slice(0, 1), ...take("resource", 1, false), ...dis, ...acts.slice(1), ...take("opportunity", 1, false), ...take("campaign", 1, false)];
  return (real.length >= 3 || level ? real : [...real, ...take("event", 1, true), ...take("resource", 2, true)]).slice(0, 7);
}

/* ---------- Pengantar ---------- */

// Text-only hero, no diagram. Networks as equal chips in fixed order (rule 1).
export function Intro({ lang = "id" }: { lang?: Lang }) {
  const en = lang === "en";
  return (
    <section aria-label={en ? "About KERSADAYA" : "Tentang KERSADAYA"}
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-soft via-surface to-surface px-5 py-6 ring-1 ring-foreground/10 md:px-10 md:py-8">
      <p className="text-xs font-semibold tracking-[0.18em] text-text-meta uppercase">
        KERSADAYA · {en ? "Knowledge & resource exchange" : "Bursa daya & pengetahuan lokal"}
      </p>
      <h1 className={`mt-3 max-w-4xl leading-tight font-semibold tracking-tight text-teal ${en ? "text-3xl md:text-5xl" : "text-2xl md:text-3xl"}`}>
        {en ? "Where local knowledge meets resources" : "Dari Jaringan untuk Jaringan"}
      </h1>
      <p className={`mt-2 max-w-3xl text-text-strong ${en ? "text-lg md:text-xl" : "text-base md:text-lg"}`}>
        {en
          ? "to scale locally-led response across Indonesia."
          : "Bursa daya dan pengetahuan lokal Indonesia untuk aksi kemanusiaan yang lebih berdampak."}
      </p>
      <p className="mt-3 max-w-2xl text-sm text-text-muted">
        {en
          ? "A cross-network framework for Indonesian humanitarian networks: an exchange of knowledge and resources that widens support for more innovative, responsive and measurable action, rooted in local context."
          : "Kerangka kerja lintas jaringan kemanusiaan sebagai bursa pengetahuan dan sumber daya, untuk memperluas dukungan bagi aksi yang lebih inovatif, responsif, dan terukur dengan tetap mengedepankan konteks lokal."}
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        {!en && (
          <a href="#sinergi" className="inline-flex h-10 items-center rounded-lg bg-teal px-4 text-sm font-medium text-white shadow-button hover:bg-teal-dark">
            Lihat peluang terbuka
          </a>
        )}
        <a href="#peta" className={`inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium ${en ? "bg-teal text-white shadow-button hover:bg-teal-dark" : "border border-border-control bg-surface text-text-strong hover:bg-surface-hover"}`}>
          {en ? "See the needs map" : "Lihat peta kebutuhan"}
        </a>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span className="text-xs text-text-meta">{en ? "Networks" : "Jaringan"}</span>
        {/* Mobile: five equal columns on one line; wider screens: equal chips. */}
        <ul className="grid w-full grid-cols-5 gap-1.5 md:flex md:w-auto md:gap-2">
          {ACTORS.map((a) => (
            <li key={a} className="min-w-0">
              <a href={NETWORKS[a].url} target="_blank" rel="noopener noreferrer" title={NETWORKS[a].name}
                className="flex h-7 w-full items-center justify-center rounded-full border border-border-subtle bg-surface px-1 text-[10px] font-semibold text-text-ink hover:border-teal md:h-8 md:min-w-20 md:px-3 md:text-xs md:tracking-wide">
                {a}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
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
        <CardTitle className="flex flex-wrap items-center gap-2">
          {en ? "People reached (as reported)" : "Penerima manfaat (dilaporkan)"}
          {data.beneficiaries_sample && <Badge className="bg-status-amber-bg text-status-amber-fg">{en ? "Sample data" : "Data contoh"}</Badge>}
        </CardTitle>
        <CardDescription>
          {en
            ? `Reported by ${sourceCount} sources. Figures are shown per report and are not added up across networks.`
            : `Dilaporkan oleh ${sourceCount} sumber. Angka ditampilkan per laporan dan tidak dijumlahkan antarjaringan.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <ul className="grid gap-x-6 gap-y-2 md:grid-cols-2">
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
                {b.kode_wilayah && (
                  <a href={`#kab-${b.kode_wilayah}`} className="ml-2 inline-flex items-center gap-1 text-xs text-teal hover:underline">
                    <MapPinIcon className="size-3" aria-hidden /> {en ? "Show on map" : "Lihat di peta"}
                  </a>
                )}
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
        <CardTitle>{en ? "Coverage and disasters" : "Peta wilayah kerja, bencana, dan respons"}</CardTitle>
        <CardDescription>
          {en
            ? "By district. Outlined districts are affected by a disaster and have no network recorded."
            : "Per kabupaten/kota. Pilih lapisan yang ingin dilihat. Garis tepi oranye: terdampak bencana dan belum ada jaringan tercatat."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2 text-xs">
          {data.work_area_live ? (
            <Badge variant="outline" className="h-auto whitespace-normal">
              {en ? "Network areas: districts named in network posts (AI)" : "Wilayah kerja: kab/kota yang disebut di tulisan jaringan (Analisis AI)"}
            </Badge>
          ) : (
            <Badge className="h-auto whitespace-normal bg-status-amber-bg text-status-amber-fg">
              {en ? "Network areas: sample data" : "Wilayah kerja: data contoh"}
            </Badge>
          )}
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
        <RegionMap regions={data.regions} now={new Date().toISOString()} lang={lang} unlocated={feed?.unlocated}
          reached={splitBeneficiaries(data.beneficiaries).shown.filter((b) => b.kode_wilayah && !b.duplicate_of).map((b) => ({ kode: b.kode_wilayah!, value: b.value, unit: unit(b.unit, en), group: b.group, network: b.network, url: b.source_url }))} />
        {!en && (
          <div className="grid gap-3 md:grid-cols-2"><PendingNote id="phase" /><PendingNote id="bnpb" /></div>
        )}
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

export function Learning({ items, past = [], embed = false }: { items: Dashboard["learning"]; past?: Dashboard["past_events"]; embed?: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pojok Belajar</CardTitle>
        <CardDescription>Belajar lintas provinsi (1.2.3c). Pilih kategori atau tema, lalu buka materinya di situs pemiliknya.</CardDescription>
      </CardHeader>
      <CardContent>
        <LearningLibrary items={[...items, ...past.map((e) => ({ title: e.title, category: "E", region: "Nasional", source: e.source, url: e.url, date: e.deadline, past_event: true }))]} />
        {/* Only once a login is set up (Google keys on the server, or local demo login). */}
        {/* In an iframe, open on the KERSADAYA domain in a new tab: third-party cookies are blocked. */}
        {(Boolean(process.env.AUTH_GOOGLE_ID) || DEV_LOGIN) && (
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
          <li key={a}>
            <a href={NETWORKS[a].url} target="_blank" rel="noopener noreferrer" title={NETWORKS[a].name}
              className="flex h-12 items-center justify-center rounded-lg border border-border-subtle text-xs font-semibold tracking-wide text-text-label hover:border-teal">
              {a}
            </a>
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

const card = (a: Dashboard["activity_items"][number]): ActivityCard => ({
  id: a.id, network: a.network, type: a.type, title: a.title, date: a.date, url: a.url,
  summary: a.summary, isSample: a.is_sample, level: LEVELS.find((l) => l.id === a.level)?.label,
  // Sample cards with no kabupaten are national; a live post simply doesn't say.
  place: a.kode_wilayah ? kabName(a.kode_wilayah) : a.is_sample ? "Nasional" : null,
  image: a.image, photoSource: a.photo_source, sensitive: !!a.sensitive,
});
const todayOf = (data: Dashboard) => data.today ?? data.updated_at.slice(0, 10);
const updated = (data: Dashboard) => (data.activities_fetched_at ? formatWIB(data.activities_fetched_at) : undefined);
const PAGE = "flex flex-col gap-4 p-4 md:gap-6 md:p-6 [&>*]:min-w-0";

export function LocalView({ data, embed = false }: { data: Dashboard; embed?: boolean }) {
  const acts = roundRobin(data.activity_items);
  const own = (n: string) => {
    const recent = (data.recent_items ?? []).filter((a) => a.network === n);
    return (recent.length ? recent : data.activity_items.filter((a) => a.network === n)).map(card);
  };
  return (
    <>
      <HeroBanner slides={bannerSlides(data)} />
      <div className={PAGE}>
        <Intro />
        <Finder
          opportunities={data.ticker.filter((t) => t.type === "opportunity" || t.type === "campaign").map((t) => ({ ...t, provinces: t.provinces ?? [] }))}
          activities={acts.map((a) => ({ title: a.title, summary: a.summary, network: a.network, url: a.url, kode: a.kode_wilayah, sensitive: !!a.sensitive }))}
          learning={data.learning}
        />
        <NetworkShowcase mixed={acts.map(card)} byNetwork={Object.fromEntries(ACTORS.map((n) => [n, own(n)]))} updated={updated(data)} />
        <div id="peta" className="scroll-mt-4"><MapCard data={data} /></div>
        <Beneficiaries data={data} />
        {data.insights && <WorkAnalysis insights={data.insights} today={todayOf(data)} />}
        {data.insights && <MemberAnalysis insights={data.insights} />}
        <Learning items={data.learning} past={data.past_events} embed={embed} />
        <InnovationSynergy data={data} />
        <div id="sinergi" className="scroll-mt-4"><SynergyRoom items={data.ticker} past={data.past_events ?? []} today={todayOf(data)} /></div>
        <PendingList />
      </div>
    </>
  );
}

/* ---------- Regional, Nasional, Global ---------- */

function LevelHead({ level }: { level: Level }) {
  const l = LEVELS.find((x) => x.id === level)!;
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-teal md:text-3xl">{l.label}</h1>
      <p className="mt-1 text-sm text-text-label">{l.about} Dikelompokkan otomatis dari kata di judul dan ringkasan, sampai analisis AI tersedia.</p>
    </div>
  );
}

function LevelActivities({ data, level, title, empty }: { data: Dashboard; level: Level; title: string; empty: string }) {
  const items = (data.recent_items ?? []).filter((a) => a.level === level);
  return items.length ? (
    <ActivityCarousel items={items.map(card)} updated={updated(data)} title={title} />
  ) : (
    <Card><CardHeader><CardTitle>{title}</CardTitle><CardDescription>{empty}</CardDescription></CardHeader></Card>
  );
}

export function RegionalView({ data }: { data: Dashboard }) {
  const now = new Date();
  return (
    <>
      <HeroBanner slides={bannerSlides(data, "regional")} />
      <div className={PAGE}>
        <LevelHead level="regional" />
        <LevelActivities data={data} level="regional" title="Kegiatan lintas jaringan dan wilayah" empty="Belum ada tulisan mitra yang menyebut lebih dari satu jaringan atau satu lanskap wilayah." />
        <Card>
          <CardHeader>
            <CardTitle>Lanskap wilayah</CardTitle>
            <CardDescription>Jaringan yang tercatat dan bencana 30 hari terakhir. Pembagian provinsinya sementara, menunggu konfirmasi KSO.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {LANDSCAPES.map((l) => {
              const regions = data.regions.filter((r) => l.provinces.includes(r.kode_wilayah.slice(0, 2)));
              const hz = regions.flatMap((r) => recentHazards(r, now).map((h) => ({ label: `${r.name}: ${h.type} (${h.source})`, url: h.url })));
              const nets = ACTORS.filter((a) => regions.some((r) => r.networks.includes(a)));
              return (
                <section key={l.id} aria-label={l.label} className="flex flex-col gap-2 rounded-lg border border-border-subtle p-3">
                  <h3 className="text-sm font-semibold text-text-ink">{l.label}</h3>
                  <p className="text-xs text-text-muted">{l.provinces.map((p) => PROVINCES[p]).join(", ")}</p>
                  <p className="text-xs text-text-label">
                    Jaringan: {nets.length ? nets.join(", ") : "belum ada yang tercatat"}
                    {nets.length > 0 && !data.work_area_live && <span className="text-status-amber-fg"> · Data contoh</span>}
                  </p>
                  {hz.length ? (
                    <SourceDrawer title={`Bencana di ${l.label}`} sources={hz} className="mt-auto w-fit px-1 text-xs text-status-amber-fg underline underline-offset-2">{hz.length} bencana dalam 30 hari</SourceDrawer>
                  ) : <p className="mt-auto text-xs text-text-muted">Tidak ada bencana tercatat dalam 30 hari</p>}
                </section>
              );
            })}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Tema yang sama di beberapa jaringan</CardTitle><CardDescription>Titik temu untuk kerja bersama antarjaringan.</CardDescription></CardHeader>
          <CardContent><SharedThemes data={data} /></CardContent>
        </Card>
        <div id="peta" className="scroll-mt-4"><MapCard data={data} /></div>
      </div>
    </>
  );
}

export function NationalView({ data }: { data: Dashboard }) {
  const gaps = responseGaps(data, new Date());
  const byProv = Object.entries(Object.groupBy(gaps, ({ r }) => r.kode_wilayah.slice(0, 2))).sort(([a], [b]) => a.localeCompare(b));
  return (
    <>
      <HeroBanner slides={bannerSlides(data, "nasional")} />
      <div className={PAGE}>
        <LevelHead level="nasional" />
        <Card>
          <CardHeader><CardTitle>Bencana nasional</CardTitle><CardDescription>Bencana yang ditetapkan pemerintah sebagai bencana nasional.</CardDescription></CardHeader>
          <CardContent className="flex flex-col gap-3">
            {nationalDisasters.items.length ? (
              <ul className="flex flex-col gap-2">
                {(nationalDisasters.items as { name: string; date: string; url: string }[]).map((d) => (
                  <li key={d.url}><a href={d.url} target="_blank" rel="noopener noreferrer" className="font-medium text-teal underline underline-offset-2">{d.name}</a> · ditetapkan {d.date}</li>
                ))}
              </ul>
            ) : <p className="text-text-muted">Belum ada penetapan yang dicatat di KERSADAYA.</p>}
            <PendingNote id="bnpb" />
          </CardContent>
        </Card>
        <LevelActivities data={data} level="nasional" title="Kebijakan, dialog, dan agenda nasional" empty="Belum ada tulisan mitra terbaru tentang kebijakan atau agenda nasional." />
        <Card>
          <CardHeader><CardTitle>Celah per provinsi</CardTitle><CardDescription>Kabupaten/kota terdampak bencana dalam 30 hari yang belum tercatat punya jaringan.</CardDescription></CardHeader>
          <CardContent className="flex flex-col gap-3">
            {!data.work_area_live && <Badge className="h-auto whitespace-normal bg-status-amber-bg text-status-amber-fg">Wilayah kerja: data contoh</Badge>}
            {byProv.length ? (
              <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                {byProv.map(([prov, list]) => (
                  <li key={prov}>
                    <SourceDrawer title={`Celah di ${PROVINCES[prov]}`} sources={list!.flatMap(({ r, hz }) => hz.map((h) => ({ label: `${r.name}: ${h.type} (${h.source})`, url: h.url })))} className="flex h-full w-full flex-col gap-0.5 border border-border-subtle p-3">
                      <span className="text-sm font-medium text-text-ink">{PROVINCES[prov]}</span>
                      <span className="text-xs text-text-muted">{list!.map(({ r }) => r.name).join(", ")}</span>
                    </SourceDrawer>
                  </li>
                ))}
              </ul>
            ) : <p className="text-text-muted">Tidak ada celah yang tercatat dalam 30 hari terakhir.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Tema lintas jaringan</CardTitle><CardDescription>Tema yang ditulis dua jaringan atau lebih.</CardDescription></CardHeader>
          <CardContent><SharedThemes data={data} /></CardContent>
        </Card>
      </div>
    </>
  );
}

export function GlobalView({ data }: { data: Dashboard }) {
  return (
    <>
      <HeroBanner slides={bannerSlides(data, "global")} />
      <div className={PAGE}>
        <LevelHead level="global" />
        <LevelActivities data={data} level="global" title="Jaringan di forum internasional" empty="Belum ada tulisan mitra terbaru tentang kegiatan di luar Indonesia." />
        <PendingNote id="ill" />
      </div>
    </>
  );
}

/* ---------- For donors (English, screening only: rule 10) ---------- */

export function DonorView({ data }: { data: Dashboard }) {
  const now = new Date();
  const gaps = responseGaps(data, now).map(({ r }) => r);
  const provinces = new Set(data.regions.filter((r) => r.networks.length).map((r) => r.kode_wilayah.slice(0, 2)));
  const byCat = Object.keys(CATEGORIES).map((c) => ({ c, n: data.learning.filter((l) => l.category === c).length }));
  return (
    <div className="grid grid-cols-1 gap-4 p-4 md:p-6 xl:grid-cols-3 [&>*]:min-w-0">
      <div className="xl:col-span-3"><Intro lang="en" /></div>
      <Card className="xl:col-span-3">
        <CardHeader>
          <CardTitle>Needs and collective capacity</CardTitle>
          <CardDescription>A screening view for donors and international partners. It shows gaps and what the networks can do together.</CardDescription>
          {!data.work_area_live && <Badge className="h-auto whitespace-normal bg-status-amber-bg text-status-amber-fg">Network areas: sample data</Badge>}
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
                <li key={c} className="flex justify-between"><span>{c} · {CATEGORIES_EN[c]}</span><span className="tabular-nums">{n}</span></li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>
      <div id="peta" className="scroll-mt-4 xl:col-span-3"><MapCard data={data} lang="en" /></div>
      <div className="xl:col-span-3"><Beneficiaries data={data} lang="en" /></div>
    </div>
  );
}
