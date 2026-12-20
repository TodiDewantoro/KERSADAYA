# Melanjutkan KERSADAYA

Untuk developer yang mengambil alih. Kondisi per 17 Des 2026, malam. Baca ini dulu, lalu [`CLAUDE.md`](../CLAUDE.md) (aturan yang tidak boleh dilanggar).

## Yang mendesak: sebelum 18 Des 06.00 WIB

Analisis AI di server TRACE hanya mengirim halaman pada tanggal di `AI_DAYS` (`deploy/docker-compose.yml`): **18 dan 21 Des**, saat cron 06.00 WIB. Hasilnya baru diambil pada run berikutnya, yaitu 19 dan 22 Des. Kalau 18 Des terlewat, tersisa satu kesempatan sebelum 22 Des.

- [ ] **Cek server TRACE.** Pada 15 Des malam, `trace-app.web.id` dan `kersadaya.trace-app.web.id` timeout dari laptop Todi. Belum diketahui apakah servernya mati atau hanya jaringan itu yang tidak bisa masuk.
- [ ] **Deploy `main` ke TRACE**: `deploy/push.sh trace-server` ([caranya](../deploy/README.md)). Versi ini membawa ekstraksi v3 (tema, tingkat, tahap respons, klasifikasi kasus sensitif). Semua halaman dibaca ulang satu kali. Kalau versi lama yang jalan 18 Des, ketiga data itu tidak terisi.
- [ ] **Cek `ANTHROPIC_API_KEY`** di `~/kersadaya/.env`: nama variabelnya harus persis itu (SDK tidak membaca nama lain), terisi, aktif, dan ada saldonya. Belum pernah diperiksa.
- [x] **Kata kunci respons/rehab/rekon** dari tim program (17 Des) sudah dipasang di satu tempat, `PHASES` (`src/lib/classify.ts`); instruksi AI mengambilnya dari sana. Perlu **ter-deploy sebelum run 18 Des**. Kata umum ("korban", "jalan", "PRB", dan sejenisnya) bobotnya setengah. Minta tim program mengoreksi bila ada yang salah tahap.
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

## Perubahan 17 Des (malam), untuk Aldo

Sudah di `main`, belum di server mana pun. Todi sudah menjalankan analisis AI sekali di lokal: 20 halaman terbaca, 0 dibuang, 6 punya satu kabupaten.

- **Tampilan bagian bawah halaman dirapikan** (dari "Penerima manfaat" sampai footer): kartu penerima manfaat sama tinggi dengan "Lihat sumber" dan "Lihat di peta"; kriteria meteran kebaruan di atas kartu, tanpa meteran "Kunjungan website" per kartu; Pojok Belajar bergiliran antarorganisasi (`inTurns`); celah respons satu kartu per jenis bencana (`gapsByHazard`); matriks "Belum ada judul"; Catatan kritis dikelompokkan menurut siapa yang ditunggu (`WAITING_FOR` di `src/lib/pending.ts`); footer sejajar dengan isi dan "Cara data diperbarui" bisa dibuka.
- **Tanggal** ditulis lewat `shortDate` (`src/lib/data.ts`), hari menurut WIB. Jangan menulis tanggal mentah di komponen.
- **Info jadwal di UI**: `data.ai_status` (kapan AI terakhir membaca, berapa halaman, tanggal berikutnya dari `AI_DAYS`) dibaca dari store, bukan ditulis tetap.
- **Label AI**: kartu ("lokasi dibaca AI"), peta (definisi lapisan), dan kartu sensitif.
- **Satu gaya untuk semua `select` dan `<details>`** ada di `src/app/globals.css` (tanpa layer, sengaja, supaya menang atas utilitas). Komponen baru tidak perlu mengatur caret sendiri.
- **Catatan tahap respons hilang sendiri** begitu ada aksi respons di peta (`settled` di `dashboard.tsx`). Entri `phase` tetap ada di `PENDING` untuk dokumentasi.
- **Tes baru**: `tests/display.test.ts` (urutan Pojok Belajar, `shortDate`, tiap catatan masuk satu kelompok). Saat menambah entri `PENDING`, tambahkan juga ke `WAITING_FOR`, kalau tidak tes gagal.
- **WLHL tersambung** (20 Des): `wlhl.lbhapik.or.id` masuk `SOURCES` (lihat sumber-data.md). Keputusan PM 20 Des: judul cerita boleh tampil **tanpa nama** (AI menulis ulang, `anonymiseTitles` di `pipeline.ts`, lalu diperiksa `safeTitle`; yang gagal tetap judul netral), dan cerita lama (2023 sampai 2024) boleh dibaca AI (`force_sensitive` melewati `KEEP_DAYS`). Akibatnya cerita lama muncul di peta sebagai laporan kasus dengan tanggalnya. Penulisan ulang judul jalan di setiap pembaruan harian (satu panggilan kecil, bukan batch) dan butuh `ANTHROPIC_API_KEY`; halaman ceritanya dibaca dari server WLHL yang lambat, jadi sebagian bisa baru berhasil pada run berikutnya.
- **Direktori OMS LOKADAYA tersambung** (20 Des, `src/lib/oms-directory.ts`): hanya total per provinsi dan isu. Sengaja **bukan** daftar anggota: 373 organisasi mendaftar sendiri, JMK hanya 25 anggota resmi, jadi memakainya di hitungan level kontribusi akan membuat LOKADAYA tampak "Rendah" karena beda jenis, bukan beda kerja (aturan 1). Daftar anggota resmi LOKADAYA tetap menunggu di Catatan kritis. Angka isu (`issues`) sudah dibaca tetapi belum ditampilkan.
- **Sumber baru**: situs regional KSO (`ksosumbagsel`, `ksosumbagut`, `ksotanahpapua`, `ksojawa`, `ksoborneo`, `ksobalinusra`.simpulpfb.id) masuk `SOURCES`; sebagian besar kembar templat, dihapus gandanya lewat `dedupe` (judul + tanggal). Agenda dan publikasi situs itu (`wp-json/wp/v2/agenda`, `/publikasi`) belum dibaca.

Dua keputusan kecil yang belum dijawab PM: kabupaten berisi satu laporan kasus tetap menampilkan hitungannya (tidak ada ambang minimal), dan judul halaman sensitif tampil apa adanya (belum diperiksa nama).

## Konten sensitif (keputusan 17 Des 2026)

Aturan 5 berubah: halaman sensitif dibaca di semua jaringan, tetapi hanya klasifikasi kasus, ringkasan anonim, kabupaten, dan jumlah desa yang disimpan dan tampil. Rinciannya di `CLAUDE.md`. Di kode:
- `CASE_KINDS` (`src/lib/classify.ts`): delapan klasifikasi, disusun dari kata yang dipakai situs LBH APIK dan profil WLHL (118 judul dihitung). Klasifikasi `perdagangan_orang` dan `perkawinan_anak` sengaja tidak ada karena tidak muncul di situs mereka. Minta WLHL mengoreksi daftarnya.
- `checkExtraction` cabang sensitif dan `safeOverview` (`src/lib/extraction.ts`): ringkasan ditolak bila memuat kata berhuruf besar yang bukan tempat atau organisasi, usia, nomor, atau tautan. Pemeriksa ini tidak menangkap semua nama, jadi **periksa hasil nyata setelah run pertama**.
- Peta: lapisan "Laporan kasus" (ketupat ungu), jumlah laporan per kabupaten dengan klasifikasi dan tautan.
- 20 Des: `EXTRACTION_VERSION` naik ke 4. Prompt kini mewajibkan satuan penerima manfaat sama dengan kata di kutipan ("249 paket" tetap "paket", bukan "rumah tangga"). Semua halaman dibaca ulang sekali pada run AI berikutnya (21 Des), jadi harus ter-deploy dulu.
- `EXTRACTION_VERSION` naik ke 3: semua halaman dibaca ulang sekali. **Harus ter-deploy sebelum run AI berikutnya**, kalau tidak halaman sensitif tetap dilewati.
- Teks halaman kini dihapus dari server (`batch-texts.json`) setelah hasil batch diambil.
- Teks halaman sensitif (termasuk nama di dalamnya) dikirim ke Anthropic agar bisa dianonimkan. Ini keputusan PM; pastikan pemilik konten tahu.
- Judul halaman tampil apa adanya dari situs asal. Bila judul memuat nama, nama itu tampil; belum ada pemeriksa untuk judul.
- Sensitif tetap tidak ikut Gabungkan knowledge.

## Fitur yang tampilannya siap, datanya belum

Alasannya tampil di layar dari `src/lib/pending.ts`. **Setelah data datang dan fiturnya jalan**, hapus entrinya dari `PENDING`, `PENDING_EN`, dan `WAITING_FOR`, lalu hapus `<PendingNote id="…">` dan `PendingTag` yang terkait. `npm run typecheck` menunjukkan `PendingNote` yang tertinggal, tetapi tidak `PendingTag`.

| Fitur (`id`) | Menunggu | Yang dikerjakan setelah datang |
| --- | --- | --- |
| Anggota (`members`) | Daftar anggota LOKADAYA, WLHL, ILL, KSO | Isi `src/data/anggota.json`, tanpa ubah kode. Daftar JMK dibaca dari websitenya |
| Tahap respons (`phase`) | Kata kunci dari tim program | Ganti di `SYSTEM_PROMPT` dan `PHASES` (lihat bagian mendesak), jalankan ekstraksi |
| Bencana nasional (`bnpb`) | Akses data BNPB | Sementara, isi `src/data/bencana-nasional.json` manual dengan tautan pengumuman resmi |
| Logo (`logo`) | File resmi dan izin | Simpan di `public/jaringan/`, isi `logo` di `NETWORKS` (`src/lib/data.ts`). **Komponen belum membaca kolom ini**, jadi tampilannya masih harus dibuat, ukurannya sama untuk semua |
| Kunjungan website (`traffic`) | Akses baca Google Analytics tiap jaringan | Pengambil data belum dibuat. Tambahkan meteran per kartu dengan `Gauge` di `src/components/analysis.tsx` |
| Kabar ILL (`ill`) | Izin dari NEAR / ILL | Tambah sumber di `src/lib/partner-activities.ts`. Captcha tidak boleh diakali |
| Kabar WLHL (`wlhl`) | Daftar kegiatan yang boleh tampil | Klasifikasi, ringkasan anonim, dan tautan (aturan 5 baru) |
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
