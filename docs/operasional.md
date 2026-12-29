# Operasional

## Menjalankan di lokal

```bash
npm install
cp .env.example .env.local     # isi AUTH_SECRET: npx auth secret
npm run dev                    # http://localhost:3000
```

Pemeriksaan sebelum push:

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

## Variabel lingkungan

| Nama | Wajib | Kegunaan |
| --- | --- | --- |
| `AUTH_SECRET` | Ya | Kunci sesi Auth.js |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Untuk login Google | OAuth client; redirect URI `<domain>/api/auth/callback/google` |
| `KERSADAYA_DEV_LOGIN` | Lokal saja | `1` = tombol "Masuk sebagai demo"; selalu mati di produksi |
| `ANTHROPIC_API_KEY` | Untuk Gabungkan knowledge dan ekstraksi harian | Kunci Claude API (di lokal bisa `ant auth login`). Tanpa kunci, pipeline tetap menyimpan riwayat; ekstraksi dilewati |
| `CRON_SECRET` | Ya di produksi | Kunci untuk `/api/refresh` |
| `BLOB_READ_WRITE_TOKEN` | Ya di produksi | Vercel Blob (store privat) untuk riwayat harian dan hasil ekstraksi AI. Kosong di lokal: file disimpan di `.data/` |
| `AI_DAYS` | Tidak | Tanggal WIB (dipisah koma) saat halaman dikirim ke AI. Kosong = setiap hari. Di TRACE diisi di `deploy/docker-compose.yml` |
| `ALERT_WEBHOOK_URL` | Tidak | Tujuan peringatan situs sumber yang mencurigakan ([keamanan.md](keamanan.md)) |
| `KERSADAYA_REFRESH_SECONDS` | Tidak | Umur cache sumber luar, default 86400 |
| `KERSADAYA_HAZARD_DAYS` | Tidak | Jendela "terkini", default 30 |
| `KERSADAYA_CONFIDENCE` | Tidak | Ambang keyakinan AI, default 0,7 |

`.env*` tidak masuk git (`.gitignore`) dan tidak ter-upload ke Vercel (`.vercelignore`), kecuali `.env.example`.

## Deploy (Vercel)

- Proyek: `kersadaya` di akun Vercel "Todi Dewantoro's projects" (paket Hobby).
- URL: https://kersadaya.vercel.app (deploy terakhir: 15 Des 2026)
- Di produksi sudah diisi: `AUTH_SECRET`, `CRON_SECRET`. Belum: `AUTH_GOOGLE_*`, `ANTHROPIC_API_KEY`, `BLOB_READ_WRITE_TOKEN`, `AI_DAYS`.
- Repo GitHub **belum tersambung** ke Vercel, jadi deploy masih manual:

```bash
npx vercel login
npx vercel deploy --prod
```

Agar setiap push ke `main` otomatis ter-deploy: Vercel Dashboard → kersadaya → Settings → Git → Connect, lalu izinkan aplikasi Vercel di GitHub.

Menambah variabel produksi:

```bash
npx vercel env add NAMA production
npx vercel deploy --prod     # variabel baru berlaku setelah deploy ulang
```

## Pemeriksaan otomatis (CI)

Setiap push ke `main` dan setiap pull request menjalankan `.github/workflows/ci.yml`: typecheck, lint, test, build. Di lokal:

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

Test (`tests/`, Vitest) memeriksa aturan wajib PM (kutipan memuat angka, ambang keyakinan, penerima manfaat tidak dijumlah, kode wilayah tingkat kabupaten, konten sensitif hanya klasifikasi dan ringkasan anonim, tidak masuk Gabungkan, label data contoh) dan pengurai sumber mitra.

## Server TRACE (sementara, untuk demo)

Selain Vercel, KERSADAYA bisa berjalan di server TRACE di `https://kersadaya.trace-app.web.id`. Lihat [deploy/README.md](../deploy/README.md).

## Pembaruan harian

- Jadwal: `vercel.json`, `0 23 * * *` (06.00 WIB). Cek: `npx vercel crons ls`.
- Jalankan sekarang: `npx vercel crons run /api/refresh`.
- Panggilan tanpa kunci ditolak (401). Jawaban sukses memuat `hazards_fetched_at`, `activities_fetched_at`, jumlah kegiatan asli, `ai` (`collected`, `submitted`, `pending`, atau `error`), dan `sources_down`.
- Batas waktu route 300 detik (`maxDuration`).
- Ekstraksi AI punya jeda satu hari: halaman dikirim hari ini, hasilnya diambil pada run besok.
- Uji lokal tanpa biaya AI: `CRON_SECRET=x ANTHROPIC_API_KEY=palsu npm run dev`, lalu `curl -H "Authorization: Bearer x" localhost:3000/api/refresh`. Hasilnya di `.data/`.

## Feed tenggat

- `/feed/tenggat.ics` (kalender) dan `/feed/tenggat.xml` (RSS). Per provinsi: `?provinsi=72` (kode Kemendagri). Butir nasional selalu ikut.
- Hanya butir asli yang punya tenggat atau tanggal mulai; data contoh tidak pernah masuk feed.

## Membangun ulang data peta

Dari folder `kabupaten` repo [cahyadsn/wilayah_boundaries](https://github.com/cahyadsn/wilayah_boundaries) (file `*kab_*.sql`):

```bash
python3 -I scripts/build-kabupaten.py <folder-sql>   # -> src/data/kabupaten.json
python3 -I scripts/build-peta.py                     # -> src/data/peta.json
```

## Menambah sumber kegiatan WordPress

Tambahkan entri di `SOURCES` (`src/lib/partner-activities.ts`): jaringan, alamat situs, filter kategori (`categories=<id>`), dan jenis kegiatan. Daftar kategori: `<situs>/wp-json/wp/v2/categories`.
