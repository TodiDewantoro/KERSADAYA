import { HourglassIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { tr, type Lang } from "@/lib/lang";
import { PENDING, PENDING_EN, type PendingId } from "@/lib/pending";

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

export function PendingList({ lang = "id" }: { lang?: Lang }) {
  const say = tr(lang);
  return (
    <Card id="status" className="scroll-mt-4">
      <CardHeader>
        <CardTitle>{say("Catatan kritis", "Critical notes")}</CardTitle>
        <CardDescription>{say("Kelengkapan KERSADAYA bergantung pada ketersediaan data dan informasi dari situs masing-masing jaringan. Berikut yang masih perlu dilengkapi. Sebagian informasi di halaman ini diringkas dengan bantuan AI dari situs jaringan.", "How complete KERSADAYA is depends on the data and information on each network's website. The following is still missing. Some information on this page is summarised from the networks' websites with the help of AI.")}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-x-6 gap-y-4 md:grid-cols-2">
          {Object.values(lang === "en" ? PENDING_EN : PENDING).map((p) => (
            <li key={p.feature} className="border-t border-border-subtle pt-3">
              <p className="font-medium text-text-ink">{p.feature}</p>
              <p className="mt-0.5 text-text-muted">{p.why}</p>
              <dl className="mt-1.5 grid grid-cols-[6.5rem_1fr] gap-x-2 gap-y-0.5 text-xs">
                <dt className="text-text-muted">{say("Dibutuhkan", "Needed")}</dt><dd className="text-text-strong">{p.need}</dd>
                <dt className="text-text-muted">{say("Dari", "From")}</dt><dd className="text-text-strong">{p.from}</dd>
                <dt className="text-text-muted">{say("Sementara ini", "For now")}</dt><dd className="text-text-strong">{p.meanwhile}</dd>
              </dl>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
