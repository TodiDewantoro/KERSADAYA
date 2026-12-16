"use client";

import { useState } from "react";

import { ActivityCarousel, type ActivityCard } from "@/components/activity-carousel";
import { PendingNote } from "@/components/pending";
import { tr, type Lang } from "@/lib/lang";
import { ACTORS } from "@/lib/actors";

// Etalase per jaringan: all networks in equal turns, or everything read from one network's own site.
export function NetworkShowcase({ mixed, byNetwork, updated, lang = "id" }: { lang?: Lang; mixed: ActivityCard[]; byNetwork: Record<string, ActivityCard[]>; updated?: string }) {
  const say = tr(lang);
  const [net, setNet] = useState("");
  const items = net ? (byNetwork[net] ?? []) : mixed;
  const chip = (on: boolean) =>
    `h-8 rounded-full border px-3 text-xs font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${on ? "border-teal bg-teal text-white" : "border-border-control bg-surface text-text-label hover:border-teal"}`;
  return (
    <ActivityCarousel key={net} items={items} updated={updated} lang={lang} title={net ? `${say("Etalase", "Showcase:")} ${net}` : say("Kegiatan terbaru jaringan", "Latest from the networks")}>
      <div role="group" aria-label={say("Pilih jaringan", "Choose a network")} className="flex flex-wrap gap-1.5">
        <button type="button" className={chip(!net)} aria-pressed={!net} onClick={() => setNet("")}>{say("Semua", "All")}</button>
        {ACTORS.map((a) => (
          <button key={a} type="button" className={chip(net === a)} aria-pressed={net === a} onClick={() => setNet(a)}>{a}</button>
        ))}
      </div>
      {net === "ILL" && <PendingNote id="ill" lang={lang} />}
      {net === "WLHL" && <PendingNote id="wlhl" lang={lang} />}
    </ActivityCarousel>
  );
}
