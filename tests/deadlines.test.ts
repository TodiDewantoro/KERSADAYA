import { describe, expect, it } from "vitest";

import { toICS, toRSS, upcoming } from "@/lib/deadlines";
import type { TickerItem } from "@/lib/feed-parsers";

const items: TickerItem[] = [
  { type: "campaign", title: "Banjir, Aceh & Tamiang", deadline: "2026-12-30", source: "galangdaya", url: "https://galangdaya.id/a" },
  { type: "opportunity", title: "Hibah Sulteng", deadline: "2026-12-20", source: "simpulpfb", url: "https://simpulpfb.id/b", provinces: ["72"] },
  { type: "opportunity", title: "Sudah lewat", deadline: "2026-12-01", source: "lokadana", url: "https://lokadana.lokadaya.id/c" },
  { type: "opportunity", title: "Tanpa tenggat", deadline: "", source: "lokadana", url: "https://lokadana.lokadaya.id/d" },
  { type: "disaster", title: "Gempa", deadline: "", source: "BMKG", url: "https://bmkg.go.id" },
];

describe("tenggat terdekat", () => {
  it("keeps open items with a deadline, soonest first", () => {
    expect(upcoming(items, "2026-12-11").map((i) => i.title)).toEqual(["Hibah Sulteng", "Banjir, Aceh & Tamiang"]);
  });
  it("a province filter keeps national items", () => {
    expect(upcoming(items, "2026-12-11", "53").map((i) => i.title)).toEqual(["Banjir, Aceh & Tamiang"]);
  });
  it("writes a valid all-day iCal event with escaped text", () => {
    const ics = toICS(upcoming(items, "2026-12-11"), "KERSADAYA", new Date("2026-12-11T00:00:00Z"));
    expect(ics).toContain("DTSTART;VALUE=DATE:20261230\r\nDTEND;VALUE=DATE:20261231");
    expect(ics).toContain("SUMMARY:Tenggat: Banjir\\, Aceh & Tamiang");
    expect(ics.split("\r\n").every((l) => Buffer.byteLength(l) <= 75)).toBe(true);
  });
  it("escapes RSS text", () => {
    expect(toRSS(upcoming(items, "2026-12-11"), "K", "https://k", new Date())).toContain("Banjir, Aceh &#38; Tamiang");
  });
});
