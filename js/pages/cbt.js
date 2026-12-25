/* cbt.js — Bank Soal, Pembuatan Ujian, Ruang Ujian CBT (Mode Terang, Auto-save, Offline,
 * Peringatan Pengawasan Non-Hukuman, Kunci Jawaban Tersembunyi), Koreksi Esai & L10.
 */
(function () {
  'use strict';

  Router.daftar('cbt', {
    render: function (ctx) {
      if (Sesi.me && Sesi.me.role === 'WALI') {
        ctx.el.innerHTML = UI.stateDenied('Wali murid tidak memiliki akses ke ruang ujian CBT.');
        return;
      }
      var isGuru = Sesi.me && ['SUPERADMIN', 'KEPSEK', 'GURU', 'WALIKELAS'].indexOf(Sesi.me.role) > -1;
      return Q('ujian.list', {}).then(function (d) {
        if (ctx.basi()) return;
        ctx._ujn = d.rows || [];
        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="page-head"><div><h1>Ujian Berbasis <span class="accent">Komputer (CBT)</span></h1><p class="small muted">' + (isGuru ? 'Kelola bank soal 5 tipe, token ruang, pemantauan sesi & koreksi esai.' : 'Masukkan token ruang dari guru pengawas untuk memulai ujian.') + '</p></div>' +
          (isGuru ? '<div class="btn-row"><button type="button" class="btn btn-sm" id="btnBankSoal">Bank Soal</button><button type="button" class="btn btn-primary btn-sm" id="btnBuatUjian">Buat Ujian Baru</button></div>' : '') + '</div>' +
          (d.externalCbtAktif ? '<div class="card card-tint small">Layanan CBT eksternal terkonfigurasi di Script Properties untuk skala 300+ peserta serentak.</div>' : '') +
          '<div class="grid-12">' +
            ((d.rows || []).length ? d.rows.map(function (u) {
              return '<div class="card col-6 dash-stack"><div class="card-head" style="margin:0"><div><h3>' + esc(u.judul) + '</h3><span class="xs muted">' + esc(u.mapel + ' · ' + u.kelasNama + ' · ' + u.durasiMenit + ' menit · ' + u.jumlahSoal + ' soal') + '</span></div>' + UI.chip(u.status, u.status === 'Aktif' ? 'ok' : '') + '</div>' +
                (isGuru ? '<div class="card-tray" style="display:flex;justify-content:space-between;align-items:center"><span class="small">Token ruang:</span><strong class="num" style="letter-spacing:0.1em">' + esc(u.tokenRuang) + '</strong></div>' : '') +
                '<div class="btn-row">' +
                  (isGuru ? '<button type="button" class="btn btn-sm" data-pantau="' + esc(u.id) + '">Pantau Sesi</button><button type="button" class="btn btn-sm" data-analisis="' + esc(u.id) + '">Analisis & Esai</button><button type="button" class="btn btn-sm" data-buka-hasil="' + esc(u.id) + '" data-next="' + (u.hasilDibuka === 'YA' ? '0' : '1') + '">' + (u.hasilDibuka === 'YA' ? 'Tutup Hasil' : 'Buka Hasil') + '</button>'
                  : (u.sesiSaya && u.sesiSaya.status === 'Terkumpul' ? UI.chip(u.sesiSaya.skorAkhir !== null ? ('Nilai: ' + u.sesiSaya.skorAkhir) : 'Terkumpul — menunggu koreksi esai', 'ok') : '<button type="button" class="btn btn-primary btn-sm" data-mulai="' + esc(u.id) + '">Masuk Ruang Ujian</button>')) +
                '</div></div>';
            }).join('') : '<div class="col-12">' + UI.stateEmpty('Belum ada jadwal ujian', 'Ujian aktif yang dijadwalkan guru akan muncul di sini.') + '</div>') +
          '</div><div id="cbtRoomWrap"></div></div>';
      });
    },
    afterRender: function (root) {
      var bs = root.querySelector('#btnBankSoal');
      if (bs) bs.onclick = function () {
        Q('soal.list', {}).then(function (d) {
          var dlg = modal({
            title: 'Bank Soal (' + (d.rows || []).length + ' butir)', wide: true,
            body: '<div class="dash-stack">' +
              '<div class="card-tray dash-stack"><strong class="small">Tambah Soal Baru</strong>' +
              '<div class="form-grid cols-2"><select class="select" id="sTipe"><option value="pilihan_tunggal">Pilihan Tunggal</option><option value="pilihan_kompleks">Pilihan Kompleks</option><option value="benar_salah">Benar / Salah</option><option value="isian">Isian Singkat</option><option value="esai">Esai</option></select><input class="input" id="sMapel" placeholder="Mata pelajaran" value="Matematika"></div>' +
              '<textarea class="textarea" id="sTanya" placeholder="Tulis pertanyaan…"></textarea>' +
              '<input class="input" id="sOpsi" placeholder="Opsi dipisah | (contoh: A|B|C|D)">' +
              '<div class="form-grid cols-2"><input class="input" id="sKunci" placeholder="Kunci (indeks 0/1/2/3 atau teks)"><input class="input" id="sBobot" type="number" value="1" placeholder="Bobot"></div>' +
              '<button type="button" class="btn btn-primary btn-sm" id="sSimpan">Simpan ke Bank Soal</button></div>' +
              (d.rows || []).map(function (s, i) { return '<div class="show-list-row"><div><strong>' + (i + 1) + '. [' + esc(s.tipe) + ']</strong> ' + esc(s.pertanyaan) + '</div><span class="xs muted">Bobot ' + esc(s.bobot) + '</span></div>'; }).join('') +
            '</div>'
          });
          dlg.el.querySelector('#sSimpan').onclick = function () {
            var opsiRaw = dlg.el.querySelector('#sOpsi').value.trim();
            T('soal.save', {
              tipe: dlg.el.querySelector('#sTipe').value, mapel: dlg.el.querySelector('#sMapel').value,
              pertanyaan: dlg.el.querySelector('#sTanya').value,
              opsi: opsiRaw ? opsiRaw.split('|').map(function (x) { return x.trim(); }) : [],
              kunci: dlg.el.querySelector('#sKunci').value.trim(), bobot: Number(dlg.el.querySelector('#sBobot').value || 1)
            }).then(function (r) { toast(r.message, 'ok'); dlg.tutup(); }).catch(function (e) { toast(e.message, 'err'); });
          };
        });
      };

      var bu = root.querySelector('#btnBuatUjian');
      if (bu) bu.onclick = function () {
        Promise.all([Q('kelas.list', {}), Q('soal.list', {})]).then(function (res) {
          var kl = res[0].rows || [], sl = res[1].rows || [];
          modal({
            title: 'Buat Jadwal Ujian CBT',
            body: '<div class="dash-stack"><div class="field"><label>Judul ujian *</label><input class="input" id="uJdl"></div><div class="form-grid cols-2"><div class="field"><label>Kelas</label><select class="select" id="uKls">' + kl.map(function (k) { return '<option value="' + esc(k.id) + '">' + esc(k.nama) + '</option>'; }).join('') + '</select></div><div class="field"><label>Durasi (menit)</label><input class="input" id="uDur" type="number" value="45"></div></div><div class="field"><label>Pilih soal</label>' + sl.map(function (s) { return '<label class="check-row"><input type="checkbox" class="u-soal-cb" value="' + esc(s.id) + '" checked><span class="small">' + esc(s.pertanyaan.slice(0, 70)) + '</span></label>'; }).join('') + '</div></div>',
            buttons: [{ label: 'Batal' }, { label: 'Buat Ujian', cls: 'btn-primary', onClick: function (bd) {
              var sIds = [].map.call(bd.querySelectorAll('.u-soal-cb:checked'), function (c) { return c.value; });
              T('ujian.save', { judul: bd.querySelector('#uJdl').value, kelasId: bd.querySelector('#uKls').value, durasiMenit: Number(bd.querySelector('#uDur').value), soalIds: sIds })
                .then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
            } }]
          });
        });
      };

      root.querySelectorAll('[data-buka-hasil]').forEach(function (b) {
        b.onclick = function () {
          T('ujian.bukaHasil', { ujianId: b.getAttribute('data-buka-hasil'), buka: b.getAttribute('data-next') === '1' }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
        };
      });
      root.querySelectorAll('[data-pantau]').forEach(function (b) {
        b.onclick = function () {
          Q('ujian.pantau', { ujianId: b.getAttribute('data-pantau') }, { paksa: true }).then(function (d) {
            modal({ title: 'Pemantauan: ' + d.ujian.judul, wide: true, body: '<div class="dash-stack"><div class="btn-row">' + UI.chip('Mengerjakan: ' + d.stat.mengerjakan, 'primary') + UI.chip('Terputus: ' + d.stat.terputus, 'err') + UI.chip('Terkumpul: ' + d.stat.terkumpul, 'ok') + '</div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Peserta</th><th>Status</th><th>Catatan Pengawasan</th></tr></thead><tbody>' +
              (d.peserta || []).map(function (p) { return '<tr><td>' + esc(p.muridNama) + '</td><td>' + UI.chip(p.status) + '</td><td>' + (p.peringatanCount ? (p.peringatanCount + ' perpindahan tab/layar (tanpa sanksi otomatis)') : 'Tertib') + '</td></tr>'; }).join('') + '</tbody></table></div></div>' });
          });
        };
      });
      root.querySelectorAll('[data-analisis]').forEach(function (b) {
        b.onclick = function () {
          Q('ujian.analisis', { ujianId: b.getAttribute('data-analisis') }, { paksa: true }).then(function (d) {
            var dlg = modal({ title: 'Analisis L10 & Koreksi Esai: ' + d.ujian.judul, wide: true, body: '<div class="dash-stack"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>No</th><th>Tipe</th><th>Benar</th><th>Salah</th><th>Kosong</th></tr></thead><tbody>' +
              (d.analisisButir || []).map(function (x) { return '<tr><td>' + x.no + '</td><td>' + esc(x.tipe) + '</td><td class="num">' + x.benar + '</td><td class="num">' + x.salah + '</td><td class="num">' + x.kosong + '</td></tr>'; }).join('') + '</tbody></table></div>' +
              ((d.esai || []).length ? '<h4>Koreksi Esai</h4>' + d.esai.map(function (es) { return '<div class="card-tray dash-stack"><strong class="small">' + esc(es.muridNama) + ' · ' + esc(es.pertanyaan) + '</strong><p class="small">' + esc(es.jawaban) + '</p><div class="btn-row"><input class="input" type="number" style="width:100px" data-es-in="' + esc(es.id) + '" value="' + esc(es.skor || 0) + '" max="' + esc(es.bobotMax) + '"><button type="button" class="btn btn-sm btn-primary" data-es-save="' + esc(es.id) + '">Simpan Skor</button></div></div>'; }).join('') : '') + '</div>' });
            dlg.el.querySelectorAll('[data-es-save]').forEach(function (sb) {
              sb.onclick = function () {
                var jid = sb.getAttribute('data-es-save'), v = dlg.el.querySelector('[data-es-in="' + jid + '"]').value;
                T('ujian.koreksiEsai', { jawabanId: jid, skor: Number(v) }).then(function (r) { toast(r.message, 'ok'); }).catch(function (e) { toast(e.message, 'err'); });
              };
            });
          });
        };
      });

      root.querySelectorAll('[data-mulai]').forEach(function (b) {
        b.onclick = function () {
          var uid = b.getAttribute('data-mulai');
          modal({ title: 'Masukkan Token Ruang Ujian', body: '<div class="field"><label>Token ruang dari guru pengawas</label><input class="input" id="inTokU" placeholder="Contoh: ALM582" style="text-transform:uppercase"></div>',
            buttons: [{ label: 'Batal' }, { label: 'Mulai Ujian', cls: 'btn-primary', onClick: function (bd) {
              T('ujian.mulai', { ujianId: uid, tokenRuang: bd.querySelector('#inTokU').value.trim(), perangkat: navigator.userAgent.slice(0, 50) })
                .then(function (data) { launchExamRoom(root.querySelector('#cbtRoomWrap'), data); })
                .catch(function (e) { toast(e.message, 'err'); });
            } }] });
        };
      });
    }
  });

  function launchExamRoom(wrap, data) {
    var sesi = data.sesi, soal = data.soal || [], idx = 0;
    var jwb = Object.assign({}, data.jawaban || {});
    var qKey = 'cbt_q_' + sesi.id;
    var offlineQueue = Store.get(qKey, {});
    Object.keys(offlineQueue).forEach(function (k) { jwb[k] = offlineQueue[k]; });
    var offset = new Date(sesi.serverNow).getTime() - Date.now();
    var batasMs = new Date(sesi.batasAt).getTime();

    function syncOff() {
      var items = Object.keys(offlineQueue).map(function (sid) { return { soalId: sid, nilai: offlineQueue[sid].nilai, ragu: offlineQueue[sid].ragu }; });
      if (!items.length || !navigator.onLine) return;
      T('ujian.simpanJawaban', { sesiId: sesi.id, items: items }, { diam: true }).then(function () {
        offlineQueue = {}; Store.del(qKey);
        var st = wrap.querySelector('#cbtNet'); if (st) st.innerHTML = UI.chip('Tersimpan otomatis', 'ok');
      }).catch(function () {});
    }

    function simpanLocal(sid, val, ragu) {
      jwb[sid] = { nilai: val, ragu: !!ragu };
      offlineQueue[sid] = jwb[sid];
      Store.set(qKey, offlineQueue);
      var st = wrap.querySelector('#cbtNet');
      if (!navigator.onLine) { if (st) st.innerHTML = UI.chip('Koneksi terputus — tersimpan di perangkat', 'err'); return; }
      T('ujian.simpanJawaban', { sesiId: sesi.id, soalId: sid, nilai: val, ragu: !!ragu }, { diam: true }).then(function () {
        delete offlineQueue[sid]; Store.set(qKey, offlineQueue);
        if (st) st.innerHTML = UI.chip('Tersimpan otomatis', 'ok');
      }).catch(function () {
        if (st) st.innerHTML = UI.chip('Koneksi terputus — tersimpan di perangkat', 'err');
      });
    }

    function onVis() { if (document.hidden) T('ujian.logPeringatan', { sesiId: sesi.id, jenis: 'tab_hidden', detail: 'Halaman ujian disembunyikan' }, { diam: true }).catch(function () {}); }
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('online', syncOff);

    function render() {
      var so = soal[idx]; if (!so) return;
      var cur = jwb[so.id] || { nilai: '', ragu: false };
      var body = '';
      if (so.tipe === 'pilihan_tunggal' || so.tipe === 'benar_salah') {
        body = (so.opsi || []).map(function (o, i) {
          var picked = String(cur.nilai) === String(o.key);
          return '<label class="cbt-opt ' + (picked ? 'picked' : '') + '"><input type="radio" name="opt" value="' + esc(o.key) + '" ' + (picked ? 'checked' : '') + ' style="width:18px;height:18px;margin-top:2px"><span><strong>' + String.fromCharCode(65 + i) + '.</strong> ' + esc(o.teks) + '</span></label>';
        }).join('');
      } else if (so.tipe === 'pilihan_kompleks') {
        var arr = Array.isArray(cur.nilai) ? cur.nilai.map(String) : [];
        body = (so.opsi || []).map(function (o) {
          var picked = arr.indexOf(String(o.key)) > -1;
          return '<label class="cbt-opt ' + (picked ? 'picked' : '') + '"><input type="checkbox" class="opt-k" value="' + esc(o.key) + '" ' + (picked ? 'checked' : '') + ' style="width:18px;height:18px;margin-top:2px"><span>' + esc(o.teks) + '</span></label>';
        }).join('');
      } else if (so.tipe === 'isian') {
        body = '<input class="input" id="cbtText" value="' + esc(cur.nilai || '') + '" placeholder="Ketik jawaban singkat…">';
      } else {
        body = '<textarea class="textarea" id="cbtText" style="min-height:150px" placeholder="Tulis jawaban uraian…">' + esc(cur.nilai || '') + '</textarea>';
      }

      wrap.innerHTML = '<div class="backdrop" style="align-items:start;overflow-y:auto"><div class="container dash-stack" style="padding-block:20px;background:var(--surface);min-height:100vh">' +
        '<div class="card" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px">' +
          '<div><strong>' + esc(data.ujian.judul) + '</strong><div class="xs muted">Perpindahan tab tercatat untuk guru pengawas (tanpa sanksi otomatis).</div></div>' +
          '<div class="btn-row"><span id="cbtNet">' + UI.chip('Tersimpan otomatis', 'ok') + '</span><span class="chip num" id="cbtTimer" style="font-size:16px;padding:8px 14px">--:--:--</span><button type="button" class="btn btn-primary btn-sm" id="cbtKumpul">Kumpulkan Ujian</button></div>' +
        '</div>' +
        '<div class="grid-12">' +
          '<div class="card col-8 dash-stack" oncopy="return false" onpaste="return false">' +
            '<div class="card-head" style="margin:0">' + UI.chip('Soal ' + (idx + 1) + ' dari ' + soal.length, 'primary') + '<span class="xs muted">' + esc(so.tipe) + ' · Bobot ' + esc(so.bobot) + '</span></div>' +
            '<p style="font-size:17px">' + esc(so.pertanyaan) + '</p>' +
            (so.gambarUrl ? '<img src="' + esc(so.gambarUrl) + '" alt="Gambar soal" style="border-radius:12px;max-height:280px">' : '') +
            '<div class="dash-stack" style="gap:10px">' + body + '</div>' +
            '<div class="btn-row" style="justify-content:space-between;border-top:1px solid var(--hairline);padding-top:14px">' +
              '<label class="check-row"><input type="checkbox" id="cbtRagu" ' + (cur.ragu ? 'checked' : '') + '><span>Tandai ragu-ragu</span></label>' +
              '<div class="btn-row"><button type="button" class="btn btn-sm" id="cbtPrev" ' + (idx === 0 ? 'disabled' : '') + '>Sebelumnya</button><button type="button" class="btn btn-primary btn-sm" id="cbtNext" ' + (idx === soal.length - 1 ? 'disabled' : '') + '>Berikutnya</button></div>' +
            '</div>' +
          '</div>' +
          '<div class="card col-4 dash-stack"><span class="card-title">Peta Soal</span><div class="cbt-map">' +
            soal.map(function (s, i) {
              var j = jwb[s.id]; var filled = j && (Array.isArray(j.nilai) ? j.nilai.length > 0 : String(j.nilai || '') !== '');
              return '<button type="button" class="cbt-num ' + (j && j.ragu ? 'ragu' : (filled ? 'answered' : '')) + ' ' + (i === idx ? 'current' : '') + '" data-jump="' + i + '">' + (i + 1) + '</button>';
            }).join('') + '</div></div>' +
        '</div></div></div>';

      wrap.querySelectorAll('input[name="opt"]').forEach(function (r) { r.onchange = function () { simpanLocal(so.id, r.value, wrap.querySelector('#cbtRagu').checked); render(); }; });
      wrap.querySelectorAll('.opt-k').forEach(function (c) { c.onchange = function () { var vals = [].map.call(wrap.querySelectorAll('.opt-k:checked'), function (x) { return x.value; }); simpanLocal(so.id, vals, wrap.querySelector('#cbtRagu').checked); }; });
      var tx = wrap.querySelector('#cbtText'); if (tx) tx.oninput = debounce(function () { simpanLocal(so.id, tx.value, wrap.querySelector('#cbtRagu').checked); }, 400);
      wrap.querySelector('#cbtRagu').onchange = function (e) { simpanLocal(so.id, (jwb[so.id] || {}).nilai || '', e.target.checked); render(); };
      wrap.querySelector('#cbtPrev').onclick = function () { idx = Math.max(0, idx - 1); render(); };
      wrap.querySelector('#cbtNext').onclick = function () { idx = Math.min(soal.length - 1, idx + 1); render(); };
      wrap.querySelectorAll('[data-jump]').forEach(function (jb) { jb.onclick = function () { idx = Number(jb.getAttribute('data-jump')); render(); }; });
      wrap.querySelector('#cbtKumpul').onclick = function () {
        var kosong = soal.filter(function (s) { var j = jwb[s.id]; return !j || (Array.isArray(j.nilai) ? !j.nilai.length : String(j.nilai || '') === ''); }).length;
        konfirmasi('Anda masih memiliki <strong>' + kosong + ' soal kosong</strong>. Yakin ingin mengumpulkan ujian sekarang?', { title: 'Konfirmasi Pengumpulan', ya: 'Ya, Kumpulkan' }).then(function (ok) {
          if (!ok) return;
          clearInterval(timer); document.removeEventListener('visibilitychange', onVis);
          T('ujian.kumpul', { sesiId: sesi.id }).then(function (r) { toast(r.message, 'ok'); Store.del(qKey); wrap.innerHTML = ''; Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
        });
      };
    }

    var timer = setInterval(function () {
      var sisa = Math.max(0, Math.floor((batasMs - (Date.now() + offset)) / 1000));
      var h = Math.floor(sisa / 3600), m = Math.floor((sisa % 3600) / 60), s = sisa % 60;
      var el = wrap.querySelector('#cbtTimer');
      if (el) el.textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
      if (sisa <= 0) {
        clearInterval(timer);
        document.removeEventListener('visibilitychange', onVis);
        T('ujian.kumpul', { sesiId: sesi.id }).then(function () { toast('Waktu habis — jawaban dikumpulkan otomatis.', 'ok'); wrap.innerHTML = ''; Router.muatUlang(); });
      }
    }, 1000);
    render();
  }
})();
