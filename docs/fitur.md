# Fitur

Semua halaman publik. Login hanya untuk Gabungkan knowledge. Setiap layar diuji di lebar 390px dan dengan `prefers-reduced-motion`.

## Tingkat dan halaman donor

Pilih lewat `?lens=lokal|regional|nasional|global|donor` (default `lokal`). Tautan lama `mikro`, `meso`, `makro` diarahkan ke `lokal`, `regional`, `nasional`. Tautan lama `global` sekarang membuka tingkat Global, bukan halaman donor.

| Tingkat | Isi |
| --- | --- |
| Lokal | Halaman utama, kegiatan per jaringan |
| Regional | Lintas jaringan atau satu lanskap (Sumbagut, Sumbagsel, NTT, Papua). Pembagian provinsinya sementara, menunggu KSO |
| Nasional | Kebijakan, dialog, agenda, dan bencana nasional |
| Global | Kegiatan di luar Indonesia atau bersama mitra internasional |
| Halaman donor (bahasa Inggris) | Kebutuhan dan kapasitas, celah cakupan; tanpa tombol donasi atau kontak |

Tingkat ditentukan dari kata di judul dan ringkasan (`src/lib/classify.ts`), lalu dari analisis AI bila sudah ada.

## Halaman utama (Lokal), urutan dari atas

1. **Header**: nama, badge "Sebagian data contoh", "Diperbarui … WIB", pilihan tingkat, tautan "For donors".
2. **Banner**: agenda belajar, pengetahuan baru, kabar jaringan, satu bencana terkini. Berganti tiap 7 detik, bisa dijeda, berhenti saat disorot, diam bila pengguna memilih kurangi gerakan. Memakai ilustrasi sampai ada izin foto.
3. **Pengantar**: mantra, satu kalimat tentang KERSADAYA, lima jaringan sebagai tautan.
4. **Pencarian** (peluang, kegiatan, materi, pilihan provinsi) dan **Etalase per jaringan**: pilih jaringan, lihat kegiatannya. WLHL judul dan tautan saja.
5. **Peta** (514 kabupaten/kota): lapisan wilayah kerja, bencana 30 hari, dan respons (respons 30 hari, rehabilitasi dan rekonstruksi 1 tahun), filter jaringan. Satu warna netral untuk "tidak ada catatan"; bedanya dijelaskan di panel detail. Gempa di bawah M5 tampil tetapi tidak dihitung perlu respons.
6. **Penerima manfaat (dilaporkan)**: per sumber, tidak dijumlah lintas jaringan, "Lihat di peta" membuka kabupatennya.
7. **Analisis kerja jaringan**: kebaruan isi website (tinggi ≤30 hari, sedang 31–90, rendah >90), kunjungan website, tema utama, respons bencana. Kriteria sama untuk semua, urutan bergiliran, tanpa merah/hijau.
8. **Analisis kontribusi anggota jaringan**: anggota yang tersebut di website. Level tampil setelah minimal 10 berita terbaca (tinggi ≥50% anggota, sedang 20–49%, rendah <20%).
9. **Pojok Belajar 1.2.3c**: kategori A–H dengan jumlah, filter tema, tombol Bagikan.
10. **Potensi Inovasi dan Sinergi**: celah respons, tema × konteks yang belum punya modul, tema yang ditulis dua jaringan atau lebih, praktik baru (Analisis AI).
11. **Ruang Sinergi**: agenda akan datang dan yang sudah berlangsung (1 tahun). "Ambil peran" (peserta, narasumber, pengetahuan, dana) membuka halaman penyelenggara; KERSADAYA tidak menyimpan data pribadi.
12. **Belum aktif dan alasannya**: delapan fitur yang tampilannya sudah siap tetapi menunggu data. Isinya di `src/lib/pending.ts`; hapus entrinya dan pemakaiannya saat data datang.
13. **Footer**: strip 5 aktor sama besar, status sumber, atribusi BMKG dan GDACS.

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
