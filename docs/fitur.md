# Fitur

Semua halaman publik. Login hanya untuk Gabungkan knowledge. Setiap layar diuji di lebar 390px dan dengan `prefers-reduced-motion`.

## Halaman dan tingkat

Halaman utama ada dalam dua bahasa dengan susunan yang sama: Indonesia (`/`) dan English (`/?lang=en`), dipilih lewat tombol di header. Teks kedua bahasa ditulis berdampingan di komponennya (`tr` di `src/lib/lang.ts`). Judul dan ringkasan dari situs jaringan tidak diterjemahkan. Di halaman English, peran Dana tidak ditawarkan (aturan 10).

Halaman donor terpisah, berbahasa Inggris, di `?lens=donor`; tautannya ada di footer halaman English.

Tingkat Lokal/Regional/Nasional/Global sekarang menjadi filter "Tingkat" di Potensi Inovasi dan Sinergi:

| Tingkat | Isi |
| --- | --- |
| Lokal | Kegiatan per jaringan |
| Regional | Lintas jaringan atau satu lanskap (Sumbagut, Sumbagsel, NTT, Papua). Pembagian provinsinya sementara, menunggu KSO |
| Nasional | Kebijakan, dialog, agenda, dan bencana nasional |
| Global | Kegiatan di luar Indonesia atau bersama mitra internasional |

Tingkat ditentukan dari kata di judul dan ringkasan (`src/lib/classify.ts`), lalu dari analisis AI bila sudah ada.

Halaman donor berisi kebutuhan dan kapasitas serta celah cakupan, tanpa tombol donasi atau kontak.

## Halaman utama, urutan dari atas

Latar tiap bagian berbeda, tetapi satu keluarga warna biru (`Band` di `dashboard.tsx`). Warnanya hiasan, tidak terkait jaringan atau tingkat.

1. **Header**: nama, badge "Sebagian ilustrasi", "Diperbarui … WIB", pilihan bahasa.
2. **Banner**: agenda belajar, pengetahuan baru, kabar jaringan, satu bencana terkini; paling banyak tujuh. Tiap slide punya ilustrasi sendiri (`public/banner/`). Berganti tiap 7 detik mengikuti garis progres, bisa dijeda, berhenti saat disorot, diam bila pengguna memilih kurangi gerakan. Memakai ilustrasi sampai ada izin foto.
3. **Pengantar**: mantra, satu kalimat tentang KERSADAYA, lima jaringan. Klik nama jaringan membuka profil singkat (`src/data/profil-jaringan.json`) dengan tautan ke situsnya.
4. **Pencarian** (peluang, kegiatan, materi, pilihan provinsi) dan **Etalase per jaringan**: pilih jaringan, lihat kegiatannya. Halaman sensitif (misalnya Cerita Perempuan WLHL) tampil dengan judul (untuk WLHL: judul netral), klasifikasi kasus, ringkasan anonim, dan tautan ke aslinya; tanpa foto, nama, atau detail kasus. Sebelum halamannya dibaca AI, hanya judul dan tautan.
5. **Peta** (514 kabupaten/kota): lapisan wilayah kerja (kabupaten yang ada kegiatan jaringan atau aksi respons, rehabilitasi, rekonstruksi), bencana 30 hari, respons jaringan (aksi kategori respons dari semua jaringan; tahap respons 30 hari, rehabilitasi dan rekonstruksi 1 tahun, atau semua tahap), dan laporan kasus; filter jaringan. Daratan hijau dan laut biru, tanpa arti; yang bermakna hanya penanda di atasnya. Gempa di bawah M5 tampil tetapi tidak dihitung perlu respons. Kartu ringkas muncul saat sorot (titik terdekat dalam 14 px yang dipilih, bukan yang kebetulan menimpa), bertahan 0,7 detik setelah pointer pergi, dan **disematkan** oleh klik atau ketuk sampai tombol Tutup, Escape, atau klik di ruang kosong peta. Dengan satu jaringan terpilih, kata "belum ada jaringan" menyebut jaringan itu. Di bawahnya ada daftar semua bencana 30 hari dan tautan BMKG serta Geoportal BNPB.
6. **Penerima manfaat (dilaporkan)**: satu kartu per laporan, tidak dijumlah lintas jaringan. "Lihat sumber" membuka kutipan dan tautannya, "Lihat di peta" membuka kabupatennya.
7. **Gambaran umum kerja jaringan**: kebaruan isi website (meteran; tinggi ≤30 hari, sedang 31–90, rendah >90, dijelaskan di atas kartu), tema utama, respons bencana. Kunjungan website cukup satu catatan di bawah kartu sampai aksesnya ada. Kriteria sama untuk semua, urutan bergiliran, tanpa merah/hijau.
8. **Gambaran umum kontribusi kerja jaringan**: anggota yang tersebut di website. Untuk LOKADAYA ada angka cakupan "N OMS terdaftar di direktori LOKADAYA, di M provinsi" dengan rincian per provinsi (`OmsStat`); itu bukan daftar anggota resmi dan tidak dipakai untuk level. Layar donor menampilkan angka yang sama dan provinsi yang belum punya OMS terdaftar. Level tampil setelah minimal 10 berita terbaca (tinggi ≥50% anggota, sedang 20–49%, rendah <20%).
9. **Pojok Belajar 1.2.3c**: tiga pilihan (kategori A–G, pengampu utama, tema) dengan jumlah, tombol Bagikan. Organisasi tampil bergiliran (`inTurns`), yang asli sebelum ilustrasi, supaya satu jaringan tidak memenuhi layar pertama. Kategori H "Ruang keputusan" tidak ditampilkan.
10. **Potensi Inovasi dan Sinergi**: filter Tingkat, celah respons (satu kartu per jenis bencana: daftar kabupaten dan materi yang bisa dipelajari), potensi pengayaan (tema × konteks; "Belum ada judul" berarti celah), tema yang ditulis dua jaringan atau lebih, praktik baru.
11. **Ruang Sinergi**: agenda akan datang dan yang sudah berlangsung (1 tahun). "Ambil peran" (peserta, narasumber, pengetahuan, dana) membuka halaman penyelenggara; KERSADAYA tidak menyimpan data pribadi.
12. **Catatan kritis**: fitur yang tampilannya sudah siap tetapi menunggu data, satu baris per hal, dikelompokkan menurut siapa yang ditunggu (`WAITING_FOR`). Isinya di `src/lib/pending.ts`; catatan tahap respons hilang sendiri begitu ada aksi di peta; hapus entrinya dan pemakaiannya saat data datang. Di sini juga satu-satunya keterangan bahwa sebagian informasi diringkas dengan bantuan AI.
13. **Footer**: strip 5 aktor sama besar, status sumber, "Cara data diperbarui" (bisa dibuka), atribusi BMKG dan GDACS.

Tanggal di semua layar ditulis lewat `shortDate` (`src/lib/data.ts`), contoh "29 Sep 2026", menurut hari WIB.

## Gabungkan knowledge (`/gabungkan`)

- Login Google (Auth.js). Di lokal ada "Masuk sebagai demo" (`KERSADAYA_DEV_LOGIN=1`, tidak pernah aktif di produksi).
- Pilih 2–5 modul Pojok Belajar, isi wilayah dan kelompok sasaran. Claude (`claude-opus-5-5`) menyusun secara streaming dengan urutan: Persamaan, Perbedaan dan alasannya, Yang bisa diadaptasi, Risiko, Sumber. Setiap klaim diberi catatan kaki ke modul dan organisasi pemiliknya.
- Hasil hanya terlihat oleh pengguna, tidak disimpan di server. Label: "Disusun AI dari pengetahuan milik organisasi asal. Hanya terlihat oleh Anda."
- "Tampilkan hasil contoh" (`src/data/merge-fallback.json`) untuk presentasi atau saat AI tidak tersedia.
- Belum pernah diuji dengan AI sungguhan (belum ada kunci API); jalur hasil contoh dan pesan galat sudah diuji.

## Embed (`/embed`)

Tampilan yang sama untuk iframe. Halaman mengirim tingginya ke induk:

```js
window.addEventListener("message", (e) => {
  if (e.data?.type === "kersadaya:height") iframe.style.height = e.data.height + "px";
});
```

Tautan login di dalam iframe dibuka di tab baru (cookie pihak ketiga diblokir browser).

- Peta (20 Des): di layar sempit peta selebar 640 px dan bisa digeser ke samping (ada petunjuk). Kalau tahap yang dipilih kosong tetapi ada aksi respons yang terbaca dan sudah lewat batas waktu tahapnya, keterangan di atas peta menyebut jumlahnya (`response_expired` di `dashboard.ts`).
