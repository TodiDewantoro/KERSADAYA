"use client";

import { useState } from "react";

import { LEVELS, named } from "@/lib/classify";
import { tr, type Lang } from "@/lib/lang";

// Shows one prepared panel at a time: everything, or one level of content.
export function LevelFilter({ panels, lang = "id" }: { panels: Record<string, React.ReactNode>; lang?: Lang }) {
  const say = tr(lang);
  const [level, setLevel] = useState("");
  return (
    <div className="flex flex-col gap-6">
      <label className="flex w-fit items-center gap-2 text-sm text-text-label">
        {say("Tingkat", "Level")}
        <select value={level} onChange={(e) => setLevel(e.target.value)} className="h-9 rounded-lg border border-border-control bg-surface px-2 text-sm">
          <option value="">{say("Semua tingkat", "All levels")}</option>
          {LEVELS.map((l) => <option key={l.id} value={l.id}>{named(l, lang)}</option>)}
        </select>
      </label>
      {panels[level || "semua"]}
    </div>
  );
}
