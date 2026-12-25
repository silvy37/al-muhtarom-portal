# Panduan Instalasi & Deploy — Sistem Informasi Al-Muhtarom v6.0

Panduan ini disusun untuk pemula langkah demi langkah. Semua kode backend (`.gs` dan `appsscript.json`) **dipisah** dari folder frontend agar repository GitHub Pages Anda bersih, aman, dan tidak mengalami error 404.

---

## Ringkasan Arsitektur & Keamanan

| Komponen | Lokasi | Catatan |
|---|---|---|
| Backend REST API | Google Apps Script (13 berkas: `appsscript.json` + `01_Config.gs` s.d. `12_Seed.gs`) | Execute as: **Saya**, Access: **Siapa saja** |
| Database Utama | Google Sheets (`Database — Al-Muhtarom v6`) | Dibuat otomatis oleh `setupAppEnvironment()` |
| Penyimpanan Berkas | Google Drive (`AL-MUHTAROM — Sistem Informasi`) | Subfolder privat PMB & publik galeri terpisah |
| Frontend Statis | GitHub Pages (root ZIP = root repository) | Berkas `index.html` wajib di root repo |
| Rahasia & Token | **Script Properties** (bukan kode / Sheets / frontend) | Diatur otomatis & lewat menu **Pengaturan → Keamanan** |

**Yang tersimpan otomatis di Script Properties:** `SESSION_SECRET`, `EMERGENCY_USER`, `EMERGENCY_SALT`, `EMERGENCY_PASS_HASH`, `SPREADSHEET_ID`, dan seluruh `*_FOLDER_ID`.  
**Yang diisi oleh Super Admin di dashboard:** `FONNTE_TOKEN`, `GOOGLE_CLIENT_ID`, dan `CBT_EXTERNAL_URL` (opsional, untuk 300+ peserta CBT serentak).

---

## Tahap A — Pasang Backend (Google Apps Script)

1. Buka [https://script.google.com/home/projects/create](https://script.google.com/home/projects/create) menggunakan akun Google organisasi/yayasan (bukan akun pribadi yang sering berganti).
2. Ganti nama proyek menjadi **Al-Muhtarom Backend v6**.
3. Klik ikon roda gigi **Setelan proyek** → centang **Tampilkan file manifes "appsscript.json" di editor** → kembali ke **Editor**.
4. Salin seluruh 13 berkas dari folder `C:\Users\MsM\.gemini\antigravity\scratch\al-muhtarom-app\backend\`:
   - `appsscript.json` → **sudah ada**, cukup ganti seluruh isinya.
   - `01_Config.gs` → ganti nama berkas bawaan `Kode.gs` menjadi `01_Config`, lalu tempel isinya.
   - Klik `+` → **Skrip** untuk berkas berikut sesuai urutan:
     1. `02_Core`
     2. `03_Auth`
     3. `04_Akses`
     4. `05_PortalPmb`
     5. `06_Akademik`
     6. `07_Cbt`
     7. `08_Scan`
     8. `09_Studio`
     9. `10_NotifCrm`
     10. `11_Migrasi`
     11. `12_Seed`
   - Tekan **Ctrl+S** setiap selesai menempel.
5. **Jalankan setup sekali (idempoten):**
   - Pilih fungsi **`setupAppEnvironment`** pada dropdown di toolbar atas → klik **Jalankan**.
   - Setujui otorisasi (`Tinjau izin` → akun Anda → `Lanjutan` → `Buka Al-Muhtarom Backend v6 (tidak aman)` → `Izinkan`).
   - Tunggu sampai Log Eksekusi menampilkan `SETUP SELESAI — AL-MUHTAROM v6.0.0`.
   - **Catat kata sandi akses darurat (`darurat / ...`)** yang tampil **sekali** di Log Eksekusi.
6. **Pasang pemicu pengiriman notifikasi & pemanas cache (opsional tapi disarankan):**
   - Pilih fungsi **`pasangPemicuMenit`** → klik **Jalankan**.
   - *Catatan kuota:* Akun Google gratis memiliki kuota runtime pemicu ±90 menit/hari; atur `KEEP_WARM` ke `off` di Pengaturan bila diperlukan.
7. **Deploy sebagai Web App:**
   - Klik **Deploy** → **Deployment baru** → pilih jenis **Aplikasi web**.
   - **Jalankan sebagai:** `Saya`
   - **Yang memiliki akses:** `Siapa saja` (wajib, agar browser dapat mengakses REST API; semua data internal tetap dilindungi token HMAC & RBAC di server).
   - Klik **Deploy**, lalu salin **URL Aplikasi web** yang berakhiran `/exec`.
8. **Uji koneksi:** buka `URL_EXEC?ping=1` di browser. Berhasil bila muncul JSON diawali `{"ok":true`.

> **Cara update backend di masa depan:** `Deploy` → `Kelola deployment` → ikon pensil → `Versi: Versi baru` → `Deploy`. URL `/exec` tidak berubah!

---

## Tahap B — Pasang Frontend ke GitHub Pages

Gunakan folder hasil ekstrak **`al-muhtarom-frontend.zip`** (berisi `index.html`, `daftar.html`, `verifikasi.html`, `css/`, `js/`, `sw.js`, `manifest.json`). **Tidak ada file `.gs` di dalamnya.**

1. Buka `js/config.js` dengan Notepad, ganti `GAS_API_URL` dengan URL `/exec` dari Tahap A, lalu simpan (**Ctrl+S**).
2. Pastikan [Git](https://git-scm.com/download/win) sudah terpasang dan cek `git --version` di PowerShell.
3. Setup identitas Git (sekali saja):
   ```powershell
   git config --global user.name "Nama Lengkap Anda"
   git config --global user.email "email@github-anda.com"
   ```
4. Buat repository **Public** baru di [https://github.com/new](https://github.com/new) (JANGAN centang README/.gitignore/license).
5. Buka folder hasil ekstrak `al-muhtarom-frontend` di File Explorer, ketik `powershell` di address bar lalu Enter.
6. **WAJIB cek isi folder** sebelum `git init`:
   ```powershell
   dir
   ```
   Pastikan `index.html`, `css`, dan `js` terlihat langsung di level ini (bukan terbungkus folder `frontend/`).
7. Jalankan perintah berikut satu per satu:
   ```powershell
   git init
   git add .
   git commit -m "Al-Muhtarom v6.0"
   git branch -M main
   git remote add origin https://github.com/USERNAME/NAMA-REPO.git
   git push -u origin main
   ```
   *Jika diminta Password*, tempel **Personal Access Token** (scope `repo`) dari `https://github.com/settings/tokens`. Layar memang tidak menampilkan karakter saat token ditempel.
8. Buka repo di GitHub → **Settings** → **Pages** → Source: **Deploy from a branch** → Branch: `main` & `/ (root)` → centang **Enforce HTTPS** (wajib untuk kamera Scan QR!) → **Save**.
9. Tunggu 1–2 menit, lalu buka `https://USERNAME.github.io/NAMA-REPO/`.

---

## Tahap C — Login Pertama & Rotasi Keamanan

1. Buka `https://USERNAME.github.io/NAMA-REPO/#/darurat`. (Halaman ini sengaja tidak ditautkan di menu publik.)
2. Masuk memakai `darurat` dan kata sandi darurat dari Log Eksekusi Tahap A.5.
3. Masuk ke menu **Pengaturan & Audit → Keamanan & Rahasia**:
   - **Rotasi sandi darurat** (minimal 12 karakter, huruf + angka).
   - Isi **Token WhatsApp Fonnte** bila menggunakan notifikasi WhatsApp otomatis.
   - Isi **Google OAuth Client ID** bila mengaktifkan tombol "Masuk dengan Google".
4. Masuk ke tab **Identitas & Kebijakan** → isi `URL Frontend` (alamat GitHub Pages Anda), WhatsApp resmi, dan email resmi.
5. Jika sandi darurat lupa di kemudian hari, jalankan fungsi `resetAksesDarurat` dari editor Apps Script.

---

## Import Data dari App Lama & Cutover

Gunakan menu **Migrasi Database** (`#/migrasi`, khusus Super Admin):
1. Pastikan proyek baru dibuat di **akun Google yang sama** agar seluruh ID berkas Google Drive lama tetap terbaca.
2. Tempel URL/ID Google Sheets **LAMA** (hanya dibaca, tidak pernah ditulis).
3. Klik **Pindai (Dry-run)** untuk melihat estimasi ditambah/diperbarui/dilewati tanpa menulis data.
4. Klik **Jalankan Import** setelah hasil pindaian sesuai. Jalankan ulang sekali lagi tepat sebelum cutover (*Delta Sync*).
5. **Batasan:** Sesi login lama tidak ikut dimigrasi (pengguna cukup login ulang), dan akun admin lama yang menggunakan sandi teks polos tidak diimpor.

---

## Catatan Cache & Performa

- Perubahan yang dilakukan **langsung di Google Sheets** (bukan lewat aplikasi) baru terlihat paling lama 1 jam, atau seketika setelah menjalankan `bersihkanCache()` di editor Apps Script.
- Seluruh fitur **Scan QR** tetap berjalan saat offline (antrean tersimpan di HP dan tersinkron otomatis saat kembali online).
- **Studio Dokumen** menggambar PDF/PPTX langsung di browser — gunakan fitur **Generate per rentang + Lanjutkan** (mis. 48 kartu per batch) agar ringan di HP/laptop.
- Jangan membagikan Google Sheets database atau menambah editor proyek Apps Script sembarangan.

---

## Troubleshooting Cepat

| Masalah | Solusi |
|---|---|
| Halaman 404 di GitHub Pages | `git init` dijalankan satu level terlalu tinggi. Pastikan `index.html` ada di root repo GitHub. |
| CSS/JS 404 (tampilan polos) | Jangan upload lewat web GitHub; push via terminal agar folder `css/` & `js/` terjaga. |
| "URL server backend (/exec) belum diatur" | Edit `js/config.js` → isi `GAS_API_URL` → `git add .`, `git commit`, `git push`. |
| Kamera Scan QR tidak terbuka | Pastikan **Enforce HTTPS** dicentang di Settings → Pages, atau gunakan tab **Centang Manual**. |
| `Password authentication is not supported` | Gunakan Personal Access Token (classic) dengan scope `repo` sebagai password Git. |
| Data lama muncul setelah update | Tekan **Ctrl+Shift+R** (hard refresh) atau tutup lalu buka ulang tab. |
