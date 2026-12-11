# Keputusan terbuka

Pertanyaan yang muncul selama membangun prototype. Yang ditandai **Penting** sebaiknya diputuskan sebelum KERSADAYA dibuka ke luar tim.

## Hosting dan kepemilikan

1. **Penting. Akun dan paket Vercel.** Saat ini KERSADAYA ada di akun Vercel pribadi (paket Hobby, gratis). Paket Hobby ditujukan untuk penggunaan pribadi dan non-komersial. Untuk deliverable lembaga, perlu diputuskan: pindah ke akun tim atau organisasi (paket Pro, berbayar), dan siapa pemilik akunnya (Penabulu?). Termasuk domain resminya.
2. **Situs induk untuk embed** belum ditentukan. Ini menentukan domain login dan pengaturan iframe.

## Data dan aturan

3. **Gempa di laut.** BMKG menyebut gempa di laut dengan acuan kabupaten terdekat (bisa sampai ±138 km dari pantai). Sekarang gempa itu ditempelkan ke kabupaten acuan tersebut, sehingga kabupaten itu bisa tampil "terdampak" padahal pusat gempanya jauh di laut. Pilihannya: tetap begitu, atau tandai semua gempa laut sebagai "lokasi tidak pasti".
4. **Penting. Izin memakai foto mitra.** Carousel menampilkan foto dokumentasi langsung dari situs mitra (dengan label sumber). Foto kegiatan bisa memuat wajah peserta, termasuk kelompok rentan. Perlu persetujuan mitra? Perlu aturan foto mana yang boleh tampil?
5. **ILL tidak bisa diambil otomatis.** near.ngo memblokir permintaan otomatis dengan captcha. Pilihan: minta NEAR mengizinkan pengambil data KERSADAYA, atau ILL mengirim daftar kegiatan berkala (spreadsheet atau RSS). Siapa yang menghubungi?
6. **JMK lebih rapuh.** Data JMK diambil dari isi halaman depannya. Kalau situs JMK diubah, pengambilan bisa putus (kartu contoh akan muncul lagi). Apakah JMK bisa menyediakan RSS atau API?
7. **Riwayat bencana.** Sudah ditangani tanpa database: cron harian menyimpan kejadian ke `history.json` di Vercel Blob. Perlu: buat Blob store (privat) di proyek Vercel dan isi `BLOB_READ_WRITE_TOKEN`. Siapa pemilik store-nya (ikut #1)?
8. **Lokasi kegiatan asli.** Ekstraksi AI sudah dibangun (lokasi, tenggat, penerima manfaat, sinyal inovasi, tanggapan bencana), tapi belum pernah dijalankan dengan kunci sungguhan. Perlu `ANTHROPIC_API_KEY` di produksi (lihat #14) dan satu kali pemeriksaan hasil oleh manusia sebelum dibuka ke luar tim.
9. **Porsi LOKADAYA.** Liputan kegiatan lokadaya.id lebih lama dan tanpa foto, sehingga dua kartu LOKADAYA sekarang dari lokadana. Perlu aturan "minimal satu dari tiap situs"? simpulpfb (KSO) juga baru punya 1 tulisan.
10. **Kartu contoh tampil di depan.** Kartu contoh bertanggal karangan (Desember), sehingga muncul sebelum tulisan asli. Selama masa campuran, apakah kartu contoh sebaiknya diletakkan di belakang?
11. **Sumber yang belum jelas**: sadaya.network (pemilik?), sherpa (banyak teks placeholder), oxindash (tidak bisa diakses), WLHL (bagian /wlh/ tidak punya daftar cerita: dari mana judul dan tautannya?). galangdaya.id ternyata bisa diambil dan sudah tersambung.
12. **Penting. Rumus Indeks 6 pilar.** Ada draf yang sudah berjalan (`src/lib/index-6.ts`), tampil dengan label "Rumus masih draf". Setiap pilar = hitungan 30 hari terakhir, dibandingkan hanya dengan masa lalunya sendiri:
    - Inovasi: halaman mitra dengan cara kerja baru (Analisis AI).
    - Kolaborasi: kegiatan yang melibatkan 2 organisasi atau lebih (Analisis AI).
    - Kapasitas: materi Pojok Belajar dan agenda yang terbit.
    - Dampak: jumlah **laporan** penerima manfaat (bukan jumlah orang, aturan 2).
    - Agilitas: halaman yang menceritakan tanggapan atas bencana tertentu (Analisis AI).
    - RTM: persentase sumber yang berhasil diperbarui hari ini.

    Perlu keputusan PM: setuju, ubah, atau pakai skala 0–100? Angka akan kecil di awal karena hanya mencakup tulisan yang terbit 30 hari terakhir, dan "vs 30 hari lalu" baru muncul setelah riwayat 30 hari terkumpul.
13. **Lensa Global**: jenis bencana masih berbahasa Indonesia.

## AI dan login

14. **Penting. Kunci Anthropic dan tagihannya.** Gabungkan knowledge dan ekstraksi harian belum pernah diuji dengan AI sungguhan. Perkiraan ekstraksi (Batch API, setengah harga): ±US$1 untuk run pertama (±30 halaman), lalu ±US$3–5 per bulan. Perlu kunci API dan keputusan siapa yang membayar dan batas pemakaiannya.
15. **Login Google.** Perlu OAuth client di Google Cloud (proyek milik lembaga). Siapa pemiliknya?
16. **Ambang keyakinan AI 0,7**: tetap, atau disesuaikan setelah ada data asli?

## Tata kelola repo

17. Aldo (aldocahya) belum ditambahkan sebagai kolaborator GitHub.
18. Repo belum tersambung ke Vercel; deploy masih manual dari laptop.
19. Akun Vercel belum memakai 2FA (verifikasi dua langkah).

## Sudah diputuskan (untuk catatan)

- Urutan lensa Mikro: ticker, pencarian + "Peluang untuk wilayah saya", carousel kegiatan, lalu Indeks.
- Ticker dibuka dengan berita jaringan; satu bencana setelah setiap 2 berita jaringan.
- Carousel tidak berputar otomatis dan tidak berulang.
- Foto: foto asli bila ada, selain itu ilustrasi; WLHL tanpa gambar.
- Captcha tidak diakali.
