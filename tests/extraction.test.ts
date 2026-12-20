import { describe, expect, it } from "vitest";

import { checkExtraction, markDuplicates, safeTitle, type Extraction } from "@/lib/extraction";
import type { Beneficiary } from "@/lib/data";

const page = { url: "https://simpulpfb.id/a", network: "KSO" };
const text = "Pelatihan berlangsung di Kabupaten Sigi, Sulawesi Tengah. Program ini menjangkau 1.240 perempuan kepala keluarga. Pendaftaran ditutup 20 Desember 2026. Kegiatan ini tanggapan atas banjir bandang di Sigi.";
const lookup = (name: string) => (name === "Kabupaten Sigi" || name === "Sigi" ? "72.10" : null);
const base: Extraction = {
  sensitive: false,
  places: [{ kabupaten: "Kabupaten Sigi", province: "Sulawesi Tengah", quote: "Pelatihan berlangsung di Kabupaten Sigi, Sulawesi Tengah." }],
  deadlines: [{ date: "2026-12-20", quote: "Pendaftaran ditutup 20 Desember 2026." }],
  beneficiaries: [{ value: 1240, unit: "orang", period: "2026", group: "Perempuan kepala keluarga", kabupaten: "Sigi", quote: "Program ini menjangkau 1.240 perempuan kepala keluarga.", confidence: 0.9 }],
  organisations: ["KSO", "Yayasan A", "kso"],
  innovations: [],
  themes: ["wash", "lainnya"],
  level: "lokal",
  disaster_response: { is_response: true, phase: "respons", quote: "Kegiatan ini tanggapan atas banjir bandang di Sigi." },
  access: { mode: "tidak disebut", how: "", quote: "" },
  case: { kind: "tidak ada", overview: "", villages: 0, villages_quote: "" },
};

describe("AI extraction checks", () => {
  it("keeps facts whose quote is on the page", () => {
    const r = checkExtraction(base, page, text, lookup);
    expect(r).toMatchObject({ status: "done", kode_wilayah: "72.10", deadline: { date: "2026-12-20" }, organisations: ["kso", "Yayasan A"], discarded: 0 });
    expect(r.status === "done" && r.beneficiaries[0]).toMatchObject({ value: 1240, kode_wilayah: "72.10", source_url: page.url, network: "KSO" });
    expect(r).toMatchObject({ disaster_response: { phase: "respons" }, themes: ["wash"], level: "lokal" }); // unknown themes are dropped
  });

  it("rule 3: drops a fact whose quote is not on the page, or lacks the value", () => {
    const r = checkExtraction(
      { ...base, beneficiaries: [{ ...base.beneficiaries[0], quote: "Program ini menjangkau ribuan orang." }, { ...base.beneficiaries[0], value: 999 }] },
      page, text, lookup,
    );
    expect(r.status === "done" && r.beneficiaries).toEqual([]);
    expect(r.status === "done" && r.discarded).toBe(2);
  });

  it("rule 4: an unresolved or second place makes the location uncertain", () => {
    const r = checkExtraction({ ...base, places: [...base.places, { kabupaten: "Desa X", province: "", quote: "Pelatihan berlangsung di Kabupaten Sigi, Sulawesi Tengah." }] }, page, text, lookup);
    expect(r).toMatchObject({ kode_wilayah: null, place_uncertain: true });
  });

  describe("rule 5: a sensitive page keeps a class, an anonymous overview and a village count", () => {
    const sText = "Pendampingan korban berlangsung di Kabupaten Sigi, Sulawesi Tengah. Siti Rahma mengalami kekerasan oleh suaminya. Tim LBH APIK mendampingi di 12 desa. Penyintas dipulihkan.";
    const sens: Extraction = {
      ...base,
      sensitive: true,
      organisations: ["LBH APIK"],
      places: [{ kabupaten: "Kabupaten Sigi", province: "Sulawesi Tengah", quote: "Pendampingan korban berlangsung di Kabupaten Sigi, Sulawesi Tengah." }],
      case: { kind: "kdrt", overview: "Halaman ini bercerita tentang pendampingan penyintas oleh LBH APIK di Kabupaten Sigi.", villages: 12, villages_quote: "Tim LBH APIK mendampingi di 12 desa." },
    };
    const run = (x: Extraction) => checkExtraction(x, page, sText, lookup);

    it("keeps class, kabupaten, overview and village count, with no quote", () => {
      const r = run(sens);
      expect(r).toMatchObject({ status: "sensitive", case_kind: "kdrt", kode_wilayah: "72.10", villages: 12, overview: sens.case.overview });
      expect(JSON.stringify(r)).not.toContain("Siti");
      expect(JSON.stringify(r)).not.toContain("quote");
    });
    it("clears every other fact an earlier read stored", () => {
      expect(run({ ...sens, beneficiaries: base.beneficiaries, deadlines: base.deadlines })).toMatchObject({
        beneficiaries: [], deadline: null, innovation: null, access: null, disaster_response: null, organisations: [], themes: [],
      });
    });
    it("drops an overview that names a person, mid-sentence or at the start", () => {
      expect(run({ ...sens, case: { ...sens.case, overview: "Halaman ini menceritakan Siti Rahma dan suaminya." } })).toMatchObject({ overview: undefined });
      expect(run({ ...sens, case: { ...sens.case, overview: "Siti dipulihkan oleh tim pendamping." } })).toMatchObject({ overview: undefined });
    });
    it("drops an overview with an age, a number or a link", () => {
      for (const overview of ["Korban berusia 17 tahun didampingi tim.", "Hubungi 081234567890 untuk bantuan.", "Baca di https://x.id/a"])
        expect(run({ ...sens, case: { ...sens.case, overview } })).toMatchObject({ overview: undefined });
    });
    it("takes a village count only from a quote that is on the page and holds the number", () => {
      expect(run({ ...sens, case: { ...sens.case, villages_quote: "Tim mendampingi di 12 desa lain." } })).toMatchObject({ villages: undefined });
      expect(run({ ...sens, case: { ...sens.case, villages: 99 } })).toMatchObject({ villages: undefined });
    });
    it("falls back to the general class, never invents one", () => {
      expect(run({ ...sens, case: { ...sens.case, kind: "tidak ada" } })).toMatchObject({ case_kind: "kbg_lain" });
      expect(run({ ...sens, case: { ...sens.case, kind: "perdagangan_orang" } })).toMatchObject({ case_kind: "kbg_lain" });
    });
    it("rule 4: an uncertain place gives no kabupaten", () => {
      expect(run({ ...sens, places: [{ kabupaten: "Desa X", province: "", quote: "Pendampingan korban berlangsung di Kabupaten Sigi, Sulawesi Tengah." }] })).toMatchObject({ kode_wilayah: null, place_uncertain: true });
    });
  });

  it("rejects a malformed deadline", () => {
    const r = checkExtraction({ ...base, deadlines: [{ date: "20 Desember", quote: "Pendaftaran ditutup 20 Desember 2026." }] }, page, text, lookup);
    expect(r.status === "done" && r.deadline).toBeNull();
  });
});

describe("rule 2: the same figure on two pages is one fact", () => {
  it("marks the later report as a duplicate of the first", () => {
    const b = (url: string): Beneficiary => ({ value: 50, unit: "desa", period: "2026", group: "Desa", kode_wilayah: null, network: "KSO", source_url: url, source_quote: "50 desa", ai_confidence: 0.9, duplicate_of: null });
    expect(markDuplicates([b("a"), b("b")]).map((x) => x.duplicate_of)).toEqual([null, "a"]);
  });
});

describe("rule 5: a story title keeps no name", () => {
  const page = "Masnuah tinggal di Demak. Masnuah memimpin kelompok perempuan desa. Warga memuji Masnuah. Desa itu sering tergenang rob.";
  const original = "Masnuah, Perempuan Penyelamat Desa yang Tenggelam";
  const places = ["Demak"];
  it("accepts the title when the name is replaced by a plain description", () => {
    expect(safeTitle("Seorang perempuan penyelamat desa yang tenggelam di Demak", original, page, places)).toBe("Seorang perempuan penyelamat desa yang tenggelam di Demak");
  });
  it("rejects a title that is unchanged or still carries the name, even as the first word", () => {
    expect(safeTitle(original, original, page, places)).toBeNull();
    expect(safeTitle("Masnuah, perempuan penyelamat desa yang tenggelam", original, page, places)).toBeNull();
    expect(safeTitle("Perjuangan Masnuah menyelamatkan desa", original, page, places)).toBeNull();
  });
  it("rejects empty, tiny or long output, and places the dataset does not know", () => {
    expect(safeTitle("", original, page, places)).toBeNull();
    expect(safeTitle("Cerita", original, page, places)).toBeNull();
    expect(safeTitle("x".repeat(170), original, page, places)).toBeNull();
    expect(safeTitle("Seorang perempuan di Kanjilo menggerakkan desa", original, page, places)).toBeNull();
  });
});
