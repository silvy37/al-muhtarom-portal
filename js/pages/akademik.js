/* akademik.js — Laporan L01–L11, Kesiswaan & Impor CSV/Excel, Kelas/Personel/Jadwal,
 * Absensi Harian (Hadir Semua hanya yang kosong + alasan koreksi wajib),
 * Pembelajaran/Tugas/Nilai, dan Rapor (Narasi KB/PAUD/RA vs Nilai MI).
 */
(function () {
  'use strict';

  /* 1. LAPORAN L01–L11 */
  Router.daftar('laporan', {
    kerangka: 'tabel',
    muat: function (q) { return [['laporan.list', { kode: (q && q.kode) || 'L01' }]]; },
    render: function (ctx) {
      var kode = ctx.q.kode || 'L01';
      return Q('laporan.list', { kode: kode }).then(function (d) {
        if (ctx.basi()) return;
        ctx._lap = d;
        var list = ['L01', 'L02', 'L03', 'L04', 'L05', 'L06', 'L07', 'L08', 'L09', 'L10', 'L11'];
        var keys = d.rows && d.rows[0] ? Object.keys(d.rows[0]) : [];
        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="page-head"><div><h1>Laporan Resmi <span class="accent">' + esc(kode) + '</span></h1><p class="small muted">' + esc(d.judul) + ' · ' + angka(d.total) + ' baris</p></div>' +
          '<div class="btn-row"><button type="button" class="btn btn-sm" id="lapCsv">' + ic('download', 'icon-sm') + '<span>Unduh CSV</span></button><button type="button" class="btn btn-sm" onclick="window.print()">' + ic('printer', 'icon-sm') + '<span>Cetak / PDF</span></button><button type="button" class="btn btn-primary btn-sm" id="lapSahkan">Sahkan (Kode HMAC)</button></div></div>' +
          '<div class="tab-bar">' + list.map(function (k) { return '<a class="tab-pill ' + (k === kode ? 'active' : '') + '" href="#/laporan?kode=' + k + '">' + k + '</a>'; }).join('') + '</div>' +
          '<div class="card"><div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr>' + (d.kolom || []).map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
            ((d.rows || []).length ? d.rows.map(function (r) {
              return '<tr>' + keys.map(function (k) { return '<td>' + esc(r[k]) + '</td>'; }).join('') + '</tr>';
            }).join('') : '<tr><td colspan="' + (d.kolom || []).length + '" class="muted">Belum ada data pada filter ini.</td></tr>') +
          '</tbody></table></div></div></div>';
      });
    },
    afterRender: function (root, ctx) {
      root.querySelector('#lapCsv').onclick = function () { UI.exportCSV((ctx._lap && ctx._lap.rows) || [], 'laporan-' + (ctx._lap.kode || 'L01') + '.csv'); };
      root.querySelector('#lapSahkan').onclick = function () {
        T('laporan.sahkan', { kodeLaporan: ctx._lap.kode, judul: ctx._lap.judul }).then(function (r) { toast(r.message, 'ok'); }).catch(function (e) { toast(e.message, 'err'); });
      };
    }
  });

  /* 2. KESISWAAN & WALI (+ Impor CSV aman tolak formula) */
  Router.daftar('murid', {
    kerangka: 'tabel',
    muat: function () { return [['murid.list', {}], ['kelas.list', {}]]; },
    render: function (ctx) {
      return Promise.all([Q('murid.list', {}), Q('kelas.list', {})]).then(function (res) {
        if (ctx.basi()) return;
        var d = res[0], kl = res[1];
        ctx._murid = d.rows || []; ctx._kelas = kl.rows || [];
        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="page-head"><div><h1>Data Murid & <span class="accent">Wali</span></h1><p class="small muted">Kelola biodata, kartu QR, impor CSV/Excel berpratinjau, mutasi & kenaikan kelas.</p></div>' +
          '<div class="btn-row"><button type="button" class="btn btn-sm" id="btnGenTok">Buat Token QR</button><button type="button" class="btn btn-sm" id="btnImpMurid">Impor CSV</button><button type="button" class="btn btn-sm" id="btnExpMurid">Ekspor CSV</button><button type="button" class="btn btn-primary btn-sm" id="btnAddMurid">Tambah Murid</button></div></div>' +
          '<div class="card dash-stack"><input class="input" id="cariMurid" placeholder="Cari nama, NIS, kelas…" style="max-width:340px">' +
          '<div class="tbl-wrap"><table class="tbl tbl-stack" id="tblMurid"><thead><tr><th>NIS</th><th>Nama Murid</th><th>Unit / Kelas</th><th>Token QR</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
          (d.rows || []).map(function (m) {
            return '<tr><td class="num">' + esc(m.nis || '-') + '</td><td><strong>' + esc(m.nama) + '</strong><div class="xs muted">' + esc(m.waliEmail || 'Wali belum tertaut') + '</div></td><td>' + esc(m.unitKode) + ' · ' + esc(m.kelasNama) + '</td><td><code>' + esc(m.token || '-') + '</code></td><td>' + UI.chip(m.status, m.status === 'Aktif' ? 'ok' : '') + '</td><td><button type="button" class="btn btn-sm" data-kartu="' + esc(m.id) + '">Kartu QR</button> <button type="button" class="btn btn-sm" data-wali-m="' + esc(m.id) + '">Wali</button></td></tr>';
          }).join('') + '</tbody></table></div></div></div>';
      });
    },
    afterRender: function (root, ctx) {
      root.querySelector('#btnExpMurid').onclick = function () { UI.exportCSV(ctx._murid, 'data-murid-al-muhtarom.csv'); };
      root.querySelector('#btnGenTok').onclick = function () {
        T('scan.tokens', {}).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
      };
      root.querySelector('#cariMurid').oninput = debounce(function (e) {
        var q = e.target.value.toLowerCase();
        root.querySelectorAll('#tblMurid tbody tr').forEach(function (tr) { tr.style.display = tr.textContent.toLowerCase().indexOf(q) > -1 ? '' : 'none'; });
      }, 200);
      root.querySelector('#btnAddMurid').onclick = function () {
        var units = Sesi.units || [];
        modal({
          title: 'Tambah Murid Baru',
          body: '<div class="dash-stack form-grid cols-2">' +
            '<div class="field"><label>Nama lengkap *</label><input class="input" id="mNama"></div>' +
            '<div class="field"><label>NIS</label><input class="input" id="mNis"></div>' +
            '<div class="field"><label>Unit</label><select class="select" id="mUnit">' + units.map(function (u) { return '<option value="' + esc(u.id) + '">' + esc(u.kode + ' — ' + u.nama) + '</option>'; }).join('') + '</select></div>' +
            '<div class="field"><label>Kelas penempatan</label><select class="select" id="mKls"><option value="">Belum ditempatkan</option>' + (ctx._kelas || []).map(function (k) { return '<option value="' + esc(k.id) + '">' + esc(k.nama) + '</option>'; }).join('') + '</select></div></div>',
          buttons: [{ label: 'Batal' }, { label: 'Simpan', cls: 'btn-primary', onClick: function (bd) {
            T('murid.save', { nama: bd.querySelector('#mNama').value, nis: bd.querySelector('#mNis').value, unitId: bd.querySelector('#mUnit').value, kelasId: bd.querySelector('#mKls').value })
              .then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
          } }]
        });
      };
      root.querySelector('#btnImpMurid').onclick = function () {
        modal({
          title: 'Impor Murid via CSV (Aman / Pratinjau)',
          body: '<div class="dash-stack"><p class="small muted">Format header baris 1: <code>nama,nis,jenisKelamin,kelas,noWa</code>. Karakter formula (=, +, -, @) otomatis ditolak.</p><textarea class="textarea" id="impCsvTxt" placeholder="nama,nis,jenisKelamin,kelas,noWa\nSalma Nisa,26MI099,P,Kelas 5A,081234567890"></textarea><div id="impPrev"></div></div>',
          buttons: [
            { label: 'Pindai (Dry-run)', onClick: function (bd) {
              var rows = parseCsv(bd.querySelector('#impCsvTxt').value);
              T('murid.import', { rows: rows, dryRun: true }).then(function (r) {
                bd.querySelector('#impPrev').innerHTML = '<div class="card-tray small">Valid: <strong>' + r.valid + '</strong> · Bermasalah: <strong>' + r.errorCount + '</strong>' +
                  (r.errors || []).map(function (e) { return '<div class="field-err">Baris ' + e.baris + ': ' + esc(e.alasan) + '</div>'; }).join('') + '</div>';
              }).catch(function (e) { toast(e.message, 'err'); });
              return false;
            } },
            { label: 'Terapkan Impor', cls: 'btn-primary', onClick: function (bd) {
              T('murid.import', { rows: parseCsv(bd.querySelector('#impCsvTxt').value), dryRun: false }).then(function (r) {
                toast(r.message, 'ok'); Router.muatUlang();
              }).catch(function (e) { toast(e.message, 'err'); });
            } }
          ]
        });
      };
      function parseCsv(txt) {
        var lines = String(txt || '').trim().split(/\r?\n/).filter(Boolean);
        if (lines.length < 2) return [];
        var h = lines[0].split(',').map(function (s) { return s.trim(); });
        return lines.slice(1).map(function (ln) {
          var cols = ln.split(','), o = {};
          h.forEach(function (k, i) { o[k] = (cols[i] || '').trim(); });
          return o;
        });
      }
      root.querySelectorAll('[data-kartu]').forEach(function (b) {
        b.onclick = function () {
          var m = ctx._murid.filter(function (x) { return x.id === b.getAttribute('data-kartu'); })[0];
          if (!m) return;
          var dlg = modal({ title: 'Kartu QR Murid — ' + m.nama, body: '<div style="display:grid;justify-items:center;gap:10px;padding:16px;border:1px solid var(--hairline);border-radius:16px"><strong>' + esc(m.nama) + '</strong><span class="small muted">' + esc(m.unitKode + ' · ' + m.kelasNama + ' · NIS ' + (m.nis || '-')) + '</span><div id="kmQr"></div><code class="small">' + esc(m.token) + '</code></div>', buttons: [{ label: 'Tutup' }, { label: 'Cetak', cls: 'btn-primary', onClick: function () { window.print(); } }] });
          QRLocal.renderInto(dlg.el.querySelector('#kmQr'), m.token, 180);
        };
      });
      root.querySelectorAll('[data-wali-m]').forEach(function (b) {
        b.onclick = function () {
          var mid = b.getAttribute('data-wali-m');
          modal({
            title: 'Tautkan & Verifikasi Wali Murid',
            body: '<div class="dash-stack"><div class="field"><label>Nama wali</label><input class="input" id="wlNama"></div><div class="field"><label>Email wali *</label><input class="input" id="wlEmail" type="email"></div><div class="field"><label>No. WA</label><input class="input" id="wlWa"></div></div>',
            buttons: [{ label: 'Batal' }, { label: 'Simpan & Verifikasi', cls: 'btn-primary', onClick: function (bd) {
              T('wali.save', { muridOrangId: mid, waliNama: bd.querySelector('#wlNama').value, waliEmail: bd.querySelector('#wlEmail').value, noWa: bd.querySelector('#wlWa').value })
                .then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
            } }]
          });
        };
      });
    }
  });

  /* 3. KELAS, PERSONEL & JADWAL */
  Router.daftar('kelas', {
    kerangka: 'tabel',
    muat: function () { return [['kelas.list', {}], ['personel.list', {}], ['jadwal.list', {}]]; },
    render: function (ctx) {
      return Promise.all([Q('kelas.list', {}), Q('personel.list', {}), Q('jadwal.list', {})]).then(function (r) {
        if (ctx.basi()) return;
        var kl = r[0].rows || [], pers = r[1].rows || [], jdw = r[2].rows || [];
        ctx._pers = pers; ctx._kelas = kl;
        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="page-head"><div><h1>Kelas, Personel & <span class="accent">Jadwal</span></h1><p class="small muted">Pencegahan otomatis benturan jadwal & duplikasi Kepala Sekolah aktif.</p></div>' +
          '<div class="btn-row"><button type="button" class="btn btn-sm" id="addPers">Tambah Personel</button><button type="button" class="btn btn-sm" id="addJadwal">Tambah Jadwal</button><button type="button" class="btn btn-primary btn-sm" id="addKelas">Tambah Kelas</button></div></div>' +
          '<div class="grid-12">' +
            '<div class="card col-6"><div class="card-head"><span class="card-title">Daftar Kelas</span></div><div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Kelas</th><th>Unit</th><th>Wali Kelas</th><th>Murid</th></tr></thead><tbody>' +
            kl.map(function (k) { return '<tr><td><strong>' + esc(k.nama) + '</strong></td><td>' + esc(k.unitKode) + '</td><td>' + esc(k.waliKelasNama) + '</td><td class="num">' + angka(k.jumlahMurid) + '/' + angka(k.kapasitas) + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
            '<div class="card col-6"><div class="card-head"><span class="card-title">Jadwal Pelajaran</span></div><div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Hari</th><th>Jam</th><th>Kelas</th><th>Mapel</th></tr></thead><tbody>' +
            jdw.map(function (j) { return '<tr><td>' + esc(j.hari) + '</td><td class="num">' + esc(j.jamMulai + '–' + j.jamSelesai) + '</td><td>' + esc(j.kelasNama) + '</td><td>' + esc(j.mapel) + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
          '</div>' +
          '<div class="card"><div class="card-head"><span class="card-title">Personel & Pendidik</span></div><div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Nama</th><th>Unit</th><th>Jabatan</th><th>Email</th><th>Status</th></tr></thead><tbody>' +
          pers.map(function (p) { return '<tr><td><strong>' + esc(p.nama) + '</strong></td><td>' + esc(p.unitKode) + '</td><td>' + esc(p.jabatan) + '</td><td>' + esc(p.email) + '</td><td>' + UI.chip(p.status, 'ok') + '</td></tr>'; }).join('') + '</tbody></table></div></div></div>';
      });
    },
    afterRender: function (root, ctx) {
      root.querySelector('#addKelas').onclick = function () {
        modal({ title: 'Tambah Kelas', body: '<div class="dash-stack"><div class="field"><label>Unit</label><select class="select" id="kUnit">' + (Sesi.units || []).map(function (u) { return '<option value="' + esc(u.id) + '">' + esc(u.kode) + '</option>'; }).join('') + '</select></div><div class="field"><label>Nama kelas</label><input class="input" id="kNama" placeholder="Contoh: Kelas 6A"></div><div class="field"><label>Kapasitas</label><input class="input" id="kKap" type="number" value="28"></div></div>',
          buttons: [{ label: 'Batal' }, { label: 'Simpan', cls: 'btn-primary', onClick: function (bd) { T('kelas.save', { unitId: bd.querySelector('#kUnit').value, nama: bd.querySelector('#kNama').value, kapasitas: Number(bd.querySelector('#kKap').value) }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); }); } }] });
      };
      root.querySelector('#addPers').onclick = function () {
        modal({ title: 'Tambah Personel', body: '<div class="dash-stack"><div class="field"><label>Nama</label><input class="input" id="psNama"></div><div class="field"><label>Email</label><input class="input" id="psEmail" type="email"></div><div class="field"><label>Jabatan</label><input class="input" id="psJab" value="Guru"></div><div class="field"><label>Unit</label><select class="select" id="psUnit">' + (Sesi.units || []).map(function (u) { return '<option value="' + esc(u.id) + '">' + esc(u.kode) + '</option>'; }).join('') + '</select></div></div>',
          buttons: [{ label: 'Batal' }, { label: 'Simpan', cls: 'btn-primary', onClick: function (bd) { T('personel.save', { nama: bd.querySelector('#psNama').value, email: bd.querySelector('#psEmail').value, jabatan: bd.querySelector('#psJab').value, unitId: bd.querySelector('#psUnit').value }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); }); } }] });
      };
      root.querySelector('#addJadwal').onclick = function () {
        modal({ title: 'Tambah Jadwal', body: '<div class="dash-stack form-grid cols-2"><div class="field"><label>Kelas</label><select class="select" id="jKls">' + (ctx._kelas || []).map(function (k) { return '<option value="' + esc(k.id) + '">' + esc(k.nama) + '</option>'; }).join('') + '</select></div><div class="field"><label>Hari</label><select class="select" id="jHari"><option>Senin</option><option>Selasa</option><option>Rabu</option><option>Kamis</option><option>Jumat</option><option>Sabtu</option></select></div><div class="field"><label>Mulai</label><input class="input" id="jM" type="time" value="07:30"></div><div class="field"><label>Selesai</label><input class="input" id="jS" type="time" value="09:00"></div><div class="field"><label>Mapel</label><input class="input" id="jMp"></div><div class="field"><label>Guru</label><select class="select" id="jGr">' + (ctx._pers || []).map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.nama) + '</option>'; }).join('') + '</select></div></div>',
          buttons: [{ label: 'Batal' }, { label: 'Simpan', cls: 'btn-primary', onClick: function (bd) { T('jadwal.save', { kelasId: bd.querySelector('#jKls').value, hari: bd.querySelector('#jHari').value, jamMulai: bd.querySelector('#jM').value, jamSelesai: bd.querySelector('#jS').value, mapel: bd.querySelector('#jMp').value, guruOrangId: bd.querySelector('#jGr').value }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); }); } }] });
      };
    }
  });

  /* 4. ABSENSI GURU (Hadir Semua hanya yang kosong, alasan koreksi wajib!) */
  Router.daftar('absensi', {
    kerangka: 'tabel',
    muat: function () { return [['kelas.list', {}]]; },
    render: function (ctx) {
      return Q('kelas.list', {}).then(function (kl) {
        if (ctx.basi()) return;
        var kelasList = kl.rows || [];
        var kelasId = ctx.q.kelasId || (kelasList[0] && kelasList[0].id) || '';
        var tgl = ctx.q.tanggal || new Date().toISOString().slice(0, 10);
        if (!kelasId) {
          ctx.el.innerHTML = '<div class="container app-main">' + UI.stateEmpty('Belum ada kelas aktif', 'Tambahkan kelas di menu Kelas & Jadwal terlebih dahulu.') + '</div>';
          return;
        }
        return Q('absensi.list', { kelasId: kelasId, tanggal: tgl }, { paksa: true }).then(function (d) {
          if (ctx.basi()) return;
          var r = d.ringkasan || {};
          ctx._abs = { kelasId: kelasId, tanggal: tgl };
          ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
            '<div class="page-head"><div><h1>Absensi Guru</h1><p class="small muted">Status Belum dicatat dipisahkan dari Alpa. Koreksi selalu mewajibkan alasan.</p></div>' +
            '<div class="btn-row"><a class="btn btn-sm" href="#/scan">' + ic('qr-code', 'icon-sm') + '<span>Pindai QR Kartu</span></a><button type="button" class="btn btn-primary btn-sm" id="btnHadirSemua">Hadir Semua (yang kosong)</button></div></div>' +
            '<div class="card dash-stack">' +
              '<div class="btn-row" style="justify-content:space-between">' +
                '<div class="btn-row"><select class="select" id="abKls" style="width:auto">' + kelasList.map(function (k) { return '<option value="' + esc(k.id) + '" ' + (k.id === kelasId ? 'selected' : '') + '>' + esc(k.nama) + '</option>'; }).join('') + '</select>' +
                '<input class="input" type="date" id="abTgl" value="' + esc(tgl) + '" style="width:auto"></div>' +
                '<div class="btn-row">' + UI.chip('Belum dicatat: ' + r.belumDicatat, 'primary') + UI.chip('Hadir: ' + r.Hadir, 'ok') + UI.chip('Sakit: ' + r.Sakit) + UI.chip('Izin: ' + r.Izin) + UI.chip('Alpa: ' + r.Alpa, 'err') + '</div>' +
              '</div>' +
              '<div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Murid</th><th>Status Kehadiran</th><th>Catatan / Metode</th><th>Koreksi</th></tr></thead><tbody>' +
              (d.daftar || []).map(function (m) {
                var btns = ['Hadir', 'Sakit', 'Izin', 'Alpa'].map(function (st) {
                  var aktif = m.status === st;
                  var cls = aktif ? (st === 'Hadir' ? 'btn-primary' : (st === 'Alpa' ? 'btn-danger-solid' : 'btn-primary')) : '';
                  return '<button type="button" class="btn btn-sm ' + cls + '" data-abs-m="' + esc(m.muridId) + '" data-abs-st="' + st + '" data-abs-id="' + esc(m.absensiId) + '">' + st + '</button>';
                }).join(' ');
                return '<tr><td><strong>' + esc(m.nama) + '</strong><div class="xs muted">NIS ' + esc(m.nis || '-') + '</div></td><td><div class="btn-row">' + btns + '</div></td><td>' + (m.status === 'Belum dicatat' ? UI.chip('Belum dicatat', 'primary') : ('<span class="small">' + esc(m.keterangan || m.metode || '-') + '</span>')) + '</td><td>' + (m.absensiId ? '<button type="button" class="btn btn-sm" data-kor="' + esc(m.absensiId) + '" data-nama="' + esc(m.nama) + '" data-lama="' + esc(m.status) + '">Koreksi</button>' : '—') + '</td></tr>';
              }).join('') + '</tbody></table></div></div></div>';
        });
      });
    },
    afterRender: function (root, ctx) {
      if (!ctx._abs) return;
      var kEl = root.querySelector('#abKls'), tEl = root.querySelector('#abTgl');
      function go() { location.hash = '#/absensi?kelasId=' + encodeURIComponent(kEl.value) + '&tanggal=' + encodeURIComponent(tEl.value); }
      kEl.onchange = go; tEl.onchange = go;
      root.querySelector('#btnHadirSemua').onclick = function () {
        T('absensi.hadirSemua', { kelasId: ctx._abs.kelasId, tanggal: ctx._abs.tanggal }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
      };
      root.querySelectorAll('[data-abs-m]').forEach(function (b) {
        b.onclick = function () {
          var absId = b.getAttribute('data-abs-id'), st = b.getAttribute('data-abs-st'), mid = b.getAttribute('data-abs-m');
          if (absId) {
            modal({
              title: 'Alasan Perubahan Kehadiran',
              body: '<div class="field"><label>Alasan wajib *</label><input class="input" id="krAlasan" placeholder="Contoh: Surat izin diterima dari wali"></div>',
              buttons: [{ label: 'Batal' }, { label: 'Simpan Koreksi', cls: 'btn-primary', onClick: function (bd) {
                T('absensi.koreksi', { absensiId: absId, status: st, alasan: bd.querySelector('#krAlasan').value }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
              } }]
            });
          } else {
            T('absensi.save', { kelasId: ctx._abs.kelasId, tanggal: ctx._abs.tanggal, muridId: mid, status: st }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
          }
        };
      });
      root.querySelectorAll('[data-kor]').forEach(function (b) {
        b.onclick = function () {
          modal({
            title: 'Koreksi: ' + b.getAttribute('data-nama'),
            body: '<div class="dash-stack"><div class="field"><label>Status baru (dari ' + esc(b.getAttribute('data-lama')) + ')</label><select class="select" id="kSt"><option>Hadir</option><option>Sakit</option><option>Izin</option><option>Alpa</option></select></div><div class="field"><label>Alasan koreksi *</label><input class="input" id="kAl" required></div></div>',
            buttons: [{ label: 'Batal' }, { label: 'Simpan', cls: 'btn-primary', onClick: function (bd) {
              T('absensi.koreksi', { absensiId: b.getAttribute('data-kor'), status: bd.querySelector('#kSt').value, alasan: bd.querySelector('#kAl').value }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
            } }]
          });
        };
      });
    }
  });

  /* 5. PEMBELAJARAN, TUGAS, JADWAL, HASIL & KEHADIRAN (Murid/Wali/Guru) */
  function renderTugasPage(ctx) {
    var mid = (Sesi.me && Sesi.me.role === 'WALI') ? Sesi.anakAktif : '';
    return Q('tugas.list', mid ? { muridId: mid } : {}).then(function (d) {
      if (ctx.basi()) return;
      var isGuru = Sesi.me && ['SUPERADMIN', 'GURU', 'WALIKELAS', 'KEPSEK', 'TU'].indexOf(Sesi.me.role) > -1;
      ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
        '<div class="page-head"><div><h1>Tugas & <span class="accent">Pembelajaran</span></h1><p class="small muted">Daftar tugas aktif, tenggat pengumpulan, dan status penilaian.</p></div>' +
        (isGuru ? '<button type="button" class="btn btn-primary btn-sm" id="addTugas">Buat Tugas Baru</button>' : '') + '</div>' +
        ((d.rows || []).length ? d.rows.map(function (t) {
          return '<div class="card dash-stack"><div class="card-head" style="margin:0"><div><h3>' + esc(t.judul) + '</h3><span class="xs muted">' + esc(t.mapel) + ' · Tenggat ' + esc(tglID(t.tenggat)) + '</span></div>' + (t.statusSaya ? UI.chip(t.statusSaya, t.statusSaya === 'Dinilai' ? 'ok' : (t.statusSaya === 'Dikirim' ? 'primary' : 'err')) : '') + '</div>' +
            '<p class="small muted">' + esc(t.deskripsi) + '</p>' +
            (!isGuru ? '<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-kirim-tgs="' + esc(t.id) + '">' + (Sesi.me.role === 'WALI' ? 'Kirim (Pendampingan Wali)' : 'Kumpulkan Tugas') + '</button></div>' : '<span class="xs muted">Kiriman masuk: ' + (t.kiriman || []).length + '</span>') +
          '</div>';
        }).join('') : UI.stateEmpty('Belum ada tugas', 'Tugas yang diterbitkan guru akan tampil di halaman ini.')) +
      '</div>';
    });
  }
  Router.daftar('tugas', {
    render: renderTugasPage,
    afterRender: function (root) {
      var add = root.querySelector('#addTugas');
      if (add) add.onclick = function () {
        Q('kelas.list', {}).then(function (kl) {
          modal({ title: 'Buat Tugas Baru', body: '<div class="dash-stack"><div class="field"><label>Kelas</label><select class="select" id="tgKls">' + (kl.rows || []).map(function (k) { return '<option value="' + esc(k.id) + '">' + esc(k.nama) + '</option>'; }).join('') + '</select></div><div class="field"><label>Mapel</label><input class="input" id="tgMp"></div><div class="field"><label>Judul *</label><input class="input" id="tgJd"></div><div class="field"><label>Tenggat *</label><input class="input" id="tgDl" type="date"></div><div class="field"><label>Instruksi</label><textarea class="textarea" id="tgDs"></textarea></div><label class="check-row"><input type="checkbox" id="tgWa" checked><span>Kirim notifikasi WA/Email ke wali murid</span></label></div>',
            buttons: [{ label: 'Batal' }, { label: 'Terbitkan', cls: 'btn-primary', onClick: function (bd) { T('tugas.save', { kelasId: bd.querySelector('#tgKls').value, mapel: bd.querySelector('#tgMp').value, judul: bd.querySelector('#tgJd').value, tenggat: bd.querySelector('#tgDl').value, deskripsi: bd.querySelector('#tgDs').value, kirimNotif: bd.querySelector('#tgWa').checked }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); }); } }] });
        });
      };
      root.querySelectorAll('[data-kirim-tgs]').forEach(function (b) {
        b.onclick = function () {
          modal({ title: 'Kumpulkan Tugas', body: '<div class="dash-stack"><div class="field"><label>Catatan / jawaban singkat</label><textarea class="textarea" id="ktCat"></textarea></div><div class="field"><label>Tautan berkas / foto (opsional)</label><input class="input" id="ktUrl" placeholder="https://..."></div></div>',
            buttons: [{ label: 'Batal' }, { label: 'Kirim Sekarang', cls: 'btn-primary', onClick: function (bd) { T('tugas.kirim', { tugasId: b.getAttribute('data-kirim-tgs'), muridId: Sesi.anakAktif || undefined, catatan: bd.querySelector('#ktCat').value, lampiranUrl: bd.querySelector('#ktUrl').value }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); }); } }] });
        };
      });
    }
  });
  Router.daftar('pembelajaran', { render: renderTugasPage });
  Router.daftar('jadwal', {
    render: function (ctx) {
      return Q('jadwal.list', Sesi.me && Sesi.me.role === 'WALI' && Sesi.anakAktif ? { muridId: Sesi.anakAktif } : {}).then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = '<div class="container app-main dash-stack"><h1>Jadwal <span class="accent">Pelajaran</span></h1><div class="card"><div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Hari</th><th>Jam</th><th>Mata Pelajaran</th><th>Guru</th><th>Ruang</th></tr></thead><tbody>' +
          ((d.rows || []).map(function (j) { return '<tr><td>' + esc(j.hari) + '</td><td class="num">' + esc(j.jamMulai + '–' + j.jamSelesai) + '</td><td><strong>' + esc(j.mapel) + '</strong></td><td>' + esc(j.guruNama) + '</td><td>' + esc(j.ruang) + '</td></tr>'; }).join('') || '<tr><td colspan="5" class="muted">Jadwal belum tersedia.</td></tr>') + '</tbody></table></div></div></div>';
      });
    }
  });
  Router.daftar('hasil', {
    render: function (ctx) {
      return Q('nilai.list', Sesi.me && Sesi.me.role === 'WALI' && Sesi.anakAktif ? { muridId: Sesi.anakAktif } : {}).then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = '<div class="container app-main dash-stack"><h1>Hasil <span class="accent">Belajar</span></h1><div class="card">' +
          ((d.rows || []).length ? '<div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Mata Pelajaran</th><th>Judul</th><th>Predikat</th><th>Nilai</th><th>Tanggal</th></tr></thead><tbody>' +
          d.rows.map(function (n) { return '<tr><td><strong>' + esc(n.mapel) + '</strong></td><td>' + esc(n.judul || n.jenis) + '</td><td>' + UI.chip(n.predikat || '-', 'ok') + '</td><td class="num"><strong>' + esc(n.skor) + '</strong></td><td>' + esc(tglID(n.tanggal)) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="small muted">Belum ada hasil yang dibagikan guru.</p>') + '</div></div>';
      });
    }
  });
  Router.daftar('kehadiran', {
    render: function (ctx) {
      return Q('absensi.rekap', Sesi.me && Sesi.me.role === 'WALI' && Sesi.anakAktif ? { muridId: Sesi.anakAktif } : {}).then(function (d) {
        if (ctx.basi()) return;
        var h = d.ringkasan || {};
        ctx.el.innerHTML = '<div class="container app-main dash-stack"><h1>Rekap <span class="accent">Kehadiran</span></h1><div class="card dash-stack"><span class="small muted">Bulan ' + esc(d.bulan) + '</span>' +
          UI.barList([{ label: 'Hadir', val: h.Hadir || 0, kind: 'ok' }, { label: 'Sakit', val: h.Sakit || 0 }, { label: 'Izin', val: h.Izin || 0 }, { label: 'Alpa', val: h.Alpa || 0, kind: 'err' }], Math.max(1, h.total || 1)) +
          '<div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Tanggal</th><th>Status</th><th>Keterangan</th></tr></thead><tbody>' +
          ((d.rows || []).map(function (r) { return '<tr><td>' + esc(tglID(r.tanggal)) + '</td><td>' + UI.chip(r.status, r.status === 'Hadir' ? 'ok' : (r.status === 'Alpa' ? 'err' : 'primary')) + '</td><td>' + esc(r.keterangan || r.metode || '-') + '</td></tr>'; }).join('') || '<tr><td colspan="3" class="muted">Belum ada catatan bulan ini.</td></tr>') + '</tbody></table></div></div></div>';
      });
    }
  });

  /* 6. RAPOR (Alur Wali Kelas → Kepala Sekolah → Terbit ber-HMAC → Revisi v2) */
  Router.daftar('rapor', {
    kerangka: 'tabel',
    muat: function () { return [['rapor.list', {}]]; },
    render: function (ctx) {
      return Q('rapor.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var isStaf = Sesi.me && ['SUPERADMIN', 'KEPSEK', 'TU', 'WALIKELAS', 'GURU'].indexOf(Sesi.me.role) > -1;
        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="page-head"><div><h1>Rapor & <span class="accent">Dokumen Resmi</span></h1><p class="small muted">Format otomatis: narasi (KB/PAUD/RA) atau nilai mata pelajaran (MI).</p></div>' +
          (isStaf ? '<button type="button" class="btn btn-primary btn-sm" id="btnRaporBaru">Susun Rapor</button>' : '') + '</div>' +
          '<div class="card"><div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Murid</th><th>Unit / Kelas</th><th>Format</th><th>Versi</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
          ((d.rows || []).length ? d.rows.map(function (r) {
            var cls = r.status === 'Terbit' ? 'ok' : (r.status === 'Dikembalikan' || r.status === 'Diganti' ? 'err' : 'primary');
            return '<tr><td><strong>' + esc(r.muridNama) + '</strong></td><td>' + esc(r.unitKode + ' · ' + r.kelasNama) + '</td><td>' + esc(r.tipe) + '</td><td class="num">v' + esc(r.versi) + '</td><td>' + UI.chip(r.status, cls) + '</td><td><div class="btn-row">' +
              '<button type="button" class="btn btn-sm" data-rpr-view="' + esc(r.id) + '">Lihat</button>' +
              (isStaf && r.status === 'Draf' ? '<button type="button" class="btn btn-sm btn-primary" data-rpr-act="ajukan" data-id="' + esc(r.id) + '">Ajukan</button>' : '') +
              (Sesi.me && (Sesi.me.role === 'KEPSEK' || Sesi.me.role === 'SUPERADMIN') && r.status === 'Diajukan' ? '<button type="button" class="btn btn-sm btn-primary" data-rpr-act="setujui" data-id="' + esc(r.id) + '">Setujui</button><button type="button" class="btn btn-sm btn-danger" data-rpr-act="kembalikan" data-id="' + esc(r.id) + '">Kembalikan</button>' : '') +
              (isStaf && r.status === 'Disetujui' ? '<button type="button" class="btn btn-sm btn-primary" data-rpr-act="terbit" data-id="' + esc(r.id) + '">Terbitkan</button>' : '') +
              (isStaf && r.status === 'Terbit' ? '<button type="button" class="btn btn-sm" data-rpr-act="revisi" data-id="' + esc(r.id) + '">Revisi v+</button>' : '') +
            '</div></td></tr>';
          }).join('') : '<tr><td colspan="6" class="muted">Belum ada rapor tersedia.</td></tr>') + '</tbody></table></div></div></div>';
      });
    },
    afterRender: function (root) {
      var nb = root.querySelector('#btnRaporBaru');
      if (nb) nb.onclick = function () {
        Q('murid.list', {}).then(function (ml) {
          modal({ title: 'Susun Draf Rapor', body: '<div class="dash-stack"><div class="field"><label>Murid</label><select class="select" id="rpM">' + (ml.rows || []).map(function (m) { return '<option value="' + esc(m.id) + '">' + esc(m.nama + ' (' + m.unitKode + ')') + '</option>'; }).join('') + '</select></div><div class="field"><label>Catatan wali kelas</label><textarea class="textarea" id="rpCat" placeholder="Catatan perkembangan atau motivasi semester ini"></textarea></div><div class="field"><label>Narasi perkembangan (KB/PAUD/RA)</label><textarea class="textarea" id="rpNar" placeholder="Nilai agama & moral, motorik, sosial emosional…"></textarea></div></div>',
            buttons: [{ label: 'Batal' }, { label: 'Simpan Draf', cls: 'btn-primary', onClick: function (bd) {
              T('rapor.save', { muridOrangId: bd.querySelector('#rpM').value, catatanWali: bd.querySelector('#rpCat').value, isi: { narasi: bd.querySelector('#rpNar').value, mapel: [] } }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
            } }] });
        });
      };
      root.querySelectorAll('[data-rpr-act]').forEach(function (b) {
        b.onclick = function () {
          var act = b.getAttribute('data-rpr-act'), id = b.getAttribute('data-id');
          if (act === 'kembalikan') {
            modal({ title: 'Kembalikan Rapor', body: '<div class="field"><label>Alasan pengembalian *</label><textarea class="textarea" id="rpAl"></textarea></div>',
              buttons: [{ label: 'Batal' }, { label: 'Kembalikan', cls: 'btn-danger-solid', onClick: function (bd) { T('rapor.kembalikan', { id: id, alasan: bd.querySelector('#rpAl').value }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); }); } }] });
            return;
          }
          T('rapor.' + act, { id: id }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
        };
      });
      root.querySelectorAll('[data-rpr-view]').forEach(function (b) {
        b.onclick = function () {
          Q('rapor.detail', { id: b.getAttribute('data-rpr-view') }, { paksa: true }).then(function (det) {
            var r = det.rapor, m = det.murid || {}, u = det.unit || {};
            var dlg = modal({ title: 'Rapor ' + (m.nama || '') + ' (v' + r.versi + ')', wide: true,
              body: '<div class="dash-stack"><div class="card-tray"><strong>' + esc(u.nama) + '</strong> · Status: ' + UI.chip(r.status, r.status === 'Terbit' ? 'ok' : 'primary') + (r.kodeVerifikasi ? (' · Kode HMAC: <code>' + esc(r.kodeVerifikasi) + '</code>') : '') + '</div>' +
                (r.isi && r.isi.narasi ? '<p class="small">' + esc(r.isi.narasi) + '</p>' : '') +
                '<p class="small"><strong>Catatan Wali Kelas:</strong> ' + esc(r.catatanWali || '-') + '</p>' +
                (r.kodeVerifikasi ? '<div style="display:flex;align-items:center;gap:14px"><div id="rpQr"></div><span class="xs muted">Pindai QR untuk memverifikasi keabsahan tanpa membuka data pribadi anak.</span></div>' : '') + '</div>',
              buttons: [{ label: 'Tutup' }, { label: 'Cetak', cls: 'btn-primary', onClick: function () { window.print(); } }] });
            if (r.kodeVerifikasi) QRLocal.renderInto(dlg.el.querySelector('#rpQr'), location.origin + '/verifikasi.html?k=' + encodeURIComponent(r.kodeVerifikasi), 120);
          });
        };
      });
    }
  });
})();
