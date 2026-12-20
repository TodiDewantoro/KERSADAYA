// How the page orders and writes things: organisations take turns, days read the same everywhere, every note has a group.
import { describe, expect, it } from "vitest";

import { inTurns, type LibraryItem } from "@/components/learning-library";
import { shortDate } from "@/lib/data";
import { directoryFrom, provincesWithout } from "@/lib/oms-directory-parse";
import { PENDING, WAITING_FOR } from "@/lib/pending";

const item = (source: string, title: string, over: Partial<LibraryItem> = {}) =>
  ({ source, title, category: "E", region: "Nasional", url: `https://x.test/${title}`, ...over }) as LibraryItem;

describe("Pojok Belajar order", () => {
  it("lets organisations take turns, real and newest items first, and loses nothing", () => {
    const items = [
      item("lokadaya", "L1", { date: "2026-09-29" }), item("lokadaya", "L2", { date: "2026-10-29" }), item("lokadana", "L3", { date: "2026-08-01" }),
      item("JMK", "J-contoh", { is_sample: true }), item("JMK", "J1", { date: "2025-01-01" }), item("simpulpfb", "K1"),
    ];
    expect(inTurns(items, ["LOKADAYA", "JMK", "KSO"]).map((i) => i.title)).toEqual(["L2", "J1", "K1", "L1", "J-contoh", "L3"]);
    expect(inTurns([], ["LOKADAYA"])).toEqual([]);
  });
});

describe("shortDate", () => {
  it("writes a plain date as is and a time stamp by its day in WIB", () => {
    expect(shortDate("2026-09-29")).toBe("29 Sep 2026");
    expect(shortDate("2026-12-17T23:00:00Z")).toBe("18 Des 2026");
    expect(shortDate("2026-12-01", "en")).toBe("1 Dec 2026");
    expect(shortDate("segera")).toBe("segera");
  });
});

it("every pending note is in exactly one group of Catatan kritis", () => {
  expect(WAITING_FOR.flatMap((g) => g.items).sort()).toEqual(Object.keys(PENDING).sort());
});

describe("LOKADAYA's OMS directory", () => {
  const t = (name: string, count: number) => ({ name, count, link: `https://data.lokadaya.id/${name}` });
  it("lists provinces alphabetically, drops empty ones, and refuses a missing total", () => {
    const d = directoryFrom(373, [t("Jawa Barat", 36), t("Aceh", 10), t("Papua", 0)], [t("GEDSI", 5)], "2026-12-20T00:00:00Z", "https://data.lokadaya.id/");
    expect(d.provinces.map((p) => p.name)).toEqual(["Aceh", "Jawa Barat"]);
    expect(d.total).toBe(373);
    expect(() => directoryFrom(0, [], [], "x", "y")).toThrow();
  });
  it("maps the directory's own spellings and says nothing when a province cannot be matched", () => {
    const all = ["Aceh", "Kepulauan Riau", "Kep. Bangka Belitung", "DI Yogyakarta", "Papua Pegunungan"];
    const dir = (names: string[]) => ({ provinces: names.map((n) => ({ name: n, count: 1, url: "" })) });
    expect(provincesWithout(dir(["Aceh", "Kepualuan Riau", "Bangka Belitung", "Daerah Istimewa Yogyakarta"]), all)).toEqual(["Papua Pegunungan"]);
    expect(provincesWithout(dir(["Aceh", "Negeri Antah Berantah"]), all)).toBeNull();
  });
});
