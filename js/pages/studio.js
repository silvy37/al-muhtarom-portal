/* studio.js — Studio Dokumen Terpadu (gas-studio-dokumen)
 * • Satu mesin untuk Kartu Murid ber-QR, Bukti PMB, Sertifikat, ID Card, Label, Undangan, Sampul Rapor & Slide PPT
 * • Unggah PNG desain (Canva/CorelDRAW) + editor kotak data berbasis % kanvas (seret & ubah ukuran)
 * • Penggambaran PDF (jsPDF lazy) & PPTX (PptxGenJS lazy) langsung di browser (nol beban server)
 * • Generate per rentang + tombol Lanjutkan (progres tersimpan di localStorage per jenis & unit)
 */
(function () {
  'use strict';

  var JENIS = [
    { id: 'KARTU_MURID', label: 'Kartu Murid QR', uk: [85.6, 54], lembar: { kol: 2, bar: 4 } },
    { id: 'SERTIFIKAT', label: 'Sertifikat / Piagam', uk: [297, 210] },
    { id: 'IDCARD', label: 'ID Card Guru/Staf', uk: [54, 86], lembar: { kol: 3, bar: 3 } },
    { id: 'LABEL', label: 'Label Nama/Kursi', uk: [70, 35], lembar: { kol: 3, bar: 8 } },
    { id: 'BUKTI_PMB', label: 'Bukti PMB', uk: [210, 297] },
    { id: 'RAPOR_COVER', label: 'Sampul Rapor', uk: [210, 297] },
    { id: 'UNDANGAN', label: 'Undangan Resmi', uk: [148, 210] },
    { id: 'SLIDE', label: 'Slide PPT (16:9)', uk: [338.67, 190.5], pptx: true }
  ];

  var BAWAAN = {
    KARTU_MURID: [
      { key: 'static', text: 'Yayasan Al-Muhtarom', x: 6, y: 8, w: 62, h: 12, size: 7, color: '#FFFFFF', bold: true, align: 'left' },
      { key: 'nama', x: 6, y: 34, w: 60, h: 18, size: 9, color: '#0B1220', bold: true, align: 'left' },
      { key: 'sub', x: 6, y: 54, w: 60, h: 12, size: 6.5, color: '#5A6475', bold: false, align: 'left' },
      { key: 'nomor', x: 6, y: 70, w: 50, h: 12, size: 6, color: '#1257E3', bold: true, align: 'left' },
      { key: 'qr', x: 68, y: 32, w: 26, h: 46, shape: 'qr', size: 0 }
    ],
    SERTIFIKAT: [
      { key: 'static', text: 'Sertifikat Penghargaan', x: 10, y: 18, w: 80, h: 12, size: 6.5, color: '#1257E3', bold: true, align: 'center' },
      { key: 'nama', x: 10, y: 40, w: 80, h: 16, size: 8, color: '#0B1220', bold: true, align: 'center' },
      { key: 'sub', x: 15, y: 58, w: 70, h: 10, size: 4, color: '#5A6475', align: 'center' },
      { key: 'nomor', x: 15, y: 72, w: 70, h: 8, size: 3.2, color: '#5A6475', align: 'center' },
      { key: 'qr', x: 80, y: 72, w: 12, h: 18, shape: 'qr', size: 0 }
    ],
    DEFAULT: [
      { key: 'nama', x: 10, y: 38, w: 80, h: 16, size: 7.5, color: '#0B1220', bold: true, align: 'center' },
      { key: 'sub', x: 10, y: 56, w: 80, h: 12, size: 4.5, color: '#5A6475', align: 'center' },
      { key: 'nomor', x: 10, y: 70, w: 55, h: 10, size: 3.8, color: '#1257E3', align: 'left' },
      { key: 'qr', x: 70, y: 66, w: 20, h: 24, shape: 'qr', size: 0 }
    ]
  };

  function getRangeKey(jenis) {
    return 'genr_' + jenis + '_' + ((Sesi.me && Sesi.me.unitId) || 'ALL');
  }
  function drawCardCanvas(cv, jenisMeta, fields, row, bgImg, vars, scalePx) {
    var wMM = jenisMeta.uk[0], hMM = jenisMeta.uk[1];
    var ppm = scalePx || 8;
    cv.width = Math.round(wMM * ppm);
    cv.height = Math.round(hMM * ppm);
    var g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    if (bgImg) {
      g.drawImage(bgImg, 0, 0, cv.width, cv.height);
    } else {
      // Desain bawaan Clearday (langsung siap pakai sebelum unggah PNG Canva)
      g.fillStyle = '#FFFFFF';
      g.fillRect(0, 0, cv.width, cv.height);
      var grad = g.createLinearGradient(0, 0, cv.width, cv.height * 0.28);
      grad.addColorStop(0, '#1552C8'); grad.addColorStop(1, '#4A90EA');
      g.fillStyle = grad;
      g.fillRect(0, 0, cv.width, cv.height * 0.26);
      g.strokeStyle = 'rgba(18,87,227,0.18)';
      g.lineWidth = Math.max(2, ppm * 0.5);
      g.strokeRect(4, 4, cv.width - 8, cv.height - 8);
    }
    (fields || []).forEach(function (f) {
      var x = (f.x / 100) * cv.width, y = (f.y / 100) * cv.height;
      var w = (f.w / 100) * cv.width, h = (f.h / 100) * cv.height;
      if (f.shape === 'qr') {
        g.fillStyle = '#FFFFFF';
        g.fillRect(x, y, w, h);
        var svg = QRLocal.svgSync(row.qr || row.nomor || 'ALM', Math.round(Math.min(w, h)));
        if (window._qrCache && window._qrCache[row.qr]) {
          g.drawImage(window._qrCache[row.qr], x + 2, y + 2, w - 4, h - 4);
        } else {
          // Placeholder sync kotak hitam-putih agar kanvas tidak kosong
          g.strokeStyle = '#0B1220'; g.lineWidth = 2; g.strokeRect(x + 3, y + 3, w - 6, h - 6);
          g.fillStyle = '#0B1220'; g.font = 'bold ' + Math.round(h * 0.18) + 'px Inter,sans-serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('QR', x + w / 2, y + h / 2);
        }
        return;
      }
      var teks = f.key === 'static' ? String(f.text || '').replace(/\{\{(\w+)\}\}/g, function (_, k) { return (vars && vars[k]) || (row && row[k]) || ''; }) : String((row && row[f.key]) || (vars && vars[f.key]) || '');
      if (!teks) return;
      var fontSize = Math.max(10, Math.round((f.size || 5) / 100 * cv.height));
      g.fillStyle = f.color || '#0B1220';
      g.textBaseline = 'middle';
      g.textAlign = f.align || 'left';
      while (fontSize > 8) {
        g.font = (f.bold ? '600 ' : '400 ') + fontSize + 'px Inter, sans-serif';
        if (g.measureText(teks).width <= w) break;
        fontSize -= 1;
      }
      var tx = f.align === 'center' ? x + w / 2 : (f.align === 'right' ? x + w : x);
      g.fillText(teks, tx, y + h / 2, w);
    });
  }

  function preloadQrImg(val) {
    window._qrCache = window._qrCache || {};
    if (!val) return Promise.resolve(null);
    if (window._qrCache[val]) return Promise.resolve(window._qrCache[val]);
    return QRLocal.dataUrlAsync(val, 260).then(function (dataUrl) {
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () { window._qrCache[val] = img; resolve(img); };
        img.onerror = function () { resolve(null); };
        img.src = dataUrl;
      });
    });
  }

  Router.daftar('studio', {
    kerangka: 'kartu',
    muat: function (q) { return [['doc.data', { jenis: (q && q.jenis) || 'KARTU_MURID' }], ['tpl.list', {}]]; },
    render: function (ctx) {
      var jId = ctx.q.jenis || 'KARTU_MURID';
      var meta = JENIS.filter(function (j) { return j.id === jId; })[0] || JENIS[0];
      return Promise.all([Q('doc.data', { jenis: meta.id }), Q('tpl.list', { jenis: meta.id })]).then(function (res) {
        if (ctx.basi()) return;
        var dd = res[0] || { rows: [] }, tl = res[1] || { templates: [] };
        var tplAktif = dd.template || null;
        var fields = (tplAktif && tplAktif.layout && tplAktif.layout.fields && tplAktif.layout.fields.length)
          ? tplAktif.layout.fields : JSON.parse(JSON.stringify(BAWAAN[meta.id] || BAWAAN.DEFAULT));
        var rows = dd.rows || [];
        var perLembar = meta.lembar ? (meta.lembar.kol * meta.lembar.bar) : 1;
        var defBatch = meta.lembar ? Math.floor(48 / perLembar) * perLembar : 50;
        if (defBatch < perLembar) defBatch = perLembar;
        var prog = Store.get(getRangeKey(meta.id), { selesai: 0, batch: defBatch });
        var dari = Math.min(Math.max(1, (prog.selesai || 0) + 1), Math.max(1, rows.length));
        var sampai = Math.min(rows.length, dari + (prog.batch || defBatch) - 1);

        ctx._st = {
          meta: meta, rows: rows, vars: dd.vars || {}, templates: tl.templates || [],
          tplId: tplAktif ? tplAktif.id : '', tplNama: tplAktif ? tplAktif.nama : 'Desain Bawaan Clearday',
          bgFileId: tplAktif ? tplAktif.fileId : '', bgDataUrl: '', bgImg: null,
          fields: fields, selIdx: 0, sampleIdx: 0, perLembar: perLembar, prog: prog
        };

        ctx.el.innerHTML = '<div class="container app-main dash-stack">' +
          '<div class="page-head"><div><h1>Studio <span class="accent">Dokumen</span></h1>' +
            '<p class="small muted">Satu mesin cetak massal: desain PNG Canva/Corel + data otomatis + QR. Semua dirender di browser (tanpa batas 6 menit GAS).</p></div>' +
            '<div class="btn-row"><button type="button" class="btn btn-sm" id="stNomorBtn">Buat Nomor Sertifikat</button>' +
            '<button type="button" class="btn btn-sm" id="stUploadPng">' + ic('upload', 'icon-sm') + '<span>Unggah PNG Desain</span></button>' +
            '<input type="file" id="stPngInput" accept="image/png,image/jpeg" class="hidden"></div></div>' +

          '<div class="tab-bar">' + JENIS.map(function (j) {
            return '<a class="tab-pill ' + (j.id === meta.id ? 'active' : '') + '" href="#/studio?jenis=' + j.id + '">' + esc(j.label) + '</a>';
          }).join('') + '</div>' +

          '<div class="grid-12">' +
            // Kolom kiri: daftar template & tambah kolom
            '<div class="card col-3 dash-stack">' +
              '<span class="card-title">Template (' + esc(meta.id) + ')</span>' +
              '<div class="dash-stack" style="gap:6px" id="stTplList">' +
                '<div class="card-tray small" style="padding:10px"><strong>Desain bawaan</strong><div class="xs muted">' + meta.uk[0] + '×' + meta.uk[1] + ' mm</div></div>' +
                (tl.templates || []).map(function (t) {
                  return '<div class="card-tray small" style="padding:10px;display:flex;justify-content:space-between;align-items:center;gap:6px"><div><strong>' + esc(t.nama) + '</strong>' + (t.aktif === 'YA' ? ' ' + UI.chip('Aktif', 'ok') : '') + '</div>' +
                    '<button type="button" class="btn btn-sm" data-tpl-aktif="' + esc(t.id) + '">Pakai</button></div>';
                }).join('') +
              '</div>' +
              '<div class="dash-stack" style="gap:6px;border-top:1px solid var(--hairline);padding-top:12px">' +
                '<span class="xs muted">Tambah kolom data:</span>' +
                '<div class="btn-row">' + ['nama', 'sub', 'nomor', 'unit', 'kelas', 'qr', 'static'].map(function (k) {
                  return '<button type="button" class="btn btn-sm" data-add-f="' + k + '">+ ' + k + '</button>';
                }).join('') + '</div>' +
              '</div>' +
            '</div>' +

            // Tengah: kanvas editor seret/ubah ukuran
            '<div class="card col-6 dash-stack">' +
              '<div class="card-head" style="margin:0"><span class="card-title">Pratinjau & Tata Letak (%)</span>' +
                '<div class="btn-row"><button type="button" class="btn btn-sm" id="stPrevS">‹</button><span class="xs num muted" id="stSampleLbl">1 / ' + Math.max(1, rows.length) + '</span><button type="button" class="btn btn-sm" id="stNextS">›</button></div></div>' +
              '<div class="studio-stage-wrap"><div class="studio-canvas-box" id="stBox"><canvas id="stCanvas" style="display:block;max-width:100%;height:auto"></canvas><div id="stOverlay" style="position:absolute;inset:0"></div></div></div>' +
              '<div class="btn-row" style="justify-content:space-between">' +
                '<button type="button" class="btn btn-sm" id="stResetLayout">Tata letak bawaan</button>' +
                '<button type="button" class="btn btn-primary btn-sm" id="stSaveTpl">Simpan template</button>' +
              '</div>' +
            '</div>' +

            // Kanan: properti field terpilih
            '<div class="card col-3 dash-stack" id="stPropPane"><span class="card-title">Properti Kolom</span><div id="stPropsBody" class="dash-stack"></div></div>' +
          '</div>' +

          // Panel Generate per Rentang + Lanjutkan
          '<div class="card card-tint dash-stack">' +
            '<div class="card-head" style="margin:0"><span class="card-title">Generate Massal per Rentang & Lanjutkan</span>' +
              UI.chip(rows.length + ' data' + (meta.lembar ? (' · ' + perLembar + ' per lembar A4') : ' · 1 per halaman'), 'primary') + '</div>' +
            '<div class="form-grid cols-3">' +
              '<div class="field"><label for="rgDari">Dari no.</label><input class="input num" type="number" id="rgDari" min="1" max="' + Math.max(1, rows.length) + '" value="' + dari + '"></div>' +
              '<div class="field"><label for="rgSampai">Sampai no.</label><input class="input num" type="number" id="rgSampai" min="1" max="' + Math.max(1, rows.length) + '" value="' + sampai + '"></div>' +
              '<div class="field"><label for="rgBatch">Per batch</label><input class="input num" type="number" id="rgBatch" min="1" value="' + (prog.batch || defBatch) + '"></div>' +
            '</div>' +
            '<p class="small muted" id="rgInfo"></p>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-primary" id="btnGenPdf">' + ic('download', 'icon-sm') + '<span>Generate PDF no. ' + dari + '–' + sampai + '</span></button>' +
              (meta.pptx ? '<button type="button" class="btn" id="btnGenPptx">Generate PPTX (teks bisa diedit)</button>' : '') +
              '<button type="button" class="btn" id="btnGenAll">Semua 1–' + Math.max(1, rows.length) + '</button>' +
              '<button type="button" class="btn btn-sm" id="btnGenReset">Ulang dari awal</button>' +
            '</div>' +
            '<div id="genProgTxt" class="xs muted"></div>' +
          '</div>' +
        '</div>';
      });
    },
    afterRender: function (root, ctx) {
      var S = ctx._st; if (!S) return;
      var cv = root.querySelector('#stCanvas'), ov = root.querySelector('#stOverlay');

      function sampleRow() {
        return S.rows[S.sampleIdx] || { nama: 'Ahmad Fauzi (Contoh)', sub: 'MI · Kelas 5A', nomor: '26MI001', unit: 'MI Al-Muhtarom', kelas: 'Kelas 5A', qr: 'ALM5A001AB' };
      }

      function renderCanvas() {
        if (!cv || !cv.isConnected) return;
        var row = sampleRow();
        drawCardCanvas(cv, S.meta, S.fields, row, S.bgImg, S.vars, 6);
        preloadQrImg(row.qr || row.nomor || 'ALM').then(function (img) {
          if (img && cv.isConnected) drawCardCanvas(cv, S.meta, S.fields, row, S.bgImg, S.vars, 6);
        });
        ov.innerHTML = S.fields.map(function (f, i) {
          return '<div class="studio-field ' + (i === S.selIdx ? 'selected' : '') + '" data-fi="' + i + '" style="left:' + f.x + '%;top:' + f.y + '%;width:' + f.w + '%;height:' + f.h + '%">' +
            '<span style="pointer-events:none;font-size:10px;background:rgba(255,255,255,0.75);padding:1px 4px;border-radius:4px">' + esc(f.key) + '</span>' +
            (i === S.selIdx ? '<i class="studio-resize" data-fr="' + i + '"></i>' : '') + '</div>';
        }).join('');
        ov.querySelectorAll('[data-fi]').forEach(function (el) {
          el.onpointerdown = function (e) {
            var i = Number(el.getAttribute('data-fi'));
            var isResize = e.target.hasAttribute('data-fr');
            S.selIdx = i; renderProps();
            var rect = ov.getBoundingClientRect();
            var sx = e.clientX, sy = e.clientY, orig = Object.assign({}, S.fields[i]);
            el.setPointerCapture(e.pointerId);
            el.onpointermove = function (mv) {
              var dx = ((mv.clientX - sx) / rect.width) * 100;
              var dy = ((mv.clientY - sy) / rect.height) * 100;
              if (isResize) {
                S.fields[i].w = Math.max(8, Math.min(100 - orig.x, Math.round((orig.w + dx) * 10) / 10));
                S.fields[i].h = Math.max(6, Math.min(100 - orig.y, Math.round((orig.h + dy) * 10) / 10));
              } else {
                S.fields[i].x = Math.max(0, Math.min(100 - orig.w, Math.round((orig.x + dx) * 10) / 10));
                S.fields[i].y = Math.max(0, Math.min(100 - orig.h, Math.round((orig.y + dy) * 10) / 10));
              }
              el.style.left = S.fields[i].x + '%'; el.style.top = S.fields[i].y + '%';
              el.style.width = S.fields[i].w + '%'; el.style.height = S.fields[i].h + '%';
            };
            el.onpointerup = function () { el.onpointermove = null; el.onpointerup = null; renderCanvas(); renderProps(); };
          };
        });
      }

      function renderProps() {
        var box = root.querySelector('#stPropsBody'), f = S.fields[S.selIdx];
        if (!f) { box.innerHTML = '<p class="small muted">Klik kotak kolom pada kanvas.</p>'; return; }
        box.innerHTML =
          '<div class="small">Kolom: <strong>' + esc(f.key) + '</strong></div>' +
          (f.key === 'static' ? '<div class="field"><label>Teks bebas</label><input class="input" id="prTxt" value="' + esc(f.text || '') + '"></div>' : '') +
          '<div class="form-grid cols-2">' +
            '<div class="field"><label>Ukuran (%)</label><input class="input num" type="number" step="0.5" id="prSz" value="' + esc(f.size || 6) + '"></div>' +
            '<div class="field"><label>Warna</label><input class="input" type="color" id="prCol" value="' + esc(f.color || '#0B1220') + '" style="padding:4px"></div>' +
          '</div>' +
          '<div class="field"><label>Rata teks</label><select class="select" id="prAl"><option value="left" ' + (f.align === 'left' ? 'selected' : '') + '>Kiri</option><option value="center" ' + (f.align === 'center' ? 'selected' : '') + '>Tengah</option><option value="right" ' + (f.align === 'right' ? 'selected' : '') + '>Kanan</option></select></div>' +
          '<label class="check-row"><input type="checkbox" id="prBold" ' + (f.bold ? 'checked' : '') + '><span>Tebal (bold)</span></label>' +
          '<button type="button" class="btn btn-danger btn-sm" id="prDel">Hapus kolom</button>';
        var t = box.querySelector('#prTxt'); if (t) t.oninput = function () { f.text = t.value; renderCanvas(); };
        box.querySelector('#prSz').oninput = function (e) { f.size = Number(e.target.value); renderCanvas(); };
        box.querySelector('#prCol').oninput = function (e) { f.color = e.target.value; renderCanvas(); };
        box.querySelector('#prAl').onchange = function (e) { f.align = e.target.value; renderCanvas(); };
        box.querySelector('#prBold').onchange = function (e) { f.bold = e.target.checked; renderCanvas(); };
        box.querySelector('#prDel').onclick = function () { S.fields.splice(S.selIdx, 1); S.selIdx = 0; renderCanvas(); renderProps(); };
      }

      function updateRangeLabel() {
        var d = Math.max(1, Number(root.querySelector('#rgDari').value || 1));
        var s = Math.min(S.rows.length || 1, Math.max(d, Number(root.querySelector('#rgSampai').value || d)));
        var r1 = S.rows[d - 1], r2 = S.rows[s - 1];
        root.querySelector('#rgInfo').textContent = S.rows.length
          ? ('No. ' + d + ' = ' + (r1 ? r1.nama : '-') + ' · No. ' + s + ' = ' + (r2 ? r2.nama : '-') + (S.prog.selesai ? (' · Terakhir dibuat: 1–' + S.prog.selesai) : ''))
          : 'Belum ada data aktif pada unit ini. Tambahkan murid/staf terlebih dahulu.';
        var prefix = (S.prog.selesai > 0 && d === S.prog.selesai + 1) ? 'Lanjutkan · ' : '';
        root.querySelector('#btnGenPdf').innerHTML = ic('download', 'icon-sm') + '<span>' + prefix + 'Generate PDF no. ' + d + '–' + s + '</span>';
      }

      root.querySelector('#rgDari').oninput = updateRangeLabel;
      root.querySelector('#rgSampai').oninput = updateRangeLabel;
      root.querySelector('#rgBatch').oninput = function (e) {
        S.prog.batch = Math.max(1, Number(e.target.value || 10));
        Store.set(getRangeKey(S.meta.id), S.prog);
        updateRangeLabel();
      };
      root.querySelector('#btnGenReset').onclick = function () {
        S.prog = { selesai: 0, batch: S.prog.batch || 50 };
        Store.set(getRangeKey(S.meta.id), S.prog);
        root.querySelector('#rgDari').value = 1;
        root.querySelector('#rgSampai').value = Math.min(S.rows.length || 1, S.prog.batch);
        updateRangeLabel();
        toast('Progres rentang direset ke awal.', 'ok');
      };

      root.querySelector('#stPrevS').onclick = function () { S.sampleIdx = (S.sampleIdx - 1 + Math.max(1, S.rows.length)) % Math.max(1, S.rows.length); root.querySelector('#stSampleLbl').textContent = (S.sampleIdx + 1) + ' / ' + Math.max(1, S.rows.length); renderCanvas(); };
      root.querySelector('#stNextS').onclick = function () { S.sampleIdx = (S.sampleIdx + 1) % Math.max(1, S.rows.length); root.querySelector('#stSampleLbl').textContent = (S.sampleIdx + 1) + ' / ' + Math.max(1, S.rows.length); renderCanvas(); };
      root.querySelector('#stResetLayout').onclick = function () { S.fields = JSON.parse(JSON.stringify(BAWAAN[S.meta.id] || BAWAAN.DEFAULT)); S.selIdx = 0; renderCanvas(); renderProps(); };
      root.querySelectorAll('[data-add-f]').forEach(function (b) {
        b.onclick = function () {
          var k = b.getAttribute('data-add-f');
          S.fields.push(k === 'qr' ? { key: 'qr', shape: 'qr', x: 70, y: 50, w: 22, h: 35, size: 0 } : { key: k, text: k === 'static' ? 'Teks baru' : '', x: 10, y: 20, w: 50, h: 12, size: 6, color: '#0B1220', align: 'left' });
          S.selIdx = S.fields.length - 1; renderCanvas(); renderProps();
        };
      });

      root.querySelector('#stUploadPng').onclick = function () { root.querySelector('#stPngInput').click(); };
      root.querySelector('#stPngInput').onchange = function (ev) {
        var f = ev.target.files[0]; if (!f) return;
        UI.compressImage(f, 2400, 0.92).then(function (imgObj) {
          S.bgDataUrl = imgObj.dataUrl;
          var im = new Image();
          im.onload = function () { S.bgImg = im; renderCanvas(); toast('Pratinjau PNG dimuat. Klik Simpan template untuk menyimpan ke Drive.', 'ok'); };
          im.src = imgObj.dataUrl;
        }).catch(function (e) { toast(e.message, 'err'); });
      };

      root.querySelector('#stSaveTpl').onclick = function () {
        modal({
          title: 'Simpan Template ' + S.meta.label,
          body: '<div class="field"><label>Nama template</label><input class="input" id="tplNm" value="' + esc(S.tplNama) + '"></div>',
          buttons: [{ label: 'Batal' }, { label: 'Simpan', cls: 'btn-primary', onClick: function (bd) {
            T('tpl.save', {
              id: S.tplId || undefined, jenis: S.meta.id, nama: bd.querySelector('#tplNm').value,
              lebarMM: S.meta.uk[0], tinggiMM: S.meta.uk[1], layout: { fields: S.fields },
              base64: S.bgDataUrl || undefined, mime: 'image/png'
            }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
          } }]
        });
      };

      root.querySelectorAll('[data-tpl-aktif]').forEach(function (b) {
        b.onclick = function () { T('tpl.setAktif', { id: b.getAttribute('data-tpl-aktif') }).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); }); };
      });
      root.querySelector('#stNomorBtn').onclick = function () {
        T('doc.nomorSertifikat', {}).then(function (r) { toast(r.message, 'ok'); Router.muatUlang(); }).catch(function (e) { toast(e.message, 'err'); });
      };

      // Generate PDF per rentang (lazy-load jsPDF)
      function generatePdf(dari, sampai) {
        if (!S.rows.length) return toast('Tidak ada data untuk digenerate.', 'err');
        var slice = S.rows.slice(dari - 1, sampai);
        var pTxt = root.querySelector('#genProgTxt');
        pTxt.textContent = 'Memuat mesin PDF (jsPDF)…';
        UI.lazyLib('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js', function () { return !!(window.jspdf && window.jspdf.jsPDF); })
          .then(function () {
            var jsPDF = window.jspdf.jsPDF;
            var w = S.meta.uk[0], h = S.meta.uk[1];
            var isSheet = !!S.meta.lembar;
            var doc = new jsPDF({ orientation: isSheet ? 'p' : (w >= h ? 'l' : 'p'), unit: 'mm', format: isSheet ? 'a4' : [w, h] });
            var offCv = document.createElement('canvas');
            var kol = isSheet ? S.meta.lembar.kol : 1, bar = isSheet ? S.meta.lembar.bar : 1;
            var per = kol * bar;
            var gap = 4, mX = (210 - (kol * w + (kol - 1) * gap)) / 2, mY = (297 - (bar * h + (bar - 1) * gap)) / 2;

            return slice.reduce(function (pr, row, i) {
              return pr.then(function () {
                pTxt.textContent = 'Membuat dokumen ' + (dari + i) + ' (' + (i + 1) + '/' + slice.length + ')…';
                return preloadQrImg(row.qr || row.nomor || 'ALM').then(function () {
                  drawCardCanvas(offCv, S.meta, S.fields, row, S.bgImg, S.vars, isSheet ? 9 : 6);
                  var jpg = offCv.toDataURL('image/jpeg', 0.9);
                  if (isSheet) {
                    if (i > 0 && i % per === 0) doc.addPage();
                    var slot = i % per, rIdx = Math.floor(slot / kol), cIdx = slot % kol;
                    doc.addImage(jpg, 'JPEG', Math.max(4, mX) + cIdx * (w + gap), Math.max(4, mY) + rIdx * (h + gap), w, h);
                  } else {
                    if (i > 0) doc.addPage([w, h], w >= h ? 'l' : 'p');
                    doc.addImage(jpg, 'JPEG', 0, 0, w, h);
                  }
                });
              });
            }, Promise.resolve()).then(function () {
              var fname = S.meta.label.replace(/[^\w]+/g, '-') + ' (' + String(dari).padStart(3, '0') + '-' + String(sampai).padStart(3, '0') + ').pdf';
              doc.save(fname);
              S.prog.selesai = Math.max(S.prog.selesai || 0, sampai);
              Store.set(getRangeKey(S.meta.id), S.prog);
              var nextDari = Math.min(S.rows.length, sampai + 1);
              root.querySelector('#rgDari').value = nextDari;
              root.querySelector('#rgSampai').value = Math.min(S.rows.length, nextDari + (S.prog.batch || 48) - 1);
              updateRangeLabel();
              pTxt.textContent = 'Selesai: ' + fname + ' diunduh.';
              toast('PDF ' + slice.length + ' dokumen selesai diunduh.', 'ok');
            });
          }).catch(function (e) { pTxt.textContent = ''; toast(e.message, 'err'); });
      }

      root.querySelector('#btnGenPdf').onclick = function () {
        var d = Math.max(1, Number(root.querySelector('#rgDari').value || 1));
        var s = Math.min(S.rows.length || 1, Math.max(d, Number(root.querySelector('#rgSampai').value || d)));
        generatePdf(d, s);
      };
      root.querySelector('#btnGenAll').onclick = function () { generatePdf(1, S.rows.length); };

      var pptBtn = root.querySelector('#btnGenPptx');
      if (pptBtn) pptBtn.onclick = function () {
        var d = Math.max(1, Number(root.querySelector('#rgDari').value || 1));
        var s = Math.min(S.rows.length || 1, Math.max(d, Number(root.querySelector('#rgSampai').value || d)));
        UI.lazyLib('https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js', function () { return !!window.PptxGenJS; }).then(function () {
          var pptx = new window.PptxGenJS();
          pptx.layout = 'LAYOUT_WIDE';
          S.rows.slice(d - 1, s).forEach(function (r) {
            var sl = pptx.addSlide();
            S.fields.forEach(function (f) {
              if (f.shape === 'qr') return;
              var t = f.key === 'static' ? f.text : (r[f.key] || '');
              sl.addText(String(t || ''), { x: (f.x / 100) * 13.33, y: (f.y / 100) * 7.5, w: (f.w / 100) * 13.33, h: (f.h / 100) * 7.5, fontSize: 18, bold: !!f.bold, color: (f.color || '#0B1220').replace('#', ''), align: f.align || 'left' });
            });
          });
          pptx.writeFile({ fileName: 'Slide-Al-Muhtarom.pptx' });
          toast('PPTX berhasil diunduh.', 'ok');
        }).catch(function (e) { toast(e.message, 'err'); });
      };

      // Muat gambar latar PNG dari Drive lewat proxy (mencegah tainted canvas!)
      if (S.bgFileId) {
        T('file.get', { fileId: S.bgFileId }, { diam: true }).then(function (r) {
          if (r && r.dataUrl) {
            var im = new Image();
            im.onload = function () { S.bgImg = im; renderCanvas(); };
            im.src = r.dataUrl;
          }
        }).catch(function () {});
      }
      renderCanvas(); renderProps(); updateRangeLabel();
    }
  });
})();
