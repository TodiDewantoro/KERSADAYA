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
    lens-page.tsx                 memilih halaman utama atau donor, memuat data
    dashboard.tsx                 susunan halaman utama dan halaman donor
    activity-carousel.tsx         carousel kegiatan
    hero-banner.tsx               banner berganti otomatis
    network-profile.tsx           profil singkat jaringan (dialog)
    level-filter.tsx              filter Tingkat
    network-showcase.tsx          etalase per jaringan
    analysis.tsx                  analisis kerja jaringan dan kontribusi anggota
    learning-library.tsx          Pojok Belajar
    synergy.tsx, synergy-room.tsx Potensi Inovasi dan Sinergi, Ruang Sinergi
    pending.tsx                   keterangan fitur yang belum aktif
    finder.tsx                    pencarian + peluang per provinsi
    region-map.tsx                peta SVG + tooltip
    source-drawer.tsx             laci sumber untuk setiap angka
    merge-form.tsx                form dan hasil Gabungkan knowledge
    embed-height.tsx              kirim tinggi ke iframe induk
    ui/                           komponen dasar (disalin dari TRACE)
  lib/
    data.ts                       tipe, data contoh, aturan (ambang 0,7, dedup, format WIB)
    dashboard.ts                  menggabungkan data contoh + data asli
    classify.ts                   tingkat, tema, tahap respons, kriteria level
    insights.ts, members.ts       hitungan analisis jaringan dan anggota
    lang.ts                       dua bahasa: tr() dan nama bencana, tingkat, satuan
    pending.ts                    daftar fitur yang menunggu data
    hazards.ts                    BMKG, GDACS, pemetaan kabupaten, helper cache
    partner-activities.ts         tulisan mitra (WordPress, JMK)
    activity-photos.ts            mencari foto di halaman kegiatan
  data/
    sample.json                   data contoh (is_sample: true)
    kabupaten.json, peta.json     batas wilayah
    profil-jaringan.json          profil singkat lima jaringan (id, en)
    merge-fallback.json           hasil contoh Gabungkan knowledge
public/banner/                    ilustrasi banner, satu per slide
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
4. Banner = agenda, pengetahuan, kabar jaringan, satu bencana terbaru.

## Cache dan pembaruan

- Setiap sumber luar dibungkus `cached()` di `src/lib/hazards.ts`: cache Next.js 24 jam (`KERSADAYA_REFRESH_SECONDS`), bertag `sources`.
- Gagal tidak di-cache. Sumber yang gagal didiamkan 1 jam sebelum dicoba lagi, supaya halaman tetap cepat.
- **Cron Vercel** (`vercel.json`) memanggil `/api/refresh` setiap hari 23.00 UTC = 06.00 WIB. Route ini memeriksa `Authorization: Bearer $CRON_SECRET`, mengakhiri cache bertag `sources`, lalu memuat ulang semua sumber sekali.
- Sesudah itu `/api/refresh` menjalankan **pipeline harian** (`src/lib/pipeline.ts`), tanpa database:
  1. Mengambil hasil batch ekstraksi AI kemarin (bila sudah selesai), memeriksa setiap fakta (`src/lib/extraction.ts`), lalu menyimpannya.
  2. Mengirim halaman mitra yang baru atau berubah (hash teks) sebagai satu batch baru, maksimal 30 halaman. Halaman sensitif ikut dibaca (aturan 5); yang disimpan hanya klasifikasi kasus, ringkasan anonim, kabupaten, dan jumlah desa. Teks halaman dihapus dari server setelah hasil batch diambil.
  3. Menyimpan riwayat hari ini: status tiap sumber, nilai Indeks, kejadian bencana, materi dan agenda.
  4. Mengakhiri cache bertag `store`, sehingga dashboard membaca file yang baru.
- Penyimpanan (`src/lib/store.ts`): file JSON di Vercel Blob privat (`BLOB_READ_WRITE_TOKEN`), atau `.data/` di lokal. `history.json`, `extractions.json`, `batch-texts.json`. Baca gagal = berhenti (tidak menimpa riwayat dengan data kosong).
- Waktu "Diperbarui" yang tampil = waktu pengambilan sukses **paling lama** di antara sumbernya, supaya tidak melebih-lebihkan kesegaran.

## Aturan yang ditegakkan di kode

| Aturan | Di mana |
| --- | --- |
| Tidak ada peringkat antar jaringan | Urutan bergiliran di carousel; gaya sama untuk semua jaringan; tanpa merah/hijau |
| Penerima manfaat tidak dijumlah | `splitBeneficiaries`, `mergeDuplicates` di `data.ts` |
| Kutipan harus memuat angka; keyakinan < 0,7 ditahan | `data.ts` (`KERSADAYA_CONFIDENCE`) |
| Lokasi berhenti di kabupaten | Hanya `kode_wilayah` Kemendagri; lokasi tidak pasti = `null` |
| Konten sensitif hanya klasifikasi, ringkasan anonim, kabupaten, jumlah desa, dan tautan | `checkExtraction` cabang sensitif dan `safeOverview` (`extraction.ts`); `CASE_KINDS` (`classify.ts`); tanpa kutipan, foto, atau nama |
| Data contoh berlabel | `is_sample` → badge "Ilustrasi" di halaman dan per butir; feed RSS/iCal tidak memuat data contoh |
| Fakta AI harus ada di halaman | `checkExtraction`: kutipan dicocokkan dengan teks halaman; angka harus ada di kutipan; tempat di-resolve ke satu kabupaten atau `null`; halaman sensitif hanya menyimpan yang disebut di atas |
| Jaringan tidak diperingkat | Analisis kerja jaringan: kriteria level sama untuk semua, urutan bergiliran harian, gaya sama, tanpa sumber = "belum ada sumber"; Pengantar: lima jaringan sebagai tautan teks, urutan tetap |
| Laporan ganda tidak dijumlah | `markDuplicates` di `extraction.ts` mengisi `duplicate_of` |
| Atribusi BMKG dan GDACS | Peta dan footer |
