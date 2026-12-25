/* scan.js — Pos Scan QR Kartu Murid & Rekap Petugas (gas-scan-qr-petugas)
 * • 1 orang 1 token QR (terima token murni / URL ?t=TOKEN)
 * • Mode Scan QR (kamera html5-qrcode lazy) & Centang Manual (konfirmasi identitas wajib)
 * • Antrean offline di localStorage (sinkron otomatis saat online, idempoten via clientId)
 * • Rekap Scan mencatat siapa petugas & metode (Scan QR / Centang manual) + ekspor CSV
 */
(function () {
  'use strict';

  var Q_KEY = 'scan_queue_v6';
  var IDX_KEY = 'scan_index_v6';
  var JENIS_LIST = [
    { id: 'HADIR', label: 'Kehadiran Harian' },
    { id: 'SNACK', label: 'Pengambilan Snack' },
    { id: 'PULANG', label: 'Kepulangan Murid' },
    { id: 'SOUVENIR', label: 'Tanda Terima Kit (Permanen)' }
  ];

  function parseKodeLokal(raw) {
    var s = String(raw || '').trim();
    var m = s.match(/[?&]t=([A-Za-z0-9]+)/);
    if (m) return m[1].toUpperCase();
    m = s.match(/^ALM[-:|]?([A-Z0-9]{6,})$/i);
    if (m) return m[1].toUpperCase();
    return s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  function beep(ok) {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ac = new Ctx(), osc = ac.createOscillator(), g = ac.createGain();
      osc.type = ok ? 'sine' : 'square';
      osc.frequency.value = ok ? 880 : 280;
      g.gain.value = 0.08;
      osc.connect(g); g.connect(ac.destination);
      osc.start(); osc.stop(ac.currentTime + (ok ? 0.12 : 0.25));
    } catch (e) {}
    try { if (navigator.vibrate) navigator.vibrate(ok ? 60 : [80, 40, 80]); } catch (e) {}
  }

  function getQueue() { return Store.get(Q_KEY, []); }
  function setQueue(arr) { Store.set(Q_KEY, arr); }

  var html5Scanner = null;
  function stopCamera() {
    if (html5Scanner) {
      try { html5Scanner.stop().then(function () { html5Scanner.clear(); }).catch(function () {}); } catch (e) {}
      html5Scanner = null;
    }
  }

  /* 1. POS PEMINDAIAN QR & CENTANG MANUAL */
  Router.daftar('scan', {
    kerangka: 'kartu',
    muat: function () { return [['scan.index', {}], ['scan.stats', {}]]; },
    render: function (ctx) {
      stopCamera();
      return Promise.all([Q('scan.index', {}), Q('scan.stats', {})]).then(function (res) {
        if (ctx.basi()) return;
        var idxData = res[0] || { peserta: [] };
        var st = res[1] || { per: {}, totalPeserta: 0, terakhir: [] };
        Store.set(IDX_KEY, idxData.peserta || []);
        ctx._scan = {
          peserta: idxData.peserta || [],
          label: idxData.label || {},
          paketHadir: idxData.paketHadir || ['HADIR'],
          jenis: Store.get('scan_jenis', 'HADIR'),
          mode: Store.get('scan_mode', 'qr'),
          stats: st
        };
        var qLen = getQueue().length;
        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="page-head"><div><h1>Pos <span class="accent">Scan QR</span> Kartu Murid</h1>' +
            '<p class="small muted">Satu QR per murid & staf. Scan hadir otomatis memperbarui absensi kelas harian.</p></div>' +
            '<div class="btn-row"><span id="scanNetBadge">' + UI.chip(navigator.onLine ? 'Online' : 'Offline — antre lokal', navigator.onLine ? 'ok' : 'err') + '</span>' +
            '<button type="button" class="btn btn-sm ' + (qLen ? 'btn-primary' : '') + '" id="btnSyncScan">' + ic('refresh', 'icon-sm') + '<span>Sinkron (' + qLen + ')</span></button>' +
            '<a class="btn btn-sm" href="#/rekapscan">Rekap Petugas</a></div></div>' +

          '<div class="grid-12">' +
            '<div class="card col-3 stat-card"><div class="stat-top">Hadir Hari Ini</div><div class="stat-val" id="stHadir">' + angka((st.per && st.per.HADIR) || 0) + '</div><span class="xs muted">dari ' + angka(st.totalPeserta || 0) + ' kartu aktif</span></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Snack</div><div class="stat-val">' + angka((st.per && st.per.SNACK) || 0) + '</div></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Kepulangan</div><div class="stat-val">' + angka((st.per && st.per.PULANG) || 0) + '</div></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Kit / Perlengkapan</div><div class="stat-val">' + angka((st.per && st.per.SOUVENIR) || 0) + '</div></div>' +
          '</div>' +

          '<div class="card dash-stack">' +
            '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px">' +
              '<div class="tab-bar" id="scanJenisBar">' +
                JENIS_LIST.map(function (j) {
                  return '<button type="button" class="tab-pill ' + (ctx._scan.jenis === j.id ? 'active' : '') + '" data-sj="' + j.id + '">' + esc(j.label) + '</button>';
                }).join('') +
              '</div>' +
              '<div class="segmented">' +
                '<button type="button" class="seg-btn ' + (ctx._scan.mode === 'qr' ? 'active' : '') + '" data-sm="qr">Scan QR</button>' +
                '<button type="button" class="seg-btn ' + (ctx._scan.mode === 'manual' ? 'active' : '') + '" data-sm="manual">Centang Manual</button>' +
              '</div>' +
            '</div>' +

            '<div id="scanResBox"></div>' +

            '<div id="paneQr" class="' + (ctx._scan.mode === 'qr' ? '' : 'hidden') + ' dash-stack">' +
              '<div class="grid-12">' +
                '<div class="col-7 dash-stack">' +
                  '<div class="scan-box" id="qrReader"><div style="text-align:center;padding:24px;display:grid;gap:10px;justify-items:center">' +
                    ic('camera', 'icon-lg accent') +
                    '<p class="small muted">Arahkan kamera ke kode QR pada kartu murid.</p>' +
                    '<button type="button" class="btn btn-primary" id="btnStartCam">Aktifkan Kamera</button>' +
                  '</div></div>' +
                  '<button type="button" class="btn btn-sm hidden" id="btnStopCam" style="justify-self:start">Matikan Kamera</button>' +
                '</div>' +
                '<div class="col-5 dash-stack">' +
                  '<form id="frmKodeManual" class="card-tray dash-stack">' +
                    '<strong class="small">Input Token / Pemindai USB</strong>' +
                    '<input class="input" id="inKodeQr" placeholder="Contoh: ALM5A001AB atau tempel URL" autocomplete="off">' +
                    '<button type="submit" class="btn btn-primary">Catat Sekarang</button>' +
                    '<p class="xs muted">Mendukung scanner barcode USB dan ketik kode manual.</p>' +
                  '</form>' +
                  '<div class="card-tray dash-stack" style="gap:8px">' +
                    '<strong class="small">Pemindaian Terakhir</strong>' +
                    '<div id="scanRecent">' + renderRecent(st.terakhir || []) + '</div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div id="paneManual" class="' + (ctx._scan.mode === 'manual' ? '' : 'hidden') + ' dash-stack">' +
              '<div class="btn-row" style="justify-content:space-between">' +
                '<input class="input" id="scanCari" placeholder="Cari nama, NIS, kelas, atau token…" style="max-width:340px">' +
                '<label class="check-row"><input type="checkbox" id="scanHideDone"><span>Sembunyikan yang sudah tercatat</span></label>' +
              '</div>' +
              '<div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Nama</th><th>Kategori & Info</th><th>Sudah Tercatat</th><th>Aksi</th></tr></thead><tbody id="manualTbody"></tbody></table></div>' +
            '</div>' +
          '</div></div>';
      });
    },
    afterRender: function (root, ctx) {
      var st = ctx._scan;
      if (!st) return;
      var lastKode = '', lastAt = 0;

      function updateBadge() {
        var b = root.querySelector('#btnSyncScan');
        var q = getQueue();
        if (b) {
          b.innerHTML = ic('refresh', 'icon-sm') + '<span>Sinkron (' + q.length + ')</span>';
          b.classList.toggle('btn-primary', q.length > 0);
        }
        var nb = root.querySelector('#scanNetBadge');
        if (nb) nb.innerHTML = UI.chip(navigator.onLine ? 'Online' : 'Offline — antre lokal', navigator.onLine ? 'ok' : 'err');
      }

      function showRes(status, judul, detail) {
        var box = root.querySelector('#scanResBox');
        if (!box) return;
        var cls = status === 'SAH' ? 'sah' : (status === 'DUPLIKAT' ? 'dup' : 'err');
        box.innerHTML = '<div class="scan-result ' + cls + '" role="status"><strong>' + esc(judul) + '</strong><span class="small">' + esc(detail) + '</span></div>';
      }

      function findLocal(tok) {
        return st.peserta.filter(function (p) { return p.t === tok; })[0] || null;
      }

      function prosesKode(raw, manual) {
        var tok = parseKodeLokal(raw);
        if (!tok) return;
        if (!manual && tok === lastKode && Date.now() - lastAt < 3500) return;
        lastKode = tok; lastAt = Date.now();

        var local = findLocal(tok);
        var item = {
          kode: tok,
          jenis: st.jenis,
          clientId: uid(),
          waktu: new Date().toISOString(),
          perangkat: (navigator.userAgent || 'Web').slice(0, 40),
          manual: !!manual
        };

        if (local) showRes('DUPLIKAT', local.n + ' (' + local.u + ')', 'Mencatat ' + st.jenis + '…');

        function queueOffline() {
          if (!local) { beep(false); showRes('TIDAK_DITEMUKAN', 'QR tidak dikenal', 'Kode "' + tok + '" tidak ada di indeks unit ini.'); return; }
          if ((local.sd || []).indexOf(st.jenis) > -1) { beep(false); showRes('DUPLIKAT', local.n, 'Sudah tercatat sebelumnya (terdeteksi offline).'); return; }
          var q = getQueue(); q.push(item); setQueue(q);
          local.sd = (local.sd || []).concat([st.jenis]);
          beep(true);
          showRes('SAH', local.n + ' — tersimpan offline', 'Masuk antrean HP. Akan disinkronkan saat koneksi kembali.');
          updateBadge();
          renderManual();
        }

        if (!navigator.onLine) { queueOffline(); return; }
        T('scan.do', item, { diam: true }).then(function (r) {
          var ok = r.status === 'SAH';
          beep(ok);
          showRes(r.status, (r.peserta && r.peserta.nama) || tok, r.pesan + (r.metode ? ' · ' + r.metode : ''));
          if (local && (r.tercatat || []).length) {
            r.tercatat.forEach(function (j) { if (local.sd.indexOf(j) === -1) local.sd.push(j); });
          }
          if (ok && st.jenis === 'HADIR') {
            var hEl = root.querySelector('#stHadir');
            if (hEl) hEl.textContent = angka(Number(hEl.textContent.replace(/\D/g, '') || 0) + 1);
          }
          renderManual();
        }).catch(function (err) {
          if (err.code === 'JARINGAN') queueOffline();
          else { beep(false); showRes('ERROR', 'Ditolak', err.message); }
        });
      }

      function sinkronAntrean() {
        var q = getQueue();
        if (!q.length) return toast('Tidak ada antrean offline.', 'ok');
        if (!navigator.onLine) return toast('Masih offline. Sambungkan internet terlebih dahulu.', 'err');
        T('scan.sync', { items: q }).then(function (r) {
          setQueue([]);
          updateBadge();
          toast(r.message || 'Antrean tersinkron.', 'ok');
          Router.muatUlang();
        }).catch(function (e) { toast(e.message, 'err'); });
      }

      function renderManual() {
        var tb = root.querySelector('#manualTbody');
        if (!tb) return;
        var q = String((root.querySelector('#scanCari') || {}).value || '').toLowerCase();
        var hideDone = !!(root.querySelector('#scanHideDone') || {}).checked;
        var filtered = st.peserta.filter(function (p) {
          if (hideDone && (p.sd || []).indexOf(st.jenis) > -1) return false;
          if (!q) return true;
          return (p.n + ' ' + p.s + ' ' + p.t + ' ' + p.kl).toLowerCase().indexOf(q) > -1;
        }).slice(0, 60);
        if (!filtered.length) { tb.innerHTML = '<tr><td colspan="4" class="muted">Tidak ada peserta yang cocok.</td></tr>'; return; }
        tb.innerHTML = filtered.map(function (p) {
          var sudah = (p.sd || []).indexOf(st.jenis) > -1;
          var chips = (p.sd || []).map(function (j) { return UI.chip(j, 'ok'); }).join(' ');
          return '<tr><td><strong>' + esc(p.n) + '</strong><div class="xs muted"><code>' + esc(p.t) + '</code></div></td>' +
            '<td>' + esc(p.k) + '<div class="xs muted">' + esc(p.s) + '</div></td>' +
            '<td>' + (chips || '<span class="xs muted">Belum</span>') + '</td>' +
            '<td>' + (sudah ? UI.chip('Sudah', 'ok') : '<button type="button" class="btn btn-sm btn-primary" data-man-tok="' + esc(p.t) + '">Centang</button>') + '</td></tr>';
        }).join('');
        tb.querySelectorAll('[data-man-tok]').forEach(function (b) {
          b.onclick = function () {
            var p = findLocal(b.getAttribute('data-man-tok'));
            if (!p) return;
            var dlg = modal({
              title: 'Konfirmasi Centang Manual',
              body: '<div class="dash-stack">' +
                '<div class="card-tray small"><strong>' + esc(p.n) + '</strong><div class="muted">' + esc(p.k + ' · ' + p.s) + '</div><div style="margin-top:6px">Layanan: <strong>' + esc(st.jenis) + '</strong> · Petugas: ' + esc((Sesi.me && Sesi.me.nama) || '-') + '</div></div>' +
                '<label class="check-row"><input type="checkbox" id="ckPastikan"><span>Saya sudah memastikan identitas orang ini benar di lokasi.</span></label>' +
              '</div>',
              buttons: [
                { label: 'Batal' },
                { label: 'Centang sekarang', cls: 'btn-primary', onClick: function (bd) {
                  if (!bd.querySelector('#ckPastikan').checked) { toast('Centang konfirmasi identitas terlebih dahulu.', 'err'); return false; }
                  prosesKode(p.t, true);
                } }
              ]
            });
          };
        });
      }

      root.querySelectorAll('[data-sj]').forEach(function (b) {
        b.onclick = function () {
          st.jenis = b.getAttribute('data-sj');
          Store.set('scan_jenis', st.jenis);
          root.querySelectorAll('[data-sj]').forEach(function (x) { x.classList.toggle('active', x === b); });
          renderManual();
        };
      });
      root.querySelectorAll('[data-sm]').forEach(function (b) {
        b.onclick = function () {
          st.mode = b.getAttribute('data-sm');
          Store.set('scan_mode', st.mode);
          root.querySelectorAll('[data-sm]').forEach(function (x) { x.classList.toggle('active', x === b); });
          root.querySelector('#paneQr').classList.toggle('hidden', st.mode !== 'qr');
          root.querySelector('#paneManual').classList.toggle('hidden', st.mode !== 'manual');
          if (st.mode !== 'qr') stopCamera();
          else renderManual();
        };
      });
      root.querySelector('#frmKodeManual').onsubmit = function (e) {
        e.preventDefault();
        var inp = root.querySelector('#inKodeQr');
        prosesKode(inp.value, false);
        inp.value = '';
        inp.focus();
      };
      root.querySelector('#scanCari').oninput = debounce(renderManual, 150);
      root.querySelector('#scanHideDone').onchange = renderManual;
      root.querySelector('#btnSyncScan').onclick = sinkronAntrean;

      root.querySelector('#btnStartCam').onclick = function () {
        var box = root.querySelector('#qrReader');
        UI.lazyLib('https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js', function () { return !!window.Html5Qrcode; })
          .then(function () {
            box.innerHTML = '<div id="qrCamTarget" style="width:100%"></div>';
            html5Scanner = new window.Html5Qrcode('qrCamTarget');
            html5Scanner.start(
              { facingMode: 'environment' },
              { fps: 12, qrbox: { width: 230, height: 230 } },
              function (decoded) { prosesKode(decoded, false); },
              function () {}
            ).then(function () {
              root.querySelector('#btnStopCam').classList.remove('hidden');
            }).catch(function () {
              box.innerHTML = '<div style="padding:24px;text-align:center" class="small muted">Kamera tidak dapat dibuka (izin ditolak atau perangkat tidak mendukung). Gunakan tab <strong>Centang Manual</strong> atau input token USB.</div>';
            });
          }).catch(function (e) { toast(e.message, 'err'); });
      };
      root.querySelector('#btnStopCam').onclick = function () {
        stopCamera();
        root.querySelector('#btnStopCam').classList.add('hidden');
        Router.muatUlang();
      };

      window.addEventListener('online', updateBadge);
      window.addEventListener('offline', updateBadge);
      renderManual();
    }
  });

  function renderRecent(list) {
    if (!list.length) return '<p class="xs muted">Belum ada pemindaian hari ini.</p>';
    return list.slice(0, 8).map(function (s) {
      var man = /^MANUAL/i.test(String(s.perangkat || ''));
      return '<div class="show-list-row" style="padding:7px 0"><div><strong class="xs">' + esc(s.nama) + '</strong><div class="xs muted">' + esc(s.jenis) + (man ? ' (manual)' : '') + ' · ' + esc(tglID(s.waktu, true)) + '</div></div>' + UI.chip(s.status, s.status === 'SAH' ? 'ok' : (s.status === 'DUPLIKAT' ? 'primary' : 'err')) + '</div>';
    }).join('');
  }

  /* 2. REKAP SCAN QR & JEJAK PETUGAS */
  Router.daftar('rekapscan', {
    kerangka: 'tabel',
    muat: function (q) { return [['scan.report', { jenis: (q && q.jenis) || 'HADIR' }]]; },
    render: function (ctx) {
      var jenis = ctx.q.jenis || 'HADIR';
      var tgl = ctx.q.tanggal || new Date().toISOString().slice(0, 10);
      return Q('scan.report', { jenis: jenis, tanggal: tgl }, { paksa: true }).then(function (d) {
        if (ctx.basi()) return;
        ctx._rep = d;
        var ptKeys = Object.keys(d.petugas || {});
        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="page-head"><div><h1>Rekap <span class="accent">Scan QR</span> & Petugas</h1><p class="small muted">Tanggal ' + esc(d.tanggal) + ' · Transparansi siapa yang memindai dan metode (Scan QR / Centang manual).</p></div>' +
            '<div class="btn-row"><input class="input" type="date" id="rkTgl" value="' + esc(tgl) + '" style="width:auto">' +
            '<button type="button" class="btn btn-sm" id="rkExpCsv">' + ic('download', 'icon-sm') + '<span>Unduh CSV</span></button>' +
            '<button type="button" class="btn btn-sm" onclick="window.print()">' + ic('printer', 'icon-sm') + '<span>Cetak</span></button>' +
            '<a class="btn btn-primary btn-sm" href="#/scan">Kembali ke Pos Scan</a></div></div>' +
          '<div class="tab-bar">' + JENIS_LIST.map(function (j) {
            return '<a class="tab-pill ' + (j.id === jenis ? 'active' : '') + '" href="#/rekapscan?jenis=' + j.id + '&tanggal=' + encodeURIComponent(tgl) + '">' + esc(j.label) + '</a>';
          }).join('') + '</div>' +
          '<div class="grid-12">' +
            '<div class="card col-4 stat-card"><div class="stat-top">Tercatat / Total</div><div class="stat-val">' + angka(d.sudah) + '/' + angka(d.total) + '</div><span class="xs muted">' + (d.total ? Math.round((d.sudah / d.total) * 100) : 0) + '% selesai</span></div>' +
            '<div class="card col-4 stat-card"><div class="stat-top">Metode Scan QR</div><div class="stat-val">' + angka((d.metode && d.metode['Scan QR']) || 0) + '</div></div>' +
            '<div class="card col-4 stat-card"><div class="stat-top">Centang Manual</div><div class="stat-val">' + angka((d.metode && d.metode['Centang manual']) || 0) + '</div></div>' +
          '</div>' +
          (ptKeys.length ? '<div class="card"><span class="card-title">Kinerja per petugas</span><div class="btn-row" style="margin-top:12px">' +
            ptKeys.map(function (nm) {
              var x = d.petugas[nm];
              return UI.chip(nm + ': ' + x.qr + ' QR · ' + x.manual + ' manual', 'primary');
            }).join('') + '</div></div>' : '') +
          '<div class="card dash-stack">' +
            '<div class="btn-row"><button type="button" class="tab-pill active" data-rf="">Semua</button><button type="button" class="tab-pill" data-rf="Sudah">Sudah</button><button type="button" class="tab-pill" data-rf="Belum">Belum</button><button type="button" class="tab-pill" data-rf="Centang manual">Manual saja</button></div>' +
            '<div class="tbl-wrap"><table class="tbl tbl-stack" id="tblRekapScan"><thead><tr><th>Nama</th><th>Kategori</th><th>Status</th><th>Waktu</th><th>Petugas</th><th>Metode</th><th>Aksi</th></tr></thead><tbody>' +
            (d.rows || []).map(function (r) {
              return '<tr data-st="' + esc(r.status) + '" data-met="' + esc(r.metode) + '"><td><strong>' + esc(r.nama) + '</strong><div class="xs muted">' + esc(r.sub) + '</div></td><td>' + esc(r.kategori) + '</td><td>' + UI.chip(r.status, r.status === 'Sudah' ? 'ok' : '') + '</td><td class="num xs">' + (r.waktu ? esc(tglID(r.waktu, true)) : '—') + '</td><td>' + esc(r.petugas || '—') + '</td><td>' + (r.metode ? UI.chip(r.metode, r.metode === 'Centang manual' ? 'primary' : '') : '—') + '</td><td>' + (r.scanId && jenis !== 'SOUVENIR' ? '<button type="button" class="btn btn-sm btn-danger" data-batal-sc="' + esc(r.scanId) + '">Batal</button>' : '—') + '</td></tr>';
            }).join('') + '</tbody></table></div></div></div>';
      });
    },
    afterRender: function (root, ctx) {
      root.querySelector('#rkTgl').onchange = function (e) {
        location.hash = '#/rekapscan?jenis=' + encodeURIComponent(ctx._rep.jenis) + '&tanggal=' + encodeURIComponent(e.target.value);
      };
      root.querySelector('#rkExpCsv').onclick = function () { UI.exportCSV((ctx._rep && ctx._rep.rows) || [], 'rekap-scan-' + ctx._rep.jenis + '-' + ctx._rep.tanggal + '.csv'); };
      root.querySelectorAll('[data-rf]').forEach(function (b) {
        b.onclick = function () {
          root.querySelectorAll('[data-rf]').forEach(function (x) { x.classList.toggle('active', x === b); });
          var f = b.getAttribute('data-rf');
          root.querySelectorAll('#tblRekapScan tbody tr').forEach(function (tr) {
            var show = !f || tr.getAttribute('data-st') === f || tr.getAttribute('data-met') === f;
            tr.style.display = show ? '' : 'none';
          });
        };
      });
      root.querySelectorAll('[data-batal-sc]').forEach(function (b) {
        b.onclick = function () {
          konfirmasi('Batalkan catatan scan ini? (Hadir & snack berpasangan ikut dibatalkan.)', { ya: 'Ya, Batalkan', bahaya: true }).then(function (ok) {
            if (!ok) return;
            T('scan.batal', { scanId: b.getAttribute('data-batal-sc') }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
          });
        };
      });
    }
  });
})();
