# Sistem Informasi Yayasan & Sekolah Al-Muhtarom v6.0

Frontend statis (HTML/CSS/JS murni, sistem desain Clearday) yang berkomunikasi ke backend Google Apps Script REST API (`doGet`/`doPost` JSON) tanpa iframe.

## Struktur Folder Repository (GitHub Pages)

Folder ini **adalah** root repository Git:

- `index.html` — Portal publik & SPA seluruh panel peran
- `daftar.html` — Formulir publik pendaftaran/rekrutmen peserta didik baru (tanpa login, draf lokal, QR)
- `verifikasi.html` — Verifikasi publik dokumen resmi ber-HMAC (tanpa menampilkan data pribadi anak)
- `css/` — `tokens.css`, `portal.css`, `app.css`
- `js/` — `config.js`, `ikon.js`, `qr.js`, `core.js`, `app.js`, dan `pages/`
- `sw.js`, `manifest.json` — Cache aset statis & PWA (API GAS tidak pernah di-cache SW)
- `PANDUAN-INSTALASI.md` — Panduan lengkap pemasangan backend, frontend, keamanan, migrasi & cutover

## Konfigurasi Wajib

Ubah `GAS_API_URL` pada `js/config.js` dengan URL Web App `/exec` dari proyek Google Apps Script Anda sebelum melakukan `git push`. Tidak ada rahasia (token Fonnte, password, secret, ID spreadsheet) di repository publik ini.
