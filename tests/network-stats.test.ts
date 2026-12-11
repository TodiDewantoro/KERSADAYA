import { describe, expect, it } from "vitest";

import type { PageRecord } from "@/lib/extraction";
import { downDays, matchMembers, networkStats, type DayEntry } from "@/lib/network-stats";

const p = (over: Partial<PageRecord>): PageRecord => ({ url: "u", network: "KSO", title: "t", date: "2026-12-01", hash: "h", status: "done", ...over });

describe("per-network picture", () => {
  const pages = [
    p({ url: "a", kode_wilayah: "72.10", date: "2026-12-05", organisations: ["Yayasan Sikola Mombine", "BPBD Sigi"] }),
    p({ url: "b", kode_wilayah: "53.71", date: "2026-11-01" }),
    p({ url: "c", network: "JMK", kode_wilayah: "72.10", date: "2026-12-06" }),
    p({ url: "old", date: "2026-09-01" }),
  ];
  const hazards = [
    { kode_wilayah: "72.10", date: "2026-12-03T10:00:00+07:00" },
    { kode_wilayah: "53.71", date: "2026-12-04T10:00:00+07:00" },
    { kode_wilayah: "11.01", date: "2026-12-04T10:00:00+07:00" },
  ];

  it("activity counts its own posts and items of the last 30 days", () => {
    const s = networkStats("KSO", "2026-12-11", pages, [{ url: "l", kind: "event", date: "2026-12-02", title: "x", source: "simpulpfb", network: "KSO" }], hazards, [], true);
    expect(s.active).toBe(2);
    expect(s.active_change).toBeNull();
  });

  it("disaster response compares work area with disasters: posted on or after the event", () => {
    const s = networkStats("KSO", "2026-12-11", pages, [], hazards, [], true);
    expect(s.work_area).toEqual(["53.71", "72.10"]);
    expect(s.affected).toEqual(["53.71", "72.10"]);
    expect(s.responded).toEqual(["72.10"]);
  });

  it("members named: matched against the official list, null without one", () => {
    expect(networkStats("KSO", "2026-12-11", pages, [], [], [], true).members_named).toBeNull();
    const s = networkStats("KSO", "2026-12-11", pages, [], [], ["Sikola Mombine", "Karsa Institute"], true);
    expect([s.members_named, s.members_total]).toEqual([1, 2]);
  });

  it("compares with its own value 30 days ago", () => {
    const s = networkStats("KSO", "2026-12-11", pages, [], [], [], true, { active: 4, affected: 0, responded: 0, members_named: 0 });
    expect(s.active_change).toBe(-3);
  });
});

describe("helpers", () => {
  it("ignores prefixes and punctuation when matching organisation names", () => {
    expect(matchMembers(["Yayasan Penabulu", "Perkumpulan Lain"], ["PENABULU"])).toEqual(["Yayasan Penabulu"]);
  });
  it("counts consecutive failed days of a source", () => {
    const d = (date: string, ok: boolean): DayEntry => ({ date, sources: { "galangdaya.id": ok } });
    expect(downDays([d("2026-12-08", true), d("2026-12-09", false), d("2026-12-10", false)], "galangdaya.id")).toBe(2);
  });
});
