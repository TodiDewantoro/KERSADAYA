import { describe, expect, it } from "vitest";

import { checkExtraction, markDuplicates, type Extraction } from "@/lib/extraction";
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

  it("rule 5: a sensitive page keeps nothing", () => {
    expect(checkExtraction({ ...base, sensitive: true }, page, text, lookup)).toEqual({ status: "sensitive" });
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
