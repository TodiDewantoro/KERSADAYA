// Two languages, one page. The words sit next to each other where they are used:
// const say = tr(lang); say("Semua provinsi", "All provinces").
// Partner titles and place names stay as their source wrote them.

export type Lang = "id" | "en";
export const tr = (lang: Lang) => (id: string, en: string) => (lang === "en" ? en : id);

const swap = (words: Record<string, string>) => (s: string, lang: Lang) => (lang === "en" ? words[s] ?? s : s);
export const gradeName = swap({ tinggi: "high", sedang: "medium", rendah: "low" });
export const unitName = swap({ orang: "people", OMS: "CSOs" });
export const regionName = swap({ Nasional: "National" });
export const activityType = swap({
  Berita: "News", Liputan: "Coverage", Diskusi: "Discussion", Cerita: "Story", Pelatihan: "Training", Simulasi: "Drill",
  Respons: "Response", Pendanaan: "Funding", Kajian: "Study", Kegiatan: "Activity", Artikel: "Article",
});
// The illustrative beneficiary groups in sample.json; real ones keep the words of their source.
export const groupName = swap({
  "Perempuan kepala keluarga": "Women heads of household", "Penyandang disabilitas": "People with disabilities",
  Relawan: "Volunteers", "Organisasi masyarakat sipil": "Civil society organisations", "Warga terdampak banjir": "Flood-affected residents", Pemuda: "Youth",
});

const HAZARD: Record<string, string> = {
  Gempa: "Earthquake", "Siklon tropis": "Tropical cyclone", Banjir: "Flood", "Gunung api": "Volcano",
  Kekeringan: "Drought", "Kebakaran hutan": "Forest fire", Tsunami: "Tsunami",
};
const ALERT: Record<string, string> = { hijau: "green", oranye: "orange", merah: "red" };
// For display only: the rules in classify.ts read the Indonesian type.
export const hazardName = (type: string, lang: Lang) =>
  lang === "id"
    ? type
    : type
        .replace(/^Gempa M(\d+),(\d+)/, "Gempa M$1.$2")
        .replace(new RegExp(`^(${Object.keys(HAZARD).join("|")})`), (m) => HAZARD[m])
        .replace(/\(peringatan (\w+)\)/, (_, a) => `(${ALERT[a] ?? a} alert)`);

const DIR: Record<string, string> = {
  utara: "north", selatan: "south", timur: "east", barat: "west", tenggara: "southeast", timurlaut: "northeast", baratlaut: "northwest", baratdaya: "southwest",
};
// BMKG describes places in fixed patterns: "Pusat gempa berada di laut 33 km utara Ruteng", "87 km Tenggara PACITAN-JATIM".
export const quakePlace = (s: string, lang: Lang) =>
  lang === "id"
    ? s
    : s
        .replace(/Pusat gempa berada di (laut|darat),?/i, (_, w) => `epicentre ${w.toLowerCase() === "laut" ? "at sea" : "on land"},`)
        .replace(/(\d+ km) (timur ?laut|barat ?laut|barat ?daya|utara|selatan|timur|barat|tenggara) /i, (_, km, d) => `${km} ${DIR[d.toLowerCase().replace(" ", "")]} of `);
