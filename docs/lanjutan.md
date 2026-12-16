# Melanjutkan KERSADAYA

Untuk developer yang mengambil alih. Kondisi per 15 Des 2026, malam. Baca ini dulu, lalu [`CLAUDE.md`](../CLAUDE.md) (aturan yang tidak boleh dilanggar).

## Yang mendesak: sebelum 18 Des 06.00 WIB

Analisis AI di server TRACE hanya mengirim halaman pada tanggal di `AI_DAYS` (`deploy/docker-compose.yml`): **18 dan 21 Des**, saat cron 06.00 WIB. Hasilnya baru diambil pada run berikutnya, yaitu 19 dan 22 Des. Kalau 18 Des terlewat, tersisa satu kesempatan sebelum 22 Des.

- [ ] **Cek server TRACE.** Pada 15 Des malam, `trace-app.web.id` dan `kersadaya.trace-app.web.id` timeout dari laptop Todi. Belum diketahui apakah servernya mati atau hanya jaringan itu yang tidak bisa masuk.
- [ ] **Deploy `main` ke TRACE**: `deploy/push.sh trace-server` ([caranya](../deploy/README.md)). Versi ini membawa ekstraksi v2 (tema, tingkat, tahap respons). Kalau versi lama yang jalan 18 Des, ketiga data itu tidak terisi.
- [ ] **Cek `ANTHROPIC_API_KEY`** di `~/kersadaya/.env`: terisi, aktif, dan ada saldonya. Belum pernah diperiksa.
- [ ] **Minta daftar kata kunci respons/rehab/rekon** ke tim program (Nunu, Didi), lalu ganti drafnya di **dua tempat**: baris `disaster_response` di `SYSTEM_PROMPT` (`src/lib/extraction.ts`, ini yang dipakai AI) dan `PHASES` (`src/lib/classify.ts`, cadangan bila AI tidak menyebut tahapnya). Harus ter-deploy sebelum run 18 Des; kalau sesudahnya, naikkan `EXTRACTION_VERSION` supaya halaman dibaca ulang.
- [ ] **19 Des: periksa hasil AI** oleh manusia sebelum ditunjukkan ke klien: lokasi, angka, dan kutipannya.

Tanggal demo diperkirakan sekitar 22 Des, dibaca dari `AI_DAYS`. Pastikan ke Todi.

## Di mana yang berjalan

| Tempat | Versi | Keadaan |
| --- | --- | --- |
| https://kersadaya.vercel.app | Terbaru, deploy 15 Des (kode `cbfdaff`) | Semua halaman sudah dicek di desktop dan 390px |
| https://kersadaya.trace-app.web.id | Belum versi ini | Tidak bisa dijangkau saat dicek |

Push ke `main` **tidak** men-deploy ke mana pun; keduanya manual. Deploy Vercel butuh akses ke akun Vercel Todi. Deploy TRACE butuh alias SSH `trace-server` dan Docker yang menyala; laptop Todi tidak punya akses SSH itu.

Di Vercel belum ada `ANTHROPIC_API_KEY`, `BLOB_READ_WRITE_TOKEN`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, dan `AI_DAYS`. Akibatnya analisis AI, riwayat harian, dan login Google belum jalan di sana. **Kalau kunci AI diisi di Vercel, isi `AI_DAYS` juga**; kosong berarti ekstraksi jalan setiap hari dan biayanya naik.

## Apa yang baru

Halaman disusun ulang setelah rapat klien 13 Des. Rinciannya di [fitur.md](fitur.md), keputusannya di [keputusan-terbuka.md](keputusan-terbuka.md#sudah-diputuskan-untuk-catatan).

- Tingkat Lokal/Regional/Nasional/Global menggantikan lensa, dan sekarang menjadi filter di Potensi Inovasi dan Sinergi. Halaman donor ada di `?lens=donor`; nilai lain membuka halaman utama. Versi Inggris halaman utama ada di `?lang=en`.
- Level tinggi/sedang/rendah per jaringan adalah pengecualian yang disetujui PM atas aturan 1. Jangan ditambah warna merah/hijau atau diurutkan.
- Ticker dan "Aktivitas dan program kolektif" dihapus atas permintaan klien.

## Fitur yang tampilannya siap, datanya belum

Alasannya tampil di layar dari `src/lib/pending.ts`. **Setelah data datang dan fiturnya jalan**, hapus entrinya dari `PENDING`, lalu hapus `<PendingNote id="…">` dan `PendingTag` yang terkait. `npm run typecheck` menunjukkan `PendingNote` yang tertinggal, tetapi tidak `PendingTag`.

| Fitur (`id`) | Menunggu | Yang dikerjakan setelah datang |
| --- | --- | --- |
| Anggota (`members`) | Daftar anggota LOKADAYA, WLHL, ILL, KSO | Isi `src/data/anggota.json`, tanpa ubah kode. Daftar JMK dibaca dari websitenya |
| Tahap respons (`phase`) | Kata kunci dari tim program | Ganti di `SYSTEM_PROMPT` dan `PHASES` (lihat bagian mendesak), jalankan ekstraksi |
| Bencana nasional (`bnpb`) | Akses data BNPB | Sementara, isi `src/data/bencana-nasional.json` manual dengan tautan pengumuman resmi |
| Logo (`logo`) | File resmi dan izin | Simpan di `public/jaringan/`, isi `logo` di `NETWORKS` (`src/lib/data.ts`). **Komponen belum membaca kolom ini**, jadi tampilannya masih harus dibuat, ukurannya sama untuk semua |
| Kunjungan website (`traffic`) | Akses baca Google Analytics tiap jaringan | Pengambil data belum dibuat. Meterannya ada di `src/components/analysis.tsx` |
| Kabar ILL (`ill`) | Izin dari NEAR / ILL | Tambah sumber di `src/lib/partner-activities.ts`. Captcha tidak boleh diakali |
| Kabar WLHL (`wlhl`) | Daftar kegiatan yang boleh tampil | Judul dan tautan saja (aturan 5) |
| Isi PDF (`pdf`) | Dikerjakan setelah demo | Pembaca PDF belum dibuat |

Wilayah kerja di peta, penerima manfaat, dan "Praktik baru" masih data contoh. Ketiganya berganti sendiri setelah ekstraksi AI memberi hasil yang lolos pemeriksaan.

## Tebakan yang perlu dikonfirmasi

| Tebakan | Di mana | Tanya ke |
| --- | --- | --- |
| Pembagian provinsi Sumbagut, Sumbagsel, NTT, Papua | `LANDSCAPES`, `src/lib/classify.ts` | KSO |
| Level anggota: ≥50% tinggi, 20–49% sedang, di bawahnya rendah, minimal 10 berita | `src/components/analysis.tsx` | Todi |
| Kata kunci lima tema | `THEMES`, `src/lib/classify.ts` | Tim program |

## Kekurangan yang sudah diketahui

- Halaman Nasional hampir kosong: belum ada berita mitra yang cocok dengan kata kuncinya.
- JMK hanya menampilkan 4 berita di halaman depannya, jadi level anggotanya belum bisa tampil (butuh 10).
- Di halaman donor, jenis bencana dan kelompok penerima manfaat masih berbahasa Indonesia.
- Kartu kegiatan masih memakai foto dari situs mitra; izinnya belum ada. Banner sudah memakai ilustrasi.
- Gabungkan knowledge dan ekstraksi belum pernah diuji dengan AI sungguhan.

## Mulai bekerja

```bash
git pull
npm ci
cp .env.example .env.local   # kalau belum ada; isi AUTH_SECRET (npx auth secret)
npm run dev
npm run typecheck && npm run lint && npm test && npm run build   # sebelum push
```

- Node versi 24 (`.nvmrc`). Next.js 16 berbeda dari versi lama: baca `AGENTS.md` dulu.
- Kalau memakai Claude Code, hook di `.claude/hooks/` memblokir perintah git yang merusak (misalnya force push). Push biasa boleh.
- Mengubah data yang dibaca AI? Naikkan `EXTRACTION_VERSION` (`src/lib/extraction.ts`) supaya halaman lama dibaca ulang. Ini memakan biaya, maksimal 30 halaman per run.
