# Sumber data

"Asli" = diambil dari sumber publik setiap hari. "Contoh" = data karangan di `src/data/sample.json` (`is_sample: true`), selalu berlabel "Data contoh" di layar.

## Ringkasan

| Data | Status | Sumber | Kode |
| --- | --- | --- | --- |
| Gempa | Asli | BMKG `gempaterkini.json`, `gempadirasakan.json` | `src/lib/hazards.ts` |
| Banjir, siklon, gunung api, kekeringan, gempa besar | Asli | GDACS RSS, disaring ke Indonesia | `src/lib/hazards.ts` |
| Kegiatan LOKADAYA | Asli | lokadaya.id (kategori liputan-kegiatan), lokadana.lokadaya.id, lewat WordPress `wp-json` | `src/lib/partner-activities.ts` |
| Kegiatan KSO | Asli | simpulpfb.id, `wp-json` | `src/lib/partner-activities.ts` |
| Kegiatan JMK | Asli | jmk-indonesia.org, data berita di JSON halaman depan | `src/lib/partner-activities.ts` |
| Foto kegiatan | Asli bila ada | Foto utama WordPress, atau `og:image` halaman | `src/lib/activity-photos.ts` |
| Kegiatan ILL | Contoh | near.ngo memblokir dengan captcha | — |
| Kegiatan WLHL | Contoh | Konten sensitif, hanya judul dan tautan | — |
| Ticker peluang, agenda, sumber daya | Contoh (bencana di ticker asli) | — | `sample.json` |
| Indeks 6 pilar, aktivitas, penerima manfaat, Pojok Belajar, sinyal inovasi | Contoh | — | `sample.json` |
| Wilayah kerja jaringan (16 kab/kota) | Contoh | — | `sample.json` |
| Batas kabupaten/kota | Asli | cahyadsn/wilayah_boundaries (MIT), Kepmendagri 300.2.2-2430/2025, 514 kab/kota | `src/data/kabupaten.json`, `src/data/peta.json` |

## Bencana

- **BMKG**: dua feed, masing-masing hanya **15 kejadian terbaru** (M5+ dan dirasakan). Riwayat 30 hari penuh butuh penyimpanan sendiri. Atribusi BMKG wajib dan ditampilkan.
- **GDACS**: RSS (`https://www.gdacs.org/xml/rss.xml`). API search GDACS sangat lambat (±36 detik) dan menolak User-Agent bawaan Node, jadi tidak dipakai.
- **Pemetaan ke kabupaten**: titik kejadian dicocokkan dengan poligon kabupaten (point-in-polygon). Gempa di laut memakai kabupaten acuan yang disebut BMKG ("… km BaratDaya KAB-X") bila namanya cocok dengan tepat satu kab/kota; selain itu `kode_wilayah: null` dan tampil sebagai "lokasi tidak pasti". Lihat keputusan terbuka #3.
- Jendela "terkini" 30 hari (`KERSADAYA_HAZARD_DAYS`).

## Kegiatan jaringan

- Diambil 2 tulisan terbaru per jaringan. Judul, tanggal, tautan, dan foto apa adanya dari situs. Ringkasan = kutipan pembuka artikel, dipotong ±180 karakter (bukan salinan penuh).
- Lokasi kabupaten **tidak diisi** untuk tulisan asli (tulisan tidak punya kolom wilayah; tidak ditebak). Mengisinya tugas ekstraksi AI.
- Bila satu situs gagal, kartu contoh jaringan itu muncul lagi.
- Situs yang dicek tapi belum dipakai:
  - **near.ngo (ILL)**: semua permintaan otomatis (halaman, RSS, sitemap) dijawab captcha SiteGround. Tidak diakali.
  - **galangdaya.id**: dibangun dengan JavaScript, tanpa `wp-json` dan tanpa `og:image`.
  - **sadaya.network**: pemilik belum dikonfirmasi.
  - **sherpa.penabuluoxfam.or.id**: banyak artikel masih teks placeholder.
  - **oxindash.penabulu.id**: belum bisa diakses.
  - **lbhapik.or.id/wlh/ (WLHL)**: sengaja tidak dibuka (aturan konten sensitif).

## Foto

Urutan pencarian: `og:image` / `twitter:image` di halaman, lalu foto utama WordPress. Halaman depan situs dilewati (biasanya banner atau logo). Gambar ditampilkan langsung dari server mitra (hotlink), dengan label situs asalnya. Lihat keputusan terbuka #4.

## Batas wilayah

`scripts/build-kabupaten.py` membangun `kabupaten.json` (poligon untuk pencocokan titik, ±1,1 MB, hanya di server). `scripts/build-peta.py` membangun `peta.json` (poligon disederhanakan untuk SVG, ±157 KB). Sumber sebelumnya (cahyadsn/wilayah) punya poligon rusak (mis. Kota Semarang ±0,2 km²), sudah diganti.
