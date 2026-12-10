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
7. **Riwayat bencana.** Feed BMKG hanya memuat 15 kejadian terbaru. Untuk riwayat 30 hari yang lengkap (dan untuk lensa Makro) perlu penyimpanan atau database. Kapan dan di mana?
8. **Lokasi kegiatan asli.** Tulisan mitra tidak punya kolom kabupaten, jadi kartu asli tidak menampilkan lokasi dan tidak ikut filter provinsi. Mengisinya butuh ekstraksi AI dari isi artikel. Masuk tahap berikutnya?
9. **Porsi LOKADAYA.** Liputan kegiatan lokadaya.id lebih lama dan tanpa foto, sehingga dua kartu LOKADAYA sekarang dari lokadana. Perlu aturan "minimal satu dari tiap situs"? simpulpfb (KSO) juga baru punya 1 tulisan.
10. **Kartu contoh tampil di depan.** Kartu contoh bertanggal karangan (Desember), sehingga muncul sebelum tulisan asli. Selama masa campuran, apakah kartu contoh sebaiknya diletakkan di belakang?
11. **Sumber yang belum jelas**: galangdaya.id (dibangun dengan JavaScript), sadaya.network (pemilik?), sherpa (banyak teks placeholder), oxindash (tidak bisa diakses).
12. **Rumus Indeks 6 pilar** belum ada. Angkanya masih contoh. Siapa yang menetapkan definisi dan sumber tiap pilar?
13. **Lensa Global**: jenis bencana masih berbahasa Indonesia.

## AI dan login

14. **Penting. Kunci Anthropic dan tagihannya.** Gabungkan knowledge belum pernah diuji dengan AI sungguhan. Perlu kunci API dan keputusan siapa yang membayar dan batas pemakaiannya.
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
