# Operasional

## Menjalankan di lokal

```bash
npm install
cp .env.example .env.local     # isi AUTH_SECRET: npx auth secret
npm run dev                    # http://localhost:3000
```

Pemeriksaan sebelum push:

```bash
npm run typecheck && npm run lint && npm run build
```

## Variabel lingkungan

| Nama | Wajib | Kegunaan |
| --- | --- | --- |
| `AUTH_SECRET` | Ya | Kunci sesi Auth.js |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Untuk login Google | OAuth client; redirect URI `<domain>/api/auth/callback/google` |
| `KERSADAYA_DEV_LOGIN` | Lokal saja | `1` = tombol "Masuk sebagai demo"; selalu mati di produksi |
| `ANTHROPIC_API_KEY` | Untuk Gabungkan knowledge | Kunci Claude API (di lokal bisa `ant auth login`) |
| `CRON_SECRET` | Ya di produksi | Kunci untuk `/api/refresh` |
| `KERSADAYA_REFRESH_SECONDS` | Tidak | Umur cache sumber luar, default 86400 |
| `KERSADAYA_HAZARD_DAYS` | Tidak | Jendela "terkini", default 30 |
| `KERSADAYA_CONFIDENCE` | Tidak | Ambang keyakinan AI, default 0,7 |

`.env*` tidak masuk git (`.gitignore`) dan tidak ter-upload ke Vercel (`.vercelignore`), kecuali `.env.example`.

## Deploy (Vercel)

- Proyek: `kersadaya` di akun Vercel "Todi Dewantoro's projects" (paket Hobby).
- URL: https://kersadaya.vercel.app
- Di produksi sudah diisi: `AUTH_SECRET`, `CRON_SECRET`. Belum: `AUTH_GOOGLE_*`, `ANTHROPIC_API_KEY`.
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

## Pembaruan harian

- Jadwal: `vercel.json`, `0 23 * * *` (06.00 WIB). Cek: `npx vercel crons ls`.
- Jalankan sekarang: `npx vercel crons run /api/refresh`.
- Panggilan tanpa kunci ditolak (401). Jawaban sukses memuat `hazards_fetched_at`, `activities_fetched_at`, dan jumlah kegiatan asli.

## Membangun ulang data peta

Dari folder `kabupaten` repo [cahyadsn/wilayah_boundaries](https://github.com/cahyadsn/wilayah_boundaries) (file `*kab_*.sql`):

```bash
python3 -I scripts/build-kabupaten.py <folder-sql>   # -> src/data/kabupaten.json
python3 -I scripts/build-peta.py                     # -> src/data/peta.json
```

## Menambah sumber kegiatan WordPress

Tambahkan entri di `SOURCES` (`src/lib/partner-activities.ts`): jaringan, alamat situs, filter kategori (`categories=<id>`), dan jenis kegiatan. Daftar kategori: `<situs>/wp-json/wp/v2/categories`.
