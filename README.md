# KERSADAYA (prototype)

Bursa pengetahuan & sumber daya untuk 5 jaringan: LOKADAYA, JMK, WLHL, ILL, KSO. Aturan proyek: lihat `CLAUDE.md`.

```bash
npm install
npm run dev     # http://localhost:3000  (?lens=mikro|meso|makro|global)
                # http://localhost:3000/embed  untuk iframe
```

Semua data saat ini adalah data contoh (`src/data/sample.json`, `is_sample: true`).

Iframe host: dengarkan `message` dengan `data.type === "kersadaya:height"` lalu set tinggi iframe ke `data.height`.

## Gabungkan knowledge

`/gabungkan`: pilih 2–5 modul Pojok Belajar + wilayah & kelompok sasaran, lalu Claude (`claude-opus-5-5`) menyusun perbandingan secara streaming. Butuh login.

- Salin `.env.example` ke `.env.local`. Untuk lokal tanpa Google, `KERSADAYA_DEV_LOGIN=1` menampilkan tombol "Masuk sebagai demo" (tidak pernah aktif di production).
- Kredensial Claude: `ant auth login` di mesin Anda, atau isi `ANTHROPIC_API_KEY`.
- "Tampilkan hasil contoh" memakai `src/data/merge-fallback.json` untuk presentasi atau saat AI tidak tersedia.
- Hasil tidak disimpan di server; hanya tampil di browser pengguna.

## Data bencana (asli)

`src/lib/hazards.ts` mengambil data sekali sehari (`KERSADAYA_REFRESH_SECONDS`, default 86400) dan menyaring 30 hari (`KERSADAYA_HAZARD_DAYS`):

- **BMKG**: `gempaterkini.json` (15 terbaru M5+) dan `gempadirasakan.json` (15 terbaru dirasakan). 2 permintaan per pembaruan.
- **GDACS**: RSS `https://www.gdacs.org/xml/rss.xml`, disaring ke Indonesia. API search GDACS sering sangat lambat, jadi tidak dipakai.
- **Kabupaten**: titik kejadian dicocokkan dengan poligon di `src/data/kabupaten.json` (514 kab/kota, dari [cahyadsn/wilayah](https://github.com/cahyadsn/wilayah), MIT, Kepmendagri 300.2.2-2138/2025; bangun ulang dengan `python3 -I scripts/build-kabupaten.py <wilayah_level_1_2.sql>`). Gempa di laut memakai kabupaten acuan yang disebut BMKG bila namanya cocok dengan tepat satu kab/kota; selain itu `kode_wilayah: null` ("lokasi tidak pasti").
- Sumber yang gagal tidak di-cache; server menunggu 1 jam sebelum mencoba lagi dan menampilkan "tidak terjangkau saat pembaruan terakhir".
- Wilayah kerja jaringan masih **data contoh**; lapisan bencana adalah **data asli**. Keduanya diberi label terpisah di peta.

## Kegiatan jaringan (sebagian asli)

Carousel "Kegiatan terbaru jaringan" mengambil 2 tulisan terbaru per jaringan dari WordPress mitra lewat `wp-json`, sekali sehari (`src/lib/partner-activities.ts`):

- LOKADAYA: lokadaya.id (kategori liputan-kegiatan) dan lokadana.lokadaya.id
- KSO: simpulpfb.id
- JMK: jmk-indonesia.org (bukan WordPress; berita terbaru dibaca dari JSON `data-page` di halaman depan)
- ILL belum: near.ngo menjawab permintaan otomatis dengan captcha

Foto = foto utama tulisan itu (diberi label "Foto: <situs>"). Tanpa foto: ilustrasi per jenis kegiatan di `public/contoh/`. Jaringan lain (ILL, WLHL) atau situs yang gagal diambil memakai kartu contoh berlabel "Data contoh". Halaman WLHL tidak pernah dibuka.
