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
| Indeks 6 pilar, aktivitas, penerima manfaat, wilayah kerja, Pojok Belajar, sinyal inovasi | Contoh |
| Gabungkan knowledge (AI) | Dibangun; di produksi belum bisa dipakai (login Google dan kunci Anthropic belum diatur) |
| Deploy | Vercel, cron harian 06.00 WIB |
