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
11. **Sumber yang belum jelas**: sadaya.network (pemilik?), sherpa (banyak teks placeholder), oxindash (tidak bisa diakses), WLHL (jawabannya: situs sendiri di wlhl.lbhapik.or.id, ditemukan 20 Des dan sudah tersambung; PM 20 Des: judul cerita tanpa nama, cerita lama boleh dibaca AI). galangdaya.id ternyata bisa diambil dan sudah tersambung.
12. **Indeks 6 pilar diganti** (masukan tim data): RTM diwujudkan oleh peta bencana dan aktivitas jaringan, Dampak oleh infografis penerima manfaat, Inovasi oleh Gabungkan knowledge (modul baru dari kekuatan dan kelemahan modul beberapa jaringan). Di landing page, tempat Indeks diisi panel **Jaringan**: keaktifan website, anggota yang tersebut di website, dan respons bencana, per jaringan, dibandingkan hanya dengan masa lalunya sendiri, urutan bergiliran harian (aturan 1). Bentuk Kolaborasi, Kapasitas, dan Agilitas masih perlu dicari bersama.
13. **Halaman donor**: jenis bencana dan kelompok penerima manfaat masih berbahasa Indonesia.

## AI dan login

14. **Penting. Kunci Anthropic dan tagihannya.** Gabungkan knowledge dan ekstraksi harian belum pernah diuji dengan AI sungguhan. Perkiraan ekstraksi (Batch API, setengah harga): ±US$1 untuk run pertama (±30 halaman), lalu ±US$3–5 per bulan. Perlu kunci API dan keputusan siapa yang membayar dan batas pemakaiannya.
15. **Login Google.** Perlu OAuth client di Google Cloud (proyek milik lembaga). Siapa pemiliknya?
16. **Ambang keyakinan AI 0,7**: tetap, atau disesuaikan setelah ada data asli?

## Tata kelola repo

17. Aldo (aldocahya) belum ditambahkan sebagai kolaborator GitHub.
18. Repo belum tersambung ke Vercel; deploy masih manual dari laptop.
19. Akun Vercel belum memakai 2FA (verifikasi dua langkah).

## Sudah diputuskan (untuk catatan)

Disetujui PM 15 Des 2026, setelah rapat klien 13 Des (menggantikan keputusan lama yang berbeda):

- Level tinggi/sedang/rendah per jaringan dengan kriteria tetap; nama panel "Analisis kerja jaringan".
- Tingkat Lokal/Regional/Nasional/Global menggantikan lensa; halaman donor terpisah.
- Ticker dan "Aktivitas dan program kolektif" dihapus; banner memakai ilustrasi.
- Peta: lapisan wilayah kerja dan respons; satu warna netral; hanya gempa M5+ dihitung perlu respons; respons 30 hari, rehab dan rekon 1 tahun.
- Ambil peran membuka halaman penyelenggara; peran Dana tidak ada di halaman donor; demo hanya punya tombol Bagikan.

Masukan rapat 16 Des 2026, sudah dikerjakan:

- Tingkat dipindah dari header ke filter di Potensi Inovasi dan Sinergi; header berisi pilihan bahasa.
- "Data contoh" ditulis "Ilustrasi" di layar. Judul baru: Gambaran umum kerja jaringan, Gambaran umum kontribusi kerja jaringan, Potensi pengayaan, Catatan kritis. Tema "gender" menjadi "Penguatan GEDSI".
- Tautan BMKG membuka halaman web, bukan berkas JSON.
- Peta: daratan hijau dan laut biru, menggantikan abu-abu.
- English adalah halaman yang sama dalam bahasa Inggris (`?lang=en`), bukan lagi halaman donor.

**Menunggu persetujuan PM:** label AI per bagian diganti satu kalimat di Catatan kritis. Aturan "Label AI output as AI" di `CLAUDE.md` belum diubah.

Peta dan sumber, 17 Des 2026:

- Kata kunci tiga tahap (respons, rehabilitasi, rekonstruksi; Indonesia dan Inggris) dari tim program, dipasang di `PHASES`.
- Wilayah kerja jaringan = kabupaten yang ada kegiatan jaringan atau aksi respons, rehabilitasi, rekonstruksi. Respons jaringan = aksi dalam kategori respons dari semua jaringan, menurut tahap (ada pilihan "Semua tahap").
- Data diambil juga dari situs anak tiap jaringan. Ditemukan enam situs regional KSO. Belum ditemukan situs anak untuk JMK, LOKADAYA, WLHL, dan ILL selain yang sudah dipakai.

Konten sensitif, diputuskan PM 17 Des 2026 (menggantikan aturan "hanya judul dan tautan"):

- Dibaca di semua jaringan. Yang disimpan dan tampil: judul, ringkasan anonim, klasifikasi kasus, kabupaten, jumlah desa (bukan nama), dan tautan ke halaman asli.
- Nama korban anonim; detail kasus tidak tampil; kata "penyintas" boleh dipakai. Tanpa foto dan tanpa kutipan.
- Kasus tampil di peta sebagai jumlah per kabupaten beserta klasifikasinya.
- Daftar klasifikasi disusun dari situs LBH APIK dan profil WLHL; perlu dikoreksi WLHL.
- Belum diputuskan: pemeriksaan nama pada judul halaman, dan batas jumlah minimal agar kasus di kabupaten kecil tidak membuat orang dikenali.

Masih berlaku:

- Carousel kegiatan tidak berputar otomatis (banner berputar, dengan tombol jeda).
- Foto: foto asli bila ada, selain itu ilustrasi; WLHL tanpa gambar.
- Captcha tidak diakali.

## Masukan bos dan tim (Des 2026)

- **Daftar anggota resmi tiap jaringan.** "Anggota tersebut di website" butuh daftar nama organisasi anggota dari setiap jaringan. Isi di `src/data/anggota.json`. Sampai daftar datang, panel menampilkan "Daftar anggota resmi belum diterima". Siapa yang meminta ke jaringan?
- **Logo resmi.** Identitas jaringan menampilkan nama dulu, karena logo yang ada di website tidak semuanya jelas milik jaringan (mis. KSO dan Simpul PFB, WLHL di situs LBH APIK). Minta file logo resmi dan izin pakainya, simpan di `public/jaringan/`, isi `logo` di `NETWORKS` (`src/lib/data.ts`). Semua jaringan tampil dengan ukuran yang sama.
- **Keaktifan = frekuensi terbit**, bukan engagement. Data kunjungan hanya dimiliki pemilik website. Bila jaringan memberi akses Google Analytics, bisa ditambah kemudian.
- **Nama lengkap KSO** perlu dikonfirmasi (sementara "KSO · Simpul PFB").

