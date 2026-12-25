/* notif-crm.js — Notifikasi WA (Fonnte) + Email + Blast + CRM Kontak (gas-notifikasi-wa-crm)
 * • Saklar utama 2 lapis (WA / Email) + matriks ON/OFF tiap kejadian (kegiatan harian, tugas, absensi, PMB, rapor)
 * • Token Fonnte disimpan di Script Properties (tampil tersamar saja!)
 * • Antrean non-blocking, Blast massal menghormati Opt-Out, Sinkronisasi CRM & Validasi WA
 */
(function () {
  'use strict';

  Router.daftar('notif', {
    kerangka: 'tabel',
    muat: function () { return [['notif.status', {}], ['crm.stats', {}]]; },
    render: function (ctx) {
      var tab = ctx.q.tab || 'saklar';
      return Promise.all([Q('notif.status', {}), Q('crm.stats', {}), tab === 'antrean' ? Q('notif.antrean', {}, { paksa: true }) : Promise.resolve({ rows: [] }), tab === 'crm' ? Q('crm.list', {}) : Promise.resolve({ rows: [] })]).then(function (res) {
        if (ctx.basi()) return;
        var st = res[0] || {}, cs = res[1] || {}, ant = res[2].rows || [], crm = res[3].rows || [];
        ctx._notif = st;
        var evKeys = Object.keys(st.matriks || {});

        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="page-head"><div><h1>Notifikasi <span class="accent">WA, Email & CRM</span></h1>' +
            '<p class="small muted">Atur ON/OFF notifikasi kegiatan harian, tugas, absensi, PMB, dan rapor. Semua dikirim lewat antrean non-blocking.</p></div>' +
            '<div class="btn-row"><button type="button" class="btn btn-sm" id="nfKuras">' + ic('send', 'icon-sm') + '<span>Proses Antrean (' + angka((st.statistik || {}).antri) + ')</span></button>' +
            '<button type="button" class="btn btn-primary btn-sm" id="nfUjiBtn">Kirim Uji</button></div></div>' +

          '<div class="grid-12">' +
            '<div class="card col-3 stat-card"><div class="stat-top">Kanal WhatsApp</div><div class="stat-val" style="font-size:22px">' + (st.waAktif ? 'Aktif' : 'Nonaktif') + '</div>' + UI.chip(st.tokenAda ? ('Token: ' + st.tokenSamar) : 'Token belum diisi', st.tokenAda ? 'ok' : 'err') + '</div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Kuota Email Hari Ini</div><div class="stat-val">' + (st.sisaKuotaEmail >= 0 ? angka(st.sisaKuotaEmail) : '—') + '</div><span class="xs muted">' + (st.emailAktif ? 'Email Aktif' : 'Nonaktif') + '</span></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Total Kontak CRM</div><div class="stat-val">' + angka(cs.total || 0) + '</div><span class="xs muted">Opt-out: ' + angka(cs.optOut || 0) + '</span></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Antrean / Terkirim</div><div class="stat-val">' + angka((st.statistik || {}).antri) + ' / ' + angka((st.statistik || {}).terkirim) + '</div><span class="xs muted">Gagal: ' + angka((st.statistik || {}).gagal) + '</span></div>' +
          '</div>' +

          '<div class="tab-bar">' +
            '<a class="tab-pill ' + (tab === 'saklar' ? 'active' : '') + '" href="#/notif?tab=saklar">Saklar Kejadian</a>' +
            '<a class="tab-pill ' + (tab === 'antrean' ? 'active' : '') + '" href="#/notif?tab=antrean">Antrean Pesan</a>' +
            '<a class="tab-pill ' + (tab === 'blast' ? 'active' : '') + '" href="#/notif?tab=blast">Blast WA Massal</a>' +
            '<a class="tab-pill ' + (tab === 'crm' ? 'active' : '') + '" href="#/notif?tab=crm">CRM Kontak</a>' +
          '</div>' +

          (tab === 'saklar' ?
            '<div class="card dash-stack">' +
              '<div class="form-grid cols-2">' +
                '<div class="card-tray" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px">' +
                  '<label class="switch"><input type="checkbox" id="nfWaOn" ' + (st.waAktif ? 'checked' : '') + '><span class="switch-track"></span><span><strong>WhatsApp (Fonnte)</strong></span></label>' +
                  '<label class="switch"><input type="checkbox" id="nfEmOn" ' + (st.emailAktif ? 'checked' : '') + '><span class="switch-track"></span><span><strong>Email (MailApp)</strong></span></label>' +
                '</div>' +
                '<div class="card-tray form-grid cols-2">' +
                  '<div class="field"><label class="xs">Batch per proses</label><input class="input num" type="number" id="nfBatch" value="' + esc(st.batch || 20) + '"></div>' +
                  '<div class="field"><label class="xs">Jeda (detik)</label><input class="input num" type="number" id="nfJeda" value="' + esc(st.jedaDetik || 3) + '"></div>' +
                '</div>' +
              '</div>' +
              '<div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Kejadian</th><th>Kategori</th><th>WA</th><th>Email</th><th>Ringkasan Pesan</th></tr></thead><tbody>' +
                evKeys.map(function (ev) {
                  var m = st.matriks[ev];
                  return '<tr data-ev="' + esc(ev) + '"><td><strong>' + esc(m.label) + '</strong><div class="xs muted"><code>' + esc(ev) + '</code></div></td><td>' + UI.chip(m.kategori || 'Umum') + '</td>' +
                    '<td><input type="checkbox" class="ev-wa" style="width:20px;height:20px;accent-color:var(--primary)" ' + (m.wa ? 'checked' : '') + '></td>' +
                    '<td><input type="checkbox" class="ev-em" style="width:20px;height:20px;accent-color:var(--primary)" ' + (m.email ? 'checked' : '') + '></td>' +
                    '<td><input class="input ev-msg" style="min-height:36px;font-size:13px" value="' + esc(m.pesan) + '"></td></tr>';
                }).join('') +
              '</tbody></table></div>' +
              '<div class="btn-row" style="justify-content:space-between"><a class="small" href="#/pengaturan?tab=rahasia">Ubah Token Fonnte di Script Properties →</a><button type="button" class="btn btn-primary" id="nfSaveMatriks">Simpan Pengaturan Notifikasi</button></div>' +
            '</div>' : '') +

          (tab === 'antrean' ?
            '<div class="card"><div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Kanal</th><th>Penerima</th><th>Event</th><th>Status</th><th>Respon</th><th>Aksi</th></tr></thead><tbody>' +
              (ant.length ? ant.map(function (a) {
                return '<tr><td>' + UI.chip(a.kanal) + '</td><td><strong>' + esc(a.namaPenerima) + '</strong><div class="xs muted">' + esc(a.tujuan) + '</div></td><td>' + esc(a.event) + '</td><td>' + UI.chip(a.status, a.status === 'Terkirim' ? 'ok' : (a.status === 'Gagal' ? 'err' : 'primary')) + '</td><td class="xs muted">' + esc(a.respon || '-') + '</td><td>' + (a.status === 'Antri' ? '<button type="button" class="btn btn-sm btn-danger" data-bat-ant="' + esc(a.id) + '">Batal</button>' : '—') + '</td></tr>';
              }).join('') : '<tr><td colspan="6" class="muted">Antrean pesan kosong.</td></tr>') + '</tbody></table></div></div>' : '') +

          (tab === 'blast' ?
            '<div class="card dash-stack"><span class="card-title">Broadcast / Blast WA Ber-batch (Anti-banned & Hormati Opt-Out)</span>' +
              '<form id="frmBlast" class="dash-stack">' +
                '<div class="form-grid cols-2"><div class="field"><label>Judul kampanye</label><input class="input" id="blJudul" required placeholder="Pengingat Kegiatan Akhir Pekan"></div>' +
                '<div class="field"><label>Sasaran segmen</label><select class="select" id="blSeg"><option value="SEMUA">Semua Kontak Valid</option><option value="Wali Murid">Wali Murid</option><option value="Calon Wali PMB">Calon Wali PMB</option><option value="Guru & Staf">Guru & Staf</option></select></div></div>' +
                '<div class="field"><label>Isi pesan (placeholder: {nama}, {institusi}, {link})</label><textarea class="textarea" id="blPesan" required>Assalamu\'alaikum {nama},\n...\n— {institusi}</textarea></div>' +
                '<div><button type="submit" class="btn btn-primary">Jadwalkan Blast via Antrean</button></div>' +
              '</form></div>' : '') +

          (tab === 'crm' ?
            '<div class="card dash-stack">' +
              '<div class="btn-row" style="justify-content:space-between">' +
                '<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" id="crmSyncBtn">Sinkronkan dari Murid/Wali/PMB</button><button type="button" class="btn btn-sm" id="crmCekWaBtn">Validasi Nomor WA (Fonnte)</button></div>' +
                '<input class="input" id="crmCari" placeholder="Cari nama, WA, segmen…" style="max-width:280px">' +
              '</div>' +
              '<div class="tbl-wrap"><table class="tbl tbl-stack" id="tblCrm"><thead><tr><th>Nama</th><th>Segmen</th><th>WhatsApp / Email</th><th>Status WA</th><th>Opt-Out</th><th>Aksi</th></tr></thead><tbody>' +
                (crm.length ? crm.map(function (k) {
                  return '<tr><td><strong>' + esc(k.nama) + '</strong><div class="xs muted">' + esc(k.info || k.tag || '') + '</div></td><td>' + UI.chip(k.segmen) + '</td><td><div class="num small">' + esc(k.noWa || '-') + '</div><div class="xs muted">' + esc(k.email || '-') + '</div></td><td>' + UI.chip(k.statusWa || 'Belum dicek', k.statusWa === 'Terdaftar' ? 'ok' : '') + '</td><td>' + (k.optOut === 'YA' ? UI.chip('Opt-Out', 'err') : UI.chip('Aktif', 'ok')) + '</td><td><button type="button" class="btn btn-sm" data-crm-opt="' + esc(k.id) + '" data-cur="' + esc(k.optOut) + '" data-nama="' + esc(k.nama) + '" data-wa="' + esc(k.noWa) + '" data-em="' + esc(k.email) + '" data-seg="' + esc(k.segmen) + '">' + (k.optOut === 'YA' ? 'Aktifkan' : 'Opt-Out') + '</button></td></tr>';
                }).join('') : '<tr><td colspan="6" class="muted">Belum ada kontak. Klik Sinkronkan.</td></tr>') +
              '</tbody></table></div></div>' : '') +
        '</div>';
      });
    },
    afterRender: function (root) {
      root.querySelector('#nfKuras').onclick = function () {
        T('notif.kuras', {}).then(function (r) { toast('Antrean diproses: ' + (r.terkirim || 0) + ' terkirim, ' + (r.gagal || 0) + ' gagal.', 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
      };
      root.querySelector('#nfUjiBtn').onclick = function () {
        modal({
          title: 'Kirim Pesan Uji Notifikasi',
          body: '<div class="dash-stack"><div class="field"><label>Kanal</label><select class="select" id="uKan"><option value="EMAIL">Email</option><option value="WA">WhatsApp (Fonnte)</option></select></div><div class="field"><label>Tujuan (email / 08…)</label><input class="input" id="uTuj" required></div></div>',
          buttons: [{ label: 'Batal' }, { label: 'Kirim Uji', cls: 'btn-primary', onClick: function (bd) {
            T('notif.uji', { kanal: bd.querySelector('#uKan').value, tujuan: bd.querySelector('#uTuj').value }).then(function (r) { toast(r.message, 'ok'); }).catch(function (e) { toast(e.message, 'err'); });
          } }]
        });
      };
      var sm = root.querySelector('#nfSaveMatriks');
      if (sm) sm.onclick = function () {
        var matriks = {};
        root.querySelectorAll('tr[data-ev]').forEach(function (tr) {
          matriks[tr.getAttribute('data-ev')] = {
            wa: tr.querySelector('.ev-wa').checked,
            email: tr.querySelector('.ev-em').checked,
            pesan: tr.querySelector('.ev-msg').value
          };
        });
        T('notif.setting', {
          waAktif: root.querySelector('#nfWaOn').checked,
          emailAktif: root.querySelector('#nfEmOn').checked,
          batch: Number(root.querySelector('#nfBatch').value || 20),
          jedaDetik: Number(root.querySelector('#nfJeda').value || 3),
          matriks: matriks
        }).then(function (r) { toast(r.message, 'ok'); }).catch(function (e) { toast(e.message, 'err'); });
      };
      root.querySelectorAll('[data-bat-ant]').forEach(function (b) {
        b.onclick = function () { T('notif.batalAntrean', { id: b.getAttribute('data-bat-ant') }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); }); };
      });
      var fb = root.querySelector('#frmBlast');
      if (fb) fb.onsubmit = function (e) {
        e.preventDefault();
        T('notif.blast', { judul: fb.blJudul.value, segmen: fb.blSeg.value, pesan: fb.blPesan.value }).then(function (r) { toast(r.message, 'ok'); location.hash = '#/notif?tab=antrean'; }).catch(function (er) { toast(er.message, 'err'); });
      };
      var sy = root.querySelector('#crmSyncBtn');
      if (sy) sy.onclick = function () { T('crm.sync', {}).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); }); };
      var cw = root.querySelector('#crmCekWaBtn');
      if (cw) cw.onclick = function () { T('crm.cekWa', {}).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); }); };
      var cc = root.querySelector('#crmCari');
      if (cc) cc.oninput = debounce(function (e) {
        var q = e.target.value.toLowerCase();
        root.querySelectorAll('#tblCrm tbody tr').forEach(function (tr) { tr.style.display = tr.textContent.toLowerCase().indexOf(q) > -1 ? '' : 'none'; });
      }, 200);
      root.querySelectorAll('[data-crm-opt]').forEach(function (b) {
        b.onclick = function () {
          var next = b.getAttribute('data-cur') !== 'YA';
          T('crm.save', { id: b.getAttribute('data-crm-opt'), nama: b.getAttribute('data-nama'), noWa: b.getAttribute('data-wa'), email: b.getAttribute('data-em'), segmen: b.getAttribute('data-seg'), optOut: next })
            .then(function (r) { toast('Preferensi Opt-Out diperbarui.', 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
        };
      });
    }
  });
})();
