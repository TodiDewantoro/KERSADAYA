# Fitur

Semua halaman publik. Login hanya untuk Gabungkan knowledge. Setiap layar diuji di lebar 390px dan dengan `prefers-reduced-motion`.

## Lensa

Pilih lewat `?lens=mikro|meso|makro|global` (default `mikro`).

| Lensa | Untuk | Bahasa | Status |
| --- | --- | --- | --- |
| Mikro | Organisasi anggota | Indonesia | Lengkap |
| Meso | Jaringan dan simpul wilayah | Indonesia | Segera hadir |
| Makro | Nasional | Indonesia | Segera hadir |
| Global | Donor, mitra internasional | Inggris | Lengkap |

## Lensa Mikro, urutan dari atas

1. **Header**: nama, badge "Data contoh", "Diperbarui … WIB", pilihan lensa.
2. **Ticker** (kabar terkini): peluang, agenda, sumber daya baru, bencana. Berita jaringan di depan; satu berita bencana setelah setiap 2 berita jaringan. Berhenti saat disorot; statis bila pengguna memilih kurangi gerakan.
3. **Pencarian**: satu kotak untuk peluang, kegiatan, dan materi belajar, plus pilihan provinsi "Peluang untuk wilayah saya". Peluang nasional selalu ikut tampil.
4. **Carousel "Kegiatan terbaru jaringan"**: 2 kegiatan terbaru per jaringan, urutan bergiliran antar jaringan (tidak ada jaringan yang mendominasi, gaya kartu sama untuk semua).
   - Foto: foto asli dari halaman kegiatan bila ada (label "Foto: <situs>"), selain itu ilustrasi per jenis kegiatan.
   - WLHL: judul dan tautan saja, tanpa gambar, halamannya tidak pernah dibuka.
   - Kartu contoh berlabel "Data contoh". Tertulis "Dari situs mitra, diperbarui …".
   - Aksesibel: tombol sebelumnya/berikutnya, penanda per kartu (yang aktif lebih lebar, bukan hanya beda warna), pengumuman "Kegiatan N dari M" untuk pembaca layar, tidak berputar otomatis.
5. **Jaringan** (menggantikan Indeks 6 pilar): satu kartu per jaringan dengan keaktifan website (terbitan 30 hari), anggota yang tersebut di website dibanding daftar resmi, dan respons bencana (wilayah kerja yang terdampak dan yang sudah ada kabar jaringan sesudah kejadian). Hanya dibandingkan dengan masa lalu jaringan itu sendiri, urutan bergiliran harian, tanpa warna merah/hijau. Paling atas halaman, **Pengantar**: mantra, satu kalimat tentang KERSADAYA, dan lima jaringan sebagai tautan ke websitenya (tanpa diagram).
6. **Peta wilayah kerja dan bencana** (SVG per kabupaten/kota, 514 wilayah):
   - Teal = ada kegiatan jaringan, putih = tidak ada kegiatan, abu-abu = belum ada data (dibedakan dengan sengaja).
   - Titik oranye = bencana 30 hari di lokasi kejadian. Garis tepi oranye = terdampak bencana tapi belum ada jaringan tercatat.
   - Sorot titik: kartu ringkasan (wilayah: provinsi, jaringan, bencana 30 hari; bencana: jenis, waktu WIB, lokasi, sumber). Bisa disorot, tutup dengan Esc.
   - Klik wilayah atau titik: panel detail. Daftar "Wilayah dengan catatan" untuk keyboard.
   - "Lokasi tidak pasti (N)": kejadian yang tidak bisa dipetakan ke satu kabupaten.
7. **Aktivitas dan program kolektif**: grafik per bulan dengan laci sumber.
8. **Penerima manfaat (dilaporkan)**: per sumber, "dilaporkan oleh N sumber", tidak pernah dijumlah lintas jaringan. Fakta yang kutipannya tidak memuat angkanya dibuang; keyakinan AI di bawah 0,7 ditahan.
9. **Pojok Belajar 1.2.3c** dengan tautan ke Gabungkan knowledge.
10. **Sinyal inovasi (Analisis AI)**: menampilkan "N sumber · keyakinan AI 0,86". Di bawah 0,7 ditahan dan disebut jumlahnya.
11. **Footer**: strip 5 aktor sama besar, status sumber ("tidak terjangkau sejak N hari"), atribusi BMKG dan GDACS.

## Lensa Global

Bahasa Inggris, untuk penyaringan donor. Tidak ada tombol donasi atau kontak.

- Kabupaten terdampak bencana tanpa jaringan tercatat (jumlah dan daftarnya).
- Provinsi dengan aktivitas, sumber daya per jenis, peta yang sama.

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
