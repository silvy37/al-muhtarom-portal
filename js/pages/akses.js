/* akses.js — Manajemen Hak Akses per Peran / Unit (gas-hak-akses-role)
 * Super Admin mencentang Lihat / Ubah per fitur tanpa mengubah kode.
 * Perubahan langsung ditegakkan server pada permintaan berikutnya (LAPIS 2).
 */
(function () {
  'use strict';

  Router.daftar('akses', {
    kerangka: 'tabel',
    muat: function (q) { return [['akses.get', { mode: (q && q.mode) || '' }]]; },
    render: function (ctx) {
      var modeReq = ctx.q.mode || '';
      return Q('akses.get', modeReq ? { mode: modeReq } : {}, { paksa: true }).then(function (d) {
        if (ctx.basi()) return;
        ctx._ak = d;
        var subjList = d.subjek || [];
        var activeId = ctx.q.subjek || (subjList[0] && subjList[0].id) || '';
        ctx._akSub = activeId;
        var activeSub = subjList.filter(function (s) { return s.id === activeId; })[0] || subjList[0];
        var atur = d.atur || {};
        var isCustom = activeSub && !!atur[activeSub.id];
        var curMap = activeSub ? (atur[activeSub.id] || activeSub.bawaan || {}) : {};

        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="page-head"><div><h1>Hak Akses <span class="accent">' + (d.mode === 'unit' ? 'per Unit' : 'per Peran') + '</span></h1>' +
            '<p class="small muted">Atur izin Lihat dan Ubah tiap fitur secara terpusat. Peran kebal (tidak pernah terkunci): <strong>' + esc((d.kebal || []).join(', ')) + '</strong>.</p></div>' +
            '<div class="segmented">' +
              '<a class="seg-btn ' + (d.mode === 'peran' ? 'active' : '') + '" href="#/akses?mode=peran" style="display:inline-flex;align-items:center">Per Peran</a>' +
              '<a class="seg-btn ' + (d.mode === 'unit' ? 'active' : '') + '" href="#/akses?mode=unit" style="display:inline-flex;align-items:center">Per Unit</a>' +
            '</div></div>' +

          '<div class="card dash-stack">' +
            '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px">' +
              '<div class="field" style="min-width:260px"><label for="akSubSel">Pilih subjek</label><select class="select" id="akSubSel">' +
                subjList.map(function (s) {
                  return '<option value="' + esc(s.id) + '" ' + (s.id === activeId ? 'selected' : '') + '>' + esc(s.nama) + ' (' + s.anggota + ' akun)' + (atur[s.id] ? ' — Diatur khusus' : '') + '</option>';
                }).join('') +
              '</select></div>' +
              '<div class="btn-row">' +
                '<label class="switch"><input type="checkbox" id="akCustom" ' + (isCustom ? 'checked' : '') + '><span class="switch-track"></span><span><strong>Diatur khusus</strong></span></label>' +
                '<button type="button" class="btn btn-sm" id="akAktifMode">Jadikan mode aktif (' + esc(d.mode) + ')</button>' +
              '</div>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-sm" data-preset="baca">Semua Lihat Saja</button>' +
              '<button type="button" class="btn btn-sm" data-preset="crud">Semua Lihat & Ubah</button>' +
              '<button type="button" class="btn btn-sm" data-preset="tidak">Kosongkan</button>' +
              '<button type="button" class="btn btn-sm" data-preset="bawaan">Isi Hak Bawaan</button>' +
            '</div>' +
            '<div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Fitur</th><th>Lihat</th><th>Ubah (CRUD)</th><th>Hasil</th><th>Bawaan</th></tr></thead><tbody id="akTbody">' +
              (d.fitur || []).map(function (f) {
                var lv = curMap[f.id] || 'tidak';
                var baw = (activeSub && activeSub.bawaan && activeSub.bawaan[f.id]) || 'tidak';
                return '<tr data-fit="' + esc(f.id) + '">' +
                  '<td><strong>' + esc(f.label) + '</strong><div class="xs muted">Menu: ' + esc((f.menu || []).join(', ')) + '</div></td>' +
                  '<td><input type="checkbox" class="ak-lihat" style="width:20px;height:20px;accent-color:var(--primary)" ' + (lv !== 'tidak' ? 'checked' : '') + ' ' + (!isCustom ? 'disabled' : '') + '></td>' +
                  '<td>' + (f.ubah ? '<input type="checkbox" class="ak-ubah" style="width:20px;height:20px;accent-color:var(--primary)" ' + (lv === 'crud' ? 'checked' : '') + ' ' + (!isCustom ? 'disabled' : '') + '>' : '<span class="muted">—</span>') + '</td>' +
                  '<td class="ak-res">' + UI.chip(lv === 'crud' ? 'Lihat & Ubah' : (lv === 'baca' ? 'Lihat saja' : 'Tidak ada'), lv === 'crud' ? 'ok' : (lv === 'baca' ? 'primary' : '')) + '</td>' +
                  '<td class="xs muted">' + esc(baw) + '</td></tr>';
              }).join('') +
            '</tbody></table></div>' +
            '<div class="btn-row" style="justify-content:flex-end"><button type="button" class="btn btn-primary" id="akSave">Simpan Hak Akses</button></div>' +
          '</div>' +

          '<div class="card dash-stack"><span class="card-title">Ringkasan semua subjek</span>' +
            '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Fitur</th>' + subjList.map(function (s) { return '<th>' + esc(s.id) + '</th>'; }).join('') + '</tr></thead><tbody>' +
            (d.fitur || []).map(function (f) {
              return '<tr><td>' + esc(f.label) + '</td>' + subjList.map(function (s) {
                var m = atur[s.id] || s.bawaan || {};
                var lv = m[f.id] || 'tidak';
                return '<td>' + (lv === 'crud' ? 'Ubah' : (lv === 'baca' ? 'Lihat' : '—')) + '</td>';
              }).join('') + '</tr>';
            }).join('') + '</tbody></table></div></div></div>';
      });
    },
    afterRender: function (root, ctx) {
      var d = ctx._ak; if (!d) return;
      var subId = ctx._akSub;
      var customCb = root.querySelector('#akCustom');

      root.querySelector('#akSubSel').onchange = function (e) {
        location.hash = '#/akses?mode=' + encodeURIComponent(d.mode) + '&subjek=' + encodeURIComponent(e.target.value);
      };

      function refreshRow(tr) {
        var l = tr.querySelector('.ak-lihat').checked;
        var ubEl = tr.querySelector('.ak-ubah');
        var u = ubEl ? ubEl.checked : false;
        var lv = u ? 'crud' : (l ? 'baca' : 'tidak');
        tr.querySelector('.ak-res').innerHTML = UI.chip(lv === 'crud' ? 'Lihat & Ubah' : (lv === 'baca' ? 'Lihat saja' : 'Tidak ada'), lv === 'crud' ? 'ok' : (lv === 'baca' ? 'primary' : ''));
      }

      customCb.onchange = function () {
        var on = customCb.checked;
        root.querySelectorAll('.ak-lihat, .ak-ubah').forEach(function (cb) { cb.disabled = !on; });
      };

      root.querySelectorAll('#akTbody tr').forEach(function (tr) {
        var l = tr.querySelector('.ak-lihat'), u = tr.querySelector('.ak-ubah');
        l.onchange = function () { if (!l.checked && u) u.checked = false; refreshRow(tr); };
        if (u) u.onchange = function () { if (u.checked) l.checked = true; refreshRow(tr); };
      });

      root.querySelectorAll('[data-preset]').forEach(function (b) {
        b.onclick = function () {
          customCb.checked = true;
          root.querySelectorAll('.ak-lihat, .ak-ubah').forEach(function (cb) { cb.disabled = false; });
          var pr = b.getAttribute('data-preset');
          var activeSub = (d.subjek || []).filter(function (s) { return s.id === subId; })[0];
          root.querySelectorAll('#akTbody tr').forEach(function (tr) {
            var fid = tr.getAttribute('data-fit');
            var lv = pr === 'bawaan' ? ((activeSub && activeSub.bawaan && activeSub.bawaan[fid]) || 'tidak') : pr;
            tr.querySelector('.ak-lihat').checked = lv !== 'tidak';
            var ub = tr.querySelector('.ak-ubah');
            if (ub) ub.checked = lv === 'crud';
            refreshRow(tr);
          });
        };
      });

      root.querySelector('#akSave').onclick = function () {
        var atur = {};
        if (!customCb.checked) {
          atur[subId] = null; // kembali ke hak bawaan
        } else {
          var map = {};
          root.querySelectorAll('#akTbody tr').forEach(function (tr) {
            var l = tr.querySelector('.ak-lihat').checked;
            var u = tr.querySelector('.ak-ubah') && tr.querySelector('.ak-ubah').checked;
            map[tr.getAttribute('data-fit')] = u ? 'crud' : (l ? 'baca' : 'tidak');
          });
          atur[subId] = map;
        }
        T('akses.simpan', { mode: d.mode, atur: atur }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
      };

      root.querySelector('#akAktifMode').onclick = function () {
        T('akses.simpan', { mode: d.mode, aktifkanMode: true, atur: {} }).then(function (r) { toast('Mode aktif diubah ke per ' + d.mode + '.', 'ok'); }).catch(function (e) { toast(e.message, 'err'); });
      };
    }
  });
})();
