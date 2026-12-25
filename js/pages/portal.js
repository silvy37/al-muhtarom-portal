/* portal.js — Beranda 12 bagian (PRD §5.1), Unit, Profil, Agenda, Berita, Kontak, Verifikasi, Masuk & Akses Darurat */
(function () {
  'use strict';

  function footerHtml(s) {
    s = s || {};
    var wa = String(s.waResmi || '').replace(/^0/, '62');
    return '<footer class="pub-footer"><div class="container">' +
      '<div class="footer-grid">' +
        '<div><a class="pub-brand" href="#/beranda"><span class="ring-mark" aria-hidden="true"></span><span>Al-Muhtarom</span></a>' +
          '<p class="small muted" style="margin-top:10px;max-width:34ch">' + esc(s.alamatResmi || 'Yayasan Pendidikan Islam Al-Muhtarom') + '</p></div>' +
        '<div class="footer-links"><strong class="small">Navigasi</strong><a href="#/unit">Unit Pendidikan</a><a href="#/profil">Profil Yayasan</a><a href="#/agenda">Agenda</a><a href="#/berita">Berita</a></div>' +
        '<div class="footer-links"><strong class="small">Layanan</strong><a href="#/pmb-daftar">Daftar Murid Baru</a><a href="./daftar.html">Formulir Publik QR</a><a href="#/verifikasi">Verifikasi Dokumen</a><a href="#/masuk">Masuk Portal</a></div>' +
        '<div class="footer-links"><strong class="small">Kontak Resmi</strong>' +
          (wa ? '<a href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp TU</a>' : '') +
          (s.emailResmi ? '<a href="mailto:' + esc(s.emailResmi) + '">' + esc(s.emailResmi) + '</a>' : '') +
          '<a href="#/kontak">Kebijakan Privasi & Ketentuan</a>' +
          '<a href="javascript:window.scrollTo({top:0,behavior:\'smooth\'})">Kembali ke atas</a></div>' +
      '</div>' +
      '<div class="wordmark-sky" aria-hidden="true">Al-Muhtarom</div>' +
      '<p class="xs muted" style="text-align:center;margin-top:16px">' + esc(s.namaYayasan || 'Yayasan Al-Muhtarom') + ' · Seluruh hak cipta dilindungi.</p>' +
    '</div></footer>';
  }

  function loadHomeData() {
    if (!configReady()) {
      return Promise.resolve({
        settings: { namaYayasan: 'Yayasan Pendidikan Islam Al-Muhtarom', alamatResmi: 'Atur URL backend di js/config.js untuk memuat data live.', emailResmi: 'layanan@al-muhtarom.sch.id' },
        units: [
          { id: 'kb', kode: 'KB', nama: 'Kelompok Bermain', rentangUsia: '2–3 tahun', pmbStatus: 'Profil sedang disiapkan' },
          { id: 'paud', kode: 'PAUD', nama: 'PAUD Terpadu', rentangUsia: '3–4 tahun', pmbStatus: 'Profil sedang disiapkan' },
          { id: 'ra', kode: 'RA', nama: 'Raudhatul Athfal', rentangUsia: '4–6 tahun', pmbStatus: 'Profil sedang disiapkan' },
          { id: 'mi', kode: 'MI', nama: 'Madrasah Ibtidaiyah', rentangUsia: '6–12 tahun', pmbStatus: 'Profil sedang disiapkan' }
        ],
        keunggulan: [], berita: [], faq: [], jadwalHarian: [], pengurus: []
      });
    }
    return Q('portal.home', {}, { ttl: 60000 }).catch(function () {
      return { settings: {}, units: [], keunggulan: [], berita: [], faq: [], jadwalHarian: [], pengurus: [] };
    });
  }

  /* 1. BERANDA (urutan 12 bagian sesuai PRD §5.1) */
  Router.daftar('beranda', {
    publik: true, tanpaSkeleton: true,
    muat: function () { return [['portal.home', {}]]; },
    render: function (ctx) {
      return loadHomeData().then(function (d) {
        if (ctx.basi()) return;
        var s = d.settings || {};
        var units = d.units || [];
        var paused = Store.get('motionPaused', false);
        var skyImg = d.skyFoto && d.skyFoto.url ? '<img class="hero-sky-photo" src="' + esc(d.skyFoto.url) + '" alt="" aria-hidden="true">' : '';
        var keunggulan = (d.keunggulan || []).slice(0, 5);
        var jadwal = (d.jadwalHarian || []).slice(0, 5);
        var berita = (d.berita || []).slice(0, 3);
        var faq = d.faq || [];
        var wa = String(s.waResmi || '').replace(/^0/, '62');

        ctx.el.innerHTML =
          // Bagian 2: Panel langit showpiece + 3: Tiga tumpukan kartu
          '<section class="hero-sky-wrap">' +
            '<div class="hero-sky-bg" aria-hidden="true">' + skyImg + '<div class="sky-grid"></div><div class="sky-scrim"></div></div>' +
            '<div class="container hero-inner">' +
              '<div class="hero-pill">Selamat Datang di Al-Muhtarom</div>' +
              '<h1 class="hero-title">Empat Jenjang,<br>Satu Yayasan</h1>' +
              '<p class="hero-lead">KB, PAUD, RA, dan MI. Satu portal untuk mengenal sekolah, mendaftar, dan mengikuti perkembangan anak.</p>' +
              '<div class="hero-btns">' +
                '<a class="btn btn-ink" href="#/pmb-daftar"><span>Daftar Murid Baru</span><span class="disc">' + ic('arrow-right', 'icon-sm') + '</span></a>' +
                '<a class="btn btn-white" href="#/unit">Lihat Unit</a>' +
              '</div>' +
              '<button type="button" class="motion-toggle" data-motion-toggle>' + ic(paused ? 'play' : 'pause', 'icon-sm') + '<span>' + (paused ? 'Lanjutkan gerakan' : 'Jeda gerakan') + '</span></button>' +
            '</div>' +
            '<div class="container"><div class="showpiece-grid" aria-hidden="true">' +
              '<div class="show-side"><div class="show-frame"><div class="show-card">' +
                '<div class="card-head"><span class="chip">Data contoh</span>' + ic('check-circle', 'icon-sm') + '</div>' +
                '<h4>Kehadiran dicatat</h4>' +
                '<div class="show-list-row"><span>Kelompok A</span><span class="chip chip-ok">Hadir 16/16</span></div>' +
                '<div class="show-list-row"><span>PAUD B</span><span class="chip chip-ok">Hadir 18/18</span></div>' +
                '<div class="show-list-row"><span>Kelas 5 MI</span><span class="chip chip-primary">Hadir 24/25</span></div>' +
              '</div></div></div>' +
              '<div><div class="show-frame show-float"><div class="show-card">' +
                '<div class="card-head"><span class="chip">Data contoh</span><span class="xs muted">Minggu ini</span></div>' +
                '<h3>Perkembangan anak minggu ini</h3>' +
                '<div class="show-metrics">' +
                  '<div class="show-metric"><span class="xs muted">Kehadiran</span><strong>100%</strong><span class="xs" style="color:var(--success)">5 hari penuh</span></div>' +
                  '<div class="show-metric"><span class="xs muted">Tugas</span><strong>4/4</strong><span class="xs accent">Tuntas</span></div>' +
                  '<div class="show-metric"><span class="xs muted">Hafalan</span><strong>Baik</strong><span class="xs muted">Terpantau</span></div>' +
                '</div>' +
                '<div class="show-list-row"><span>Catatan wali kelas</span><span class="chip chip-ok">Disetujui</span></div>' +
              '</div></div></div>' +
              '<div class="show-side"><div class="show-frame"><div class="show-card">' +
                '<div class="card-head"><span class="chip">Data contoh</span>' + ic('megaphone', 'icon-sm') + '</div>' +
                '<h4>Pengumuman</h4>' +
                '<div class="show-list-row"><span>Pertemuan Wali</span><span class="xs muted">Sabtu</span></div>' +
                '<div class="show-list-row"><span>Jadwal PMB</span><span class="chip chip-primary">Dibuka</span></div>' +
              '</div></div></div>' +
            '</div></div>' +
          '</section>' +

          // Bagian 4: Keunggulan (bento) — sembunyikan yang kosong
          (keunggulan.length ?
            '<section class="pub-section container"><div class="sec-head"><h2>Keunggulan <span class="accent">sekolah</span></h2><p>Nilai dan pembiasaan yang dibangun konsisten dari usia dini hingga madrasah.</p></div>' +
            '<div class="bento-grid">' + keunggulan.map(function (k, i) {
              var icons = ['book-open', 'users', 'check-circle', 'building', 'award'];
              return '<article class="bento-card ' + (i === 0 ? 'bento-wide' : '') + '"><div class="bento-icon">' + ic(icons[i % icons.length]) + '</div><h3>' + esc(k.judul) + '</h3><p class="small muted">' + esc(k.ringkasan) + '</p></article>';
            }).join('') + '</div></section>' : '') +

          // Bagian 5: Tentang sekolah + kartu fakta
          '<section class="pub-section container"><div class="about-grid">' +
            '<div><h2 style="margin-bottom:14px">Satu naungan untuk <span class="accent">tumbuh kembang</span> utuh</h2>' +
            '<p class="muted" style="max-width:56ch">' + esc(s.namaYayasan || 'Yayasan Al-Muhtarom') + ' menyatukan administrasi penerimaan, pencatatan kehadiran harian, komunikasi keluarga, serta pembelajaran terarah untuk keempat jenjang.</p></div>' +
            '<div class="fact-tray">' +
              '<div class="fact-item"><span class="small muted">Jumlah unit</span><strong class="num">' + units.length + ' jenjang</strong></div>' +
              '<div class="fact-item"><span class="small muted">Nama yayasan</span><strong>' + esc(s.namaSingkat || 'Al-Muhtarom') + '</strong></div>' +
              (s.tahunAjaranAktif ? '<div class="fact-item"><span class="small muted">Tahun ajaran</span><strong class="num">' + esc(s.tahunAjaranAktif) + '</strong></div>' : '') +
              '<div class="fact-item"><span class="small muted">Status PMB</span>' + UI.chip(units.some(function (u) { return u.pmbStatus === 'Dibuka'; }) ? 'Dibuka' : 'Ditutup', units.some(function (u) { return u.pmbStatus === 'Dibuka'; }) ? 'ok' : '') + '</div>' +
            '</div>' +
          '</div></section>' +

          // Bagian 6: Jelajahi unit (2x2 kartu baki)
          '<section class="pub-section container"><div class="sec-head"><h2>Jelajahi <span class="accent">unit pendidikan</span></h2><p>Pilih jenjang untuk membaca profil, jadwal kegiatan, galeri berizin, dan persyaratan PMB.</p></div>' +
          '<div class="unit-grid">' + units.map(function (u) {
            return '<div class="unit-tray"><div class="unit-card-in">' +
              '<div class="card-head" style="margin-bottom:4px"><h3>' + esc(u.nama) + '</h3>' + UI.chip(u.pmbStatus || 'Ditutup', u.pmbStatus === 'Dibuka' ? 'ok' : '') + '</div>' +
              '<p class="small muted">' + esc(u.kode) + ' · Usia ' + esc(u.rentangUsia || '-') + (u.kepalaNama ? ' · ' + esc(u.kepalaNama) : '') + '</p>' +
              (u.pmbBukaBerikut ? '<p class="xs muted">Buka berikutnya: ' + esc(u.pmbBukaBerikut) + '</p>' : '') +
              '<div style="margin-top:auto;padding-top:10px"><a class="btn btn-sm" href="#/unit-detail?kode=' + encodeURIComponent(u.kode) + '"><span>Lihat profil</span>' + ic('arrow-right', 'icon-sm') + '</a></div>' +
            '</div></div>';
          }).join('') + '</div></section>' +

          // Bagian 7: Diagram alir + 3 langkah PMB
          '<section class="pub-section container"><div class="sec-head"><h2>Satu portal, <span class="accent">satu gambaran</span> utuh</h2><p>Seluruh catatan sekolah mengalir rapi dari kelas menuju laporan dan portal keluarga.</p></div>' +
          '<div class="flow-box">' +
            '<div class="flow-nodes">' +
              '<div class="flow-list"><div class="flow-chip">Kegiatan Belajar</div><div class="flow-chip">Kehadiran</div><div class="flow-chip">Tugas</div></div>' +
              '<div><div class="flow-line" aria-hidden="true"></div><div class="flow-hub"><span class="ring-mark" aria-hidden="true"></span><span>Al-Muhtarom</span></div><div class="flow-line" aria-hidden="true"></div></div>' +
              '<div class="flow-list"><div class="flow-chip">Nilai & Rapor</div><div class="flow-chip">Pengumuman</div><div class="flow-chip">Agenda</div></div>' +
            '</div>' +
            '<div class="steps-3">' +
              '<div class="step-tile"><div class="step-no">1</div><h4>Daftar</h4><p class="small muted">Pilih unit dan lengkapi 5 langkah formulir PMB serta berkas.</p></div>' +
              '<div class="step-tile"><div class="step-no">2</div><h4>Verifikasi Berkas</h4><p class="small muted">TU memeriksa kelengkapan dan mengabarkan hasil melalui portal.</p></div>' +
              '<div class="step-tile"><div class="step-no">3</div><h4>Masuk Kelas</h4><p class="small muted">Daftar ulang dan penempatan langsung terhubung ke absensi dan wali.</p></div>' +
            '</div>' +
          '</div></section>' +

          // Bagian 8: Sehari di sekolah
          (jadwal.length ?
            '<section class="pub-section container"><div class="sec-head"><h2>Sehari di <span class="accent">sekolah</span></h2><p>Ritme kegiatan harian yang seimbang antara ibadah, belajar, dan istirahat.</p></div>' +
            '<div class="timeline-tray">' + jadwal.map(function (j) {
              return '<div class="timeline-row"><span class="timeline-time">' + esc(j.jam) + '</span><div><strong>' + esc(j.kegiatan) + '</strong><p class="small muted">' + esc(j.keterangan) + '</p></div></div>';
            }).join('') + '</div></section>' : '') +

          // Bagian 9: Pengumuman & berita terbaru
          (berita.length ?
            '<section class="pub-section container"><div class="card-head"><div class="sec-head" style="margin:0"><h2>Pengumuman & <span class="accent">berita terbaru</span></h2></div><a class="btn btn-sm" href="#/berita">Lihat semua</a></div>' +
            '<div class="news-grid" style="margin-top:20px">' + berita.map(function (b) {
              return '<article class="news-card"><div class="card-head" style="margin:0">' + UI.chip(b.kategori || b.jenis, 'primary') + '<span class="xs muted">' + esc(tglID(b.tanggal)) + '</span></div><h4>' + esc(b.judul) + '</h4><p class="small muted">' + esc(b.ringkasan) + '</p></article>';
            }).join('') + '</div></section>' : '') +

          // Bagian 10: FAQ akordeon
          (faq.length ?
            '<section class="pub-section container"><div class="sec-head"><h2>Pertanyaan yang <span class="accent">sering diajukan</span></h2><p>Jawaban resmi Tata Usaha terkait pendaftaran dan penggunaan portal.</p></div>' +
            '<div class="faq-list">' + faq.map(function (f) {
              return '<details class="faq-item"><summary><span>' + esc(f.judul) + '</span>' + ic('chevron-down', 'icon-sm') + '</summary><p>' + esc(f.ringkasan) + '</p></details>';
            }).join('') + '</div><p class="small muted" style="margin-top:16px">Masih ada pertanyaan? <a href="#/kontak">Hubungi kontak resmi Tata Usaha</a>.</p></section>' : '') +

          // Bagian 11: Kartu penutup gradasi biru
          '<section class="pub-section container"><div class="closing-card">' +
            '<h2>Siap bergabung bersama Al-Muhtarom?</h2>' +
            '<p>Daftarkan putra-putri Anda secara daring dari rumah atau hubungi tim Tata Usaha kami untuk informasi jadwal kunjungan.</p>' +
            '<div class="btn-row" style="justify-content:center">' +
              '<a class="btn btn-ink" href="#/pmb-daftar"><span>Daftar Murid Baru</span><span class="disc">' + ic('arrow-right', 'icon-sm') + '</span></a>' +
              (wa ? '<a class="btn btn-white" href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener">Hubungi TU</a>' : '<a class="btn btn-white" href="#/kontak">Hubungi TU</a>') +
            '</div>' +
          '</div></section>' +

          // Bagian 12: Footer
          footerHtml(s);
      });
    },
    afterRender: function (root) {
      root.querySelectorAll('[data-motion-toggle]').forEach(function (b) {
        b.onclick = function () { App.toggleGerak(); };
      });
    }
  });

  /* 2. DAFTAR UNIT */
  Router.daftar('unit', {
    publik: true,
    muat: function () { return [['portal.home', {}]]; },
    render: function (ctx) {
      return loadHomeData().then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = '<div class="container" style="padding-top:96px;padding-bottom:48px"><div class="sec-head"><h1>Unit <span class="accent">Pendidikan</span></h1><p>Empat jenjang di bawah naungan Yayasan Al-Muhtarom.</p></div>' +
          '<div class="unit-grid">' + (d.units || []).map(function (u) {
            return '<div class="unit-tray"><div class="unit-card-in"><div class="card-head"><h3>' + esc(u.nama) + '</h3>' + UI.chip(u.pmbStatus, u.pmbStatus === 'Dibuka' ? 'ok' : '') + '</div>' +
              '<p class="small muted">Rentang usia: ' + esc(u.rentangUsia || '-') + '</p>' +
              (u.kepalaNama ? '<p class="small">Kepala: ' + esc(u.kepalaNama) + '</p>' : '') +
              (u.pmbBukaBerikut ? '<p class="xs muted">Jadwal buka berikutnya: ' + esc(u.pmbBukaBerikut) + '</p>' : '') +
              '<div class="btn-row" style="margin-top:auto;padding-top:12px"><a class="btn btn-primary btn-sm" href="#/unit-detail?kode=' + encodeURIComponent(u.kode) + '">Lihat profil</a><a class="btn btn-sm" href="#/pmb-daftar?unit=' + encodeURIComponent(u.kode) + '">Daftar PMB</a></div>' +
            '</div></div>';
          }).join('') + '</div></div>' + footerHtml(d.settings);
      });
    }
  });

  /* 3. PROFIL UNIT */
  Router.daftar('unit-detail', {
    publik: true,
    render: function (ctx) {
      var kode = ctx.q.kode || 'MI';
      return Q('portal.unit', { kode: kode }).then(function (d) {
        if (ctx.basi()) return;
        var u = d.unit;
        if (!u || u.statusProfil === 'Belum Siap') {
          ctx.el.innerHTML = '<div class="container" style="padding-top:96px">' + UI.stateEmpty('Profil sedang disiapkan', 'Admin unit sedang melengkapi informasi profil ini.', '<a class="btn" href="#/unit">Kembali ke Daftar Unit</a>') + '</div>';
          return;
        }
        ctx.el.innerHTML = '<div class="container dash-stack" style="padding-top:96px;padding-bottom:48px">' +
          '<div class="hero-card"><div><h1>' + esc(u.nama) + '</h1><p>' + esc(u.kode) + ' · Usia ' + esc(u.rentangUsia) + ' · ' + esc(u.kurikulum || '') + '</p></div><a class="btn btn-white" href="#/pmb-daftar?unit=' + encodeURIComponent(u.kode) + '">Daftar ' + esc(u.kode) + '</a></div>' +
          '<div class="grid-12">' +
            '<div class="card col-8 dash-stack"><h3>Sejarah, Visi & Misi</h3><p class="small muted">' + esc(u.sejarah || '-') + '</p><p class="small"><strong>Visi:</strong> ' + esc(u.visi || '-') + '</p><p class="small"><strong>Misi:</strong> ' + esc(u.misi || '-') + '</p></div>' +
            '<div class="card col-4 dash-stack"><h3>Persyaratan PMB</h3>' + (u.syaratPmb && u.syaratPmb.length ? '<ul class="small" style="margin:0;padding-left:18px">' + u.syaratPmb.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' : '<p class="small muted">Hubungi TU untuk rincian syarat.</p>') + '</div>' +
          '</div>' +
          (d.pendidik && d.pendidik.length ? '<div class="card"><h3>Pendidik</h3><div class="menu-sheet-grid" style="margin-top:12px">' + d.pendidik.map(function (p) { return '<div class="card-tray"><strong>' + esc(p.nama) + '</strong><div class="xs muted">' + esc(p.jabatan) + '</div></div>'; }).join('') + '</div></div>' : '') +
          (d.galeri && d.galeri.length ? '<div class="card"><h3>Galeri Berizin</h3><div class="galeri-grid" style="margin-top:14px">' + d.galeri.map(function (g) {
            return '<figure class="galeri-card" style="margin:0"><div class="galeri-img-wrap ' + (g.rasio === '4:5' ? 'r45' : '') + '"><img src="' + esc(g.url) + '" alt="' + esc(g.alt) + '" loading="lazy"></div><figcaption style="padding:12px"><span class="small">' + esc(g.keterangan) + '</span>' + (g.statusSumber === 'Ilustrasi' ? ' <span class="chip">Foto ilustrasi</span>' : '') + '</figcaption></figure>';
          }).join('') + '</div></div>' : '') +
          '</div>' + footerHtml();
      });
    }
  });

  /* 4. PROFIL YAYASAN */
  Router.daftar('profil', {
    publik: true,
    render: function (ctx) {
      return loadHomeData().then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = '<div class="container dash-stack" style="padding-top:96px;padding-bottom:48px">' +
          '<div class="sec-head"><h1>Profil <span class="accent">Yayasan</span></h1><p>' + esc((d.settings || {}).namaYayasan || 'Yayasan Al-Muhtarom') + '</p></div>' +
          '<div class="card"><p class="muted">' + esc((d.settings || {}).kebijakanPrivasi || '') + '</p></div>' +
          '<div class="card"><h3>Pengurus & Pimpinan</h3><div class="menu-sheet-grid" style="margin-top:14px">' +
            ((d.pengurus || []).length ? d.pengurus.map(function (p) { return '<div class="card-tray"><strong>' + esc(p.nama) + '</strong><div class="xs muted">' + esc(p.jabatan) + '</div></div>'; }).join('') : '<p class="small muted">Daftar pengurus sedang diperbarui.</p>') +
          '</div></div></div>' + footerHtml(d.settings);
      });
    }
  });

  /* 5. AGENDA & BERITA */
  function renderAgendaBerita(ctx, mode) {
    var bln = ctx.q.bulan || new Date().toISOString().slice(0, 7);
    return Q('portal.agenda', { bulan: bln }).then(function (d) {
      if (ctx.basi()) return;
      var parts = bln.split('-').map(Number);
      var nextD = new Date(parts[0], parts[1], 1);
      var nextBln = nextD.getFullYear() + '-' + String(nextD.getMonth() + 1).padStart(2, '0');
      var list = mode === 'agenda' ? d.agenda : d.berita;
      ctx.el.innerHTML = '<div class="container dash-stack" style="padding-top:96px;padding-bottom:48px">' +
        '<div class="page-head"><div><h1>' + (mode === 'agenda' ? 'Agenda <span class="accent">Bulanan</span>' : 'Berita & <span class="accent">Pengumuman</span>') + '</h1><p class="muted">Periode ' + esc(bln) + '</p></div>' +
        '<div class="tab-bar"><a class="tab-pill ' + (mode === 'agenda' ? 'active' : '') + '" href="#/agenda">Agenda</a><a class="tab-pill ' + (mode === 'berita' ? 'active' : '') + '" href="#/berita">Berita</a></div></div>' +
        (list && list.length ? '<div class="news-grid">' + list.map(function (x) {
          return '<article class="news-card"><div class="card-head" style="margin:0">' + UI.chip(x.kategori || x.jenis, 'primary') + '<span class="xs muted">' + esc(tglID(x.tanggal)) + '</span></div><h4>' + esc(x.judul) + '</h4><p class="small muted">' + esc(x.ringkasan || x.isi) + '</p>' + (x.lokasi ? '<p class="xs muted">Lokasi: ' + esc(x.lokasi) + '</p>' : '') + '</article>';
        }).join('') + '</div>' : UI.stateEmpty('Belum ada ' + mode + ' pada bulan ini', 'Silakan periksa jadwal pada bulan berikutnya.', '<a class="btn btn-primary btn-sm" href="#/' + mode + '?bulan=' + nextBln + '">Lihat bulan berikutnya (' + nextBln + ')</a>')) +
        '</div>' + footerHtml();
    });
  }
  Router.daftar('agenda', { publik: true, render: function (ctx) { return renderAgendaBerita(ctx, 'agenda'); } });
  Router.daftar('berita', { publik: true, render: function (ctx) { return renderAgendaBerita(ctx, 'berita'); } });

  /* 6. KONTAK & VERIFIKASI */
  Router.daftar('kontak', {
    publik: true,
    render: function (ctx) {
      return loadHomeData().then(function (d) {
        if (ctx.basi()) return;
        var s = d.settings || {};
        var wa = String(s.waResmi || '').replace(/^0/, '62');
        ctx.el.innerHTML = '<div class="container dash-stack" style="padding-top:96px;padding-bottom:48px">' +
          '<div class="sec-head"><h1>Kontak <span class="accent">Resmi</span></h1><p>Hubungi Tata Usaha Yayasan Al-Muhtarom untuk informasi pendaftaran dan layanan sekolah.</p></div>' +
          '<div class="grid-12">' +
            '<div class="card col-6 dash-stack"><h3>Informasi Layanan</h3><p class="small"><strong>Alamat:</strong> ' + esc(s.alamatResmi || '-') + '</p><p class="small"><strong>Email:</strong> ' + esc(s.emailResmi || '-') + '</p>' +
            (wa ? '<div><a class="btn btn-primary" href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener">' + ic('phone', 'icon-sm') + '<span>Hubungi WhatsApp TU</span></a></div>' : '') + '</div>' +
            '<div class="card col-6 dash-stack"><h3>Kebijakan Privasi & Ketentuan PMB</h3><p class="small muted">' + esc(s.kebijakanPrivasi || '') + '</p><p class="small muted">' + esc(s.ketentuanPmb || '') + '</p></div>' +
          '</div></div>' + footerHtml(s);
      });
    }
  });

  Router.daftar('verifikasi', {
    publik: true,
    render: function (ctx) {
      ctx.el.innerHTML = '<div class="container" style="padding-top:96px;padding-bottom:48px;max-width:680px"><div class="card dash-stack">' +
        '<h1>Verifikasi <span class="accent">Dokumen</span></h1><p class="small muted">Periksa keabsahan rapor, laporan resmi, atau bukti pendaftaran PMB tanpa menampilkan data pribadi anak.</p>' +
        '<form id="vForm" class="btn-row"><input class="input" id="vKode" placeholder="Masukkan kode verifikasi" style="flex:1" required value="' + esc(ctx.q.k || '') + '"><button type="submit" class="btn btn-primary">Periksa</button></form>' +
        '<div id="vOut"></div></div></div>' + footerHtml();
    },
    afterRender: function (root) {
      var f = root.querySelector('#vForm'), out = root.querySelector('#vOut');
      f.onsubmit = function (e) {
        e.preventDefault();
        out.innerHTML = '<p class="small muted">Memeriksa…</p>';
        T('verifikasi.cek', { kode: f.vKode.value.trim() }, { noCtx: true }).then(function (d) {
          var cls = d.status === 'sah' ? 'ok' : (d.status === 'diganti' ? 'primary' : 'err');
          out.innerHTML = '<div class="card-tray dash-stack" style="gap:8px">' + UI.chip(d.status.toUpperCase(), cls) + '<p class="small"><strong>' + esc(d.pesan) + '</strong></p>' +
            (d.nomor ? '<p class="xs muted">Jenis: ' + esc(d.jenis) + ' · Nomor: ' + esc(d.nomor) + ' · Versi: ' + esc(d.versi) + ' · Unit: ' + esc(d.unit) + '</p>' : '') + '</div>';
        }).catch(function (err) { out.innerHTML = '<p class="field-err">' + esc(err.message) + '</p>'; });
      };
    }
  });

  /* 7. MASUK (Email OTP, Google OAuth, Akun Murid — tanpa sandi di Sheets) */
  Router.daftar('masuk', {
    publik: true,
    render: function (ctx) {
      ctx.el.innerHTML = '<div class="container" style="padding-top:96px;padding-bottom:48px;max-width:520px">' +
        '<div class="card dash-stack">' +
          '<div><h1>Masuk ke <span class="accent">Al-Muhtarom</span></h1><p class="small muted" style="margin-top:6px">Wali, calon wali, dan staf masuk dengan email terverifikasi atau akun Google. Murid masuk dengan identitas sekolah.</p></div>' +
          '<div class="segmented"><button type="button" class="seg-btn active" data-lt="email">Email (Kode 6 digit)</button><button type="button" class="seg-btn" data-lt="murid">Akun Murid</button></div>' +
          '<div id="ltEmail" class="dash-stack">' +
            '<form id="frmOtpReq" class="dash-stack">' +
              '<div class="field"><label for="inEmailM">Alamat email terdaftar</label><input class="input" id="inEmailM" type="email" required placeholder="nama@email.com"></div>' +
              '<button type="submit" class="btn btn-primary" id="btnKirimOtp">Kirim kode verifikasi</button>' +
            '</form>' +
            '<form id="frmOtpVer" class="dash-stack hidden">' +
              '<div class="field"><label for="inOtp">Kode 6 digit dari email</label><input class="input num" id="inOtp" inputmode="numeric" maxlength="6" placeholder="123456" required></div>' +
              '<button type="submit" class="btn btn-primary">Verifikasi & Masuk</button>' +
            '</form>' +
            '<div id="gWrap" style="border-top:1px solid var(--hairline);padding-top:14px;display:grid;gap:8px;justify-items:center"></div>' +
          '</div>' +
          '<form id="ltMurid" class="dash-stack hidden">' +
            '<div class="field"><label for="inNis">NIS / NISN</label><input class="input" id="inNis" required placeholder="Contoh: 26MI001"></div>' +
            '<div class="field"><label for="inPin">Kode akses murid</label><input class="input" id="inPin" type="password" required autocomplete="off" placeholder="Kode dari Tata Usaha"></div>' +
            '<button type="submit" class="btn btn-primary">Masuk sebagai Murid</button>' +
          '</form>' +
          '<div id="loginErr" class="field-err hidden" role="alert"></div>' +
        '</div></div>';
    },
    afterRender: function (root, ctx) {
      var err = root.querySelector('#loginErr'), next = ctx.q.next || '';
      function selesaiLogin(loginRes) {
        Sesi.simpanToken(loginRes.token);
        Data.hapusSemua();
        return API.panggil('auth.boot', {}, { noCtx: true }).then(function (b) {
          Sesi.simpanBoot(b);
          toast('Berhasil masuk sebagai ' + (b.me.roleLabel || b.me.role) + '.', 'ok');
          location.hash = '#/' + (next || App.homeForRole(b.me.role));
        });
      }
      root.querySelectorAll('[data-lt]').forEach(function (b) {
        b.onclick = function () {
          root.querySelectorAll('[data-lt]').forEach(function (x) { x.classList.remove('active'); });
          b.classList.add('active');
          var t = b.getAttribute('data-lt');
          root.querySelector('#ltEmail').classList.toggle('hidden', t !== 'email');
          root.querySelector('#ltMurid').classList.toggle('hidden', t !== 'murid');
        };
      });
      var emailAktif = '';
      root.querySelector('#frmOtpReq').onsubmit = function (e) {
        e.preventDefault(); err.classList.add('hidden');
        emailAktif = root.querySelector('#inEmailM').value.trim();
        var btn = root.querySelector('#btnKirimOtp'); btn.disabled = true;
        T('auth.mintaKode', { email: emailAktif }, { noCtx: true }).then(function (r) {
          toast(r.message || 'Kode dikirim ke email Anda.', 'ok');
          root.querySelector('#frmOtpVer').classList.remove('hidden');
          root.querySelector('#inOtp').focus();
          btn.disabled = false;
        }).catch(function (er) { err.textContent = er.message; err.classList.remove('hidden'); btn.disabled = false; });
      };
      root.querySelector('#frmOtpVer').onsubmit = function (e) {
        e.preventDefault(); err.classList.add('hidden');
        T('auth.verifikasiKode', { email: emailAktif, kode: root.querySelector('#inOtp').value.trim() }, { noCtx: true })
          .then(selesaiLogin).catch(function (er) { err.textContent = er.message; err.classList.remove('hidden'); });
      };
      root.querySelector('#ltMurid').onsubmit = function (e) {
        e.preventDefault(); err.classList.add('hidden');
        T('auth.murid', { identitas: root.querySelector('#inNis').value.trim(), pin: root.querySelector('#inPin').value.trim() }, { noCtx: true })
          .then(selesaiLogin).catch(function (er) { err.textContent = er.message; err.classList.remove('hidden'); });
      };
      // Muat Google Client ID dari server (bukan hardcode di frontend!)
      if (configReady()) {
        API.panggil('auth.config', {}, { noCtx: true, diam: true }).then(function (cfg) {
          if (!cfg || !cfg.googleClientId) return;
          UI.lazyLib('https://accounts.google.com/gsi/client', function () { return !!(window.google && google.accounts); }).then(function () {
            google.accounts.id.initialize({
              client_id: cfg.googleClientId,
              callback: function (resp) {
                T('auth.google', { idToken: resp.credential, untukPmb: true }, { noCtx: true })
                  .then(selesaiLogin).catch(function (er) { err.textContent = er.message; err.classList.remove('hidden'); });
              }
            });
            google.accounts.id.renderButton(root.querySelector('#gWrap'), { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with' });
          }).catch(function () {});
        }).catch(function () {});
      }
    }
  });

  /* 8. AKSES DARURAT (tersembunyi di #/darurat — TIDAK ditautkan di mana pun) */
  Router.daftar('darurat', {
    publik: true,
    render: function (ctx) {
      ctx.el.innerHTML = '<div class="container" style="padding-top:96px;max-width:440px"><div class="card dash-stack">' +
        '<div>' + UI.chip('Akses darurat', 'err') + '<h2 style="margin-top:8px">Super Admin</h2><p class="small muted">Gunakan hanya saat login Google/email terkendala. Semua percobaan dicatat di Log Audit.</p></div>' +
        '<form id="frmDarurat" class="dash-stack">' +
          '<div class="field"><label for="dUser">Nama pengguna</label><input class="input" id="dUser" autocomplete="off" required></div>' +
          '<div class="field"><label for="dPass">Kata sandi darurat</label><input class="input" id="dPass" type="password" autocomplete="off" required></div>' +
          '<div id="dErr" class="field-err hidden" role="alert"></div>' +
          '<button type="submit" class="btn btn-primary">Masuk</button>' +
        '</form></div></div>';
    },
    afterRender: function (root) {
      root.querySelector('#frmDarurat').onsubmit = function (e) {
        e.preventDefault();
        var err = root.querySelector('#dErr'); err.classList.add('hidden');
        T('auth.darurat', { username: root.querySelector('#dUser').value.trim(), password: root.querySelector('#dPass').value }, { noCtx: true })
          .then(function (r) {
            Sesi.simpanToken(r.token); Data.hapusSemua();
            return API.panggil('auth.boot', {}, { noCtx: true });
          }).then(function (b) {
            Sesi.simpanBoot(b);
            toast('Masuk dengan akses darurat. Segera rotasi sandi di Pengaturan.', 'ok');
            location.hash = '#/pengaturan';
          }).catch(function (er) { err.textContent = er.message; err.classList.remove('hidden'); });
      };
    }
  });
})();
