# KERSADAYA (prototype)

Bursa pengetahuan dan sumber daya untuk 5 jaringan: LOKADAYA, JMK, WLHL, ILL, KSO. Deliverable 1.2.3c (Penabulu-Oxfam).

- Produksi: https://kersadaya.vercel.app
- **Melanjutkan pekerjaan? Mulai dari [`docs/lanjutan.md`](docs/lanjutan.md)**
- Dokumentasi lengkap: [`docs/`](docs/README.md)
- Aturan proyek: [`CLAUDE.md`](CLAUDE.md)
- Hal yang perlu diputuskan tim: [`docs/keputusan-terbuka.md`](docs/keputusan-terbuka.md)

```bash
npm install
cp .env.example .env.local   # isi AUTH_SECRET (npx auth secret)
npm run dev                  # http://localhost:3000  (?lang=en bahasa Inggris, ?lens=donor halaman donor)
                             # http://localhost:3000/embed  untuk iframe
```

Data bencana (BMKG, GDACS) dan kegiatan LOKADAYA, KSO, JMK adalah data asli yang diperbarui setiap hari pukul 06.00 WIB. Selebihnya data contoh (`src/data/sample.json`), selalu berlabel "Ilustrasi". Rincian: [`docs/sumber-data.md`](docs/sumber-data.md).
