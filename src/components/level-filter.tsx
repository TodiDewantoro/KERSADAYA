"use client";

import { useState } from "react";

import { LEVELS } from "@/lib/classify";

// Shows one prepared panel at a time: everything, or one level of content.
export function LevelFilter({ panels }: { panels: Record<string, React.ReactNode> }) {
  const [level, setLevel] = useState("");
  return (
    <div className="flex flex-col gap-6">
      <label className="flex w-fit items-center gap-2 text-sm text-text-label">
        Tingkat
        <select value={level} onChange={(e) => setLevel(e.target.value)} className="h-9 rounded-lg border border-border-control bg-surface px-2 text-sm">
          <option value="">Semua tingkat</option>
          {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
        </select>
      </label>
      {panels[level || "semua"]}
    </div>
  );
}
