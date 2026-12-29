# Keamanan: penyaring konten dan peringatan

Dibuat 29 Des 2026. KERSADAYA menampilkan apa yang terbit di situs sumber, jadi situs sumber yang disusupi tidak boleh ikut terbawa ke layar. Jangan menulis nama situs yang sedang bermasalah di repo ini.

## Alur

Semua data dari luar lewat `safeFetch` (`src/lib/safe-fetch.ts`), lalu `screen` (`src/lib/guard.ts`), baru disimpan, dikirim ke AI, atau ditampilkan. Jangan memakai `fetch` langsung untuk sumber luar.

| Lapisan | Yang dilakukan |
| --- | --- |
| Pengambilan | Hanya `https` ke domain di `TRUSTED`; setiap pengalihan diperiksa ulang; maksimal 8 MB; jenis berkas selain teks, HTML, JSON, dan XML ditolak |
| Isi | Judul, ringkasan, dan isi tulisan diperiksa: judi, konten dewasa, spam, tanda diretas, kode serangan (termasuk SQL dan skrip), teks yang mencoba mengendalikan AI |
| Kode tersembunyi | Tautan judi, skrip berbahaya, berkas program, pengalihan otomatis |
| Tautan dan foto | Hanya domain di `TRUSTED` |
| AI | Isi halaman ditandai sebagai data, bukan perintah; keluaran AI disaring lagi |
| Browser | Content-Security-Policy dan header lain di `next.config.ts` |

**Ditahan** (`block`): tidak tampil dan dilaporkan. **Periksa** (`watch`): tetap tampil, tetapi dilaporkan supaya dilihat manusia.

KERSADAYA tidak memakai database SQL, jadi SQL injection tidak punya sasaran di sini. Polanya tetap diperiksa karena menandakan situs sumber sedang diserang.

## Peringatan

Dijalankan setiap pembaruan harian (`src/lib/guard-run.ts`), termasuk memeriksa halaman depan tiap situs dan jumlah tulisan yang turun mendadak. Disimpan di `guard.json`. Satu masalah dikirim sekali, dan dikirim lagi bila hilang lalu muncul kembali.

- **Kirim ke chat:** isi `ALERT_WEBHOOK_URL` dengan webhook Slack atau Discord, atau alamat bot Telegram `https://api.telegram.org/bot<token>/sendMessage?chat_id=<id>`. Alamat ini rahasia. Kosong: peringatan hanya disimpan dan dicatat di log.
- **Lihat semua:** `curl -H "Authorization: Bearer $CRON_SECRET" https://<domain>/api/alerts`

Peringatan tidak pernah tampil di halaman publik. Untuk cerita sensitif, judul dan alamatnya tidak ditulis di peringatan (aturan 5).

## Bila ada peringatan

1. Jangan buka alamatnya. Kabari pengelola situs lewat jalur pribadi.
2. Bila tulisan yang sah tertahan, tambahkan judulnya ke daftar "our own field passes" di `tests/guard.test.ts`, lalu perbaiki polanya.
3. Situs jaringan memakai domain baru: tambahkan ke `TRUSTED`.
4. Mengubah aturan: naikkan versi kunci cache di `partner-activities.ts` dan `partner-feeds.ts`, karena hasil pemeriksaan ikut tersimpan 24 jam.

## Batasnya

- Penyaring mengenali pola. Bahasa promosi yang benar-benar baru bisa lolos, jadi halaman tetap perlu dilihat manusia.
- Situs yang diretas bisa menampilkan isi berbeda ke Google dan ke KERSADAYA; yang diperiksa hanya yang diterima KERSADAYA.
- Tautan ke tulisan sah di situs yang diretas tetap ada. Isi situs tujuan di luar kendali KERSADAYA.
- `npm audit`: 4 temuan tersisa di `@vercel/blob` (hanya dipakai bila `BLOB_READ_WRITE_TOKEN` diisi); perbaikannya butuh naik versi besar.
