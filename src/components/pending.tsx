import { HourglassIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { tr, type Lang } from "@/lib/lang";
import { PENDING, PENDING_EN, WAITING_FOR, type PendingId } from "@/lib/pending";

// "Not working yet, and why", next to the feature it is about.
export function PendingNote({ id, lang = "id", className = "" }: { id: PendingId; lang?: Lang; className?: string }) {
  const say = tr(lang);
  const p = (lang === "en" ? PENDING_EN : PENDING)[id];
  return (
    <div className={`rounded-lg border border-dashed border-border-control bg-surface-subtle p-3 text-xs ${className}`}>
      <p className="flex items-start gap-1.5 font-medium text-text-strong">
        <HourglassIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        {say("Catatan", "Note")}: {/^[A-Z]{2}/.test(p.feature) ? p.feature : p.feature.charAt(0).toLowerCase() + p.feature.slice(1)}
      </p>
      <p className="mt-1 text-text-muted">{p.why}</p>
      <p className="mt-1 text-text-label">{say("Dibutuhkan", "Needed")}: {p.need} ({p.from}).</p>
      <p className="mt-1 text-text-muted">{say("Sementara ini", "For now")}: {p.meanwhile}</p>
    </div>
  );
}

export function PendingTag({ children }: { children: React.ReactNode }) {
  return (
    <Badge variant="outline" className="h-auto gap-1 border-dashed whitespace-normal text-text-muted">
      <HourglassIcon aria-hidden /> {children}
    </Badge>
  );
}

// One line per item, grouped by who it waits for. The reasons stand next to the features themselves (PendingNote).
export function PendingList({ lang = "id", done = [] }: { lang?: Lang; done?: PendingId[] }) {
  const say = tr(lang);
  const groups = WAITING_FOR.map((g) => ({ ...g, items: g.items.filter((id) => !done.includes(id)) })).filter((g) => g.items.length);
  return (
    <Card id="status" className="scroll-mt-4">
      <CardHeader>
        <CardTitle>{say("Catatan kritis", "Critical notes")}</CardTitle>
        <CardDescription>{say("Kelengkapan KERSADAYA bergantung pada ketersediaan data dan informasi dari situs masing-masing jaringan. Berikut yang masih perlu dilengkapi. Sebagian informasi di halaman ini diringkas dengan bantuan AI dari situs jaringan.", "How complete KERSADAYA is depends on the data and information on each network's website. The following is still missing. Some information on this page is summarised from the networks' websites with the help of AI.")}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-x-8 gap-y-6 md:grid-cols-3">
        {groups.map((g) => (
          <section key={g.id} aria-labelledby={`tunggu-${g.id}`} className="border-t border-border-control pt-3">
            <h3 id={`tunggu-${g.id}`} className="text-sm font-semibold text-text-ink">{say(g.label, g.en)}</h3>
            <ul className="mt-2 flex flex-col gap-2 text-sm">
              {/* Names who, only when the heading does not say it already: several networks, or the owner of their site. */}
              {g.items.map((id) => {
                const p = (lang === "en" ? PENDING_EN : PENDING)[id];
                return (
                  <li key={id}>
                    <span className="font-medium text-text-strong">{p.feature}</span>
                    <span className="text-text-muted">: {/^(Google|BNPB|AI)\b/.test(p.need) ? p.need : p.need.charAt(0).toLowerCase() + p.need.slice(1)}{g.id === "jaringan" && /[,/]/.test(p.from) ? ` (${p.from})` : ""}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </CardContent>
    </Card>
  );
}
