"use client";

import { useState } from "react";

import { PROVINCES, TILE, recentHazards, type Region } from "@/lib/data";

type Lang = "id" | "en";
const T = {
  id: {
    work: "Wilayah kerja jaringan",
    hazard: "Bencana 30 hari",
    active: "Ada kegiatan jaringan",
    none: "Tidak ada kegiatan",
    nodata: "Belum ada data",
    gap: "Terdampak bencana, belum ada jaringan tercatat",
    pick: "Pilih provinsi di peta untuk melihat kabupaten/kota.",
    networks: "Jaringan",
    noNetworks: "Belum ada jaringan tercatat",
    hazards: "Bencana terkini",
    emptyProvince: "Belum ada data untuk provinsi ini. Ini bukan berarti tidak ada kegiatan.",
    attribution: "Sumber bencana: BMKG (gempa, 15 terbaru M5+ dan 15 terbaru dirasakan) dan GDACS (peringatan 30 hari). Kejadian dipetakan ke kabupaten dari koordinatnya.",
  },
  en: {
    work: "Network work areas",
    hazard: "Disasters, last 30 days",
    active: "Network activity",
    none: "No activity",
    nodata: "No data yet",
    gap: "Affected by disaster, no network recorded",
    pick: "Select a province on the map to see districts.",
    networks: "Networks",
    noNetworks: "No network recorded",
    hazards: "Recent disasters",
    emptyProvince: "No data for this province yet. This does not mean there is no activity.",
    attribution: "Disaster sources: BMKG (earthquakes: latest 15 M5+ and latest 15 felt) and GDACS (30-day alerts). Events are placed in districts by their coordinates.",
  },
};

export function RegionMap({ regions, now, lang = "id" }: { regions: Region[]; now: string; lang?: Lang }) {
  const t = T[lang];
  const today = new Date(now);
  const [showWork, setShowWork] = useState(true);
  const [showHazard, setShowHazard] = useState(true);

  const byProv = new Map<string, Region[]>();
  for (const r of regions) {
    const p = r.kode_wilayah.slice(0, 2);
    byProv.set(p, [...(byProv.get(p) ?? []), r]);
  }
  const status = (p: string) => {
    const rs = byProv.get(p) ?? [];
    const hasData = rs.some((r) => r.has_data);
    const hasNet = rs.some((r) => r.networks.length > 0);
    const hasHaz = rs.some((r) => recentHazards(r, today).length > 0);
    return { hasData, hasNet, hasHaz, gap: hasHaz && !hasNet };
  };
  const firstGap = Object.keys(PROVINCES).find((p) => status(p).gap) ?? null;
  const [sel, setSel] = useState<string | null>(firstGap);

  const label = (p: string) => {
    const s = status(p);
    const parts = [PROVINCES[p]];
    if (!s.hasData) parts.push(t.nodata);
    else parts.push(s.hasNet ? t.active : t.none);
    if (s.gap) parts.push(t.gap);
    else if (s.hasHaz) parts.push(t.hazard);
    return parts.join(", ");
  };

  const selRegions = sel ? byProv.get(sel) ?? [] : [];

  return (
    <div className="flex flex-col gap-4">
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

      <div className="overflow-x-auto">
        <div className="grid min-w-[560px] gap-1" style={{ gridTemplateColumns: "repeat(17, minmax(0, 1fr))" }}>
          {Object.entries(TILE).map(([p, [c, r]]) => {
            const s = status(p);
            const fill = !s.hasData
              ? "tile-nodata bg-surface"
              : showWork && s.hasNet
                ? "bg-teal text-white"
                : "bg-surface";
            const ring =
              showHazard && s.gap
                ? "ring-2 ring-status-amber-dot"
                : sel === p
                  ? "ring-2 ring-focus-border"
                  : "ring-1 ring-border-default";
            return (
              <button
                key={p}
                type="button"
                onClick={() => setSel(p)}
                aria-pressed={sel === p}
                aria-label={label(p)}
                title={label(p)}
                className={`relative aspect-square rounded-sm ${fill} ${ring} outline-none focus-visible:ring-3 focus-visible:ring-ring/50`}
                style={{ gridColumn: c + 1, gridRow: r + 1 }}
              >
                {showHazard && s.hasHaz && (
                  <span className="absolute top-0.5 right-0.5 size-2 rounded-full bg-status-amber-dot" aria-hidden />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
        <li className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm bg-teal" />{t.active}</li>
        <li className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm bg-surface ring-1 ring-border-default" />{t.none}</li>
        <li className="inline-flex items-center gap-1.5"><span className="tile-nodata size-3 rounded-sm ring-1 ring-border-default" />{t.nodata}</li>
        <li className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-status-amber-dot" />{t.hazard}</li>
        <li className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm ring-2 ring-status-amber-dot" />{t.gap}</li>
      </ul>

      <div className="rounded-lg border border-border-subtle bg-surface-subtle p-3 text-sm" aria-live="polite">
        {!sel ? (
          <p className="text-text-muted">{t.pick}</p>
        ) : (
          <>
            <p className="mb-2 font-medium">{PROVINCES[sel]}</p>
            {selRegions.length === 0 ? (
              <p className="text-text-muted">{t.emptyProvince}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {selRegions.map((r) => {
                  const hz = recentHazards(r, today);
                  return (
                    <li key={r.kode_wilayah} className="rounded-md bg-surface p-2">
                      <p className="font-medium">
                        {r.name} <span className="font-normal text-text-meta">· {r.kode_wilayah}</span>
                      </p>
                      {!r.has_data ? (
                        <p className="text-text-muted">{t.nodata}</p>
                      ) : (
                        <p className="text-text-label">
                          {t.networks}: {r.networks.length ? r.networks.join(", ") : t.noNetworks}
                        </p>
                      )}
                      {hz.map((h, i) => (
                        <p key={i} className="text-status-amber-fg">
                          {h.type}, {h.date.slice(0, 10)}{h.place ? ` · ${h.place}` : ""} ·{" "}
                          <a href={h.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                            {h.source}
                          </a>
                        </p>
                      ))}
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>
      <p className="text-xs text-text-meta">{t.attribution}</p>
    </div>
  );
}
