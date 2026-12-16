"use client";

import { ExternalLinkIcon } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import profiles from "@/data/profil-jaringan.json";
import { NETWORKS } from "@/lib/data";

// Short profile of a network, summarised from its own website, with the link to that page (rule 8).
export function NetworkProfile({ id, lang = "id", className, children }: { id: string; lang?: "id" | "en"; className?: string; children?: React.ReactNode }) {
  const p = profiles[id as keyof typeof profiles];
  return (
    <Dialog>
      <DialogTrigger className={`cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${className ?? ""}`}>{children ?? id}</DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{id}</DialogTitle>
          <DialogDescription>{NETWORKS[id].name}</DialogDescription>
        </DialogHeader>
        <p className="text-sm text-text-strong">{p[lang]}</p>
        <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1 text-sm font-medium text-teal underline-offset-4 hover:underline">
          {lang === "en" ? "Open" : "Buka"} {new URL(p.url).hostname} <ExternalLinkIcon className="size-3.5" aria-hidden />
        </a>
      </DialogContent>
    </Dialog>
  );
}
