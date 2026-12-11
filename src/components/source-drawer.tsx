"use client";

import { ExternalLinkIcon } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { Source } from "@/lib/data";

// Every number in the UI opens one of these (rule 3: traceable to a source).
export function SourceDrawer({
  sources,
  title,
  lang = "id",
  children,
  className,
  meta,
}: {
  sources: Source[];
  title: string;
  lang?: "id" | "en";
  children: React.ReactNode;
  className?: string;
  meta?: React.ReactNode;
}) {
  const en = lang === "en";
  return (
    <Dialog>
      <DialogTrigger
        className={`cursor-pointer rounded-md text-left outline-none hover:bg-surface-hover focus-visible:ring-3 focus-visible:ring-ring/50 ${className ?? ""}`}
        aria-label={`${en ? "Source" : "Sumber"}: ${title}`}
      >
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {en ? `Reported by ${sources.length} source(s)` : `Dilaporkan oleh ${sources.length} sumber`}
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-3">
          {sources.map((s, i) => (
            <li key={i} className="rounded-lg border border-border-subtle p-3 text-sm">
              {s.quote && (
                <blockquote className="mb-2 border-l-2 border-teal pl-3 text-text-strong italic">“{s.quote}”</blockquote>
              )}
              {!s.url ? (
                <span className="font-medium text-text-strong">{s.label}</span>
              ) : (
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-teal underline-offset-4 hover:underline"
              >
                {s.label}
                <ExternalLinkIcon className="size-3.5" aria-hidden />
              </a>
              )}
            </li>
          ))}
        </ul>
        {meta && <div className="text-xs text-text-muted">{meta}</div>}
      </DialogContent>
    </Dialog>
  );
}
