import { describe, expect, it } from "vitest";

import { computePillars, downDays, pillarHistory, type DayEntry } from "@/lib/index-6";
import type { PageRecord } from "@/lib/extraction";

const p = (over: Partial<PageRecord>): PageRecord => ({ url: "u", network: "KSO", title: "t", date: "2026-12-01", hash: "h", status: "done", ...over });

describe("draft index", () => {
  it("counts the last 30 days only, and beneficiary reports rather than people", () => {
    const pages = [
      p({ url: "a", org_count: 3, innovation: { text: "x", quote: "q", ai_confidence: 0.9 }, disaster_response: { quote: "q" },
        beneficiaries: [{ value: 5000, unit: "orang", period: "", group: "", kode_wilayah: null, network: "KSO", source_url: "a", source_quote: "5000", ai_confidence: 0.9, duplicate_of: null }] }),
      p({ url: "b", org_count: 1, innovation: { text: "x", quote: "q", ai_confidence: 0.4 } }),
      p({ url: "old", date: "2026-10-01", org_count: 5 }),
    ];
    const r = computePillars("2026-12-11", pages, [{ url: "l", kind: "learning", date: "2026-12-05", title: "m", source: "lokadaya" }], { BMKG: true, GDACS: false });
    expect(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.value]))).toEqual({ inovasi: 1, kolaborasi: 1, kapasitas: 1, dampak: 1, agilitas: 1, rtm: 50 });
  });

  it("has no change figure until there are 30 days of history", () => {
    const days: DayEntry[] = [{ date: "2026-12-10", sources: {}, pillars: { rtm: 80 } }, { date: "2026-12-11", sources: {}, pillars: { rtm: 90 } }];
    expect(pillarHistory(days, "rtm", "2026-12-11")).toEqual({ series: [80, 90], change_30d: null, days: 2 });
    const longer = [{ date: "2026-11-10", sources: {}, pillars: { rtm: 70 } }, ...days];
    expect(pillarHistory(longer, "rtm", "2026-12-11").change_30d).toBe(20);
  });

  it("counts consecutive failed days of a source", () => {
    const d = (date: string, ok: boolean): DayEntry => ({ date, sources: { "galangdaya.id": ok }, pillars: {} });
    expect(downDays([d("2026-12-08", true), d("2026-12-09", false), d("2026-12-10", false)], "galangdaya.id")).toBe(2);
  });
});
