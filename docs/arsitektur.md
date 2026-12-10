# Arsitektur

## Stack

- Next.js 16 (App Router, Turbopack), React 19, TypeScript.
- Tailwind 4 dengan token desain dari TRACE (trace-app.web.id); komponen shadcn (base-nova, `@base-ui/react`), ikon lucide.
- Auth.js v5 (Google; login demo hanya lokal).
- `@anthropic-ai/sdk` untuk Gabungkan knowledge (`claude-opus-5-5`, streaming).
- Hosting Vercel, cron harian Vercel.
- Tanpa database. Semua data luar disimpan di cache data Next.js.

## Struktur folder

```
src/
  app/
    page.tsx, embed/page.tsx      halaman utama dan versi iframe (keduanya LensPage)
    gabungkan/page.tsx            login + form Gabungkan knowledge
    api/auth/[...nextauth]/       Auth.js
    api/gabungkan/route.ts        streaming Claude
    api/refresh/route.ts          pembaruan harian (dipanggil cron)
  components/
    lens-page.tsx                 memilih lensa, memuat data
    dashboard.tsx                 semua modul lensa Mikro dan Global
    activity-carousel.tsx         carousel kegiatan
    finder.tsx                    pencarian + peluang per provinsi
    region-map.tsx                peta SVG + tooltip
    source-drawer.tsx             laci sumber untuk setiap angka
    merge-form.tsx                form dan hasil Gabungkan knowledge
    embed-height.tsx              kirim tinggi ke iframe induk
    ui/                           komponen dasar (disalin dari TRACE)
  lib/
    data.ts                       tipe, data contoh, aturan (ambang 0,7, dedup, format WIB)
    dashboard.ts                  menggabungkan data contoh + data asli
    hazards.ts                    BMKG, GDACS, pemetaan kabupaten, helper cache
    partner-activities.ts         tulisan mitra (WordPress, JMK)
    activity-photos.ts            mencari foto di halaman kegiatan
  data/
    sample.json                   data contoh (is_sample: true)
    kabupaten.json, peta.json     batas wilayah
    merge-fallback.json           hasil contoh Gabungkan knowledge
public/contoh/                    ilustrasi pengganti foto
scripts/                          pembangun data peta (Python)
```

## Alur data

```
sample.json ─┐
BMKG ────────┤
GDACS ───────┼─> getLiveDashboard() (src/lib/dashboard.ts) ─> LensPage ─> modul
WordPress ───┤
JMK ─────────┤
foto ────────┘
```

`getLiveDashboard()`:

1. Memuat data contoh.
2. Bencana dipetakan ke kabupaten; kabupaten yang belum punya data ditambahkan sebagai "belum ada data".
3. Tulisan asli menggantikan kartu contoh jaringan yang sama; jaringan tanpa sumber asli tetap memakai kartu contoh.
4. Ticker = berita jaringan, disisipi 3 bencana terbaru.

## Cache dan pembaruan

- Setiap sumber luar dibungkus `cached()` di `src/lib/hazards.ts`: cache Next.js 24 jam (`KERSADAYA_REFRESH_SECONDS`), bertag `sources`.
- Gagal tidak di-cache. Sumber yang gagal didiamkan 1 jam sebelum dicoba lagi, supaya halaman tetap cepat.
- **Cron Vercel** (`vercel.json`) memanggil `/api/refresh` setiap hari 23.00 UTC = 06.00 WIB. Route ini memeriksa `Authorization: Bearer $CRON_SECRET`, mengakhiri cache bertag `sources`, lalu memuat ulang semua sumber sekali.
- Waktu "Diperbarui" yang tampil = waktu pengambilan sukses **paling lama** di antara sumbernya, supaya tidak melebih-lebihkan kesegaran.

## Aturan yang ditegakkan di kode

| Aturan | Di mana |
| --- | --- |
| Tidak ada peringkat antar jaringan | Urutan bergiliran di carousel; gaya sama untuk semua jaringan; tanpa merah/hijau |
| Penerima manfaat tidak dijumlah | `splitBeneficiaries`, `mergeDuplicates` di `data.ts` |
| Kutipan harus memuat angka; keyakinan < 0,7 ditahan | `data.ts` (`KERSADAYA_CONFIDENCE`) |
| Lokasi berhenti di kabupaten | Hanya `kode_wilayah` Kemendagri; lokasi tidak pasti = `null` |
| Konten sensitif hanya judul + tautan | Flag `sensitive`; halaman WLHL tidak pernah diambil |
| Data contoh berlabel | `is_sample` → badge "Data contoh" |
| Atribusi BMKG dan GDACS | Peta dan footer |
