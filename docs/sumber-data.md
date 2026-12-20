# Sumber data

"Asli" = diambil dari sumber publik setiap hari. "Contoh" = data karangan di `src/data/sample.json` (`is_sample: true`), selalu berlabel "Ilustrasi" di layar.

## Ringkasan

| Data | Status | Sumber | Kode |
| --- | --- | --- | --- |
| Gempa | Asli | BMKG `gempaterkini.json`, `gempadirasakan.json` | `src/lib/hazards.ts` |
| Banjir, siklon, gunung api, kekeringan, gempa besar | Asli | GDACS RSS, disaring ke Indonesia | `src/lib/hazards.ts` |
| Direktori OMS LOKADAYA (jumlah per provinsi) | Asli | data.lokadaya.id, `wp-json/wp/v2/provinsi` dan `data_cso` (total di header `X-WP-Total`). Hanya angka, tidak ada halaman organisasi (memuat nama dan email narahubung). Satu organisasi bisa mencantumkan beberapa provinsi, jadi angka per provinsi tidak dijumlahkan. Ejaan provinsinya sendiri (termasuk salah ketik "Kepualuan Riau") dipetakan di `ALIAS` | `src/lib/oms-directory.ts`, `oms-directory-parse.ts` |
| Kegiatan LOKADAYA | Asli | lokadaya.id (kategori liputan-kegiatan), lokadana.lokadaya.id, lewat WordPress `wp-json` | `src/lib/partner-activities.ts` |
| Kegiatan KSO | Asli | simpulpfb.id dan enam situs regionalnya (`ksosumbagut`, `ksosumbagsel`, `ksotanahpapua`, `ksojawa`, `ksoborneo`, `ksobalinusra` .simpulpfb.id), `wp-json`. Tulisan yang sama di beberapa situs dihitung satu (judul dan tanggal) | `src/lib/partner-activities.ts` |
| Kegiatan JMK | Asli | jmk-indonesia.org, data berita di JSON halaman depan | `src/lib/partner-activities.ts` |
| Foto kegiatan | Asli bila ada | Foto utama WordPress, atau `og:image` halaman | `src/lib/activity-photos.ts` |
| Kegiatan ILL | Contoh | near.ngo memblokir dengan captcha | — |
| Kegiatan dan cerita WLHL | Asli (wlhl.lbhapik.or.id) | Cerita Perempuan sensitif: judul netral, klasifikasi, ringkasan anonim, tautan. Kegiatan dan publikasi tampil biasa | — |
| Banner dan Ruang Sinergi: panggilan hibah | Asli | lokadana.lokadaya.id kategori 8 (panggilan-hibah), `wp-json`. Tenggat belum diambil (ada di isi teks, perlu ekstraksi AI), jadi yang tampil tanggal diumumkan | `src/lib/partner-feeds.ts` |
| Banner dan Ruang Sinergi: agenda | Asli | lokadaya.id `mec-events`, tanggal mulai dari JSON-LD halaman acara; hanya acara yang belum mulai | `src/lib/partner-feeds.ts` |
| Banner dan Ruang Sinergi: galang dana | Asli | galangdaya.id/galang_daya (HTML dari server), "N hari lagi" → tanggal tenggat; 3 tenggat terdekat | `src/lib/partner-feeds.ts` |
| Pojok Belajar: pustaka LOKADAYA | Asli | lokadaya.id `dlm_download` (345 materi), kategori unduhan dipetakan ke kategori A–H | `src/lib/partner-feeds.ts`, `src/lib/feed-parsers.ts` |
| Pojok Belajar: fasilitasi sadaya | Asli | sadaya.network `wp-json` (laporan fasilitasi, kategori B; tulisan terbaru 2022) | `src/lib/partner-feeds.ts` |
| Banner, Ruang Sinergi, dan Pojok Belajar sumber lain | Contoh, berlabel "contoh" per butir | — | `sample.json` |
| Lokasi kegiatan, tenggat hibah, penerima manfaat, sinyal inovasi, tanggapan bencana | Analisis AI dari isi halaman mitra, kutipan diperiksa; sampai ada hasil, penerima manfaat dan sinyal memakai contoh | Claude (Batch API) | `src/lib/extraction.ts`, `src/lib/pipeline.ts` |
| Wilayah kerja jaringan (peta) | Kab/kota yang disebut di tulisan jaringan (Analisis AI); contoh sebelum ada hasil | — | `src/lib/dashboard.ts` |
| Analisis kerja jaringan dan anggota | Kebaruan = tanggal terbitan terakhir; tema dari kata di judul dan ringkasan; anggota = nama organisasi di tulisan dicocokkan dengan `src/data/anggota.json`, atau daftar di website JMK bila file itu kosong; respons bencana = wilayah kerja × bencana 30 hari, ada tulisan jaringan tentang kab/kota itu sesudah kejadian | — | `src/lib/insights.ts`, `members.ts`, `network-stats.ts` |
| Riwayat bencana 30 hari | Asli, ditimbun setiap hari (melewati batas 15 kejadian BMKG) | `history.json` di Vercel Blob | `src/lib/pipeline.ts` |
| Wilayah kerja jaringan (16 kab/kota) | Contoh | — | `sample.json` |
| Batas kabupaten/kota | Asli | cahyadsn/wilayah_boundaries (MIT), Kepmendagri 300.2.2-2430/2025, 514 kab/kota | `src/data/kabupaten.json`, `src/data/peta.json` |

## Bencana

- **BMKG**: dua feed, masing-masing hanya **15 kejadian terbaru** (M5+ dan dirasakan). Riwayat 30 hari penuh butuh penyimpanan sendiri. Atribusi BMKG wajib dan ditampilkan.
- **GDACS**: RSS (`https://www.gdacs.org/xml/rss.xml`). API search GDACS sangat lambat (±36 detik) dan menolak User-Agent bawaan Node, jadi tidak dipakai.
- **Pemetaan ke kabupaten**: titik kejadian dicocokkan dengan poligon kabupaten (point-in-polygon). Gempa di laut memakai kabupaten acuan yang disebut BMKG ("… km BaratDaya KAB-X") bila namanya cocok dengan tepat satu kab/kota; selain itu `kode_wilayah: null` dan tampil sebagai "lokasi tidak pasti". Lihat keputusan terbuka #3.
- Jendela "terkini" 30 hari (`KERSADAYA_HAZARD_DAYS`).

## Kegiatan jaringan

- Diambil sampai 10 tulisan terbaru per situs (JMK: hanya yang ada di halaman depannya). Judul, tanggal, tautan, dan foto apa adanya dari situs. Ringkasan = kutipan pembuka artikel, dipotong ±180 karakter (bukan salinan penuh).
- Lokasi kabupaten **tidak diisi** untuk tulisan asli (tulisan tidak punya kolom wilayah; tidak ditebak). Mengisinya tugas ekstraksi AI.
- Bila satu situs gagal, kartu contoh jaringan itu muncul lagi. Sama untuk banner, Ruang Sinergi, dan Pojok Belajar: butir asli menggantikan butir contoh dari sumber yang sama; sumber yang gagal atau belum tersambung tetap memakai contoh berlabel.
- Situs yang dicek tapi belum dipakai:
  - **near.ngo (ILL)**: semua permintaan otomatis (halaman, RSS, sitemap) dijawab captcha SiteGround. Tidak diakali.
  - **sadaya.network**: pemilik belum dikonfirmasi (dipakai di Pojok Belajar, belum di kegiatan).
  - **sherpa.penabuluoxfam.or.id**: sitemap hanya berisi 5 halaman bagian; banyak artikel masih teks placeholder.
  - **oxindash.penabulu.id**: belum bisa diakses.
  - **wlhl.lbhapik.or.id (WLHL)**: situs sendiri, WordPress, 16 konten (10 Cerita Perempuan, 3 kegiatan, 2 publikasi, 1 QnA), terbaru 28 Jan 2026. `lbhapik.or.id/wlh/` hanya halaman profil lama (2023) dan sempat salah dikira satu-satunya sumber. Server-nya lambat dan tidak tentu (1,5 sampai 57 detik), jadi sumber ini diberi batas waktu 60 detik dan bergantung pada pembaruan harian yang menghangatkan cache. Judul cerita memuat nama orang. Pembaruan harian meminta AI menulis ulang tiap judul tanpa nama (`anonymiseTitles`), lalu `safeTitle` memeriksanya dengan teks halaman ceritanya; hanya judul hasil tulis ulang yang disimpan (`titles` di `extractions.json`), judul asli tidak pernah. Yang gagal diperiksa tetap "Cerita perempuan pemimpin WLHL" (bernomor), dan dicoba lagi bila halamannya tak terbaca. Halaman cerita dibaca AI sebagai sensitif apa pun jawaban modelnya (`force_sensitive`) dan dikecualikan dari batas 120 hari (`KEEP_DAYS`), sesuai keputusan PM 20 Des, jadi cerita 2023 sampai 2024 ikut masuk peta dengan tanggalnya. Tulisan LBH APIK lain dan kantor regionalnya (Medan, Bali, Semarang, NTT) bukan milik WLHL dan tidak dibaca.

## Foto

Urutan pencarian: `og:image` / `twitter:image` di halaman, lalu foto utama WordPress. Halaman depan situs dilewati (biasanya banner atau logo). Gambar ditampilkan langsung dari server mitra (hotlink), dengan label situs asalnya. Lihat keputusan terbuka #4.

## Batas wilayah

`scripts/build-kabupaten.py` membangun `kabupaten.json` (poligon untuk pencocokan titik, ±1,1 MB, hanya di server). `scripts/build-peta.py` membangun `peta.json` (poligon disederhanakan untuk SVG, ±157 KB). Sumber sebelumnya (cahyadsn/wilayah) punya poligon rusak (mis. Kota Semarang ±0,2 km²), sudah diganti.
