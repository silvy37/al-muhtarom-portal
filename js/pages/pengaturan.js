/* pengaturan.js — Publikasi Portal, Foto & Galeri (izin/ilustrasi), Migrasi Database
 * (gas-migrasi-database), Pengaturan Yayasan, Rahasia Script Properties, Rotasi Darurat,
 * Penugasan Multi-Unit (+ cabut beralasan), dan Log Audit (tambah-saja).
 */
(function () {
  'use strict';

  /* 1. PUBLIKASI PORTAL & JADWAL HARIAN */
  Router.daftar('publikasi', {
    kerangka: 'tabel',
    muat: function () { return [['pub.adminList', {}]]; },
    render: function (ctx) {
      return Q('pub.adminList', {}).then(function (d) {
        if (ctx.basi()) return;
        ctx._pub = d;
        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="page-head"><div><h1>Publikasi <span class="accent">Portal</span></h1><p class="small muted">Kelola berita, pengumuman, agenda, keunggulan, dan FAQ publik.</p></div>' +
          '<button type="button" class="btn btn-primary btn-sm" id="pubAddBtn">Tambah Publikasi</button></div>' +
          '<div class="card"><div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Jenis</th><th>Judul</th><th>Unit</th><th>Tanggal</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
          ((d.rows || []).map(function (p) {
            return '<tr><td>' + UI.chip(p.jenis) + '</td><td><strong>' + esc(p.judul) + '</strong><div class="xs muted">' + esc((p.ringkasan || '').slice(0, 70)) + '</div></td><td>' + esc(p.unitId) + '</td><td class="num">' + esc(tglID(p.tanggal)) + '</td><td>' + UI.chip(p.status, p.status === 'Terbit' ? 'ok' : '') + '</td><td><button type="button" class="btn btn-sm btn-danger" data-pub-del="' + esc(p.id) + '">Hapus</button></td></tr>';
          }).join('') || '<tr><td colspan="6" class="muted">Belum ada publikasi.</td></tr>') + '</tbody></table></div></div></div>';
      });
    },
    afterRender: function (root) {
      root.querySelector('#pubAddBtn').onclick = function () {
        modal({
          title: 'Tambah Konten Publikasi',
          body: '<div class="dash-stack"><div class="form-grid cols-2"><div class="field"><label>Jenis</label><select class="select" id="pbJns"><option value="pengumuman">Pengumuman</option><option value="berita">Berita</option><option value="agenda">Agenda</option><option value="faq">FAQ</option><option value="keunggulan">Keunggulan</option></select></div><div class="field"><label>Tanggal</label><input class="input" type="date" id="pbTgl" value="' + new Date().toISOString().slice(0, 10) + '"></div></div>' +
            '<div class="field"><label>Judul *</label><input class="input" id="pbJdl"></div><div class="field"><label>Ringkasan / Jawaban FAQ</label><textarea class="textarea" id="pbRing"></textarea></div>' +
            '<label class="check-row"><input type="checkbox" id="pbNotif"><span>Kirim notifikasi WA/Email (khusus pengumuman/agenda)</span></label></div>',
          buttons: [{ label: 'Batal' }, { label: 'Terbitkan', cls: 'btn-primary', onClick: function (bd) {
            T('pub.save', { jenis: bd.querySelector('#pbJns').value, tanggal: bd.querySelector('#pbTgl').value, judul: bd.querySelector('#pbJdl').value, ringkasan: bd.querySelector('#pbRing').value, status: 'Terbit', kirimNotif: bd.querySelector('#pbNotif').checked }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
          } }]
        });
      };
      root.querySelectorAll('[data-pub-del]').forEach(function (b) {
        b.onclick = function () { T('pub.delete', { id: b.getAttribute('data-pub-del') }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); }); };
      });
    }
  });

  /* 2. FOTO & GALERI (PRD §5.9: Ilustrasi vs Asli + izin tertulis) */
  Router.daftar('foto', {
    kerangka: 'kartu',
    muat: function () { return [['foto.list', {}]]; },
    render: function (ctx) {
      return Q('foto.list', {}).then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="page-head"><div><h1>Foto & <span class="accent">Galeri Resmi</span></h1><p class="small muted">Foto Asli wajib mencatat izin tertulis & tanggal izin. Foto Ilustrasi diberi keterangan otomatis.</p></div>' +
          '<button type="button" class="btn btn-primary btn-sm" id="ftAddBtn">Unggah Foto</button></div>' +
          '<div class="galeri-grid">' + ((d.rows || []).length ? d.rows.map(function (f) {
            return '<figure class="galeri-card" style="margin:0"><div class="galeri-img-wrap ' + (f.rasio === '4:5' ? 'r45' : '') + '">' +
              (f.url ? '<img src="' + esc(f.url) + '" alt="' + esc(f.alt) + '">' : '<div style="padding:20px" class="small muted">Pratinjau di Drive</div>') +
              '</div><figcaption style="padding:14px;display:grid;gap:6px"><div style="display:flex;justify-content:space-between;gap:8px"><strong class="small">' + esc(f.keterangan || f.namaFile) + '</strong>' + UI.chip(f.statusSumber, f.statusSumber === 'Asli' ? 'ok' : 'primary') + '</div>' +
              '<span class="xs muted">Posisi: ' + esc(f.posisi) + ' · Alt: ' + esc(f.alt || '-') + '</span>' +
              '<button type="button" class="btn btn-sm btn-danger" style="justify-self:start" data-ft-del="' + esc(f.id) + '">Tarik dari publik</button></figcaption></figure>';
          }).join('') : '<div class="col-12">' + UI.stateEmpty('Belum ada foto terunggah', 'Panel langit otomatis memakai gradien biru bila foto langit belum tersedia.') + '</div>') + '</div></div>';
      });
    },
    afterRender: function (root) {
      root.querySelector('#ftAddBtn').onclick = function () {
        var b64 = '', mime = 'image/jpeg', nm = 'foto.jpg';
        var dlg = modal({
          title: 'Unggah Foto Resmi (maks 5 MiB)',
          body: '<div class="dash-stack">' +
            '<input class="input" type="file" id="ftFile" accept="image/jpeg,image/png">' +
            '<div class="form-grid cols-2"><div class="field"><label>Posisi pakai</label><select class="select" id="ftPos"><option value="galeri">Galeri Unit</option><option value="langit">Panel Langit Beranda</option><option value="potret">Potret Pengurus (1:1)</option></select></div>' +
            '<div class="field"><label>Status sumber *</label><select class="select" id="ftSum"><option value="Ilustrasi">Ilustrasi (tanpa wajah anak)</option><option value="Asli">Asli (wajib izin tertulis)</option></select></div></div>' +
            '<div class="field"><label>Teks alternatif (aksesibilitas)</label><input class="input" id="ftAlt" placeholder="Contoh: Halaman gedung MI Al-Muhtarom pagi hari"></div>' +
            '<div class="field"><label>Keterangan</label><input class="input" id="ftKet" value="Foto ilustrasi"></div>' +
            '<div class="form-grid cols-2"><div class="field"><label>Catatan izin (wajib bila Asli)</label><input class="input" id="ftIzin"></div><div class="field"><label>Tanggal izin</label><input class="input" type="date" id="ftTglIz"></div></div>' +
          '</div>',
          buttons: [{ label: 'Batal' }, { label: 'Simpan Foto', cls: 'btn-primary', onClick: function (bd) {
            if (!b64) { toast('Pilih berkas JPEG/PNG terlebih dahulu.', 'err'); return false; }
            T('foto.save', {
              base64: b64, mime: mime, namaFile: nm,
              posisi: bd.querySelector('#ftPos').value, statusSumber: bd.querySelector('#ftSum').value,
              alt: bd.querySelector('#ftAlt').value, keterangan: bd.querySelector('#ftKet').value,
              catatanIzin: bd.querySelector('#ftIzin').value, tanggalIzin: bd.querySelector('#ftTglIz').value,
              tampilBeranda: bd.querySelector('#ftPos').value === 'langit', tampilGaleri: true
            }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
          } }]
        });
        dlg.el.querySelector('#ftFile').onchange = function (e) {
          var f = e.target.files[0]; if (!f) return; nm = f.name;
          UI.compressImage(f, 1600, 0.85).then(function (res) { b64 = res.dataUrl; mime = res.mime; toast('Foto siap diunggah.', 'ok'); }).catch(function (er) { toast(er.message, 'err'); });
        };
      };
      root.querySelectorAll('[data-ft-del]').forEach(function (b) {
        b.onclick = function () { T('foto.delete', { id: b.getAttribute('data-ft-del') }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); }); };
      });
    }
  });

  /* 3. MIGRASI DATABASE (gas-migrasi-database: Dry-run & Delta Sync) */
  Router.daftar('migrasi', {
    kerangka: 'kartu',
    render: function (ctx) {
      ctx.el.innerHTML = '<div class="container app-main dash-stack" style="max-width:860px">' +
        '<div><h1>Migrasi & <span class="accent">Sinkronisasi Database</span></h1><p class="small muted">Spreadsheet lama hanya dibaca (tidak pernah ditulis). Aman diulang untuk Delta Sync sebelum cutover. Gunakan akun Google yang sama.</p></div>' +
        '<div class="card dash-stack">' +
          '<div class="field"><label for="mgSrc">URL atau ID Spreadsheet LAMA</label><input class="input" id="mgSrc" placeholder="https://docs.google.com/spreadsheets/d/…/edit"></div>' +
          '<div><span class="small muted">Pilih tabel yang akan dimigrasi:</span><div class="btn-row" style="margin-top:6px">' +
            ['Unit', 'Orang', 'Kelas', 'PendaftarPMB', 'Publikasi', 'CRM_Kontak'].map(function (t) {
              return '<label class="check-row"><input type="checkbox" class="mg-tb" value="' + t + '" checked><span>' + t + '</span></label>';
            }).join('') + '</div></div>' +
          '<label class="check-row"><input type="checkbox" id="mgOverwrite"><span>Timpa kolom yang sudah ada bila berbeda (default OFF agar keputusan baru tidak hilang)</span></label>' +
          '<div class="btn-row"><button type="button" class="btn" id="mgDryBtn">Pindai (Dry-run)</button><button type="button" class="btn btn-primary" id="mgRunBtn">Jalankan Import</button></div>' +
          '<div id="mgOut"></div>' +
        '</div></div>';
    },
    afterRender: function (root) {
      function run(dry) {
        var src = root.querySelector('#mgSrc').value.trim();
        var sheets = [].map.call(root.querySelectorAll('.mg-tb:checked'), function (c) { return c.value; });
        var ow = root.querySelector('#mgOverwrite').checked;
        var out = root.querySelector('#mgOut');
        out.innerHTML = '<p class="small muted">Memproses…</p>';
        T(dry ? 'migrasi.pindai' : 'migrasi.jalankan', { source: src, sheets: sheets, overwrite: ow }).then(function (r) {
          var rows = Object.keys(r.report || {}).map(function (k) {
            var x = r.report[k];
            return '<tr><td><strong>' + esc(k) + '</strong></td><td class="num">' + x.source + '</td><td class="num">' + x.inserted + '</td><td class="num">' + x.updated + '</td><td class="num">' + x.skipped + '</td></tr>';
          }).join('');
          out.innerHTML = '<div class="dash-stack">' + UI.chip(dry ? 'Hasil Dry-Run (belum menulis)' : 'Migrasi Selesai', 'ok') +
            '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tabel</th><th>Di app lama</th><th>Ditambah</th><th>Diperbarui</th><th>Dilewati</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
            ((r.warnings || []).map(function (w) { return '<p class="xs muted">• ' + esc(w) + '</p>'; }).join('')) + '</div>';
          toast(r.message, 'ok');
        }).catch(function (e) { out.innerHTML = '<p class="field-err">' + esc(e.message) + '</p>'; });
      }
      root.querySelector('#mgDryBtn').onclick = function () { run(true); };
      root.querySelector('#mgRunBtn').onclick = function () {
        konfirmasi('Jalankan import ke spreadsheet database baru? (Data lama tidak disentuh.)', { ya: 'Ya, Jalankan' }).then(function (ok) { if (ok) run(false); });
      };
    }
  });

  /* 4. PENGATURAN, RAHASIA SCRIPT PROPERTIES, PENUGASAN & AUDIT */
  Router.daftar('pengaturan', {
    kerangka: 'tabel',
    muat: function (q) {
      var tab = (q && q.tab) || 'umum';
      if (tab === 'audit') return [['audit.list', {}]];
      if (tab === 'rahasia') return [['rahasia.status', {}]];
      if (tab === 'penugasan') return [['penugasan.list', {}]];
      return [['set.list', {}]];
    },
    render: function (ctx) {
      var tab = ctx.q.tab || 'umum';
      var p = tab === 'audit' ? Q('audit.list', {}, { paksa: true })
        : (tab === 'rahasia' ? Q('rahasia.status', {}, { paksa: true })
        : (tab === 'penugasan' ? Q('penugasan.list', {}, { paksa: true })
        : Q('set.list', {}, { paksa: true })));
      return p.then(function (d) {
        if (ctx.basi()) return;
        var s = d.settings || {};
        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="page-head"><div><h1>Pengaturan & <span class="accent">Audit</span></h1><p class="small muted">Identitas yayasan, rahasia Script Properties (tersamar), penugasan peran, dan log audit tambah-saja.</p></div></div>' +
          '<div class="tab-bar">' +
            '<a class="tab-pill ' + (tab === 'umum' ? 'active' : '') + '" href="#/pengaturan?tab=umum">Identitas & Kebijakan</a>' +
            '<a class="tab-pill ' + (tab === 'rahasia' ? 'active' : '') + '" href="#/pengaturan?tab=rahasia">Keamanan & Rahasia</a>' +
            '<a class="tab-pill ' + (tab === 'penugasan' ? 'active' : '') + '" href="#/pengaturan?tab=penugasan">Penugasan Akses</a>' +
            '<a class="tab-pill ' + (tab === 'audit' ? 'active' : '') + '" href="#/pengaturan?tab=audit">Log Audit</a>' +
            '<a class="tab-pill" href="#/akses">Hak Akses Fitur</a>' +
            '<a class="tab-pill" href="#/migrasi">Migrasi DB</a>' +
          '</div>' +

          (tab === 'umum' ?
            '<form id="frmSetUmum" class="card dash-stack">' +
              '<div class="form-grid cols-2">' +
                '<div class="field"><label>Nama yayasan</label><input class="input" name="NAMA_YAYASAN" value="' + esc(s.NAMA_YAYASAN || '') + '"></div>' +
                '<div class="field"><label>Nama singkat</label><input class="input" name="NAMA_SINGKAT" value="' + esc(s.NAMA_SINGKAT || '') + '"></div>' +
                '<div class="field"><label>WhatsApp resmi</label><input class="input" name="WA_RESMI" value="' + esc(s.WA_RESMI || '') + '"></div>' +
                '<div class="field"><label>Email layanan resmi</label><input class="input" name="EMAIL_RESMI" value="' + esc(s.EMAIL_RESMI || '') + '"></div>' +
                '<div class="field"><label>URL Frontend (untuk tautan notifikasi)</label><input class="input" name="APP_URL" value="' + esc(s.APP_URL || '') + '" placeholder="https://username.github.io/al-muhtarom"></div>' +
                '<div class="field"><label>Paket Scan QR Hadir</label><select class="select" name="SCAN_PAKET_HADIR"><option value="HADIR" ' + (s.SCAN_PAKET_HADIR !== 'HADIR_SNACK' ? 'selected' : '') + '>Hadir saja</option><option value="HADIR_SNACK" ' + (s.SCAN_PAKET_HADIR === 'HADIR_SNACK' ? 'selected' : '') + '>Hadir + Snack sekaligus</option></select></div>' +
              '</div>' +
              '<div class="field"><label>Alamat resmi</label><textarea class="textarea" name="ALAMAT_RESMI">' + esc(s.ALAMAT_RESMI || '') + '</textarea></div>' +
              '<div class="field"><label>Kebijakan privasi</label><textarea class="textarea" name="KEBIJAKAN_PRIVASI">' + esc(s.KEBIJAKAN_PRIVASI || '') + '</textarea></div>' +
              '<div><button type="submit" class="btn btn-primary">Simpan Pengaturan</button></div>' +
            '</form>' : '') +

          (tab === 'rahasia' ?
            '<div class="dash-stack">' +
              '<div class="card dash-stack"><span class="card-title">Rahasia Pihak Ketiga (Hanya tersimpan di Script Properties)</span>' +
                Object.keys(d).map(function (k) {
                  var r = d[k];
                  return '<div class="card-tray" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px">' +
                    '<div><strong>' + esc(r.label) + '</strong><div class="xs muted">Kunci: <code>' + esc(k) + '</code> · ' + (r.ada ? ('Tersimpan: ' + esc(r.samar)) : 'Belum diisi') + '</div></div>' +
                    '<div class="btn-row"><input class="input" type="password" autocomplete="off" data-rah-in="' + esc(k) + '" placeholder="' + esc(r.ada ? 'Isi untuk mengganti' : 'Tempel nilai baru') + '" style="width:240px">' +
                    '<button type="button" class="btn btn-primary btn-sm" data-rah-save="' + esc(k) + '">Simpan</button></div></div>';
                }).join('') +
              '</div>' +
              '<div class="card dash-stack"><span class="card-title">Rotasi Kata Sandi Akses Darurat</span>' +
                '<p class="small muted">Minimal 12 karakter, wajib memuat huruf dan angka. Semua sesi darurat lama langsung dicabut.</p>' +
                '<div class="btn-row"><input class="input" type="password" id="rotPass" autocomplete="off" placeholder="Sandi darurat baru (min 12 karakter)" style="max-width:320px"><button type="button" class="btn btn-danger-solid" id="btnRotasi">Rotasi Sandi</button><button type="button" class="btn" id="btnKeluarSemua">Keluar dari Semua Perangkat</button></div></div>' +
            '</div>' : '') +

          (tab === 'penugasan' ?
            '<div class="card dash-stack"><div class="card-head" style="margin:0"><span class="card-title">Penugasan Akun & Penanda Khusus</span><button type="button" class="btn btn-primary btn-sm" id="addPngBtn">Tambah Penugasan</button></div>' +
              '<div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Email / Nama</th><th>Peran</th><th>Unit</th><th>Penanda</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
              (d.rows || []).map(function (a) {
                return '<tr><td><strong>' + esc(a.nama) + '</strong><div class="xs muted">' + esc(a.email) + '</div></td><td>' + esc(a.peranLabel) + '</td><td>' + esc(a.unitKode) + '</td><td class="xs">' + esc(a.penanda || '-') + '</td><td>' + UI.chip(a.status, a.status === 'Aktif' ? 'ok' : 'err') + '</td><td>' + (a.status === 'Aktif' ? '<button type="button" class="btn btn-sm btn-danger" data-cabut="' + esc(a.id) + '" data-em="' + esc(a.email) + '">Cabut</button>' : esc(a.alasanCabut || 'Dicabut')) + '</td></tr>';
              }).join('') + '</tbody></table></div></div>' : '') +

          (tab === 'audit' ?
            '<div class="card dash-stack"><div class="card-head" style="margin:0"><span class="card-title">Log Audit Sistem (Tambah-Saja)</span>' + UI.chip((d.total || 0) + ' entri') + '</div>' +
              '<div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Waktu</th><th>Pelaku</th><th>Tindakan</th><th>Sasaran</th><th>Hasil</th></tr></thead><tbody>' +
              (d.rows || []).map(function (a) {
                return '<tr><td class="num xs">' + esc(tglID(a.waktu, true)) + '</td><td><strong>' + esc(a.pelakuNama) + '</strong><div class="xs muted">' + esc(a.peran) + '</div></td><td>' + esc(a.tindakan) + '<div class="xs muted">' + esc((a.detail || '').slice(0, 70)) + '</div></td><td>' + esc(a.sasaran) + '</td><td>' + UI.chip(a.hasil, a.hasil === 'Berhasil' ? 'ok' : 'err') + '</td></tr>';
              }).join('') + '</tbody></table></div></div>' : '') +
        '</div>';
      });
    },
    afterRender: function (root) {
      var fm = root.querySelector('#frmSetUmum');
      if (fm) fm.onsubmit = function (e) {
        e.preventDefault();
        var o = {};
        new FormData(fm).forEach(function (v, k) { o[k] = v; });
        T('set.save', o).then(function (r) { toast(r.message, 'ok'); }).catch(function (er) { toast(er.message, 'err'); });
      };
      root.querySelectorAll('[data-rah-save]').forEach(function (b) {
        b.onclick = function () {
          var k = b.getAttribute('data-rah-save');
          var inp = root.querySelector('[data-rah-in="' + k + '"]');
          var v = inp.value.trim(); if (!v) return toast('Nilai kosong.', 'err');
          T('rahasia.simpan', { kunci: k, nilai: v }).then(function (r) { inp.value = ''; toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
        };
      });
      var rot = root.querySelector('#btnRotasi');
      if (rot) rot.onclick = function () {
        var v = root.querySelector('#rotPass').value;
        T('darurat.rotasi', { sandiBaru: v }).then(function (r) { root.querySelector('#rotPass').value = ''; toast(r.message, 'ok'); }).catch(function (e) { toast(e.message, 'err'); });
      };
      var ks = root.querySelector('#btnKeluarSemua');
      if (ks) ks.onclick = function () {
        T('auth.keluarSemua', {}).then(function (r) { toast(r.message, 'ok'); Sesi.hapus(); location.hash = '#/masuk'; }).catch(function (e) { toast(e.message, 'err'); });
      };
      var ap = root.querySelector('#addPngBtn');
      if (ap) ap.onclick = function () {
        modal({
          title: 'Tambah Penugasan Akses',
          body: '<div class="dash-stack"><div class="field"><label>Email *</label><input class="input" id="pgEm" type="email"></div>' +
            '<div class="form-grid cols-2"><div class="field"><label>Peran</label><select class="select" id="pgRl"><option>YAYASAN</option><option>KEPSEK</option><option>TU</option><option>GURU</option><option>WALIKELAS</option><option>SUPERADMIN</option></select></div>' +
            '<div class="field"><label>Unit</label><select class="select" id="pgUn"><option value="">Lintas unit</option>' + (Sesi.units || []).map(function (u) { return '<option value="' + esc(u.id) + '">' + esc(u.kode) + '</option>'; }).join('') + '</select></div></div>' +
            '<div class="field"><label>Penanda khusus (pisahkan koma)</label><input class="input" id="pgFl" placeholder="PETUGAS_SCAN,PENGELOLA_FOTO"></div></div>',
          buttons: [{ label: 'Batal' }, { label: 'Simpan', cls: 'btn-primary', onClick: function (bd) {
            T('penugasan.save', { email: bd.querySelector('#pgEm').value, peran: bd.querySelector('#pgRl').value, unitId: bd.querySelector('#pgUn').value, penanda: bd.querySelector('#pgFl').value }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
          } }]
        });
      };
      root.querySelectorAll('[data-cabut]').forEach(function (b) {
        b.onclick = function () {
          modal({
            title: 'Cabut Penugasan: ' + b.getAttribute('data-em'),
            body: '<div class="field"><label>Alasan pencabutan wajib *</label><textarea class="textarea" id="cbAl"></textarea></div>',
            buttons: [{ label: 'Batal' }, { label: 'Cabut Sekarang', cls: 'btn-danger-solid', onClick: function (bd) {
              T('penugasan.cabut', { id: b.getAttribute('data-cabut'), alasan: bd.querySelector('#cbAl').value }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
            } }]
          });
        };
      });
    }
  });
})();
