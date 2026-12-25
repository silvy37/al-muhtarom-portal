/* dashboards.js — Dasbor Yayasan, Kepala Sekolah, TU, Guru/Wali Kelas, Murid & Wali
 * Mengikuti aturan dasbor Clearday PRD §5.7: tanpa sidebar, 1 kartu unggulan biru,
 * maks 1 kartu tint, grafik garis 2px + daftar batang + tabel setara (tanpa donat).
 */
(function () {
  'use strict';

  /* 1. DASBOR YAYASAN */
  Router.daftar('yayasan', {
    muat: function () { return [['dash.yayasan', {}]]; },
    render: function (ctx) {
      return Q('dash.yayasan', {}).then(function (d) {
        if (ctx.basi()) return;
        var r = d.ringkasan || {};
        ctx.el.innerHTML = '<div class="container app-main dash-group"><div class="dash-stack">' +
          '<div class="hero-card"><div><h1>' + esc(App.sapaan()) + ', ' + esc((Sesi.me && Sesi.me.nama) || 'Pengurus') + '</h1><p>' + esc((Sesi.settings && Sesi.settings.namaYayasan) || 'Yayasan Al-Muhtarom') + ' · Ringkasan lintas unit tanpa identitas pribadi anak</p></div>' +
          '<a class="btn btn-white" href="#/laporan">Buka Laporan Lintas Unit</a></div>' +
          '<div class="grid-12">' +
            '<div class="card col-3 stat-card"><div class="stat-top"><span>Murid Aktif</span>' + ic('users', 'icon-sm') + '</div><div class="stat-val">' + angka(r.muridAktif) + '</div><span class="xs muted">4 unit aktif</span></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top"><span>Kehadiran Hari Ini</span>' + ic('check-circle', 'icon-sm') + '</div><div class="stat-val">' + (r.hadirHariIni === null ? 'Belum tersedia' : r.hadirHariIni + '%') + '</div><span class="xs muted">' + angka(r.unitTercatatHadir) + ' unit tercatat</span></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top"><span>Berkas PMB Menunggu</span>' + ic('user-plus', 'icon-sm') + '</div><div class="stat-val">' + angka(r.pmbMenunggu) + '</div>' + UI.chip('Perlu tinjauan TU', 'primary') + '</div>' +
            '<div class="card col-3 stat-card"><div class="stat-top"><span>Rapor Belum Diajukan</span>' + ic('file-text', 'icon-sm') + '</div><div class="stat-val">' + angka(r.raporBelumDiajukan) + '</div><span class="xs muted">Draf & dikembalikan</span></div>' +
          '</div>' +
          '<div class="card dash-stack"><div class="card-head" style="margin:0"><span class="card-title">Unit yang perlu ditindaklanjuti</span>' + UI.chip((d.tindakLanjut || []).length + ' unit', '') + '</div>' +
            '<div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Unit</th><th>Murid Aktif</th><th>Hadir Hari Ini</th><th>Kebutuhan Tindak Lanjut</th><th>Status</th></tr></thead><tbody>' +
            (d.tindakLanjut || []).map(function (u) {
              return '<tr><td><strong>' + esc(u.kode) + '</strong><div class="xs muted">' + esc(u.nama) + '</div></td><td class="num">' + angka(u.muridAktif) + '</td><td class="num">' + (u.hadirHariIni === null ? 'Belum tersedia' : u.hadirHariIni + '%') + '</td><td>' + esc(u.kebutuhan) + '</td><td>' + UI.chip(u.status, u.status === 'Perlu Tinjauan' ? 'primary' : (u.status === 'Sesuai Jadwal' ? 'ok' : '')) + '</td></tr>';
            }).join('') +
            '</tbody></table></div></div>' +
          '<div class="grid-12">' +
            '<div class="card col-6 dash-stack"><div class="card-head" style="margin:0"><span class="card-title">Pertumbuhan murid per angkatan</span></div>' +
              UI.lineChartSvg(d.tren || []) +
              '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Angkatan</th><th>Jumlah</th></tr></thead><tbody>' +
              (d.tren || []).map(function (t) { return '<tr><td>' + esc(t.label) + '</td><td class="num">' + angka(t.total) + '</td></tr>'; }).join('') +
              '</tbody></table></div></div>' +
            '<div class="card col-6 dash-stack"><div class="card-head" style="margin:0"><span class="card-title">Komposisi murid per unit</span></div>' +
              UI.barList((d.komposisi || []).map(function (k) { return { label: k.kode + ' — ' + k.nama, val: k.total, teks: k.total + ' murid (' + k.persen + '%)' }; })) +
              '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Unit</th><th>Murid</th><th>Porsi</th></tr></thead><tbody>' +
              (d.komposisi || []).map(function (k) { return '<tr><td>' + esc(k.kode) + '</td><td class="num">' + angka(k.total) + '</td><td class="num">' + k.persen + '%</td></tr>'; }).join('') +
              '</tbody></table></div></div>' +
          '</div>' +
          '<div class="grid-12">' +
            '<div class="card col-6 dash-stack"><div class="card-head" style="margin:0"><span class="card-title">Aktivitas terbaru (tanpa data anak)</span></div>' +
              ((d.aktivitas || []).map(function (a) {
                return '<div class="show-list-row"><div><strong class="small">' + esc(a.tindakan) + '</strong><div class="xs muted">' + esc(a.sasaran) + ' · ' + esc(tglID(a.waktu, true)) + '</div></div>' + UI.chip(a.hasil, a.hasil === 'Berhasil' ? 'ok' : 'err') + '</div>';
              }).join('') || '<p class="small muted">Belum ada aktivitas tercatat.</p>') + '</div>' +
            '<div class="card col-6 dash-stack"><div class="card-head" style="margin:0"><span class="card-title">Agenda mendatang</span></div>' +
              ((d.agenda || []).map(function (g) {
                return '<div class="show-list-row"><div><strong class="small">' + esc(g.judul) + '</strong><div class="xs muted">' + esc(tglID(g.tanggal)) + (g.lokasi ? ' · ' + esc(g.lokasi) : '') + '</div></div>' + UI.chip(g.kategori || 'Agenda', 'primary') + '</div>';
              }).join('') || '<p class="small muted">Belum ada agenda tujuh hari mendatang.</p>') + '</div>' +
          '</div></div></div>';
      });
    }
  });

  /* 2. DASBOR KEPALA SEKOLAH */
  Router.daftar('kepsek', {
    muat: function () { return [['dash.kepsek', {}]]; },
    render: function (ctx) {
      return Q('dash.kepsek', {}).then(function (d) {
        if (ctx.basi()) return;
        var r = d.ringkasan || {};
        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="hero-card"><div><h1>' + esc(App.sapaan()) + ', ' + esc((Sesi.me && Sesi.me.nama) || '') + '</h1><p>Kepala Sekolah · ' + esc((Sesi.me && Sesi.me.unitNama) || 'Unit') + '</p></div><a class="btn btn-white" href="#/rapor">Tinjau Antrean Rapor</a></div>' +
          '<div class="grid-12">' +
            '<div class="card col-3 stat-card"><div class="stat-top">Murid Aktif</div><div class="stat-val">' + angka(r.muridAktif) + '</div></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Guru & Staf</div><div class="stat-val">' + angka(r.guruAktif) + '</div></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Kehadiran Hari Ini</div><div class="stat-val">' + (r.hadirHariIni === null ? 'Belum ada' : r.hadirHariIni + '%') + '</div></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Rapor Menunggu</div><div class="stat-val">' + angka(r.raporMenunggu) + '</div></div>' +
          '</div>' +
          '<div class="card card-tint dash-stack"><div class="card-head" style="margin:0"><span class="card-title">Antrean pengesahan rapor</span><a class="small" href="#/rapor">Buka semua</a></div>' +
            ((d.antreanRapor || []).length ? d.antreanRapor.map(function (rp) {
              return '<div class="show-list-row"><div><strong>' + esc(rp.muridNama) + '</strong><div class="xs muted">' + esc(rp.kelasNama) + ' · Versi ' + esc(rp.versi) + '</div></div>' + UI.chip('Diajukan', 'primary') + '</div>';
            }).join('') : '<p class="small muted">Tidak ada rapor menunggu persetujuan saat ini.</p>') +
          '</div></div>';
      });
    }
  });

  /* 3. DASBOR TU */
  Router.daftar('tu', {
    muat: function () { return [['dash.tu', {}]]; },
    render: function (ctx) {
      return Q('dash.tu', {}).then(function (d) {
        if (ctx.basi()) return;
        var r = d.ringkasan || {};
        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="hero-card"><div><h1>' + esc(App.sapaan()) + ', ' + esc((Sesi.me && Sesi.me.nama) || '') + '</h1><p>Admin Tata Usaha · ' + esc((Sesi.me && Sesi.me.unitNama) || 'Unit') + '</p></div><a class="btn btn-white" href="#/pmb">Buka Antrean PMB</a></div>' +
          '<div class="grid-12">' +
            '<div class="card col-3 stat-card"><div class="stat-top">Murid Aktif</div><div class="stat-val">' + angka(r.muridAktif) + '</div></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Kelas Aktif</div><div class="stat-val">' + angka(r.kelasAktif) + '</div></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">PMB Menunggu</div><div class="stat-val">' + angka(r.pmbMenunggu) + '</div></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Perlu Revisi</div><div class="stat-val">' + angka(r.pmbRevisi) + '</div></div>' +
          '</div>' +
          '<div class="card card-tint dash-stack"><div class="card-head" style="margin:0"><span class="card-title">Antrean berkas PMB terbaru</span><a class="small" href="#/pmb">Proses PMB</a></div>' +
            ((d.antreanPmb || []).length ? d.antreanPmb.map(function (p) {
              return '<div class="show-list-row"><div><strong>' + esc(p.namaAnak) + '</strong><div class="xs muted">' + esc(p.noDaftar) + ' · ' + esc(p.namaWali) + '</div></div>' + UI.chip(p.status, 'primary') + '</div>';
            }).join('') : '<p class="small muted">Seluruh berkas PMB sudah diproses.</p>') +
          '</div></div>';
      });
    }
  });

  /* 4. DASBOR GURU / WALI KELAS */
  Router.daftar('guru', {
    muat: function () { return [['dash.guru', {}]]; },
    render: function (ctx) {
      return Q('dash.guru', {}).then(function (d) {
        if (ctx.basi()) return;
        var r = d.ringkasan || {};
        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="hero-card"><div><h1>' + esc(App.sapaan()) + ', ' + esc((Sesi.me && Sesi.me.nama) || '') + '</h1><p>' + esc((Sesi.me && Sesi.me.roleLabel) || 'Guru') + ' · ' + esc((Sesi.me && Sesi.me.unitNama) || '') + '</p></div><a class="btn btn-white" href="#/absensi">Catat Absensi Hari Ini</a></div>' +
          '<div class="grid-12">' +
            '<div class="card col-3 stat-card"><div class="stat-top">Kelas Diampu</div><div class="stat-val">' + angka(r.totalKelas) + '</div></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Belum Dicatat</div><div class="stat-val">' + angka(r.belumDicatatHariIni) + '</div></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Perlu Dinilai</div><div class="stat-val">' + angka(r.kirimanPerluDinilai) + '</div></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Rapor Draf</div><div class="stat-val">' + angka(r.raporDraf) + '</div></div>' +
          '</div>' +
          '<div class="card card-tint dash-stack"><div class="card-head" style="margin:0"><span class="card-title">Kelas hari ini & status absensi</span><a class="small" href="#/scan">Buka Scan QR</a></div>' +
            ((d.kelasHariIni || []).length ? d.kelasHariIni.map(function (k) {
              return '<div class="show-list-row"><div><strong>' + esc(k.nama) + '</strong><div class="xs muted">' + angka(k.sudahDicatat) + '/' + angka(k.totalMurid) + ' murid tercatat · ' + esc(k.ruang || '-') + '</div></div>' +
                '<a class="btn btn-sm ' + (k.belumDicatat > 0 ? 'btn-primary' : '') + '" href="#/absensi?kelasId=' + encodeURIComponent(k.id) + '">' + (k.belumDicatat > 0 ? ('Catat (' + k.belumDicatat + ' belum)') : 'Lihat') + '</a></div>';
            }).join('') : '<p class="small muted">Belum ada kelas aktif ditugaskan.</p>') +
          '</div></div>';
      });
    }
  });

  /* Helper bersama Dasbor Murid & Wali */
  function renderMuridWaliBody(d, isWali, anakList, terpilihId) {
    var m = d.murid || {}, r = d.ringkasan || {}, h = r.kehadiran || {};
    var seg = '';
    if (isWali && anakList && anakList.length) {
      seg = '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px">' +
        '<div class="segmented" role="tablist" aria-label="Pilih anak">' +
        anakList.map(function (a) {
          return '<button type="button" class="seg-btn ' + (a.muridId === terpilihId ? 'active' : '') + '" data-pilih-anak="' + esc(a.muridId) + '">' + esc(a.nama + (a.unitKode ? ' (' + a.unitKode + ')' : '')) + '</button>';
        }).join('') + '</div><span class="small muted">' + esc((Sesi.settings && Sesi.settings.tahunAjaranAktif) || '') + ' · Semester ' + esc((Sesi.settings && Sesi.settings.semesterAktif) || '') + '</span></div>';
    }
    var tenggats = (d.tugasTerdekat || []).map(function (t) { return t.tenggat; });
    return '<div class="container app-main dash-stack">' + seg +
      '<div class="hero-card"><div><h1>' + esc(App.sapaan()) + ', ' + esc(isWali ? ((Sesi.me && Sesi.me.nama) || 'Wali Murid') : (m.nama || 'Murid')) + '</h1>' +
      '<p>' + (isWali ? ('Menampilkan data: ' + esc(m.nama || '-') + ' · ') : '') + esc(m.kelasNama || '') + ' · ' + esc(m.unitNama || '') + '</p></div>' +
      '<a class="btn btn-white" href="#/jadwal">' + (isWali ? 'Lihat Perkembangan Anak' : 'Lihat Jadwal Hari Ini') + '</a></div>' +
      '<div class="grid-12">' +
        '<div class="card col-3 stat-card"><div class="stat-top">' + (isWali ? 'Kehadiran Bulan Ini' : 'Kehadiran Semester Ini') + '</div><div class="stat-val">' + (h.persen === null || h.persen === undefined ? 'Belum ada' : h.persen + '%') + '</div>' + UI.chip('Hadir ' + angka(h.Hadir || 0) + ' hari', 'ok') + '</div>' +
        '<div class="card col-3 stat-card"><div class="stat-top">' + (isWali ? 'Tugas Pendampingan' : 'Tugas Belum Dikirim') + '</div><div class="stat-val">' + angka(r.tugasBelumDikirim) + '</div><span class="xs muted">Aktif saat ini</span></div>' +
        '<div class="card col-3 stat-card"><div class="stat-top">Nilai Terbaru</div><div class="stat-val">' + (r.nilaiTerbaru ? esc(r.nilaiTerbaru.skor) : '—') + '</div><span class="xs muted">' + (r.nilaiTerbaru ? esc(r.nilaiTerbaru.mapel) : 'Belum dibagikan') + '</span></div>' +
        '<div class="card col-3 stat-card"><div class="stat-top">Status Rapor</div><div class="stat-val" style="font-size:24px">' + esc(r.raporStatus || 'Belum Terbit') + '</div>' + (r.raporId ? '<a class="small" href="#/rapor">Buka Rapor</a>' : '<span class="xs muted">Menunggu terbit</span>') + '</div>' +
      '</div>' +
      '<div class="grid-12">' +
        '<div class="card card-tint col-6 dash-stack"><div class="card-head" style="margin:0"><span class="card-title">' + (isWali ? 'Tugas pendampingan' : 'Tugas terdekat') + '</span></div>' +
          ((d.tugasTerdekat || []).length ? d.tugasTerdekat.map(function (t) {
            return '<div class="show-list-row"><div><strong>' + esc(t.judul) + '</strong><div class="xs muted">' + esc(t.mapel) + ' · Tenggat ' + esc(tglID(t.tenggat)) + '</div></div>' + UI.chip(t.status, t.status === 'Dinilai' ? 'ok' : (t.status === 'Dikirim' ? 'primary' : 'err')) + '</div>';
          }).join('') : '<p class="small muted">Belum ada tugas aktif.</p>') +
          '<a class="small" href="#/tugas">Lihat semua tugas</a></div>' +
        '<div class="card col-6 dash-stack"><div class="card-head" style="margin:0"><span class="card-title">Papan pengumuman</span></div>' +
          ((d.pengumuman || []).length ? d.pengumuman.map(function (p) {
            return '<div class="show-list-row"><div><strong>' + esc(p.judul) + '</strong><div class="xs muted">' + esc(p.ringkasan) + '</div></div><span class="xs muted">' + esc(tglID(p.tanggal)) + '</span></div>';
          }).join('') : '<p class="small muted">Belum ada pengumuman terbaru.</p>') + '</div>' +
      '</div>' +
      '<div class="card dash-stack"><div class="card-head" style="margin:0"><span class="card-title">Hasil terbaru</span></div>' +
        ((d.nilaiTerbaru || []).length ? '<div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Mata Pelajaran</th><th>Jenis</th><th>Predikat</th><th>Nilai</th><th>Tanggal</th></tr></thead><tbody>' +
          d.nilaiTerbaru.map(function (n) {
            return '<tr><td><strong>' + esc(n.mapel) + '</strong></td><td>' + esc(n.jenis) + '</td><td>' + UI.chip(n.predikat || '-', 'ok') + '</td><td class="num"><strong>' + esc(n.skor) + '</strong></td><td class="num muted">' + esc(tglID(n.tanggal)) + '</td></tr>';
          }).join('') + '</tbody></table></div>' : '<p class="small muted">Belum ada hasil yang dibagikan guru.</p>') +
      '</div>' +
      '<div class="grid-12">' +
        '<div class="card col-6 dash-stack"><div class="card-head" style="margin:0"><span class="card-title">Ringkasan kehadiran</span></div>' +
          UI.barList([
            { label: 'Hadir', val: h.Hadir || 0, kind: 'ok', teks: (h.Hadir || 0) + ' hari' },
            { label: 'Sakit', val: h.Sakit || 0, teks: (h.Sakit || 0) + ' hari' },
            { label: 'Izin', val: h.Izin || 0, teks: (h.Izin || 0) + ' hari' },
            { label: 'Alpa', val: h.Alpa || 0, kind: 'err', teks: (h.Alpa || 0) + ' hari' }
          ], Math.max(1, h.total || 1)) + '</div>' +
        '<div class="card col-6">' + UI.kalenderHtml(tenggats) + '</div>' +
      '</div></div>';
  }

  /* 5. DASBOR MURID (tanpa peringkat antarmurid!) */
  Router.daftar('murid-dash', {
    muat: function () { return [['dash.murid', {}]]; },
    render: function (ctx) {
      return Q('dash.murid', {}).then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = renderMuridWaliBody(d, false, [], '');
      });
    }
  });

  /* 6. DASBOR WALI (dengan pemilih anak kontrol segmen & TANPA menu ujian!) */
  Router.daftar('wali-dash', {
    muat: function () { return [['dash.wali', Sesi.anakAktif ? { muridId: Sesi.anakAktif } : {}]]; },
    render: function (ctx) {
      var req = Sesi.anakAktif ? { muridId: Sesi.anakAktif } : {};
      return Q('dash.wali', req).then(function (d) {
        if (ctx.basi()) return;
        if (!d.anak || !d.anak.length) {
          ctx.el.innerHTML = '<div class="container app-main">' + UI.stateEmpty('Belum ada anak terhubung', 'Hubungi Tata Usaha unit untuk memverifikasi hubungan wali dengan akun anak Anda.') + '</div>';
          return;
        }
        Sesi.anakAktif = d.terpilih;
        Store.set('anakAktif', d.terpilih);
        ctx.el.innerHTML = renderMuridWaliBody(d.data || {}, true, d.anak, d.terpilih);
      });
    },
    afterRender: function (root) {
      root.querySelectorAll('[data-pilih-anak]').forEach(function (b) {
        b.onclick = function () {
          Sesi.anakAktif = b.getAttribute('data-pilih-anak');
          Store.set('anakAktif', Sesi.anakAktif);
          Router.muatUlang();
        };
      });
    }
  });
})();
