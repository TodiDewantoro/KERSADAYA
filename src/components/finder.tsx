"use client";

import { useState } from "react";
import { SearchIcon } from "lucide-react";

import { PROVINCES, shortDate } from "@/lib/data";
import { regionName, tr, type Lang } from "@/lib/lang";

type Opp = { title: string; deadline: string; source: string; url: string; provinces: string[] };
type Act = { title: string; summary: string; network: string; url: string; kode: string | null; sensitive?: boolean };
type Learn = { title: string; region: string; source: string; url: string; summary?: string };

const has = (q: string, ...fields: (string | undefined)[]) => fields.some((f) => f?.toLowerCase().includes(q));

// Search across opportunities, activities and Pojok Belajar, plus "peluang untuk wilayah saya".
export function Finder({ opportunities, activities, learning, lang = "id" }: { lang?: Lang; opportunities: Opp[]; activities: Act[]; learning: Learn[] }) {
  const say = tr(lang);
  const [q, setQ] = useState("");
  const [prov, setProv] = useState("");
  const query = q.trim().toLowerCase();
  const active = query.length >= 2 || prov;

  const opp = opportunities.filter(
    (o) => (!prov || o.provinces.length === 0 || o.provinces.includes(prov)) && (!query || has(query, o.title, o.source)),
  );
  const act = activities.filter(
    (a) => (!prov || a.kode?.startsWith(prov)) && (!query || has(query, a.title, a.network, a.sensitive ? "" : a.summary)),
  );
  const learn = learning.filter(
    (l) => (!prov || l.region === PROVINCES[prov] || l.region === "Nasional") && (!query || has(query, l.title, l.source, l.summary)),
  );
  const groups = [
    { name: say("Peluang", "Opportunities"), items: opp.map((o) => ({ title: o.title, meta: `${o.provinces.length ? say("Wilayah tertentu", "Some provinces") : say("Nasional", "National")}${o.deadline ? ` · ${say("tenggat", "deadline")} ${shortDate(o.deadline, lang)}` : ""} · ${o.source}`, url: o.url })) },
    { name: say("Kegiatan", "Activities"), items: act.map((a) => ({ title: a.title, meta: a.network, url: a.url })) },
    { name: say("Pojok Belajar", "Learning Corner"), items: learn.map((l) => ({ title: l.title, meta: `${regionName(l.region, lang)} · ${l.source}`, url: l.url })) },
  ];

  const field = "h-9 rounded-lg border border-border-control bg-surface px-3 text-sm outline-none focus:border-focus-border focus:shadow-ring";
  return (
    <section aria-label={say("Cari dan peluang untuk wilayah saya", "Search and opportunities for my region")} className="flex flex-col gap-2 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <div className="flex flex-col gap-2 md:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">{say("Cari peluang, kegiatan, atau materi belajar", "Search opportunities, activities or learning materials")}</span>
          <SearchIcon className="pointer-events-none absolute top-2.5 left-3 size-4 text-text-meta" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={say("Cari peluang, kegiatan, atau materi belajar", "Search opportunities, activities or learning materials")} className={`${field} w-full pl-9`} />
        </label>
        <label className="flex items-center gap-2 text-sm text-text-label">
          {say("Peluang untuk wilayah saya", "Opportunities for my region")}
          <select value={prov} onChange={(e) => setProv(e.target.value)} className={field}>
            <option value="">{say("Semua provinsi", "All provinces")}</option>
            {Object.entries(PROVINCES).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </label>
      </div>
      {active && (
        <div className="grid gap-3 pt-2 md:grid-cols-3" aria-live="polite">
          {groups.map((g) => (
            <div key={g.name}>
              <p className="mb-1 text-xs font-medium text-text-label">{g.name} ({g.items.length})</p>
              {g.items.length === 0 ? (
                <p className="text-xs text-text-meta">{say("Belum ada yang cocok.", "No match yet.")}</p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {g.items.slice(0, 5).map((it, i) => (
                    <li key={i}>
                      <a href={it.url} target="_blank" rel="noopener noreferrer" className="block rounded-md p-1.5 text-sm hover:bg-surface-hover">
                        {it.title}
                        <span className="block text-xs text-text-muted">{it.meta}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
