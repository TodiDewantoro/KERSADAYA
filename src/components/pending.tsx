import { HourglassIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
