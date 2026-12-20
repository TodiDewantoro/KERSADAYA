import Link from "next/link";

import { DEV_LOGIN } from "@/auth";
import { LockIcon, MapPinIcon, TriangleAlertIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ActivityCard } from "@/components/activity-carousel";
import { MemberAnalysis, OmsStat, WorkAnalysis } from "@/components/analysis";
import { Finder } from "@/components/finder";
import { HeroBanner, type Scene, type Slide } from "@/components/hero-banner";
import { LearningLibrary } from "@/components/learning-library";
import { NetworkProfile } from "@/components/network-profile";
import { NetworkShowcase } from "@/components/network-showcase";
import { PendingList, PendingNote } from "@/components/pending";
import { RegionMap } from "@/components/region-map";
import { SourceDrawer } from "@/components/source-drawer";
import { InnovationSynergy, responseGaps } from "@/components/synergy";
import { SynergyRoom } from "@/components/synergy-room";
import nationalDisasters from "@/data/bencana-nasional.json";
import { LANDSCAPES } from "@/lib/classify";
import {
  ACTORS, CATEGORIES_EN, LIBRARY_CATEGORIES, CONFIDENCE_THRESHOLD, OWNER, PROVINCES,
  fmt, formatWIB, mergeDuplicates, recentHazards, shortDate, splitBeneficiaries,
  type Dashboard,
} from "@/lib/data";
import { kabName } from "@/lib/hazards";
import { provincesWithout } from "@/lib/oms-directory-parse";
import type { PendingId } from "@/lib/pending";
import { groupName, hazardName, quakePlace, tr, unitName, type Lang } from "@/lib/lang";

// The main page in two languages with the same layout, plus a separate English screening page for donors.
export type Lens = "utama" | "donor";
export const viewOf = (q: { lens?: string; lang?: string }): { lens: Lens; lang: Lang } =>
  q.lens === "donor" ? { lens: "donor", lang: "en" } : { lens: "utama", lang: q.lang === "en" ? "en" : "id" };

/* ---------- Header ---------- */

export function Header({ data, lang, base }: { data: Dashboard; lang: Lang; base: string }) {
  const en = lang === "en";
  return (
    <header className="flex flex-col gap-3 border-b border-border-default bg-surface px-4 py-3 md:flex-row md:items-center md:justify-between md:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-lg font-semibold tracking-tight text-teal">KERSADAYA</span>
        {data.is_sample && (
          <Badge className="bg-status-amber-bg text-status-amber-fg">{en ? "Partly illustrative" : "Sebagian ilustrasi"}</Badge>
        )}
        <span className="text-xs text-text-meta">
          {en ? "Updated" : "Diperbarui"} {formatWIB(data.updated_at, en ? "en" : "id")}
        </span>
      </div>
      <nav aria-label={en ? "Language" : "Bahasa"} className="flex w-fit gap-1 rounded-lg bg-surface-subtle p-1">
        {([["Indonesia", "id", base], ["English", "en", `${base}?lang=en`]] as const).map(([label, code, href]) => (
          <Link key={code} href={href} lang={code} aria-current={lang === code ? "page" : undefined}
            className={`rounded-md px-3 py-1 text-sm ${lang === code ? "bg-surface font-medium text-teal shadow-button" : "text-text-muted hover:text-text-strong"}`}>
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

/* ---------- Banner ---------- */

// Fitting scenes per kind, best first. No two slides share one: eight scenes, seven slides.
const SCENES: Record<Slide["kind"], Scene[]> = {
  event: ["daring", "forum"], resource: ["buku", "laptop"], activity: ["forum", "lingkar", "laptop"],
  opportunity: ["tunas"], campaign: ["truk"], disaster: ["gempa"],
};
const ALL_SCENES = [...new Set(Object.values(SCENES).flat())];
function withScenes(slides: Omit<Slide, "scene">[]): Slide[] {
  const used = new Set<Scene>();
  return slides.map((s) => {
    // The ground-wave scene is about earthquakes; other hazards get the aid truck.
    const own: Scene[] = s.kind === "disaster" && !/gempa|earthquake/i.test(s.title) ? ["truk"] : SCENES[s.kind];
    const scene = [...own, ...ALL_SCENES.filter((x) => x !== "gempa")].find((x) => !used.has(x)) ?? own[0];
    used.add(scene);
    return { ...s, scene };
  });
}

// Up to seven slides: learning first, then the networks in turn, with one current disaster.
// Sample items fill in only when there is too little real news.
function bannerSlides(data: Dashboard, lang: Lang): Slide[] {
  const say = tr(lang);
  const tick = data.ticker.filter((t) => t.type !== "disaster");
  const take = (type: string, n: number, sample: boolean): Omit<Slide, "scene">[] =>
    tick.filter((t) => t.type === type && !!t.is_sample === sample).slice(0, n).map((t) => ({
      id: `${t.type}-${t.url}-${t.title}`, kind: t.type, title: t.title, url: t.url, isSample: t.is_sample,
      meta: [t.deadline ? `${t.type === "event" ? say("Mulai", "Starts") : say("Tenggat", "Deadline")} ${shortDate(t.deadline, lang)}` : t.date ? `${say("Terbit", "Published")} ${shortDate(t.date, lang)}` : "", lang === "en" ? t.access?.replace("Buka atau unduh di", "Open or download at") : t.access, OWNER[t.source] ?? t.source].filter(Boolean).join(" · "),
    }));
  const acts = roundRobin(data.recent_items ?? []).slice(0, 3).map((a): Omit<Slide, "scene"> => ({
    id: a.id, kind: "activity", title: a.title, url: a.url, meta: `${a.network} · ${shortDate(a.date, lang)}`,
  }));
  const dis = data.ticker.filter((t) => t.type === "disaster").slice(0, 1).map((t): Omit<Slide, "scene"> => ({
    id: `d-${t.title}`, kind: "disaster", title: quakePlace(hazardName(t.title, lang), lang), url: t.url, meta: `${say("Sumber", "Source")}: ${t.source}`,
  }));
  const real = [...take("event", 1, false), ...acts.slice(0, 1), ...take("resource", 1, false), ...dis, ...acts.slice(1), ...take("opportunity", 1, false), ...take("campaign", 1, false)];
  return withScenes((real.length >= 3 ? real : [...real, ...take("event", 1, true), ...take("resource", 2, true)]).slice(0, 7));
}

/* ---------- Pengantar ---------- */

// Text-only hero, no diagram. Networks as equal chips in fixed order (rule 1).
export function Intro({ lang = "id", donor = false }: { lang?: Lang; donor?: boolean }) {
  const say = tr(lang);
  return (
    <section aria-label={say("Tentang KERSADAYA", "About KERSADAYA")} className="grid gap-x-12 py-2 lg:grid-cols-[5fr_6fr] lg:py-4">
      <div>
        <p className="text-xs font-semibold tracking-[0.18em] text-text-meta uppercase">
          KERSADAYA · {say("Bursa daya & pengetahuan lokal", "Local resource & knowledge exchange")}
        </p>
        <h1 className="mt-3 max-w-4xl text-3xl leading-tight font-semibold tracking-tight text-balance text-teal md:text-5xl">
          {say("Dari Jaringan untuk Jaringan", "From Networks, for Networks")}
        </h1>
      </div>
      <div>
        <p className="mt-2 max-w-3xl text-lg font-medium text-text-strong md:text-xl">
          {say("Bursa daya dan pengetahuan lokal Indonesia untuk aksi kemanusiaan yang lebih berdampak.", "Indonesia's exchange of local resources and knowledge, for humanitarian action with greater impact.")}
        </p>
        <p className="mt-3 max-w-2xl text-sm text-text-muted">
          {say(
            "Kerangka kerja lintas jaringan kemanusiaan sebagai bursa pengetahuan dan sumber daya, untuk memperluas dukungan bagi aksi yang lebih inovatif, responsif, dan terukur dengan tetap mengedepankan konteks lokal.",
            "A framework across humanitarian networks: an exchange of knowledge and resources that widens support for more innovative, responsive and measurable action, rooted in local context.",
          )}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          {!donor && (
            <a href="#sinergi" className="inline-flex h-10 items-center rounded-lg bg-teal px-4 text-sm font-medium text-white shadow-button hover:bg-teal-dark">
              {say("Lihat peluang terbuka", "See open opportunities")}
            </a>
          )}
          <a href="#peta" className="inline-flex h-10 items-center rounded-lg border border-border-control bg-surface px-4 text-sm font-medium text-text-strong hover:bg-surface-hover">
            {say("Lihat peta kebutuhan", "See the needs map")}
          </a>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="text-xs text-text-meta">{say("Jaringan", "Networks")}</span>
          {/* Mobile: five equal columns on one line; wider screens: equal chips. */}
          <ul className="grid w-full grid-cols-5 gap-1.5 md:flex md:w-auto md:gap-2">
            {ACTORS.map((a) => (
              <li key={a} className="min-w-0">
                <NetworkProfile id={a} lang={lang}
                  className="flex h-7 w-full items-center justify-center rounded-full border border-border-control bg-surface px-1 text-[10px] font-semibold text-text-ink hover:border-teal hover:bg-surface-hover md:h-8 md:min-w-20 md:px-3 md:text-xs md:tracking-wide" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ---------- Penerima manfaat ---------- */

function placeName(kode: string, data: Dashboard) {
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
          {data.beneficiaries_sample && <Badge className="bg-status-amber-bg text-status-amber-fg">{en ? "Illustrative" : "Ilustrasi"}</Badge>}
        </CardTitle>
        <CardDescription>
          {en
            ? `Reported by ${sourceCount} sources. Figures are shown per report and are not added up across networks.`
            : `Dilaporkan oleh ${sourceCount} sumber. Angka ditampilkan per laporan dan tidak dijumlahkan antarjaringan.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((group) => {
            const b = group[0];
            const nets = [...new Set(group.map((g) => g.network))].join(", ");
            return (
              <li key={b.source_url + b.group + b.kode_wilayah} className="flex flex-col rounded-lg border border-border-subtle p-2">
                {/* The whole report opens its source (rule 3); "Lihat sumber" says so. */}
                <SourceDrawer
                  lang={lang}
                  title={`${fmt(b.value, lang)} ${unitName(b.unit, lang)} · ${groupName(b.group, lang)}`}
                  sources={group.map((g) => ({ label: `${g.network} · ${new URL(g.source_url).hostname}`, url: g.source_url, quote: g.source_quote }))}
                  meta={data.beneficiaries_sample
                    ? en ? "Illustrative: not taken from the network's website." : "Ilustrasi: bukan data dari situs jaringan."
                    : [`${en ? "Reading confidence" : "Keyakinan pembacaan"}: ${group.map((g) => g.ai_confidence.toFixed(2)).join(", ")}`, b.period].filter(Boolean).join(" · ")}
                  className="group flex flex-1 flex-col gap-1 p-2"
                >
                  <span className="text-2xl font-semibold tabular-nums text-text-ink">
                    {fmt(b.value, lang)} <span className="text-sm font-normal text-text-muted">{unitName(b.unit, lang)}</span>
                  </span>
                  <span className="text-sm text-text-strong">{groupName(b.group, lang)}</span>
                  <span className="text-xs text-text-muted">
                    {[b.kode_wilayah && placeName(b.kode_wilayah, data), b.period, nets, group.length > 1 && (en ? `${group.length} sources, counted once` : `${group.length} sumber, dihitung sekali`)].filter(Boolean).join(" · ")}
                  </span>
                  <span className="mt-auto pt-2 text-xs font-medium text-teal group-hover:underline">{en ? "See source" : "Lihat sumber"}</span>
                </SourceDrawer>
                <p className="mx-2 mt-1 flex h-9 items-center border-t border-border-subtle text-xs">
                  {b.kode_wilayah ? (
                    <a href={`#kab-${b.kode_wilayah}`} className="inline-flex items-center gap-1 text-teal hover:underline">
                      <MapPinIcon className="size-3" aria-hidden /> {en ? "Show on map" : "Lihat di peta"}
                    </a>
                  ) : (
                    <span className="text-text-muted">{en ? "Location uncertain, not on the map" : "Lokasi tidak pasti, tidak ada di peta"}</span>
                  )}
                </p>
              </li>
            );
          })}
        </ul>
        {held > 0 && (
          <p className="text-xs text-text-meta">
            {en
              ? `${held} report(s) held for review (reading confidence below ${CONFIDENCE_THRESHOLD}).`
              : `${held} laporan ditahan untuk ditinjau (keyakinan pembacaan di bawah ${CONFIDENCE_THRESHOLD}).`}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/* ---------- Peta ---------- */

// Notes that solve themselves: once AI has put an action on the map, "no response yet" is no longer true.
const settled = (data: Dashboard): PendingId[] => (data.regions.some((r) => r.responses?.length) ? ["phase"] : []);

export function MapCard({ data, lang = "id" }: { data: Dashboard; lang?: Lang }) {
  const en = lang === "en";
  const feed = data.hazard_feed;
  const down = feed?.sources.filter((s) => !s.ok) ?? [];
  const now = new Date();
  const disasters = [
    ...data.regions.flatMap((r) => recentHazards(r, now).map((h) => ({ ...h, district: r.name as string | null }))),
    ...(feed?.unlocated ?? []).map((h) => ({ ...h, district: null })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <Card>
      <CardHeader>
        <CardTitle>{en ? "Work areas, disasters and response" : "Peta wilayah kerja, bencana, dan respons"}</CardTitle>
        <CardDescription>
          {en
            ? "Humanitarian action shown by the locations given on the networks' websites and BMKG's disaster maps. Orange outline: affected by a disaster, with no network recorded."
            : "Visualisasi aksi kemanusiaan berdasarkan lokasi yang tercantum di situs jaringan dan peta kebencanaan BMKG. Garis tepi oranye: terdampak bencana dan belum ada jaringan tercatat."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2 text-xs">
          {data.work_area_live ? (
            <Badge variant="outline" className="h-auto whitespace-normal">
              {en ? "Network areas: districts named on the networks' websites" : "Wilayah kerja: kab/kota yang disebut di situs jaringan"}
            </Badge>
          ) : (
            <Badge className="h-auto whitespace-normal bg-status-amber-bg text-status-amber-fg">
              {en ? "Network areas: illustrative" : "Wilayah kerja: ilustrasi"}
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
        <RegionMap regions={data.regions} now={now.toISOString()} lang={lang} expired={data.response_expired} unlocated={feed?.unlocated}
          reached={splitBeneficiaries(data.beneficiaries).shown.filter((b) => b.kode_wilayah && !b.duplicate_of).map((b) => ({ kode: b.kode_wilayah!, value: b.value, unit: unitName(b.unit, lang), group: groupName(b.group, lang), network: b.network, url: b.source_url }))} />
        <div className="grid gap-3 md:grid-cols-2">{!settled(data).includes("phase") && <PendingNote id="phase" lang={lang} />}<PendingNote id="bnpb" lang={lang} /></div>
        {disasters.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer text-text-label">
              {en ? `All disasters, last 30 days (${disasters.length})` : `Daftar kebencanaan 30 hari terakhir (${disasters.length})`}
            </summary>
            <ul className="mt-2 grid gap-x-6 gap-y-1.5 text-xs md:grid-cols-2">
              {disasters.map((h, i) => (
                <li key={i}>
                  <span className="font-medium text-text-strong">{hazardName(h.type, lang)}</span>, {formatWIB(h.date, lang)} · {h.district ?? (en ? "location uncertain" : "lokasi tidak pasti")}{h.place ? ` (${quakePlace(h.place, lang)})` : ""} ·{" "}
                  <a href={h.url} target="_blank" rel="noopener noreferrer" className="text-teal underline underline-offset-2">{h.source}</a>
                </li>
              ))}
            </ul>
          </details>
        )}
        <p className="text-xs text-text-muted">
          {en ? "Official disaster information: " : "Informasi kebencanaan resmi: "}
          <a href="https://www.bmkg.go.id/" target="_blank" rel="noopener noreferrer" className="text-teal underline underline-offset-2">BMKG</a>
          {en ? " and " : " dan "}
          <a href="https://gis.bnpb.go.id/" target="_blank" rel="noopener noreferrer" className="text-teal underline underline-offset-2">Geoportal BNPB</a>.
        </p>
      </CardContent>
    </Card>
  );
}

/* ---------- Pojok Belajar ---------- */

export function Learning({ items, past = [], embed = false, lang = "id" }: { lang?: Lang; items: Dashboard["learning"]; past?: Dashboard["past_events"]; embed?: boolean }) {
  const say = tr(lang);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{say("Pojok Belajar", "Learning Corner")}</CardTitle>
        <CardDescription>{say("Belajar lintas provinsi (1.2.3c). Pilih kategori, pengampu utama, atau tema, lalu buka materinya di situs pemiliknya.", "Learning across provinces (1.2.3c). Choose a category, lead organisation or theme, then open the material on its owner's website.")}</CardDescription>
      </CardHeader>
      <CardContent>
        <LearningLibrary lang={lang} items={[...items, ...past.map((e) => ({ title: e.title, category: "E", region: "Nasional", source: e.source, url: e.url, date: e.deadline, past_event: true }))]} />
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
            <span className="font-medium text-teal">{say("Gabungkan knowledge", "Merge knowledge")}</span>: {say("bandingkan 2 modul atau lebih untuk wilayah Anda. Perlu masuk dengan Google.", "compare two or more modules for your region. Needs a Google sign-in; the tool itself is in Indonesian.")}
          </span>
        </a>
        )}
      </CardContent>
    </Card>
  );
}

/* ---------- Footer: actors + source status ---------- */

// How fresh the data is and what the AI does, in plain words (rule 7). Dates come from the store, not from the text.
function HowUpdated({ data, lang }: { data: Dashboard; lang: Lang }) {
  const say = tr(lang);
  const ai = data.ai_status;
  const day = (iso: string) => new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
  return (
    <details className="rounded-lg bg-surface-subtle p-4 text-xs text-text-muted">
      <summary className="cursor-pointer">
        <span className="text-sm font-semibold text-text-strong">{say("Cara data diperbarui", "How data is updated")}</span>{" "}
        {say("Data diambil setiap hari sekitar 06.00 WIB.", "Data is fetched every day around 06:00 WIB.")}{" "}
        {ai?.last_read
          ? say(`AI terakhir membaca ${shortDate(ai.last_read, "id")}.`, `AI last read on ${shortDate(ai.last_read, "en")}.`)
          : say("AI belum membaca halaman jaringan.", "AI has not read network pages yet.")}
      </summary>
      <ul className="mt-3 max-w-4xl list-disc space-y-1 pl-5">
        <li>{say(
          "Situs jaringan, BMKG, dan GDACS diambil sekali sehari sekitar pukul 06.00 WIB. Waktu di bagian atas halaman adalah pengambilan data terlama.",
          "Network websites, BMKG and GDACS are fetched once a day around 06:00 WIB. The time at the top of the page is the oldest fetch.")}</li>
        <li>{say(
          "AI hanya membaca halaman jaringan yang baru atau berubah, bukan setiap hari. Hasilnya muncul sehari setelah dibaca.",
          "AI reads only new or changed network pages, not every day. Results appear a day after they are read.")}
          {ai && !ai.every_day && ai.next_day && <> {say(`Pembacaan AI berikutnya: ${day(ai.next_day)}.`, `Next AI reading: ${day(ai.next_day)}.`)}</>}
          {ai && !ai.every_day && !ai.next_day && <> {say("Belum ada tanggal pembacaan AI berikutnya.", "No next AI reading date is set.")}</>}
        </li>
        <li>{ai?.last_read
          ? say(`Terakhir dibaca AI: ${formatWIB(ai.last_read, "id")}, ${ai.pages_read} halaman${ai.waiting ? `, ${ai.waiting} menunggu hasil` : ""}.`,
                `Last read by AI: ${formatWIB(ai.last_read, "en")}, ${ai.pages_read} pages${ai.waiting ? `, ${ai.waiting} waiting for results` : ""}.`)
          : say("AI belum membaca halaman jaringan. Lokasi, tahap, tema, dan tingkat memakai kata kunci sampai ada hasil AI.", "AI has not read network pages yet. Location, phase, themes and level use keywords until AI results exist.")}</li>
        <li>{say(
          "Dari tiap halaman, AI mengambil: kabupaten, tahap (respons, rehabilitasi, rekonstruksi), tema, tingkat, tenggat, dan angka penerima manfaat yang kutipannya ada di halaman. Untuk halaman sensitif hanya klasifikasi kasus, kabupaten, jumlah desa, dan ringkasan tanpa nama. Keluaran AI diberi label AI.",
          "From each page, AI takes: kabupaten, phase (response, rehabilitation, reconstruction), themes, level, deadline, and beneficiary figures whose quote is on the page. For sensitive pages only the case class, kabupaten, village count and a summary without names. AI output is labelled as AI.")}</li>
      </ul>
    </details>
  );
}

export function Footer({ data, lang = "id", wide = false }: { data: Dashboard; lang?: Lang; wide?: boolean }) {
  const en = lang === "en";
  const down = data.source_status.filter((s) => !s.ok);
  return (
    <footer className={`border-t border-border-default bg-surface px-4 py-8 ${wide ? "md:px-6" : "md:px-8"}`}>
      {/* Same left edge as the content above: the main page is centred, the donor page runs full width. */}
      <div className={`flex flex-col gap-4 ${wide ? "" : "mx-auto max-w-7xl"}`}>
      {/* Equal strip: same size and weight for every actor (rule 1). */}
      <ul className="grid grid-cols-5 gap-2" aria-label={en ? "Core actors" : "Aktor inti"}>
        {ACTORS.map((a) => (
          <li key={a}>
            <NetworkProfile id={a} lang={lang}
              className="flex h-12 w-full items-center justify-center rounded-lg border border-border-subtle text-[10px] font-semibold text-text-label hover:border-teal md:text-xs md:tracking-wide" />
          </li>
        ))}
      </ul>
      <p className="-mt-2 text-xs text-text-meta">{en ? "Official logos will follow once the networks give permission." : "Logo resmi menyusul setelah ada izin dari tiap jaringan."}</p>
      {down.map((s) => (
        <p key={s.name} className="flex items-center gap-2 text-xs text-status-amber-fg">
          <TriangleAlertIcon className="size-3.5" aria-hidden />
          {en ? `${s.name}: source unreachable for ${s.down_days} days` : `${s.name}: Sumber tidak terjangkau sejak ${s.down_days} hari`}
        </p>
      ))}
      <HowUpdated data={data} lang={lang} />
      <p className="text-xs text-text-meta">
        {en
          ? "Earthquake data: BMKG. Disaster alerts: GDACS. Partner content links to the original page."
          : "Data gempa: BMKG. Peringatan bencana: GDACS. Konten mitra ditautkan ke halaman aslinya."}
        {en && <>{" "}Titles and summaries stay in the language of their source. <Link href="?lens=donor" className="text-teal underline underline-offset-2">Screening summary for donors</Link></>}
      </p>
      </div>
    </footer>
  );
}

/* ---------- Views ---------- */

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
  summary: a.summary, isSample: a.is_sample,
  // Sample cards with no kabupaten are national; a live post simply doesn't say.
  place: a.kode_wilayah ? kabName(a.kode_wilayah) : a.is_sample ? "Nasional" : null,
  image: a.image, photoSource: a.photo_source, sensitive: !!a.sensitive, caseKind: a.case_kind,
});
const todayOf = (data: Dashboard) => data.today ?? data.updated_at.slice(0, 10);
const updated = (data: Dashboard, lang: Lang) => (data.activities_fetched_at ? formatWIB(data.activities_fetched_at, lang) : undefined);

// Calm backgrounds from one blue family, with cards laid flat on them. Never tied to a network or a level (rule 1).
const FLAT = "*:data-[slot=card]:overflow-visible *:data-[slot=card]:bg-transparent *:data-[slot=card]:py-0 *:data-[slot=card]:ring-0 *:data-[slot=card]:[--card-spacing:--spacing(5)] [&>[data-slot=card]>*]:px-0";
const BAND = { white: "bg-surface", mist: "bg-band-mist", ice: "bg-band-ice", navy: "bg-teal" };
function Band({ tone, id, children }: { tone: keyof typeof BAND; id?: string; children: React.ReactNode }) {
  return (
    <div id={id} className={`px-4 py-10 md:px-8 md:py-16 ${BAND[tone]}`}>
      <div className={`mx-auto max-w-7xl *:min-w-0 [&_[data-slot=card-title]]:text-2xl [&_[data-slot=card-title]]:font-semibold [&_[data-slot=card-title]]:tracking-tight ${tone === "navy" ? "" : FLAT}`}>{children}</div>
    </div>
  );
}

export function MainView({ data, lang, embed = false }: { data: Dashboard; lang: Lang; embed?: boolean }) {
  const acts = roundRobin(data.activity_items);
  const own = (n: string) => {
    const recent = (data.recent_items ?? []).filter((a) => a.network === n);
    return (recent.length ? recent : data.activity_items.filter((a) => a.network === n)).map(card);
  };
  return (
    <>
      <HeroBanner slides={bannerSlides(data, lang)} lang={lang} />
      <Band tone="mist">
        <div className="flex flex-col gap-8">
          <Intro lang={lang} />
          <Finder
            lang={lang}
            opportunities={data.ticker.filter((t) => t.type === "opportunity" || t.type === "campaign").map((t) => ({ ...t, provinces: t.provinces ?? [] }))}
            activities={acts.map((a) => ({ title: a.title, summary: a.summary, network: a.network, url: a.url, kode: a.kode_wilayah, sensitive: !!a.sensitive }))}
            learning={data.learning}
          />
        </div>
      </Band>
      <Band tone="white"><NetworkShowcase lang={lang} mixed={acts.map(card)} byNetwork={Object.fromEntries(ACTORS.map((n) => [n, own(n)]))} updated={updated(data, lang)} /></Band>
      <Band tone="navy" id="peta"><MapCard data={data} lang={lang} /></Band>
      <Band tone="white"><Beneficiaries data={data} lang={lang} /></Band>
      {data.insights && <Band tone="mist"><WorkAnalysis insights={data.insights} today={todayOf(data)} lang={lang} /></Band>}
      {data.insights && <Band tone="white"><MemberAnalysis insights={data.insights} oms={data.oms_directory} lang={lang} /></Band>}
      <Band tone="ice"><Learning lang={lang} items={data.learning} past={data.past_events} embed={embed} /></Band>
      <Band tone="white"><InnovationSynergy data={data} lang={lang} extra={{ regional: <RegionalPanel data={data} lang={lang} />, nasional: <NationalPanel data={data} lang={lang} /> }} /></Band>
      <Band tone="mist" id="sinergi"><SynergyRoom lang={lang} items={data.ticker} past={data.past_events ?? []} today={todayOf(data)} /></Band>
      <Band tone="white"><PendingList lang={lang} done={settled(data)} /></Band>
    </>
  );
}

/* ---------- Extra panels for the level filter in "Potensi Inovasi dan Sinergi" ---------- */

function RegionalPanel({ data, lang }: { data: Dashboard; lang: Lang }) {
  const say = tr(lang);
  const now = new Date();
  return (
    <section aria-label={say("Lanskap wilayah", "Landscapes")} className="flex flex-col gap-3">
      <div>
        <h3 className="text-sm font-semibold text-text-ink">{say("Lanskap wilayah", "Landscapes")}</h3>
        <p className="text-sm text-text-muted">{say("Jaringan yang tercatat dan bencana 30 hari terakhir. Pembagian provinsinya sementara, menunggu konfirmasi KSO.", "Networks recorded and disasters in the last 30 days. The grouping of provinces is provisional, pending KSO.")}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {LANDSCAPES.map((l) => {
              const regions = data.regions.filter((r) => l.provinces.includes(r.kode_wilayah.slice(0, 2)));
              const hz = regions.flatMap((r) => recentHazards(r, now).map((h) => ({ label: `${r.name}: ${hazardName(h.type, lang)} (${h.source})`, url: h.url })));
              const nets = ACTORS.filter((a) => regions.some((r) => r.networks.includes(a)));
              return (
                <section key={l.id} aria-label={l.label} className="flex flex-col gap-2 rounded-lg border border-border-subtle p-3">
                  <h3 className="text-sm font-semibold text-text-ink">{l.label}</h3>
                  <p className="text-xs text-text-muted">{l.provinces.map((p) => PROVINCES[p]).join(", ")}</p>
                  <p className="text-xs text-text-label">
                    {say("Jaringan", "Networks")}: {nets.length ? nets.join(", ") : say("belum ada yang tercatat", "none recorded yet")}
                    {nets.length > 0 && !data.work_area_live && <span className="text-status-amber-fg"> · {say("Ilustrasi", "Illustrative")}</span>}
                  </p>
                  {hz.length ? (
                    <SourceDrawer lang={lang} title={`${say("Bencana di", "Disasters in")} ${l.label}`} sources={hz} className="mt-auto w-fit px-1 text-xs text-status-amber-fg underline underline-offset-2">{hz.length} {say("bencana dalam 30 hari", "disasters in 30 days")}</SourceDrawer>
                  ) : <p className="mt-auto text-xs text-text-muted">{say("Tidak ada bencana tercatat dalam 30 hari", "No disaster recorded in 30 days")}</p>}
                </section>
              );
            })}
      </div>
    </section>
  );
}

function NationalPanel({ data, lang }: { data: Dashboard; lang: Lang }) {
  const say = tr(lang);
  const byProv = Object.entries(Object.groupBy(responseGaps(data, new Date()), ({ r }) => r.kode_wilayah.slice(0, 2))).sort(([a], [b]) => a.localeCompare(b));
  return (
    <>
      <section aria-label={say("Bencana nasional", "National disasters")} className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-text-ink">{say("Bencana nasional", "National disasters")}</h3>
        {nationalDisasters.items.length ? (
          <ul className="flex flex-col gap-2">
            {(nationalDisasters.items as { name: string; date: string; url: string }[]).map((d) => (
              <li key={d.url}><a href={d.url} target="_blank" rel="noopener noreferrer" className="font-medium text-teal underline underline-offset-2">{d.name}</a> · {say("ditetapkan", "declared")} {shortDate(d.date, lang)}</li>
            ))}
          </ul>
        ) : <p className="text-text-muted">{say("Belum ada penetapan yang dicatat di KERSADAYA.", "No declaration recorded in KERSADAYA yet.")}</p>}
        <p className="text-xs text-text-muted">
          {say("Syarat status nasional diubah Mahkamah Konstitusi pada 28 Agustus 2026 (tiga dari lima indikator, korban jiwa utama). BNPB sedang menyesuaikan pedomannya. ", "The Constitutional Court changed the rules for national status on 28 August 2026 (three of five indicators, with casualties first). BNPB is adjusting its guidelines. ")}
          <a href="https://infopublik.id/kategori/bencana/986496/bnpb-hormati-putusan-mk-soal-penetapan-status-bencana" target="_blank" rel="noopener noreferrer" className="text-teal underline underline-offset-2">{say("Sumber: Infopublik", "Source: Infopublik")}</a>
        </p>
      </section>
      <section aria-label={say("Celah per provinsi", "Gaps by province")} className="flex flex-col gap-3">
        <div>
          <h3 className="text-sm font-semibold text-text-ink">{say("Celah per provinsi", "Gaps by province")}</h3>
          <p className="text-sm text-text-muted">{say("Kabupaten/kota terdampak bencana dalam 30 hari yang belum tercatat punya jaringan.", "Districts affected by a disaster in the last 30 days with no network recorded.")}</p>
        </div>
        {!data.work_area_live && <Badge className="h-auto whitespace-normal bg-status-amber-bg text-status-amber-fg">{say("Wilayah kerja: ilustrasi", "Network areas: illustrative")}</Badge>}
        {byProv.length ? (
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {byProv.map(([prov, list]) => (
              <li key={prov}>
                <SourceDrawer lang={lang} title={`${say("Celah di", "Gaps in")} ${PROVINCES[prov]}`} sources={list!.flatMap(({ r, hz }) => hz.map((h) => ({ label: `${r.name}: ${hazardName(h.type, lang)} (${h.source})`, url: h.url })))} className="flex h-full w-full flex-col gap-0.5 border border-border-subtle p-3">
                  <span className="text-sm font-medium text-text-ink">{PROVINCES[prov]}</span>
                  <span className="text-xs text-text-muted">{list!.map(({ r }) => r.name).join(", ")}</span>
                </SourceDrawer>
              </li>
            ))}
          </ul>
        ) : <p className="text-text-muted">{say("Tidak ada celah yang tercatat dalam 30 hari terakhir.", "No gap recorded in the last 30 days.")}</p>}
      </section>
    </>
  );
}

/* ---------- For donors (English, screening only: rule 10) ---------- */

export function DonorView({ data }: { data: Dashboard }) {
  const lang: Lang = "en";
  const none = data.oms_directory ? provincesWithout(data.oms_directory, Object.values(PROVINCES)) : null;
  const now = new Date();
  const gaps = responseGaps(data, now).map(({ r }) => r);
  const provinces = new Set(data.regions.filter((r) => r.networks.length).map((r) => r.kode_wilayah.slice(0, 2)));
  const byCat = Object.keys(LIBRARY_CATEGORIES).map((c) => ({ c, n: data.learning.filter((l) => l.category === c).length }));
  return (
    <div className="grid grid-cols-1 gap-4 p-4 md:p-6 xl:grid-cols-3 [&>*]:min-w-0">
      <div className="xl:col-span-3"><Intro lang="en" donor /></div>
      <Card className="xl:col-span-3">
        <CardHeader>
          <CardTitle>Needs and collective capacity</CardTitle>
          <CardDescription>A screening view for donors and international partners. It shows gaps and what the networks can do together.</CardDescription>
          {!data.work_area_live && <Badge className="h-auto whitespace-normal bg-status-amber-bg text-status-amber-fg">Network areas: illustrative</Badge>}
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <SourceDrawer lang="en" title="Affected districts with no network recorded" className="border border-border-subtle p-3"
            sources={gaps.flatMap((r) => recentHazards(r, now).map((h) => ({ label: `${r.name}: ${hazardName(h.type, lang)} (${h.source})`, url: h.url })))}>
            <span className="block text-2xl font-semibold">{gaps.length}</span>
            <span className="text-sm text-text-muted">affected districts with no network recorded (last 30 days)</span>
          </SourceDrawer>
          <div className="border border-border-subtle p-3 text-sm">
            {/* Listed, not counted: regions carry no source_url in the contract yet. */}
            <span className="mb-1 block text-text-muted">Provinces with recorded network activity</span>
            <span>{[...provinces].map((p) => PROVINCES[p]).join(", ")}</span>
          </div>
          {data.oms_directory && (
            <div className="border border-border-subtle p-3 text-sm md:col-span-3">
              <span className="mb-1 block text-text-muted">Civil society organisations in LOKADAYA&apos;s directory</span>
              <OmsStat oms={data.oms_directory} lang="en" />
              {none && <p className="mt-1 px-1 text-xs text-text-muted">Provinces with none listed: {none.join(", ") || "none"}.</p>}
            </div>
          )}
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
