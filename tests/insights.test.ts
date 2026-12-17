import { describe, expect, it } from "vitest";

import { contextsOf, freshness, levelOf, needsResponse, phaseOf, themesOf } from "@/lib/classify";
import { crosstab, networkInsight, sharedThemes, type Published } from "@/lib/insights";
import { membersInText } from "@/lib/members";
import { matchMembers } from "@/lib/network-stats";

describe("level of a post", () => {
  it.each([
    ["JMK", "KONSEPSI Bersama JMK Dorong Pengaruh Aktor Lokal di RHPW 2026 Bangkok", "global"],
    ["JMK", "Audiensi dengan Kementerian Sosial tentang dana lokal", "nasional"],
    ["JMK", "JMK Regional Sulawesi Perkuat Kepemimpinan Perempuan", "regional"],
    ["LOKADAYA", "Lokadaya dan JMK latih relawan", "regional"],
    ["KSO", "Pelatihan keuangan untuk aktor lokal", "regional"],
    ["LOKADAYA", "Pelatihan warga di Jakarta Timur", "lokal"], // Jakarta alone is not national
  ])("%s: %s", (network, title, level) => expect(levelOf({ network, title })).toBe(level));
});

describe("themes, contexts, phases", () => {
  it("reads themes from words", () => {
    expect(themesOf("Irigasi tetes dan jurnalisme warga perempuan")).toEqual(["gender", "livelihood"]);
    expect(themesOf("Laporan tahunan")).toEqual([]);
  });
  it("an organisation's internal conflict is not a social conflict", () => {
    expect(contextsOf("Mengelola Konflik untuk Memperkuat Organisasi")).toEqual([]);
    expect(contextsOf("Pendampingan warga pascakonflik sosial")).toEqual([]);
    expect(contextsOf("Ruang aman saat konflik sosial")).toEqual(["konflik"]);
  });
  it("the latest phase named wins", () => {
    expect(phaseOf("Dari respons ke pemulihan")).toBe("rehab");
    expect(phaseOf("Pelatihan perpajakan")).toBeNull();
    // keywords of the programme team, Indonesian and English
    expect(phaseOf("Posko pengungsian dan dapur umum untuk korban banjir")).toBe("respons");
    expect(phaseOf("Emergency shelter and relief distribution after the flood")).toBe("respons");
    expect(phaseOf("Cash for work dan pemulihan mata pencaharian")).toBe("rehab");
    expect(phaseOf("Pembangunan hunian tetap dan relokasi warga")).toBe("rekon");
    expect(phaseOf("Build back better: permanent housing")).toBe("rekon");
  });
  it("an everyday word alone counts half, so a response post that mentions PRB stays a response", () => {
    expect(phaseOf("Tanggap darurat banjir dan evakuasi, sekaligus pelatihan PRB")).toBe("respons");
  });
  it("only M5 and up, or another disaster type, needs a response", () => {
    expect([needsResponse("Gempa M4,9"), needsResponse("Gempa M5,0"), needsResponse("Banjir (peringatan hijau)")]).toEqual([false, true, true]);
  });
});

describe("freshness: fixed criteria, the same for every network", () => {
  it.each([["2026-11-15", "tinggi"], ["2026-11-14", "sedang"], ["2026-09-16", "sedang"], ["2026-09-15", "rendah"]])("%s", (d, g) => expect(freshness(d, "2026-12-15")).toBe(g));
});

describe("member names in a page", () => {
  const members = ["KONSEPSI NTB", "PKBI NTB", "PKBI Jawa Barat", "Perkumpulan Aksara"];
  it("a short name counts only when it fits one member", () => {
    expect(membersInText(members, "KONSEPSI bersama PKBI hadir di Bangkok")).toEqual(["KONSEPSI NTB"]);
    expect(membersInText(members, "Kegiatan PKBI Jawa Barat")).toEqual(["PKBI Jawa Barat"]);
    expect(matchMembers(members, ["PKBI"])).toEqual([]);
    expect(matchMembers(members, ["Konsepsi"])).toEqual(["KONSEPSI NTB"]);
  });
  it("a common word is not an organisation", () => expect(membersInText(members, "belajar aksara Bali")).toEqual([]));
});

describe("network picture", () => {
  const all: Published[] = [
    { network: "JMK", title: "KONSEPSI latih perempuan hadapi gempa", url: "a", date: "2026-12-08", kind: "kegiatan" },
    { network: "JMK", title: "Agenda tahun depan", url: "f", date: "2027-02-01", kind: "kegiatan" },
    { network: "KSO", title: "Kepemimpinan perempuan", url: "b", date: "2026-11-12", kind: "kegiatan" },
  ];
  it("ignores future dates, lists members alphabetically, never invents a level", () => {
    const s = networkInsight("JMK", all, { names: ["YPPS", "KONSEPSI NTB"], source: "x" }, "2026-12-15", true);
    expect([s.latest?.url, s.grade]).toEqual(["a", "tinggi"]);
    expect(s.member_rows.map((r) => [r.name, r.items.length])).toEqual([["KONSEPSI NTB", 1], ["YPPS", 0]]);
    expect(networkInsight("ILL", all, { names: [], source: "" }, "2026-12-15", false)).toMatchObject({ latest: null, grade: null });
  });
  it("crosses themes with contexts and finds shared themes", () => {
    expect(crosstab(all)("gender", "gempa").map((l) => l.url)).toEqual(["a"]);
    expect(crosstab(all)("wash", "gempa")).toEqual([]);
    expect(sharedThemes(all).map((t) => [t.id, t.networks.map((n) => n.network)])).toEqual([["gender", ["JMK", "KSO"]]]);
  });
});

it("disability and social inclusion count as GEDSI", () => {
  expect(themesOf("Evakuasi inklusif bersama penyandang disabilitas")).toContain("gender");
  expect(themesOf("Panduan inklusi sosial di pengungsian")).toContain("gender");
});
