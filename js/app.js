/* app.js — Shell Aplikasi, Header Pil Melayang (Tanpa Sidebar), RBAC Frontend,
 * Pemilih Konteks Multi-Peran/Unit, Jeda Gerakan, Prefetch Niat & Boot 0ms.
 */
(function () {
  'use strict';

  var MENU_KATALOG = [
    { id: 'yayasan', label: 'Beranda', icon: 'home', roles: ['SUPERADMIN', 'YAYASAN'], utama: true },
    { id: 'kepsek', label: 'Beranda', icon: 'home', roles: ['KEPSEK'], utama: true },
    { id: 'tu', label: 'Beranda', icon: 'home', roles: ['TU'], utama: true },
    { id: 'guru', label: 'Beranda', icon: 'home', roles: ['GURU', 'WALIKELAS'], utama: true },
    { id: 'murid-dash', label: 'Beranda', icon: 'home', roles: ['MURID'], utama: true },
    { id: 'wali-dash', label: 'Beranda', icon: 'home', roles: ['WALI'], utama: true },
    { id: 'pmb-status', label: 'Status PMB', icon: 'file-text', roles: ['CALON'], utama: true },

    // Menu utama peran (maks 5 di header pil!)
    { id: 'laporan', label: 'Laporan', icon: 'bar-chart-2', roles: ['SUPERADMIN', 'YAYASAN', 'KEPSEK', 'TU'], utama: true },
    { id: 'pmb', label: 'PMB', icon: 'user-plus', roles: ['SUPERADMIN', 'TU', 'KEPSEK', 'YAYASAN'], utama: true },
    { id: 'murid', label: 'Kesiswaan', icon: 'users', roles: ['SUPERADMIN', 'TU', 'KEPSEK', 'WALIKELAS', 'GURU'], utama: true },
    { id: 'absensi', label: 'Absensi', icon: 'check-square', roles: ['SUPERADMIN', 'TU', 'KEPSEK', 'GURU', 'WALIKELAS'], utama: true },
    { id: 'jadwal', label: 'Jadwal', icon: 'calendar', roles: ['MURID', 'WALI'], utama: true },
    { id: 'tugas', label: 'Tugas', icon: 'book-open', roles: ['MURID', 'WALI'], utama: true },
    { id: 'hasil', label: 'Hasil', icon: 'award', roles: ['MURID', 'WALI'], utama: true },
    { id: 'kehadiran', label: 'Kehadiran', icon: 'check-square', roles: ['MURID', 'WALI'], utama: true },
    { id: 'pembelajaran', label: 'Belajar', icon: 'book-open', roles: ['GURU', 'WALIKELAS', 'MURID', 'WALI'], utama: true },
    { id: 'rapor', label: 'Rapor', icon: 'file-text', roles: ['SUPERADMIN', 'KEPSEK', 'TU', 'WALIKELAS', 'GURU', 'MURID', 'WALI'], utama: true },
    { id: 'cbt', label: 'Ujian CBT', icon: 'monitor', roles: ['SUPERADMIN', 'KEPSEK', 'GURU', 'WALIKELAS', 'MURID'], utama: true }, // TIDAK tampil untuk WALI!

    // Modul tambahan & administrasi (tampil di lembar "Menu")
    { id: 'kelas', label: 'Kelas & Jadwal', icon: 'calendar', roles: ['SUPERADMIN', 'TU', 'KEPSEK', 'GURU', 'WALIKELAS'] },
    { id: 'scan', label: 'Scan QR Kartu', icon: 'qr-code', roles: ['SUPERADMIN', 'TU', 'KEPSEK', 'GURU', 'WALIKELAS'], flag: 'PETUGAS_SCAN' },
    { id: 'rekapscan', label: 'Rekap Scan QR', icon: 'check-circle', roles: ['SUPERADMIN', 'TU', 'KEPSEK', 'YAYASAN'] },
    { id: 'studio', label: 'Studio Dokumen', icon: 'layers', roles: ['SUPERADMIN', 'TU', 'KEPSEK', 'WALIKELAS'] },
    { id: 'rekrutmen', label: 'Rekrutmen & Kuota', icon: 'user-plus', roles: ['SUPERADMIN', 'TU', 'KEPSEK'] },
    { id: 'notif', label: 'WA & CRM Kontak', icon: 'message-square', roles: ['SUPERADMIN', 'YAYASAN', 'KEPSEK', 'TU'] },
    { id: 'publikasi', label: 'Publikasi Portal', icon: 'megaphone', roles: ['SUPERADMIN', 'YAYASAN', 'KEPSEK', 'TU'] },
    { id: 'foto', label: 'Foto & Galeri', icon: 'image', roles: ['SUPERADMIN', 'YAYASAN', 'KEPSEK', 'TU'], flag: 'PENGELOLA_FOTO' },
    { id: 'akses', label: 'Hak Akses Peran', icon: 'shield', roles: ['SUPERADMIN'] },
    { id: 'migrasi', label: 'Migrasi Database', icon: 'database', roles: ['SUPERADMIN'] },
    { id: 'pengaturan', label: 'Pengaturan & Audit', icon: 'settings', roles: ['SUPERADMIN', 'YAYASAN'] }
  ];

  function bolehMenu(m) {
    var me = Sesi.me;
    if (!me) return false;
    var lv = me.aksesMenu && me.aksesMenu[m.id];
    var punyaFlag = !!(m.flag && (me.flags || []).indexOf(m.flag) > -1);
    if (me.role === 'SUPERADMIN') return true;
    if (lv) return lv !== 'tidak' || punyaFlag;
    return m.roles.indexOf(me.role) > -1 || punyaFlag;
  }

  function homeForRole(role) {
    if (role === 'YAYASAN' || role === 'SUPERADMIN') return 'yayasan';
    if (role === 'KEPSEK') return 'kepsek';
    if (role === 'TU') return 'tu';
    if (role === 'GURU' || role === 'WALIKELAS') return 'guru';
    if (role === 'MURID') return 'murid-dash';
    if (role === 'WALI') return 'wali-dash';
    return 'pmb-status';
  }

  function sapaan() {
    var h = new Date().getHours();
    if (h < 11) return 'Selamat pagi';
    if (h < 15) return 'Selamat siang';
    if (h < 18) return 'Selamat sore';
    return 'Selamat malam';
  }

  var App = {
    sapaan: sapaan,
    homeForRole: homeForRole,
    bolehMenu: bolehMenu,
    boleh: function (fiturId, bawaan, butuh) {
      var me = Sesi.me;
      if (!me) return false;
      if (me.role === 'SUPERADMIN') return true;
      var lv = me.akses && me.akses[fiturId];
      if (!lv) return !!bawaan;
      return butuh === 'baca' ? lv !== 'tidak' : lv === 'crud';
    },
    terapkanGerak: function () {
      var paused = Store.get('motionPaused', false);
      document.documentElement.classList.toggle('motion-paused', !!paused);
    },
    toggleGerak: function () {
      var next = !Store.get('motionPaused', false);
      Store.set('motionPaused', next);
      this.terapkanGerak();
      toast(next ? 'Gerakan otomatis dijeda.' : 'Gerakan otomatis dilanjutkan.', 'ok');
      document.querySelectorAll('[data-motion-toggle]').forEach(function (b) {
        b.innerHTML = ic(next ? 'play' : 'pause', 'icon-sm') + '<span>' + (next ? 'Lanjutkan gerakan' : 'Jeda gerakan') + '</span>';
      });
    },
    segarkanBoot: function () {
      if (!Sesi.ada() || Date.now() - Sesi.lastBootRefresh < 15000) return;
      Sesi.lastBootRefresh = Date.now();
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
        Sesi.simpanBoot(b);
        App.renderShell(false, Router.aktif);
      }).catch(function () {});
    },
    bukaMenuLengkap: function () {
      var me = Sesi.me;
      if (!me) return;
      var items = MENU_KATALOG.filter(bolehMenu);
      var html = '<div class="dash-stack">' +
        '<div class="card-tray" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px">' +
          '<div><strong>' + esc(me.nama) + '</strong><div class="small muted">' + esc(me.roleLabel || me.role) + (me.unitNama ? ' · ' + esc(me.unitNama) : '') + '</div></div>' +
          (me.penugasan && me.penugasan.length > 1 ? '<button type="button" class="btn btn-sm" id="btnGantiCtx">Ganti peran/unit</button>' : '') +
        '</div>' +
        '<div class="menu-sheet-grid">' +
          items.map(function (m) {
            return '<a class="menu-tile ' + (Router.aktif === m.id ? 'active' : '') + '" href="#/' + m.id + '" data-nav-close>' + ic(m.icon) + '<span>' + esc(m.label) + '</span></a>';
          }).join('') +
        '</div>' +
        '<div class="btn-row" style="justify-content:space-between;border-top:1px solid var(--hairline);padding-top:14px">' +
          '<a class="btn" href="#/beranda" data-nav-close>' + ic('arrow-left', 'icon-sm') + '<span>Portal Publik</span></a>' +
          '<button type="button" class="btn btn-danger" id="btnLogout">' + ic('log-out', 'icon-sm') + '<span>Keluar</span></button>' +
        '</div></div>';
      var dlg = modal({ title: 'Semua menu', body: html, wide: true });
      dlg.el.querySelectorAll('[data-nav-close]').forEach(function (a) { a.addEventListener('click', function () { dlg.tutup(); }); });
      var btnOut = dlg.el.querySelector('#btnLogout');
      if (btnOut) btnOut.onclick = function () { dlg.tutup(); Sesi.hapus(); location.hash = '#/beranda'; toast('Anda telah keluar.', 'ok'); };
      var btnCtx = dlg.el.querySelector('#btnGantiCtx');
      if (btnCtx) btnCtx.onclick = function () { dlg.tutup(); App.bukaGantiKonteks(); };
    },
    bukaGantiKonteks: function () {
      var me = Sesi.me;
      if (!me || !me.penugasan) return;
      var html = '<div class="dash-stack">' + me.penugasan.map(function (p) {
        var aktif = p.peran === me.role && (p.unitId || '') === (me.unitId || '');
        return '<button type="button" class="btn ' + (aktif ? 'btn-primary' : '') + '" style="justify-content:space-between;width:100%" data-ctx-role="' + esc(p.peran) + '" data-ctx-unit="' + esc(p.unitId || '') + '">' +
          '<span>' + esc(p.peran) + ' · ' + esc(p.unitNama || 'Yayasan') + '</span>' + (aktif ? '<span>Aktif</span>' : '') + '</button>';
      }).join('') + '</div>';
      var dlg = modal({ title: 'Pilih peran & unit aktif', body: html });
      dlg.el.querySelectorAll('[data-ctx-role]').forEach(function (b) {
        b.onclick = function () {
          var r = b.getAttribute('data-ctx-role'), u = b.getAttribute('data-ctx-unit');
          T('auth.gantiKonteks', { role: r, unitId: u }).then(function (res) {
            Sesi.simpanToken(res.token);
            Data.hapusSemua();
            return API.panggil('auth.boot', {}, { noCtx: true });
          }).then(function (boot) {
            Sesi.simpanBoot(boot);
            dlg.tutup();
            location.hash = '#/' + homeForRole(boot.me.role);
            toast('Konteks peran diubah.', 'ok');
          }).catch(function (e) { toast(e.message, 'err'); });
        };
      });
    },
    bukaMenuPublik: function () {
      var html = '<div class="dash-stack"><div class="menu-sheet-grid">' +
        [['beranda', 'Beranda', 'home'], ['unit', 'Unit Pendidikan', 'building'], ['profil', 'Profil Yayasan', 'info'],
         ['agenda', 'Agenda & Berita', 'calendar'], ['kontak', 'Kontak Resmi', 'phone'], ['verifikasi', 'Verifikasi Dokumen', 'check-circle'],
         ['masuk', 'Masuk Portal', 'user'], ['pmb-daftar', 'Daftar Murid Baru', 'user-plus']].map(function (it) {
          return '<a class="menu-tile ' + (Router.aktif === it[0] ? 'active' : '') + '" href="#/' + it[0] + '" data-pub-close>' + ic(it[2]) + '<span>' + it[1] + '</span></a>';
        }).join('') + '</div></div>';
      var dlg = modal({ title: 'Navigasi Al-Muhtarom', body: html });
      dlg.el.querySelectorAll('[data-pub-close]').forEach(function (a) { a.addEventListener('click', function () { dlg.tutup(); }); });
    },
    renderShell: function (isPub, pageId) {
      var hdr = document.getElementById('shell-header');
      if (!hdr) return;
      if (isPub) {
        var overSky = pageId === 'beranda';
        hdr.innerHTML =
          '<header class="pub-header ' + (overSky ? 'over-sky' : 'solid') + '" id="pubHeader">' +
            '<nav class="pub-nav" aria-label="Navigasi Utama">' +
              '<a class="pub-brand" href="#/beranda"><span class="ring-mark" aria-hidden="true"></span><span>Al-Muhtarom</span></a>' +
              '<div class="pub-links">' +
                '<a href="#/beranda" class="' + (pageId === 'beranda' ? 'active' : '') + '">Beranda</a>' +
                '<a href="#/unit" class="' + (pageId === 'unit' || pageId === 'unit-detail' ? 'active' : '') + '">Unit</a>' +
                '<a href="#/profil" class="' + (pageId === 'profil' ? 'active' : '') + '">Profil</a>' +
                '<a href="#/agenda" class="' + (pageId === 'agenda' ? 'active' : '') + '">Agenda</a>' +
                '<a href="#/berita" class="' + (pageId === 'berita' ? 'active' : '') + '">Berita</a>' +
                '<a href="#/kontak" class="' + (pageId === 'kontak' ? 'active' : '') + '">Kontak</a>' +
                '<a href="#/' + (Sesi.ada() && Sesi.me ? homeForRole(Sesi.me.role) : 'masuk') + '">' + (Sesi.ada() ? 'Dasbor' : 'Masuk') + '</a>' +
              '</div>' +
              '<div class="pub-actions">' +
                '<a class="btn btn-primary btn-cta pub-cta-desktop" href="#/pmb-daftar"><span>Daftar Murid Baru</span><span class="disc">' + ic('arrow-right', 'icon-sm') + '</span></a>' +
                '<button type="button" class="pub-menu-btn" id="pubMenuBtn" aria-label="Buka menu navigasi">' + ic('menu', 'icon-sm') + '<span>Menu</span></button>' +
              '</div>' +
            '</nav>' +
          '</header>';
        var pmb = document.getElementById('pubMenuBtn');
        if (pmb) pmb.onclick = function () { App.bukaMenuPublik(); };
        var ph = document.getElementById('pubHeader');
        if (ph && overSky) ph.classList.toggle('scrolled', window.scrollY > 40);
      } else {
        var me = Sesi.me || { nama: 'Pengguna', role: '', roleLabel: '' };
        var boleh = MENU_KATALOG.filter(bolehMenu);
        var utama = boleh.filter(function (m) { return m.utama; }).slice(0, 5);
        hdr.innerHTML =
          '<div class="app-header-wrap"><header class="app-header">' +
            '<a class="pub-brand" href="#/' + homeForRole(me.role) + '"><span class="ring-mark" aria-hidden="true"></span><span>Al-Muhtarom</span></a>' +
            '<nav class="app-nav-links" aria-label="Menu Utama">' +
              utama.map(function (m) {
                return '<a href="#/' + m.id + '" class="' + (pageId === m.id ? 'active' : '') + '">' + esc(m.label) + '</a>';
              }).join('') +
            '</nav>' +
            '<div class="pub-actions">' +
              '<button type="button" class="app-ctx-chip" id="appCtxBtn" title="Ganti peran/unit">' + esc(me.roleLabel || me.role) + (me.unitKode ? ' · ' + esc(me.unitKode) : '') + '</button>' +
              '<button type="button" class="btn btn-sm" id="appMenuBtn" aria-label="Buka seluruh menu">' + ic('menu', 'icon-sm') + '<span>Menu</span></button>' +
            '</div>' +
          '</header></div>';
        document.getElementById('appMenuBtn').onclick = function () { App.bukaMenuLengkap(); };
        var cb = document.getElementById('appCtxBtn');
        if (cb) cb.onclick = function () { if (me.penugasan && me.penugasan.length > 1) App.bukaGantiKonteks(); else App.bukaMenuLengkap(); };
      }
    },
    prefetchPeran: function () {
      var list = MENU_KATALOG.filter(bolehMenu).slice(0, 5);
      var reqs = [];
      list.forEach(function (m) {
        var d = Pages[m.id];
        if (d && d.muat) reqs = reqs.concat(d.muat({}));
      });
      Data.prefetch(reqs, false);
    }
  };
  window.App = App;

  /* ---------- Efek header kaca saat scroll (tanpa layout thrashing) */
  window.addEventListener('scroll', function () {
    var ph = document.getElementById('pubHeader');
    if (ph && ph.classList.contains('over-sky')) ph.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });

  /* ---------- Prefetch NIAT saat hover / touchstart / focusin pada tautan menu */
  var niatLast = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#/"]') : null;
      if (!a) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0];
      var d = Pages[id];
      if (!d || !d.muat || Date.now() - (niatLast[id] || 0) < 30000) return;
      niatLast[id] = Date.now();
      Data.prefetch(d.muat({}), true);
    }, { passive: true });
  });

  /* ---------- Polling adaptif ringan hanya saat tab terlihat */
  var activeAt = Date.now();
  ['mousemove', 'keydown', 'touchstart'].forEach(function (ev) {
    document.addEventListener(ev, function () { activeAt = Date.now(); }, { passive: true });
  });
  setInterval(function () {
    if (!Sesi.ada() || document.hidden) return;
    var idle = Date.now() - activeAt > 120000;
    if (idle) return;
    API.hangatkan('tick');
  }, 60000);

  /* ---------- Boot 0ms: pulihkan boot & SWR dari sessionStorage, lalu segarkan diam-diam */
  window.addEventListener('hashchange', function () { Router.tampilkan(false); });
  document.addEventListener('DOMContentLoaded', function () {
    App.terapkanGerak();
    API.hangatkan('portal');

    if (Sesi.ada()) {
      var bootLama = Sesi.bootTersimpan();
      if (bootLama) {
        Sesi.simpanBoot(bootLama);
        Data.pulihkanSesi();
        Router.tampilkan(false); // 0ms menunggu!
        App.prefetchPeran();
        API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
          Sesi.simpanBoot(b);
          App.renderShell(!!(Pages[Router.aktif] && Pages[Router.aktif].publik), Router.aktif);
        }).catch(function () {});
        return;
      }
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
        Sesi.simpanBoot(b);
        Router.tampilkan(false);
        App.prefetchPeran();
      }).catch(function () {
        Router.tampilkan(false);
      });
      return;
    }
    Router.tampilkan(false);
  });

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('./sw.js').catch(function () {});
  }
})();
