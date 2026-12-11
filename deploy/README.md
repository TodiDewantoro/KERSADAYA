# KERSADAYA di server TRACE (sementara)

Untuk demo, KERSADAYA berjalan di server TRACE (Biznet Gio) di `https://kersadaya.trace-app.web.id`, sebagai compose project sendiri di `~/kersadaya`. Container ikut network Docker TRACE (`trace_default`) supaya Caddy milik TRACE bisa meneruskan permintaan ke `kersadaya:3000`. Deploy TRACE tidak menyentuhnya.

| Bagian | Di sini | Pengganti dari Vercel |
| --- | --- | --- |
| Aplikasi | Container `kersadaya` (Next.js standalone, batas 384 MB) | Vercel |
| Cron harian 06.00 WIB | Container `cron` memanggil `/api/refresh` | Vercel Cron |
| Riwayat dan hasil AI | Volume `kersadaya_data` (`/app/.data`) | Vercel Blob |
| HTTPS | Caddy TRACE (`deploy/Caddyfile` di repo TRACE) | Vercel |

## Sekali saja

1. DNS: A record `kersadaya.trace-app.web.id` ke IP server.
2. Di repo TRACE, blok `kersadaya.trace-app.web.id` di `deploy/Caddyfile` ter-deploy, lalu Caddy di-restart sekali supaya membaca berkas barunya:
   `cd /opt/trace/deploy && docker compose restart caddy` (TRACE jeda beberapa detik).
3. Di server: `mkdir -p ~/kersadaya` (sebagai user `trace-app`), salin `deploy/.env.example` ke `~/kersadaya/.env`, isi.
4. Google OAuth: tambah redirect URI `https://kersadaya.trace-app.web.id/api/auth/callback/google`.

## Deploy

Dari laptop, di repo ini:

```sh
deploy/push.sh trace-server
```

Image dibangun di laptop untuk amd64, dikirim lewat SSH, lalu dijalankan. Setelah deploy pertama, isi data sekarang tanpa menunggu cron:

```sh
ssh trace-server 'cd ~/kersadaya && docker compose exec cron sh -c "curl -fsS -m 320 -H \"Authorization: Bearer \$CRON_SECRET\" http://kersadaya:3000/api/refresh"'
```

## Catatan

- `docker compose down` di project TRACE akan gagal menghapus network `trace_default` selama KERSADAYA masih tersambung. Hentikan KERSADAYA dulu (`cd ~/kersadaya && docker compose down`).
- Log: `cd ~/kersadaya && docker compose logs -f`.
- Pindah ke domain sendiri nanti: ganti nama di Caddyfile, `AUTH_URL`, dan redirect URI Google.
