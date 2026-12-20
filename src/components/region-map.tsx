"use client";

import { useEffect, useRef, useState } from "react";

import { hazardName, quakePlace, type Lang } from "@/lib/lang";
import peta from "@/data/peta.json";
import { PHASES, caseLabel, needsResponse, type Phase } from "@/lib/classify";
import { ACTORS, fmt, formatWIB, PROVINCES, recentHazards, shortDate, type Region } from "@/lib/data";

type Dot = { type: string; date: string; source: string; url: string; place?: string; lat?: number; lng?: number; kode?: string };
type TipBody = { kind: "region"; kode: string } | { kind: "hazard"; dot: Dot };
type Tip = { x: number; y: number; below: boolean } & TipBody;

const T = {
  id: {
    work: "Wilayah kerja jaringan",
    hazard: "Bencana 30 hari",
    active: "Ada kegiatan jaringan",
    none: "Tidak ada kegiatan",
    nodata: "Belum ada data",
    response: "Respons jaringan",
    phase: "Tahap",
    allPhases: "Semua tahap",
    defs: "Wilayah kerja: kabupaten yang ada kegiatan jaringan atau aksi respons, rehabilitasi, dan rekonstruksi. Respons jaringan: aksi yang masuk kategori respons dari semua jaringan, menurut tahapnya. Kabupaten dan tahap dibaca AI dari halaman jaringan; tiap titik ditautkan ke halaman aslinya.",
    responded: "Ada respons jaringan",
    swipe: "Geser peta ke samping untuk melihat seluruh wilayah.",
    expiredNote: "{n} aksi respons sudah terbaca dari situs jaringan, tetapi lewat batas waktu tahap ini, jadi tidak ditampilkan.",
    noResponse: "Visualisasi aksi kemanusiaan berdasar pada respons terhadap lokasi yang ada di situs jaringan dan peta BMKG. Untuk tahap ini belum ada respons yang tercantum di situs jaringan.",
    reached: "Penerima manfaat dilaporkan",
    cases: "Laporan kasus (klasifikasi saja)",
    casesLegend: "Ada laporan kasus",
    casesTitle: "Laporan kasus di wilayah ini",
    casesNote: "Hanya klasifikasi, dibuat AI. Nama dan detail kasus tidak ditampilkan; buka sumber asli untuk selengkapnya.",
    noCases: "Belum ada laporan kasus yang terbaca dari situs jaringan.",
    reports: "laporan",
    villages: "desa",
    small: "Gempa di bawah M5 tampil, tetapi tidak dihitung perlu respons.",
    gap: "Terdampak bencana, belum ada jaringan tercatat",
    pick: "Pilih kabupaten/kota di peta atau di daftar bawah.",
    networks: "Jaringan",
    all: "Semua jaringan",
    noNetworks: "Belum ada jaringan tercatat",
    gapNet: "Terdampak bencana, {n} belum tercatat",
    noNetworksFor: "{n} belum tercatat di sini",
    close: "Tutup",
    emptyRegion: "Belum ada data untuk wilayah ini. Ini bukan berarti tidak ada kegiatan.",
    noted: "Wilayah dengan catatan",
    attribution:
      "Sumber bencana: BMKG (gempa, 15 terbaru M5+ dan 15 terbaru dirasakan) dan GDACS. Titik = lokasi kejadian. Batas wilayah: Kepmendagri 2025 (cahyadsn/wilayah_boundaries).",
    map: "Peta Indonesia per kabupaten/kota",
    hazards30: "bencana dalam 30 hari",
    noHazard: "Tidak ada bencana tercatat dalam 30 hari",
    clickMore: "Klik untuk detail",
    uncertain: "Lokasi tidak pasti",
    source: "Sumber",
  },
  en: {
    work: "Network work areas",
    hazard: "Disasters, last 30 days",
    active: "Network activity",
    none: "No activity",
    nodata: "No data yet",
    response: "Network response",
    phase: "Phase",
    allPhases: "All phases",
    defs: "Work areas: districts with network activity or response, rehabilitation and reconstruction action. Network response: actions in the response categories from all networks, by phase. District and phase are read by AI from network pages; every marker links to the original page.",
    responded: "Network response recorded",
    swipe: "Swipe the map sideways to see the whole country.",
    expiredNote: "{n} response actions were read from network websites, but fall outside the time window for this phase, so they are not shown.",
    noResponse: "Humanitarian action is mapped from locations on the networks' websites and BMKG's maps. No response for this phase is listed on those websites yet.",
    reached: "People reached, as reported",
    cases: "Case reports (class only)",
    casesLegend: "Case report",
    casesTitle: "Case reports in this district",
    casesNote: "Class only, made by AI. Names and case details are not shown; open the original source for more.",
    noCases: "No case report has been read from the networks' websites yet.",
    reports: "reports",
    villages: "villages",
    small: "Quakes below M5 are shown but not counted as needing a response.",
    gap: "Affected by disaster, no network recorded",
    pick: "Select a district on the map or in the list below.",
    networks: "Networks",
    all: "All networks",
    noNetworks: "No network recorded",
    gapNet: "Affected by disaster, {n} not recorded",
    noNetworksFor: "{n} not recorded here",
    close: "Close",
    emptyRegion: "No data for this area yet. This does not mean there is no activity.",
    noted: "Districts with records",
    attribution:
      "Disaster sources: BMKG (earthquakes: latest 15 M5+ and latest 15 felt) and GDACS. Dots = event location. Boundaries: Kepmendagri 2025 (cahyadsn/wilayah_boundaries).",
    map: "Map of Indonesia by district",
    hazards30: "disasters in 30 days",
    noHazard: "No disaster recorded in 30 days",
    clickMore: "Click for details",
    uncertain: "Location uncertain",
    source: "Source",
  },
};

// Natural map colours: green land, blue sea. Only markers carry meaning.
const LAND = "#c5e0a3";
const CASE_COLOUR = "#7a5aa6"; // a diamond in purple: not the amber of disasters, not red or green (rule 1)
const NAMES = new Map(peta.items.map((i) => [i.kode, i.nama]));
const xy = (lng: number, lat: number) => [(lng - peta.lng0) * peta.k, (peta.lat0 - lat) * peta.k];

export function RegionMap({
  regions: allRegions,
  now,
  lang = "id",
  unlocated = [],
  expired = {},
  reached = [],
}: {
  regions: Region[];
  now: string;
  lang?: Lang;
  unlocated?: Dot[];
  expired?: Record<string, number>;
  reached?: { kode: string; value: number; unit: string; group: string; network: string; url: string }[];
}) {
  const t = T[lang];
  const today = new Date(now);
  const [showWork, setShowWork] = useState(true);
  const [showHazard, setShowHazard] = useState(true);
  const [showResponse, setShowResponse] = useState(true);
  const [showCases, setShowCases] = useState(true);
  const [phase, setPhase] = useState<Phase | "all">("respons");
  // One network's work area against current disasters: its own picture, not a comparison (rule 1).
  const [net, setNet] = useState("");
  const regions = net ? allRegions.map((r) => ({ ...r, networks: r.networks.filter((n) => n === net), responses: r.responses?.filter((x) => x.network === net),
        cases: r.cases?.map((g) => ({ ...g, reports: g.reports.filter((x) => x.network === net) })).filter((g) => g.reports.length) })) : allRegions;

  // With one network chosen, "no network" means that network: the words must say so.
  const gapText = net ? t.gapNet.replace("{n}", net) : t.gap;
  const noNetText = net ? t.noNetworksFor.replace("{n}", net) : t.noNetworks;
  const byKode = new Map(regions.map((r) => [r.kode_wilayah, r]));
  const state = (kode: string) => {
    const r = byKode.get(kode);
    const hz = r ? recentHazards(r, today) : [];
    const hasNet = !!r && r.networks.length > 0;
    const responses = (r?.responses ?? []).filter((x) => phase === "all" || x.phase === phase);
    const cases = showCases ? (r?.cases ?? []) : [];
    return { r, hz, hasNet, responses, cases, hasData: !!r?.has_data, gap: hz.some((h) => needsResponse(h.type)) && !hasNet };
  };
  const noted = regions
    .filter((r) => r.networks.length > 0 || recentHazards(r, today).length > 0 || r.has_data)
    .sort((a, b) => Number(state(b.kode_wilayah).gap) - Number(state(a.kode_wilayah).gap) || a.kode_wilayah.localeCompare(b.kode_wilayah));
  const [sel, setSel] = useState<string | null>(noted.find((r) => state(r.kode_wilayah).gap)?.kode_wilayah ?? null);

  // "Lihat di peta" links elsewhere on the page point to #kab-<kode>.
  useEffect(() => {
    const onHash = () => {
      const kode = /^#kab-(\d{2}\.\d{2})$/.exec(location.hash)?.[1];
      if (!kode || !NAMES.has(kode)) return;
      setSel(kode);
      document.getElementById("peta")?.scrollIntoView();
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const label = (kode: string) => {
    const s = state(kode);
    const parts = [NAMES.get(kode) ?? kode, !s.hasData && !s.hasNet ? t.nodata : s.hasNet ? t.active : s.cases.length ? t.casesLegend : t.none];
    if (s.gap) parts.push(gapText);
    else if (s.hz.length) parts.push(t.hazard);
    return parts.join(", ");
  };

  const dots: Dot[] = [...regions.flatMap((r) => recentHazards(r, today).map((h) => ({ ...h, kode: r.kode_wilayah }))), ...unlocated].filter(
    (h) => h.lat !== undefined && h.lng !== undefined,
  );
  const selState = sel ? state(sel) : null;

  // Overview card for markers and disaster dots. It opens on hover and stays open while the pointer is on it
  // (WCAG 1.4.13 hoverable), closes with Escape (dismissible), and repeats what the detail panel gives.
  // A click or tap pins it until Escape, the close button, or a click elsewhere on the map.
  const hideTimerRef = useRef(0);
  const [tip, setTip] = useState<Tip | null>(null);
  const [pinned, setPinned] = useState(false);
  const NEAR = 14; // px: the closest marker or dot within this reach is the one meant, so crowded dots never show a neighbour's data
  const targetAt = (e: { clientX: number; clientY: number }, svg: SVGSVGElement) => {
    let best: SVGGElement | null = null;
    let reach = NEAR;
    svg.querySelectorAll<SVGGElement>("[data-kode],[data-dot]").forEach((g) => {
      const c = g.querySelectorAll("circle")[1]?.getBoundingClientRect();
      const d = c ? Math.hypot(e.clientX - (c.left + c.width / 2), e.clientY - (c.top + c.height / 2)) : Infinity;
      if (d < reach) {
        best = g;
        reach = d;
      }
    });
    return best as SVGGElement | null;
  };
  const show = (g: SVGGElement, svg: SVGSVGElement) => {
    const body: TipBody = g.dataset.kode ? { kind: "region", kode: g.dataset.kode } : { kind: "hazard", dot: dots[Number(g.dataset.dot)] };
    clearTimeout(hideTimerRef.current);
    const box = svg.parentElement!.getBoundingClientRect();
    const dot = g.getBoundingClientRect();
    // Keep the 256px card inside the map horizontally.
    const x = Math.min(Math.max(dot.left + dot.width / 2 - box.left, 136), box.width - 136);
    // Near the top edge, open below the dot so it doesn't cover the card header.
    const below = dot.top - box.top < 160;
    setTip({ ...body, x, below, y: below ? dot.bottom - box.top : dot.top - box.top });
  };
  const hide = () => {
    clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => setTip(null), 700) as unknown as number; // time to travel to the card
  };
  const keep = () => clearTimeout(hideTimerRef.current);
  const close = () => (clearTimeout(hideTimerRef.current), setPinned(false), setTip(null));
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (pinned || e.pointerType === "touch") return; // a tap pins; touch has no hover to follow
    const g = targetAt(e, e.currentTarget);
    if (g) show(g, e.currentTarget);
    else if (tip) hide();
  };
  const onLeave = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!pinned && e.pointerType !== "touch") hide();
  };
  const onTap = (e: React.MouseEvent<SVGSVGElement>) => {
    const g = targetAt(e, e.currentTarget);
    if (!g) return close();
    show(g, e.currentTarget);
    setPinned(true);
    const kode = g.dataset.kode ?? dots[Number(g.dataset.dot)]?.kode;
    if (kode) setSel(kode);
  };
  useEffect(() => {
    if (!tip) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [tip]);
  useEffect(() => () => clearTimeout(hideTimerRef.current), []);

  const regionTip = (kode: string) => {
    const s = state(kode);
    return (
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-text-ink">{NAMES.get(kode) ?? kode}</p>
        <p className="text-text-meta">{PROVINCES[kode.slice(0, 2)]}</p>
        <p className="text-text-label">
          {s.hasNet ? `${t.networks}: ${s.r!.networks.join(", ")}` : s.hasData ? noNetText : t.nodata}
        </p>
        {s.hz.length ? (
          <p className="text-status-amber-fg">
            {s.hz.length} {t.hazards30} · {hazardName(s.hz[0].type, lang)}, {formatWIB(s.hz[0].date, lang)}
          </p>
        ) : (
          <p className="text-text-meta">{t.noHazard}</p>
        )}
        {s.cases.length > 0 && <p className="text-text-label">{t.casesLegend}: {s.cases.reduce((n, g) => n + g.reports.length, 0)}</p>}
        {s.gap && <p className="font-medium text-status-amber-fg">{gapText}</p>}
        {!pinned && <p className="text-text-meta">{t.clickMore}</p>}
      </div>
    );
  };
  const hazardTip = (dot: Dot) => {
    return (
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-status-amber-fg">{hazardName(dot.type, lang)}</p>
        <p className="text-text-label">{formatWIB(dot.date, lang)}</p>
        {dot.place && <p className="text-text-muted">{quakePlace(dot.place, lang)}</p>}
        <p className="text-text-label">
          {dot.kode ? `${NAMES.get(dot.kode) ?? dot.kode}, ${PROVINCES[dot.kode.slice(0, 2)]}` : t.uncertain}
        </p>
        <p className="text-text-meta">
          {t.source}:{" "}
          <a href={dot.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            {dot.source}
          </a>
        </p>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={showWork} onChange={(e) => setShowWork(e.target.checked)} className="accent-teal" />
          {t.work}
        </label>
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={showHazard} onChange={(e) => setShowHazard(e.target.checked)} className="accent-teal" />
          {t.hazard}
        </label>
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={showResponse} onChange={(e) => setShowResponse(e.target.checked)} className="accent-teal" />
          {t.response}
        </label>
        {showResponse && (
          <label className="inline-flex items-center gap-2">
            {t.phase}
            <select value={phase} onChange={(e) => setPhase(e.target.value as Phase | "all")} className="h-8 rounded-lg border border-border-control bg-surface px-2 text-sm">
              <option value="all">{t.allPhases}</option>
              {PHASES.map((p) => (
                <option key={p.id} value={p.id}>{lang === "id" ? `${p.label} (${p.days === 30 ? "30 hari" : "1 tahun"})` : `${{ respons: "Response (30 days)", rehab: "Recovery (1 year)", rekon: "Reconstruction (1 year)" }[p.id]}`}</option>
              ))}
            </select>
          </label>
        )}
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={showCases} onChange={(e) => setShowCases(e.target.checked)} className="accent-teal" />
          {t.cases}
        </label>
        <label className="inline-flex items-center gap-2">
          {t.networks}
          <select value={net} onChange={(e) => setNet(e.target.value)} className="h-8 rounded-lg border border-border-control bg-surface px-2 text-sm">
            <option value="">{t.all}</option>
            {ACTORS.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </label>
      </div>

      <p className="text-xs text-text-muted">{t.defs}</p>
      {showResponse && !regions.some((r) => r.responses?.some((x) => phase === "all" || x.phase === phase)) && (
        <p className="text-xs text-text-muted">
          {t.noResponse}
          {(() => {
            const n = phase === "all" ? Object.values(expired).reduce((a, b) => a + b, 0) : (expired[phase] ?? 0);
            return n > 0 ? ` ${t.expiredNote.replace("{n}", String(n))}` : "";
          })()}
        </p>
      )}

      {showCases && !regions.some((r) => r.cases?.length) && <p className="text-xs text-text-muted">{t.noCases}</p>}

      <p className="text-xs text-text-muted sm:hidden">{t.swipe}</p>
      <div className="relative overflow-x-auto sm:overflow-visible">
      <svg onPointerMove={onMove} onPointerLeave={onLeave} onClick={onTap} viewBox={peta.viewBox} className="h-auto w-full min-w-[640px] rounded-lg bg-[#9fd6f2] sm:min-w-0" role="group" aria-label={t.map}>
        {peta.items.map(({ kode, d }) => {
          const s = state(kode);
          const fill = showWork && s.hasNet ? "var(--teal)" : LAND;
          const gap = showHazard && s.gap;
          const recorded = !!s.r;
          return (
            <path
              key={kode}
              d={d}
              fill={fill}
              stroke={gap ? "var(--color-status-amber-dot)" : sel === kode ? "var(--color-focus-border)" : "#ffffff"}
              strokeWidth={gap || sel === kode ? 1.2 : 0.15}
              vectorEffect="non-scaling-stroke"
              className="cursor-pointer outline-none hover:opacity-80 focus-visible:opacity-70"
              onClick={() => setSel(kode)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setSel(kode))}
              tabIndex={recorded ? 0 : -1}
              role={recorded ? "button" : undefined}
              aria-label={recorded ? label(kode) : undefined}
              aria-pressed={recorded ? sel === kode : undefined}
            >
              <title>{label(kode)}</title>
            </path>
          );
        })}
        {/* Gap outlines drawn again on top so neighbours don't hide them. */}
        {showHazard &&
          peta.items
            .filter((i) => state(i.kode).gap)
            .map((i) => (
              <path key={`gap-${i.kode}`} d={i.d} fill="none" stroke="var(--color-status-amber-dot)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" pointerEvents="none" />
            ))}
        {/* Markers so small cities with records stay visible and easy to tap. */}
        {peta.items
          .filter((i) => byKode.has(i.kode))
          .map((i) => {
            const s = state(i.kode);
            const net = showWork && s.hasNet;
            const responded = showResponse && s.responses.length > 0;
            const hasCases = s.cases.length > 0;
            if (!net && !responded && !hasCases) return null;
            return (
              <g
                key={`m-${i.kode}`}
                pointerEvents="none"
                data-kode={i.kode}
                aria-hidden
              >
              <circle cx={i.c[0]} cy={i.c[1]} r={5} fill="transparent" />
              <circle
                cx={i.c[0]}
                cy={i.c[1]}
                r={sel === i.kode ? 3.2 : 2.6}
                fill="var(--teal)"
                stroke={sel === i.kode ? "var(--color-focus-border)" : "#ffffff"}
                strokeWidth={0.6}
              />
              {/* A ring, not only a colour, marks a response. */}
              {responded && <circle cx={i.c[0]} cy={i.c[1]} r={4.4} fill="none" stroke="var(--color-status-blue-dot)" strokeWidth={1.1} />}
              {/* A diamond, not only a colour, marks case reports. */}
              {hasCases && <rect x={i.c[0] + 2} y={i.c[1] - 6.4} width={4.4} height={4.4} transform={`rotate(45 ${i.c[0] + 4.2} ${i.c[1] - 4.2})`} fill={CASE_COLOUR} stroke="#ffffff" strokeWidth={0.6} />}
              </g>
            );
          })}
        {showHazard &&
          dots.map((h, i) => {
            const [cx, cy] = xy(h.lng!, h.lat!);
            return (
              <g key={i} data-dot={i} pointerEvents="none" aria-hidden>
                <circle cx={cx} cy={cy} r={4} fill="transparent" />
                <circle cx={cx} cy={cy} r={tip?.kind === "hazard" && tip.dot === h ? 2.6 : 1.8} fill="var(--color-status-amber-dot)" stroke="#fff" strokeWidth={0.4} />
              </g>
            );
          })}
      </svg>
      {tip && (
        // The padding, not a margin, bridges the dot and the card, so the pointer never crosses a dead gap.
        <div
          role="tooltip"
          onPointerEnter={keep}
          onPointerLeave={() => !pinned && hide()}
          style={{ left: tip.x, top: tip.y }}
          className={`absolute z-10 w-64 max-w-[calc(100vw-2rem)] -translate-x-1/2 ${tip.below ? "pt-2" : "-translate-y-full pb-2"}`}
        >
          <div className="relative rounded-lg border border-border-subtle bg-popover p-3 text-xs text-popover-foreground shadow-md">
            {pinned && (
              <button type="button" onClick={close} aria-label={t.close} className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-md text-base leading-none text-text-muted hover:bg-surface-hover">×</button>
            )}
            {tip.kind === "region" ? regionTip(tip.kode) : hazardTip(tip.dot)}
          </div>
        </div>
      )}
      </div>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
        <li className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full bg-teal" />{t.active}</li>
        <li className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full ring-2 ring-status-blue-dot" />{t.responded}</li>
        <li className="inline-flex items-center gap-1.5"><span className="size-2.5 rotate-45" style={{ background: CASE_COLOUR }} />{t.casesLegend}</li>
        <li className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-status-amber-dot" />{t.hazard}</li>
        <li className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm ring-2 ring-status-amber-dot" />{gapText}</li>
      </ul>

      <div className="rounded-lg border border-border-subtle bg-surface-subtle p-3 text-sm" aria-live="polite">
        {!sel || !selState ? (
          <p className="text-text-muted">{t.pick}</p>
        ) : (
          <>
            <p className="font-medium">
              {NAMES.get(sel) ?? sel} <span className="font-normal text-text-meta">· {sel} · {PROVINCES[sel.slice(0, 2)]}</span>
            </p>
            {!selState.r ? (
              <p className="text-text-muted">{t.emptyRegion}</p>
            ) : (
              <>
                {!selState.r.has_data && !selState.hasNet ? (
                  <p className="text-text-muted">{t.nodata}</p>
                ) : (
                  <p className="text-text-label">
                    {t.networks}: {selState.hasNet ? selState.r.networks.join(", ") : noNetText}
                  </p>
                )}
                {selState.responses.map((x) => (
                  <p key={x.url} className="text-text-label">
                    {t.response} ({x.network}, {shortDate(x.date, lang)}):{" "}
                    <a href={x.url} target="_blank" rel="noopener noreferrer" className="text-teal underline underline-offset-2">{x.title}</a>
                  </p>
                ))}
                {reached.filter((b) => b.kode === sel).map((b, i) => (
                  <p key={i} className="text-text-label">
                    {t.reached}: {fmt(b.value, lang)} {b.unit}, {b.group} (<a href={b.url} target="_blank" rel="noopener noreferrer" className="text-teal underline underline-offset-2">{b.network}</a>)
                  </p>
                ))}
                {selState.cases.length > 0 && (
                  <div className="mt-1 rounded-md border border-border-subtle bg-surface p-2">
                    <p className="font-medium text-text-strong">{t.casesTitle}</p>
                    <p className="text-xs text-text-meta">{t.casesNote}</p>
                    <ul className="mt-1 flex flex-col gap-1">
                      {selState.cases.map((g) => (
                        <li key={g.kind} className="text-text-label">
                          {caseLabel(g.kind, lang)}: {g.reports.length} {t.reports}
                          <ul className="ml-4 list-disc text-xs">
                            {g.reports.map((x) => (
                              <li key={x.url}>
                                {x.network}, {shortDate(x.date, lang)}:{" "}
                                <a href={x.url} target="_blank" rel="noopener noreferrer" className="text-teal underline underline-offset-2">{x.title}</a>
                                {x.villages ? ` · ${x.villages} ${t.villages}` : ""}
                              </li>
                            ))}
                          </ul>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {selState.hz.map((h, i) => (
                  <p key={i} className="text-status-amber-fg">
                    {hazardName(h.type, lang)}, {shortDate(h.date, lang)}
                    {h.place ? ` · ${quakePlace(h.place, lang)}` : ""} ·{" "}
                    <a href={h.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                      {h.source}
                    </a>
                  </p>
                ))}
              </>
            )}
          </>
        )}
      </div>

      <details className="text-sm">
        <summary className="cursor-pointer text-text-label">{t.noted} ({noted.length})</summary>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {noted.map((r) => {
            const s = state(r.kode_wilayah);
            return (
              <li key={r.kode_wilayah}>
                <button
                  type="button"
                  onClick={() => setSel(r.kode_wilayah)}
                  aria-pressed={sel === r.kode_wilayah}
                  className={`rounded-md border px-2 py-1 text-xs ${s.gap ? "border-status-amber-dot" : "border-border-default"} ${sel === r.kode_wilayah ? "bg-accent" : "bg-surface"}`}
                >
                  {r.name}
                </button>
              </li>
            );
          })}
        </ul>
      </details>
      <p className="text-xs text-text-muted">{t.small} {t.attribution}</p>
    </div>
  );
}
