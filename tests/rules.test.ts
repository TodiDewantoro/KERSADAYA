// The PM's hard rules (CLAUDE.md), checked against the data helpers and the sample data.
import { describe, expect, it } from "vitest";

import sample from "@/data/sample.json";
import { mergeDuplicates, mergeableModules, recentHazards, splitBeneficiaries, type Beneficiary, type Dashboard, type Region } from "@/lib/data";

const b = (over: Partial<Beneficiary>): Beneficiary => ({
  value: 1240, unit: "orang", period: "2026-Q3", group: "Perempuan", kode_wilayah: "53.71", network: "KSO",
  source_url: "https://simpulpfb.id/", source_quote: "Program ini menjangkau 1.240 perempuan.", ai_confidence: 0.9, duplicate_of: null, ...over,
});

describe("rule 2: beneficiaries are reported, never summed", () => {
  it("folds a duplicate into its original as a second source, keeping the value", () => {
    const rows = mergeDuplicates([b({}), b({ network: "JMK", duplicate_of: "x" })]);
    expect(rows).toHaveLength(1);
    expect(rows[0].map((r) => r.value)).toEqual([1240, 1240]);
  });
  it("keeps different units or periods as separate rows", () => {
    expect(mergeDuplicates([b({}), b({ unit: "keluarga" }), b({ period: "2026-Q4" })])).toHaveLength(3);
  });
});

describe("rule 3 and AI rules: every number traces to a quote that contains it", () => {
  it("discards a fact whose quote lacks the value", () => {
    expect(splitBeneficiaries([b({ source_quote: "Program menjangkau banyak perempuan." })])).toEqual({ shown: [], held: 0 });
  });
  it("holds a fact below the confidence threshold", () => {
    expect(splitBeneficiaries([b({ ai_confidence: 0.5 })])).toEqual({ shown: [], held: 1 });
  });
  it("every sample beneficiary has a source url and quote", () => {
    for (const x of sample.beneficiaries) expect(x.source_url && x.source_quote).toBeTruthy();
  });
});

describe("rule 4: location stops at kabupaten", () => {
  it("every kode_wilayah in the sample is a kabupaten code (xx.xx) or null", () => {
    const codes = [...sample.beneficiaries, ...sample.regions, ...sample.activity_items].map((x) => x.kode_wilayah);
    for (const c of codes) expect(c === null || /^\d{2}\.\d{2}$/.test(c)).toBe(true);
  });
});

describe("rule 5: sensitive content is a class, an anonymous overview and a link", () => {
  it("sensitive sample items carry no summary, so nothing but title and link is made up", () => {
    for (const a of sample.activity_items.filter((a) => "sensitive" in a && a.sensitive)) {
      expect(a.summary).toBe("");
      expect(a.kode_wilayah).toBeNull();
    }
  });
  it("sensitive modules never go into an AI merge", () => {
    const data = { learning: [
      { id: "s", title: "Cerita", category: "E", region: "NTT", source: "WLHL", url: "u", summary: "x", sensitive: true },
      { id: "ok", title: "Panduan", category: "A", region: "Nasional", source: "lokadaya", url: "u", summary: "x" },
    ] } as Dashboard;
    expect(mergeableModules(data).map((m) => m.id)).toEqual(["ok"]);
  });
});

describe("rule 6: sample data is labelled", () => {
  it("sample.json is marked as sample", () => expect(sample.is_sample).toBe(true));
});

describe("hazard window", () => {
  it("keeps only events inside the window", () => {
    const now = new Date("2026-12-11T00:00:00Z");
    const r = { hazards: [{ date: "2026-12-01" }, { date: "2026-10-01" }] } as Region;
    expect(recentHazards(r, now).map((h) => h.date)).toEqual(["2026-12-01"]);
  });
});
