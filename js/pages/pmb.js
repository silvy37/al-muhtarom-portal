/* pmb.js — Formulir PMB 5 Langkah (PRD §5.3), Status Calon Wali, Antrean Verifikasi TU,
 * serta Modul Rekrutmen Peserta Didik Baru (gas-rekrutmen-event: Kuota, Distribusi, Notif Massal).
 */
(function () {
  'use strict';

  var PMB_DRAFT = 'pmb_draft_v6';

  /* 1. FORMULIR PMB 5 LANGKAH */
  Router.daftar('pmb-daftar', {
    publik: true,
    render: function (ctx) {
      return Q('pmb.periodePublik', {}).then(function (d) {
        if (ctx.basi()) return;
        var units = d.units || [];
        var periodes = (d.periodes || []).filter(function (p) { return p.status === 'Dibuka'; });
        var draft = Store.get(PMB_DRAFT, { step: 1, reqIdClient: 'pmb-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), berkasUploaded: [] });
        if (ctx.q.unit) {
          var uFound = units.filter(function (u) { return u.kode.toLowerCase() === ctx.q.unit.toLowerCase(); })[0];
          if (uFound) draft.unitId = uFound.id;
        }
        if (!periodes.length) {
          ctx.el.innerHTML = '<div class="container" style="padding-top:96px;max-width:720px">' + UI.stateEmpty('PMB sedang ditutup', 'Saat ini belum ada periode pendaftaran yang dibuka. Periksa kembali jadwal pada halaman Daftar Unit.', '<a class="btn btn-primary" href="#/unit">Lihat Daftar Unit</a>') + '</div>';
          return;
        }
        ctx.el.innerHTML = '<div class="container dash-stack" style="padding-top:96px;padding-bottom:64px;max-width:760px">' +
          '<div class="card dash-stack" id="pmbWizard"></div></div>';
        ctx._pmbData = { units: units, periodes: periodes, draft: draft, ketentuan: d.ketentuan };
      });
    },
    afterRender: function (root, ctx) {
      if (!ctx._pmbData) return;
      var box = root.querySelector('#pmbWizard');
      var units = ctx._pmbData.units, periodes = ctx._pmbData.periodes, draft = ctx._pmbData.draft;
      function saveD() { Store.set(PMB_DRAFT, draft); }

      function render() {
        var step = draft.step || 1;
        var perAktif = periodes.filter(function (p) { return p.unitId === draft.unitId; })[0] || periodes[0];
        draft.periodeId = perAktif ? perAktif.id : '';
        draft.unitId = perAktif ? perAktif.unitId : '';
        var uInfo = units.filter(function (u) { return u.id === draft.unitId; })[0] || {};

        var body = '';
        if (step === 1) {
          body = '<div class="field"><label for="pUnit">Pilih unit & periode pendaftaran *</label><select class="select" id="pUnit">' +
            periodes.map(function (p) {
              var u = units.filter(function (x) { return x.id === p.unitId; })[0] || {};
              return '<option value="' + esc(p.unitId) + '" ' + (p.unitId === draft.unitId ? 'selected' : '') + '>' + esc((u.nama || p.unitId) + ' — ' + p.nama + ' (Kuota ' + p.kuota + ')') + '</option>';
            }).join('') + '</select></div>' +
            '<div class="card-tray small muted"><strong>Syarat berkas:</strong> ' + esc((perAktif.syarat || ['Akta Kelahiran', 'Kartu Keluarga', 'Pas Foto 3x4']).join(', ')) + '</div>';
        } else if (step === 2) {
          body = '<div class="form-grid cols-2">' +
            '<div class="field"><label for="pNama">Nama lengkap anak *</label><input class="input" id="pNama" value="' + esc(draft.namaAnak || '') + '"></div>' +
            '<div class="field"><label for="pNik">NIK anak</label><input class="input" id="pNik" maxlength="16" inputmode="numeric" value="' + esc(draft.nikAnak || '') + '"></div>' +
            '<div class="field"><label for="pTmp">Tempat lahir</label><input class="input" id="pTmp" value="' + esc(draft.tempatLahir || '') + '"></div>' +
            '<div class="field"><label for="pTgl">Tanggal lahir anak *</label><input class="input" id="pTgl" type="date" value="' + esc(draft.tanggalLahir || '') + '"></div>' +
            '<div class="field"><label for="pJk">Jenis kelamin</label><select class="select" id="pJk"><option value="L" ' + (draft.jenisKelamin !== 'P' ? 'selected' : '') + '>Laki-laki</option><option value="P" ' + (draft.jenisKelamin === 'P' ? 'selected' : '') + '>Perempuan</option></select></div>' +
            '<div class="field"><label for="pAsal">Asal sekolah / TK</label><input class="input" id="pAsal" value="' + esc(draft.asalSekolah || '') + '"></div></div>';
        } else if (step === 3) {
          body = '<div class="form-grid cols-2">' +
            '<div class="field"><label for="pWali">Nama wali / orang tua *</label><input class="input" id="pWali" value="' + esc(draft.namaWali || '') + '"></div>' +
            '<div class="field"><label for="pHub">Hubungan dengan anak</label><select class="select" id="pHub"><option value="Ayah">Ayah</option><option value="Ibu">Ibu</option><option value="Wali">Wali</option></select></div>' +
            '<div class="field"><label for="pEmail">Email aktif (untuk cek status) *</label><input class="input" id="pEmail" type="email" value="' + esc(draft.emailWali || '') + '"></div>' +
            '<div class="field"><label for="pWa">No. WhatsApp aktif *</label><input class="input" id="pWa" inputmode="tel" placeholder="081234567890" value="' + esc(draft.noWaWali || '') + '"></div></div>' +
            '<div class="field"><label for="pAlamat">Alamat lengkap</label><textarea class="textarea" id="pAlamat">' + esc(draft.alamat || '') + '</textarea></div>';
        } else if (step === 4) {
          var syarats = perAktif.syarat || ['Akta Kelahiran', 'Kartu Keluarga', 'Pas Foto 3x4'];
          draft.berkasPending = draft.berkasPending || {};
          body = '<p class="small muted">Unggah per jenis (PDF, JPEG, atau PNG, maksimal 5 MiB per berkas). Berkas yang gagal tidak menghapus isian lain.</p>' +
            syarats.map(function (sy) {
              var saved = draft.berkasPending[sy];
              return '<div class="card-tray" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px">' +
                '<div><strong>' + esc(sy) + '</strong><div class="xs muted">' + (saved ? ('Siap diunggah: ' + esc(saved.namaFile)) : 'Belum dipilih') + '</div></div>' +
                '<div class="btn-row">' + (saved ? UI.chip('Terpilih', 'ok') : '') + '<input type="file" accept="application/pdf,image/jpeg,image/png" data-syarat="' + esc(sy) + '"></div></div>';
            }).join('');
        } else if (step === 5) {
          body = '<div class="card-tray dash-stack" style="gap:8px">' +
            '<div class="small"><strong>Unit tujuan:</strong> ' + esc(uInfo.nama || '-') + ' (' + esc(perAktif.nama || '') + ')</div>' +
            '<div class="small"><strong>Calon murid:</strong> ' + esc(draft.namaAnak || '-') + ' · Lahir ' + esc(draft.tanggalLahir || '-') + '</div>' +
            '<div class="small"><strong>Wali:</strong> ' + esc(draft.namaWali || '-') + ' · ' + esc(draft.emailWali || '-') + ' · ' + esc(draft.noWaWali || '-') + '</div>' +
            '<div class="small"><strong>Berkas dipilih:</strong> ' + Object.keys(draft.berkasPending || {}).length + ' dokumen</div></div>' +
            '<label class="check-row"><input type="checkbox" id="pSetuju" ' + (draft.setujuPrivasi ? 'checked' : '') + '><span>Saya menyatakan seluruh data benar dan menyetujui kebijakan privasi serta ketentuan PMB.</span></label>';
        } else if (step === 6) {
          var res = draft.hasil || {};
          box.innerHTML = UI.chip('Dikirim', 'ok') +
            '<h2>Bukti Pendaftaran: <span class="accent num">' + esc(res.noDaftar) + '</span></h2>' +
            '<p class="small muted">Permohonan berhasil tercatat. Untuk melihat perkembangan berkas, masuk melalui menu <strong>Masuk</strong> menggunakan email <strong>' + esc(draft.emailWali) + '</strong>. Nomor pendaftaran saja tidak memberi akses.</p>' +
            '<div id="pmbQrBox" style="padding:12px;border:1px solid var(--hairline);border-radius:14px;justify-self:start;background:#fff"></div>' +
            '<div class="btn-row"><button type="button" class="btn btn-primary" onclick="window.print()">Cetak Bukti</button><a class="btn" href="#/masuk">Masuk untuk Cek Status</a><button type="button" class="btn" id="pBaru">Daftar Anak Lain</button></div>';
          QRLocal.renderInto(box.querySelector('#pmbQrBox'), location.origin + '/verifikasi.html?k=' + encodeURIComponent(res.tokenBukti || res.noDaftar), 140);
          box.querySelector('#pBaru').onclick = function () { Store.del(PMB_DRAFT); location.reload(); };
          return;
        }

        box.innerHTML =
          '<div class="card-head" style="margin:0"><span class="chip chip-primary">Langkah ' + step + ' dari 5</span><a class="small" href="./daftar.html">Gunakan Formulir Cepat QR</a></div>' +
          '<h2>' + ['', 'Pilih Unit & Periode', 'Identitas Anak', 'Identitas & Kontak Wali', 'Unggah Berkas Persyaratan', 'Tinjau & Kirim'][step] + '</h2>' +
          '<div class="dash-stack">' + body + '</div>' +
          '<div id="pErr" class="field-err hidden" role="alert"></div>' +
          '<div class="btn-row" style="justify-content:space-between;border-top:1px solid var(--hairline);padding-top:16px">' +
            (step > 1 ? '<button type="button" class="btn" id="pPrev">Kembali</button>' : '<span></span>') +
            (step < 5 ? '<button type="button" class="btn btn-primary" id="pNext">Lanjut</button>' : '<button type="button" class="btn btn-primary" id="pSend">Kirim Pendaftaran</button>') +
          '</div>';

        function sync() {
          var g = function (id) { var e = box.querySelector('#' + id); return e ? e.value : undefined; };
          if (g('pUnit') !== undefined) draft.unitId = g('pUnit');
          if (g('pNama') !== undefined) draft.namaAnak = g('pNama').trim();
          if (g('pNik') !== undefined) draft.nikAnak = g('pNik').trim();
          if (g('pTmp') !== undefined) draft.tempatLahir = g('pTmp').trim();
          if (g('pTgl') !== undefined) draft.tanggalLahir = g('pTgl');
          if (g('pJk') !== undefined) draft.jenisKelamin = g('pJk');
          if (g('pAsal') !== undefined) draft.asalSekolah = g('pAsal').trim();
          if (g('pWali') !== undefined) draft.namaWali = g('pWali').trim();
          if (g('pHub') !== undefined) draft.hubunganWali = g('pHub');
          if (g('pEmail') !== undefined) draft.emailWali = g('pEmail').trim();
          if (g('pWa') !== undefined) draft.noWaWali = g('pWa').trim();
          if (g('pAlamat') !== undefined) draft.alamat = g('pAlamat').trim();
          var ck = box.querySelector('#pSetuju'); if (ck) draft.setujuPrivasi = ck.checked;
          saveD();
        }
        box.querySelectorAll('input[type="file"][data-syarat]').forEach(function (inp) {
          inp.onchange = function () {
            var file = inp.files[0]; if (!file) return;
            if (file.size > 5 * 1024 * 1024) { toast('Ukuran berkas melebihi 5 MiB.', 'err'); inp.value = ''; return; }
            var sy = inp.getAttribute('data-syarat');
            var rd = new FileReader();
            rd.onload = function (ev) {
              draft.berkasPending = draft.berkasPending || {};
              draft.berkasPending[sy] = { namaFile: file.name, mime: file.type, base64: ev.target.result };
              saveD(); render();
            };
            rd.readAsDataURL(file);
          };
        });
        var prev = box.querySelector('#pPrev'); if (prev) prev.onclick = function () { sync(); draft.step = step - 1; render(); };
        var next = box.querySelector('#pNext'); if (next) next.onclick = function () {
          sync();
          var err = box.querySelector('#pErr'); err.classList.add('hidden');
          if (step === 2 && (!draft.namaAnak || !draft.tanggalLahir || draft.tanggalLahir >= new Date().toISOString().slice(0, 10))) {
            err.textContent = 'Nama anak wajib diisi dan tanggal lahir harus sudah lampau.'; err.classList.remove('hidden'); return;
          }
          if (step === 3 && (!draft.namaWali || !draft.emailWali || !draft.noWaWali)) {
            err.textContent = 'Nama, email, dan WhatsApp wali wajib diisi.'; err.classList.remove('hidden'); return;
          }
          draft.step = step + 1; saveD(); render();
        };
        var send = box.querySelector('#pSend'); if (send) send.onclick = function () {
          sync();
          var err = box.querySelector('#pErr'); err.classList.add('hidden');
          if (!draft.setujuPrivasi) { err.textContent = 'Centang persetujuan privasi sebelum mengirim.'; err.classList.remove('hidden'); return; }
          send.disabled = true; send.textContent = 'Mengirim…';
          T('pmb.ajukan', {
            periodeId: draft.periodeId, reqIdClient: draft.reqIdClient,
            namaAnak: draft.namaAnak, jenisKelamin: draft.jenisKelamin, tempatLahir: draft.tempatLahir,
            tanggalLahir: draft.tanggalLahir, nikAnak: draft.nikAnak, asalSekolah: draft.asalSekolah,
            namaWali: draft.namaWali, hubunganWali: draft.hubunganWali, emailWali: draft.emailWali,
            noWaWali: draft.noWaWali, alamat: draft.alamat, setujuPrivasi: true
          }, { noCtx: true }).then(function (res) {
            var pending = draft.berkasPending || {};
            var keys = Object.keys(pending);
            return keys.reduce(function (pr, k) {
              return pr.then(function () {
                return T('pmb.uploadBerkas', {
                  pendaftarId: res.pendaftar.id, tokenBukti: res.tokenBukti,
                  jenisBerkas: k, namaFile: pending[k].namaFile, mime: pending[k].mime, base64: pending[k].base64
                }, { noCtx: true, diam: true }).catch(function () {});
              });
            }, Promise.resolve()).then(function () {
              draft.hasil = res; draft.step = 6; draft.berkasPending = {}; saveD(); render();
            });
          }).catch(function (er) {
            err.textContent = er.message + ' Isian formulir Anda tetap tersimpan — tekan Coba lagi.';
            err.classList.remove('hidden'); send.disabled = false; send.textContent = 'Coba lagi';
          });
        };
      }
      render();
    }
  });

  /* 2. STATUS PMB CALON WALI */
  Router.daftar('pmb-status', {
    muat: function () { return [['pmb.statusSaya', {}]]; },
    render: function (ctx) {
      return Q('pmb.statusSaya', {}).then(function (d) {
        if (ctx.basi()) return;
        var rows = d.rows || [];
        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="page-head"><div><h1>Status Permohonan PMB</h1><p class="small muted">Menampilkan permohonan terkait akun email terverifikasi Anda.</p></div><a class="btn btn-primary btn-sm" href="#/pmb-daftar">Ajukan Pendaftaran Baru</a></div>' +
          (rows.length ? rows.map(function (p) {
            var cls = p.status === 'Diterima' ? 'ok' : (p.status === 'Perlu Revisi' || p.status === 'Ditolak' ? 'err' : 'primary');
            return '<div class="card dash-stack">' +
              '<div class="card-head"><div><h3>' + esc(p.namaAnak) + '</h3><span class="small muted num">' + esc(p.noDaftar) + ' · ' + esc(p.unitNama) + '</span></div>' + UI.chip(p.status, cls) + '</div>' +
              (p.alasan ? '<div class="card-tray small"><strong>Catatan TU:</strong> ' + esc(p.alasan) + '</div>' : '') +
              '<div class="btn-row">' +
                (p.status === 'Perlu Revisi' ? '<button type="button" class="btn btn-primary btn-sm" data-revisi="' + esc(p.id) + '">Unggah Perbaikan Berkas</button>' : '') +
                (p.status === 'Diterima' && p.daftarUlang !== 'YA' ? '<button type="button" class="btn btn-primary btn-sm" data-du="' + esc(p.id) + '">Konfirmasi Daftar Ulang</button>' : '') +
                (p.daftarUlang === 'YA' ? UI.chip('Daftar ulang tercatat', 'ok') : '') +
              '</div></div>';
          }).join('') : UI.stateEmpty('Belum ada permohonan PMB', 'Anda belum memiliki permohonan pendaftaran yang tercatat dengan email ini.', '<a class="btn btn-primary" href="#/pmb-daftar">Mulai Pendaftaran</a>')) +
          '</div>';
      });
    },
    afterRender: function (root) {
      root.querySelectorAll('[data-du]').forEach(function (b) {
        b.onclick = function () {
          T('pmb.daftarUlang', { id: b.getAttribute('data-du') }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
        };
      });
      root.querySelectorAll('[data-revisi]').forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-revisi');
          modal({
            title: 'Unggah Perbaikan Berkas',
            body: '<div class="dash-stack"><div class="field"><label>Jenis berkas</label><input class="input" id="rvJenis" value="Kartu Keluarga"></div><div class="field"><label>Pilih berkas baru (maks 5 MiB)</label><input class="input" id="rvFile" type="file" accept="application/pdf,image/jpeg,image/png"></div></div>',
            buttons: [{ label: 'Batal' }, { label: 'Kirim Perbaikan', cls: 'btn-primary', onClick: function (bd) {
              var f = bd.querySelector('#rvFile').files[0]; if (!f) { toast('Pilih berkas terlebih dahulu.', 'err'); return false; }
              var rd = new FileReader();
              rd.onload = function (ev) {
                T('pmb.perbaikiBerkas', { pendaftarId: id, jenisBerkas: bd.querySelector('#rvJenis').value, namaFile: f.name, mime: f.type, base64: ev.target.result })
                  .then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
              };
              rd.readAsDataURL(f);
            } }]
          });
        };
      });
    }
  });

  /* 3. ANTREAN VERIFIKASI PMB (TU / KEPSEK) */
  Router.daftar('pmb', {
    kerangka: 'tabel',
    muat: function () { return [['pmb.list', {}]]; },
    render: function (ctx) {
      return Q('pmb.list', {}).then(function (d) {
        if (ctx.basi()) return;
        ctx._pmb = d;
        var st = d.stat || {};
        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="page-head"><div><h1>Antrean Verifikasi PMB</h1><p class="small muted">Periksa berkas, minta revisi beralasan, tetapkan keputusan, dan tempatkan murid ke kelas.</p></div>' +
          '<div class="btn-row"><button type="button" class="btn btn-sm" id="btnPeriodePmb">Kelola Periode</button><a class="btn btn-sm" href="#/rekrutmen">Rekrutmen & Kuota</a></div></div>' +
          '<div class="grid-12">' +
            '<div class="card col-3 stat-card"><div class="stat-top">Total Pendaftar</div><div class="stat-val">' + angka(st.total) + '</div></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Menunggu Cek</div><div class="stat-val">' + angka(st.menunggu) + '</div></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Perlu Revisi</div><div class="stat-val">' + angka(st.revisi) + '</div></div>' +
            '<div class="card col-3 stat-card"><div class="stat-top">Diterima</div><div class="stat-val">' + angka(st.diterima) + '</div></div>' +
          '</div>' +
          '<div class="card dash-stack"><div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>No. Daftar</th><th>Calon Murid</th><th>Unit</th><th>Wali</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
            ((d.rows || []).length ? d.rows.map(function (r) {
              var cls = r.status === 'Diterima' ? 'ok' : (r.status === 'Perlu Revisi' || r.status === 'Ditolak' ? 'err' : 'primary');
              return '<tr><td class="num">' + esc(r.noDaftar) + '</td><td><strong>' + esc(r.namaAnak) + '</strong></td><td>' + esc(r.unitKode) + '</td><td>' + esc(r.namaWali) + '<div class="xs muted">' + esc(r.noWaWali) + '</div></td><td>' + UI.chip(r.status, cls) + '</td><td><button type="button" class="btn btn-sm btn-primary" data-pmb-det="' + esc(r.id) + '">Periksa</button></td></tr>';
            }).join('') : '<tr><td colspan="6" class="muted">Belum ada pendaftar PMB.</td></tr>') +
          '</tbody></table></div></div></div>';
      });
    },
    afterRender: function (root) {
      root.querySelector('#btnPeriodePmb').onclick = function () {
        var units = Sesi.units || [];
        modal({
          title: 'Tambah / Buka Periode PMB',
          body: '<div class="dash-stack">' +
            '<div class="field"><label>Unit</label><select class="select" id="prUnit">' + units.map(function (u) { return '<option value="' + esc(u.id) + '">' + esc(u.kode + ' — ' + u.nama) + '</option>'; }).join('') + '</select></div>' +
            '<div class="form-grid cols-2"><div class="field"><label>Nama periode</label><input class="input" id="prNama" value="Gelombang 2"></div><div class="field"><label>Kuota kursi</label><input class="input" id="prKuota" type="number" value="30"></div></div>' +
            '<div class="field"><label>Status</label><select class="select" id="prStatus"><option value="Dibuka">Dibuka</option><option value="Ditutup">Ditutup</option></select></div></div>',
          buttons: [{ label: 'Batal' }, { label: 'Simpan Periode', cls: 'btn-primary', onClick: function (bd) {
            T('pmb.periodeSave', { unitId: bd.querySelector('#prUnit').value, nama: bd.querySelector('#prNama').value, kuota: Number(bd.querySelector('#prKuota').value), status: bd.querySelector('#prStatus').value })
              .then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
          } }]
        });
      };
      root.querySelectorAll('[data-pmb-det]').forEach(function (b) {
        b.onclick = function () {
          Q('pmb.detail', { id: b.getAttribute('data-pmb-det') }, { paksa: true }).then(function (det) {
            var p = det.pendaftar;
            modal({
              title: 'Pemeriksaan: ' + p.namaAnak, wide: true,
              body: '<div class="dash-stack">' +
                '<div class="card-tray form-grid cols-2"><div class="small"><strong>No. Daftar:</strong> ' + esc(p.noDaftar) + '</div><div class="small"><strong>Wali:</strong> ' + esc(p.namaWali) + ' (' + esc(p.emailWali) + ')</div><div class="small"><strong>Status:</strong> ' + esc(p.status) + '</div><div class="small"><strong>Daftar Ulang:</strong> ' + esc(p.daftarUlang) + '</div></div>' +
                '<div class="field"><label>Alasan revisi / catatan keputusan</label><textarea class="textarea" id="detAlasan" placeholder="Wajib bila meminta revisi atau menolak">' + esc(p.alasan || '') + '</textarea></div>' +
                '<div class="btn-row">' +
                  '<button type="button" class="btn btn-danger btn-sm" id="actRev">Minta Revisi</button>' +
                  '<button type="button" class="btn btn-sm" id="actSiap">Siap Seleksi</button>' +
                  '<button type="button" class="btn btn-primary btn-sm" id="actTerima">Terima (Pesan 1 Kursi)</button>' +
                  '<button type="button" class="btn btn-danger btn-sm" id="actTolak">Tolak</button>' +
                '</div>' +
                (p.status === 'Diterima' ? '<div class="card-tray dash-stack"><strong class="small">Penempatan Kelas Aktif</strong><div class="btn-row"><button type="button" class="btn btn-sm" id="actDu">Tandai Daftar Ulang</button>' +
                  '<select class="select" id="detKls" style="max-width:220px">' + (det.kelas || []).map(function (k) { return '<option value="' + esc(k.id) + '">' + esc(k.nama) + '</option>'; }).join('') + '</select>' +
                  '<button type="button" class="btn btn-primary btn-sm" id="actPlace">Tempatkan Murid</button></div></div>' : '') +
              '</div>',
              buttons: [{ label: 'Tutup' }]
            }).el.addEventListener('click', function (ev) {
              var id = ev.target.id, alasan = (ev.currentTarget.querySelector('#detAlasan') || {}).value || '';
              if (id === 'actRev' || id === 'actSiap') {
                T('pmb.review', { id: p.id, status: id === 'actRev' ? 'Perlu Revisi' : 'Siap Seleksi', alasan: alasan, versi: p.versi })
                  .then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
              } else if (id === 'actTerima' || id === 'actTolak') {
                T('pmb.keputusan', { id: p.id, keputusan: id === 'actTerima' ? 'Diterima' : 'Ditolak', alasan: alasan })
                  .then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
              } else if (id === 'actDu') {
                T('pmb.daftarUlang', { id: p.id }).then(function (r) { toast(r.message, 'ok'); }).catch(function (e) { toast(e.message, 'err'); });
              } else if (id === 'actPlace') {
                var klsId = ev.currentTarget.querySelector('#detKls').value;
                T('pmb.tempatkan', { id: p.id, kelasId: klsId }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
              }
            });
          });
        };
      });
    }
  });

  /* 4. REKRUTMEN PESERTA DIDIK BARU & KUOTA DISTRIBUSI (gas-rekrutmen-event) */
  Router.daftar('rekrutmen', {
    kerangka: 'tabel',
    muat: function () { return [['rekrut.list', {}]]; },
    render: function (ctx) {
      return Q('rekrut.list', {}).then(function (d) {
        if (ctx.basi()) return;
        ctx._rek = d;
        var st = d.stat || {};
        var tab = ctx.q.tab || 'pendaftar';
        var pubUrl = location.origin + location.pathname.replace(/[^/]*$/, '') + 'daftar.html';
        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="page-head"><div><h1>Rekrutmen & <span class="accent">Distribusi Kuota</span></h1><p class="small muted">Kelola formulir publik tanpa login, seleksi massal, kuota kelas, dan notifikasi WA/Email.</p></div>' +
          '<div class="btn-row"><button type="button" class="btn btn-sm" id="rkQrBtn">' + ic('qr-code', 'icon-sm') + '<span>QR & Tautan</span></button><button type="button" class="btn btn-sm" id="rkKirimBtn">' + ic('send', 'icon-sm') + '<span>Kabari Terpilih</span></button></div></div>' +
          '<div class="tab-bar"><a class="tab-pill ' + (tab === 'pendaftar' ? 'active' : '') + '" href="#/rekrutmen?tab=pendaftar">Pendaftar (' + angka(st.total) + ')</a><a class="tab-pill ' + (tab === 'distribusi' ? 'active' : '') + '" href="#/rekrutmen?tab=distribusi">Distribusi & Kuota</a></div>' +
          (tab === 'pendaftar' ?
            '<div class="card dash-stack">' +
              '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px">' +
                '<label class="switch"><input type="checkbox" id="rkBukaToggle" ' + (d.buka ? 'checked' : '') + '><span class="switch-track"></span><span><strong>Pendaftaran publik ' + (d.buka ? 'Dibuka' : 'Ditutup') + '</strong></span></label>' +
                '<div class="btn-row"><code class="small" style="background:var(--surface-tray);padding:6px 10px;border-radius:8px">' + esc(pubUrl) + '</code><button type="button" class="btn btn-sm" id="rkCopyUrl">Salin</button></div>' +
              '</div>' +
              '<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" id="rkBulkTerima">Terima terpilih</button><button type="button" class="btn btn-danger btn-sm" id="rkBulkTolak">Tolak terpilih</button></div>' +
              '<div class="tbl-wrap"><table class="tbl tbl-stack"><thead><tr><th>Pilih</th><th>Nama Calon</th><th>Unit</th><th>Kontak Wali</th><th>Status</th></tr></thead><tbody>' +
              ((d.rows || []).map(function (r) {
                return '<tr><td><input type="checkbox" class="rk-cb" value="' + esc(r.id) + '" style="width:18px;height:18px"></td><td><strong>' + esc(r.namaAnak) + '</strong><div class="xs muted">' + esc(r.noDaftar) + '</div></td><td>' + esc(r.unitId) + '</td><td>' + esc(r.namaWali) + '<div class="xs muted">' + esc(r.noWaWali) + '</div></td><td>' + UI.chip(r.status, r.status === 'Diterima' ? 'ok' : (r.status === 'Ditolak' ? 'err' : 'primary')) + '</td></tr>';
              }).join('') || '<tr><td colspan="5" class="muted">Belum ada pendaftar masuk.</td></tr>') +
              '</tbody></table></div></div>' :
            '<div class="card dash-stack"><div class="card-head"><h3>Papan Distribusi Kelas</h3><button type="button" class="btn btn-primary btn-sm" id="rkSavePindah">Simpan penempatan</button></div>' +
              '<div class="kanban-wrap">' + (d.kelas || []).map(function (k) {
                var items = (d.anggota || []).filter(function (a) { return a.divisiDitetapkan === k.id || a.kelasPenempatanId === k.id; });
                return '<div class="kanban-col"><div class="card-head" style="margin:0"><strong>' + esc(k.nama) + '</strong>' + UI.chip(items.length + '/' + k.kuotaRekrut, items.length > k.kuotaRekrut ? 'err' : 'primary') + '</div>' +
                  items.map(function (a) { return '<div class="kanban-card"><strong>' + esc(a.namaAnak) + '</strong><span class="xs muted">' + esc(a.noDaftar) + '</span></div>'; }).join('') +
                  '</div>';
              }).join('') +
              '<div class="kanban-col"><strong>Belum ditempatkan</strong>' +
                (d.anggota || []).filter(function (a) { return !a.divisiDitetapkan && !a.kelasPenempatanId; }).map(function (a) {
                  return '<div class="kanban-card"><strong>' + esc(a.namaAnak) + '</strong><select class="select" data-pindah-id="' + esc(a.id) + '" style="min-height:36px;font-size:13px"><option value="">Pilih kelas…</option>' +
                    (d.kelas || []).map(function (k) { return '<option value="' + esc(k.id) + '">' + esc(k.nama) + '</option>'; }).join('') + '</select></div>';
                }).join('') + '</div>' +
              '</div></div>') +
        '</div>';
      });
    },
    afterRender: function (root) {
      var pubUrl = location.origin + location.pathname.replace(/[^/]*$/, '') + 'daftar.html';
      var cp = root.querySelector('#rkCopyUrl');
      if (cp) cp.onclick = function () { navigator.clipboard.writeText(pubUrl).then(function () { toast('Tautan publik disalin.', 'ok'); }); };
      var qrB = root.querySelector('#rkQrBtn');
      if (qrB) qrB.onclick = function () {
        var m = modal({ title: 'QR Formulir Pendaftaran Publik', body: '<div style="display:grid;justify-items:center;gap:12px"><div id="rkQrCanvas"></div><code class="small">' + esc(pubUrl) + '</code></div>' });
        QRLocal.renderInto(m.el.querySelector('#rkQrCanvas'), pubUrl, 220);
      };
      var tog = root.querySelector('#rkBukaToggle');
      if (tog) tog.onchange = function () {
        T('rekrut.setting', { buka: tog.checked }).then(function (r) { toast(r.message, 'ok'); }).catch(function (e) { toast(e.message, 'err'); });
      };
      function getIds() { return [].map.call(root.querySelectorAll('.rk-cb:checked'), function (c) { return c.value; }); }
      var bt = root.querySelector('#rkBulkTerima');
      if (bt) bt.onclick = function () {
        var ids = getIds(); if (!ids.length) return toast('Pilih pendaftar dulu.', 'err');
        T('rekrut.proses', { ids: ids, aksi: 'terima' }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
      };
      var br = root.querySelector('#rkBulkTolak');
      if (br) br.onclick = function () {
        var ids = getIds(); if (!ids.length) return toast('Pilih pendaftar dulu.', 'err');
        T('rekrut.proses', { ids: ids, aksi: 'tolak' }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
      };
      var sp = root.querySelector('#rkSavePindah');
      if (sp) sp.onclick = function () {
        var pindah = [].map.call(root.querySelectorAll('[data-pindah-id]'), function (sel) {
          return sel.value ? { pendaftarId: sel.getAttribute('data-pindah-id'), kelasId: sel.value } : null;
        }).filter(Boolean);
        if (!pindah.length) return toast('Pilih kelas tujuan terlebih dahulu.', 'err');
        T('rekrut.pindah', { pindah: pindah, kabari: { wa: true, email: true } }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
      };
      var kb = root.querySelector('#rkKirimBtn');
      if (kb) kb.onclick = function () {
        var ids = getIds(); if (!ids.length) return toast('Centang pendaftar yang ingin dikabari.', 'err');
        modal({
          title: 'Kirim Notifikasi ke Pendaftar Terpilih',
          body: '<div class="dash-stack"><div class="field"><label>Subjek email</label><input class="input" id="rkSub" value="Informasi Pendaftaran Al-Muhtarom"></div><div class="field"><label>Pesan (boleh pakai {nama}, {namaAnak}, {noDaftar})</label><textarea class="textarea" id="rkMsg">Assalamu\'alaikum {nama}, terkait pendaftaran {namaAnak} ({noDaftar}), ...</textarea></div></div>',
          buttons: [{ label: 'Batal' }, { label: 'Kirim via Antrean', cls: 'btn-primary', onClick: function (bd) {
            T('rekrut.kirim', { ids: ids, subjek: bd.querySelector('#rkSub').value, pesan: bd.querySelector('#rkMsg').value, kanal: { wa: true, email: true } })
              .then(function (r) { toast(r.message, 'ok'); }).catch(function (e) { toast(e.message, 'err'); });
          } }]
        });
      };
    }
  });
})();
