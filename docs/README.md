# Dokumentasi KERSADAYA

Prototype bursa pengetahuan dan sumber daya untuk 5 jaringan: LOKADAYA, JMK, WLHL, ILL, KSO. Deliverable 1.2.3c (Penabulu-Oxfam), dibangun di atas konsep ILRH.

- Produksi: https://kersadaya.vercel.app (embed: `/embed`, gabungkan knowledge: `/gabungkan`)
- Repo: https://github.com/TodiDewantoro/KERSADAYA
- Aturan proyek yang mengikat: [`CLAUDE.md`](../CLAUDE.md)

| Dokumen | Isi |
| --- | --- |
| [fitur.md](fitur.md) | Apa yang sudah dibangun per lensa dan per modul, dan aturan yang diterapkan |
| [sumber-data.md](sumber-data.md) | Setiap sumber data: asli atau contoh, cara ambil, batasannya |
| [arsitektur.md](arsitektur.md) | Stack, struktur folder, alur data, cache dan pembaruan harian |
| [operasional.md](operasional.md) | Menjalankan lokal, variabel lingkungan, deploy Vercel, cron, membangun ulang peta |
| [keputusan-terbuka.md](keputusan-terbuka.md) | Pertanyaan dan keputusan yang perlu dibahas tim |

## Status singkat (10 Des 2026)

| Bagian | Status |
| --- | --- |
| Lensa Mikro | Lengkap (data campuran asli dan contoh) |
| Lensa Global (donor, bahasa Inggris) | Lengkap (data campuran) |
| Lensa Meso, Makro | "Segera hadir" |
| Data bencana (BMKG, GDACS) | **Asli**, diperbarui harian |
| Kegiatan jaringan LOKADAYA, KSO, JMK | **Asli** (judul, tanggal, tautan, foto), diperbarui harian |
| Kegiatan ILL, WLHL | Contoh |
| Ticker (hibah lokadana, agenda lokadaya, galang dana), Pojok Belajar (pustaka lokadaya, sadaya) | **Asli**, sisanya contoh berlabel |
| Tenggat terdekat + feed RSS/iCal per provinsi | **Asli** |
| Riwayat harian (bencana, status sumber, Indeks) | Dibangun, tersimpan di Vercel Blob; butuh `BLOB_READ_WRITE_TOKEN` di produksi |
| Ekstraksi AI (lokasi, tenggat hibah, penerima manfaat, sinyal inovasi, tanggapan bencana) | Dibangun; belum dijalankan dengan kunci sungguhan |
| Panel Jaringan (keaktifan, anggota tersebut, respons bencana) | Asli dari run harian; anggota menunggu daftar resmi, respons bencana menunggu ekstraksi AI |
| Pengantar KERSADAYA + identitas jaringan tertaut | Dibangun (teks, tanpa diagram); logo menunggu file resmi |
| Peta: filter per jaringan | Dibangun; wilayah kerja dari Analisis AI setelah ekstraksi pertama (sebelumnya contoh) |
| Indeks 6 pilar | Dihapus dari landing page (masukan tim data) |
| Aktivitas per bulan, wilayah kerja | Contoh |
| Gabungkan knowledge (AI) | Dibangun; di produksi belum bisa dipakai (login Google dan kunci Anthropic belum diatur) |
| Deploy | Vercel, cron harian 06.00 WIB |
