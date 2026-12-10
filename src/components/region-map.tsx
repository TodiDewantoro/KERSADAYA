"use client";

import { useState } from "react";

import peta from "@/data/peta.json";
import { PROVINCES, recentHazards, type Region } from "@/lib/data";

type Lang = "id" | "en";
type Dot = { type: string; date: string; source: string; url: string; place?: string; lat?: number; lng?: number };

const T = {
  id: {
    work: "Wilayah kerja jaringan",
    hazard: "Bencana 30 hari",
    active: "Ada kegiatan jaringan",
    none: "Tidak ada kegiatan",
    nodata: "Belum ada data",
    gap: "Terdampak bencana, belum ada jaringan tercatat",
    pick: "Pilih kabupaten/kota di peta atau di daftar bawah.",
    networks: "Jaringan",
    noNetworks: "Belum ada jaringan tercatat",
    emptyRegion: "Belum ada data untuk wilayah ini. Ini bukan berarti tidak ada kegiatan.",
    noted: "Wilayah dengan catatan",
    attribution:
      "Sumber bencana: BMKG (gempa, 15 terbaru M5+ dan 15 terbaru dirasakan) dan GDACS. Titik = lokasi kejadian. Batas wilayah: Kepmendagri 2025 (cahyadsn/wilayah_boundaries).",
    map: "Peta Indonesia per kabupaten/kota",
  },
  en: {
    work: "Network work areas",
    hazard: "Disasters, last 30 days",
    active: "Network activity",
    none: "No activity",
    nodata: "No data yet",
    gap: "Affected by disaster, no network recorded",
    pick: "Select a district on the map or in the list below.",
    networks: "Networks",
    noNetworks: "No network recorded",
    emptyRegion: "No data for this area yet. This does not mean there is no activity.",
    noted: "Districts with records",
    attribution:
      "Disaster sources: BMKG (earthquakes: latest 15 M5+ and latest 15 felt) and GDACS. Dots = event location. Boundaries: Kepmendagri 2025 (cahyadsn/wilayah_boundaries).",
    map: "Map of Indonesia by district",
  },
};

const NAMES = new Map(peta.items.map((i) => [i.kode, i.nama]));
const xy = (lng: number, lat: number) => [(lng - peta.lng0) * peta.k, (peta.lat0 - lat) * peta.k];

export function RegionMap({
  regions,
  now,
  lang = "id",
  unlocated = [],
}: {
  regions: Region[];
  now: string;
  lang?: Lang;
  unlocated?: Dot[];
}) {
  const t = T[lang];
  const today = new Date(now);
  const [showWork, setShowWork] = useState(true);
  const [showHazard, setShowHazard] = useState(true);

  const byKode = new Map(regions.map((r) => [r.kode_wilayah, r]));
  const state = (kode: string) => {
    const r = byKode.get(kode);
    const hz = r ? recentHazards(r, today) : [];
    const hasNet = !!r && r.networks.length > 0;
    return { r, hz, hasNet, hasData: !!r?.has_data, gap: hz.length > 0 && !hasNet };
  };
  const noted = regions
    .filter((r) => r.networks.length > 0 || recentHazards(r, today).length > 0 || r.has_data)
    .sort((a, b) => Number(state(b.kode_wilayah).gap) - Number(state(a.kode_wilayah).gap) || a.kode_wilayah.localeCompare(b.kode_wilayah));
  const [sel, setSel] = useState<string | null>(noted.find((r) => state(r.kode_wilayah).gap)?.kode_wilayah ?? null);

  const label = (kode: string) => {
    const s = state(kode);
    const parts = [NAMES.get(kode) ?? kode, !s.hasData && !s.hasNet ? t.nodata : s.hasNet ? t.active : t.none];
    if (s.gap) parts.push(t.gap);
    else if (s.hz.length) parts.push(t.hazard);
    return parts.join(", ");
  };

  const dots: Dot[] = [...regions.flatMap((r) => recentHazards(r, today)), ...unlocated].filter(
    (h) => h.lat !== undefined && h.lng !== undefined,
  );
  const selState = sel ? state(sel) : null;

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
      </div>

      <svg viewBox={peta.viewBox} className="h-auto w-full rounded-lg bg-status-blue-bg/40" role="group" aria-label={t.map}>
        {peta.items.map(({ kode, d }) => {
          const s = state(kode);
          const fill = showWork && s.hasNet ? "var(--teal)" : s.hasData ? "#ffffff" : "var(--color-neutral-l82)";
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
            if (!net && !s.hasData) return null;
            return (
              <circle
                key={`m-${i.kode}`}
                cx={i.c[0]}
                cy={i.c[1]}
                r={sel === i.kode ? 3.2 : 2.6}
                fill={net ? "var(--teal)" : "#ffffff"}
                stroke={sel === i.kode ? "var(--color-focus-border)" : net ? "#ffffff" : "var(--color-text-secondary)"}
                strokeWidth={0.6}
                className="cursor-pointer"
                onClick={() => setSel(i.kode)}
                aria-hidden
              />
            );
          })}
        {showHazard &&
          dots.map((h, i) => {
            const [cx, cy] = xy(h.lng!, h.lat!);
            return <circle key={i} cx={cx} cy={cy} r={1.8} fill="var(--color-status-amber-dot)" stroke="#fff" strokeWidth={0.4} pointerEvents="none" />;
          })}
      </svg>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
        <li className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full bg-teal" />{t.active}</li>
        <li className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full bg-surface ring-1 ring-text-secondary" />{t.none}</li>
        <li className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm bg-neutral-l82" />{t.nodata}</li>
        <li className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-status-amber-dot" />{t.hazard}</li>
        <li className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm ring-2 ring-status-amber-dot" />{t.gap}</li>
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
                    {t.networks}: {selState.hasNet ? selState.r.networks.join(", ") : t.noNetworks}
                  </p>
                )}
                {selState.hz.map((h, i) => (
                  <p key={i} className="text-status-amber-fg">
                    {h.type}, {h.date.slice(0, 10)}
                    {h.place ? ` · ${h.place}` : ""} ·{" "}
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
      <p className="text-xs text-text-meta">{t.attribution}</p>
    </div>
  );
}
