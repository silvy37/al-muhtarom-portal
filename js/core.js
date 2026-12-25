/* core.js — Mesin Kecepatan Instan Al-Muhtarom v6.0 (gas-scale-turbo2 + gas-instant-ux-pro)
 * • POST text/plain (simple request, tanpa preflight CORS)
 * • SWR 30s + dedupe in-flight + epoch tulis + batcher tik (≤10 baca) + _sesudah write-through
 * • Prefetch idle + prefetch niat (hover/touchstart/focusin)
 * • F5 0ms dari sessionStorage per pengguna
 * • Router instan dengan penjaga seq & skeleton tertunda 90ms
 * • Grafik garis SVG & daftar batang lokal (nol CDN chart)
 */
(function () {
  'use strict';

  var CFG = window.APP_CONFIG || {};
  var BACA = {};
  ('portal.home portal.unit portal.agenda file.get auth.config auth.boot rahasia.status akses.get ' +
   'pub.adminList foto.list pmb.periodePublik pmb.statusSaya pmb.list pmb.detail pmb.berkas rekrut.info rekrut.list ' +
   'dash.yayasan dash.kepsek dash.tu dash.guru dash.murid dash.wali laporan.list ' +
   'murid.list murid.detail wali.list kelas.list personel.list jadwal.list absensi.list absensi.rekap ' +
   'belajar.list tugas.list nilai.list rapor.list rapor.detail verifikasi.cek ' +
   'unit.adminList ta.list set.list pengguna.list penugasan.list audit.list ' +
   'soal.list ujian.list ujian.pantau ujian.analisis ' +
   'scan.index scan.cari scan.stats scan.report ' +
   'tpl.list doc.data notif.status notif.antrean crm.list crm.stats').split(/\s+/).forEach(function (a) {
    if (a) BACA[a] = 1;
  });

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() { return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function debounce(fn, ms) {
    var t;
    return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); };
  }
  function hashData(d) {
    var s = JSON.stringify(d || ''), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return h;
  }
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function angka(n) { return (n === null || n === undefined || n === '') ? '—' : Number(n).toLocaleString('id-ID'); }
  function tglID(iso, withJam) {
    if (!iso) return '—';
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso);
      var opt = { day: 'numeric', month: 'short', year: 'numeric' };
      if (withJam) { opt.hour = '2-digit'; opt.minute = '2-digit'; }
      return d.toLocaleDateString('id-ID', opt);
    } catch (e) { return String(iso); }
  }
  function configReady() {
    var u = String(CFG.GAS_API_URL || '');
    return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u) && !/GANTI|XXXX/.test(u);
  }
  function ApiError(code, message, fields, reason) {
    this.code = code || 'SERVER';
    this.message = message || 'Terjadi kesalahan.';
    this.fields = fields || null;
    this.reason = reason || '';
  }
  ApiError.prototype = Object.create(Error.prototype);

  /* ---------- Store aman (localStorage untuk preferensi non-sensitif) */
  var Store = {
    get: function (k, def) { try { var v = localStorage.getItem('alm_' + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
    set: function (k, v) { try { localStorage.setItem('alm_' + k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem('alm_' + k); } catch (e) {} }
  };

  /* ---------- Bilah progres atas (tunda 90ms agar cache instan tak berkedip) */
  var Muat = {
    n: 0, timer: null,
    mulai: function () {
      this.n++;
      if (!this.timer) {
        this.timer = setTimeout(function () {
          var el = document.getElementById('top-progress');
          if (el && Muat.n > 0) el.classList.add('on');
        }, 90);
      }
    },
    selesai: function () {
      this.n = Math.max(0, this.n - 1);
      if (this.n === 0) {
        clearTimeout(this.timer); this.timer = null;
        var el = document.getElementById('top-progress');
        if (el) el.classList.remove('on');
      }
    }
  };

  /* ---------- Sesi (token HMAC di localStorage, boot & SWR di sessionStorage per pengguna) */
  var Sesi = {
    token: Store.get('token', ''),
    uid: Store.get('uid', ''),
    me: null,
    units: [],
    tahunAjaran: null,
    settings: null,
    anakAktif: Store.get('anakAktif', ''),
    lastBootRefresh: 0,
    simpanToken: function (t) { this.token = t || ''; Store.set('token', this.token); API.token = this.token; },
    simpanBoot: function (b) {
      this.me = b.me;
      this.units = b.units || [];
      this.tahunAjaran = b.tahunAjaran || null;
      this.settings = b.settings || null;
      this.uid = (b.me && b.me.email) || '';
      Store.set('uid', this.uid);
      try { sessionStorage.setItem('alm_boot_' + this.uid, JSON.stringify(b)); } catch (e) {}
    },
    bootTersimpan: function () {
      if (!this.token || !this.uid) return null;
      try { var raw = sessionStorage.getItem('alm_boot_' + this.uid); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
    },
    hapus: function () {
      var u = this.uid;
      this.token = ''; this.me = null; this.uid = ''; this.anakAktif = '';
      Store.del('token'); Store.del('uid'); Store.del('anakAktif');
      API.token = '';
      Data.hapusSemua(u);
      try { if (u) sessionStorage.removeItem('alm_boot_' + u); } catch (e) {}
    },
    berakhir: function (msg) {
      this.hapus();
      toast(msg || 'Sesi berakhir. Silakan masuk kembali.', 'err');
      location.hash = '#/masuk';
    },
    ada: function () { return !!this.token; }
  };

  /* ---------- Klien API REST */
  var Perf = { log: [], catat: function (a, total, server, cached) { this.log.push({ a: a, total: total, server: server || 0, cached: !!cached }); if (this.log.length > 40) this.log.shift(); } };
  var API = {
    token: Sesi.token || '',
    putus: false,
    lastMs: 0,
    panggil: function (action, payload, o) {
      o = o || {};
      if (!configReady()) {
        return Promise.reject(new ApiError('CONFIG', 'URL server backend (/exec) belum diatur di js/config.js.'));
      }
      var self = this, pl = Object.assign({}, payload || {});
      if (Sesi.me && !o.noCtx) {
        if (!pl.ctxRole) pl.ctxRole = Sesi.me.role;
        if (pl.ctxUnitId === undefined) pl.ctxUnitId = Sesi.me.unitId || '';
      }
      if (!BACA[action] && action !== 'batch' && !pl.reqId) pl.reqId = o.reqId || uid();
      if (o.sesudah) pl._sesudah = o.sesudah;
      var req = { action: action, token: this.token, payload: pl };
      var t0 = Date.now();
      if (!o.diam) Muat.mulai();

      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) Sesi.simpanToken(res.tokenBaru);
        if (res.ms != null) self.lastMs = res.ms;
        Perf.catat(action, Date.now() - t0, res.ms, res.cached);
        if (res.nq > 0) kurasNotif();
        if (!res.ok) {
          var er = res.error || {};
          var reason = er.reason || res.reason || '';
          if (er.code === 'AUTH_REQUIRED' && action.indexOf('auth.') !== 0) Sesi.berakhir(er.message);
          if (reason === 'AKSES_DIVISI' && window.App && App.segarkanBoot) App.segarkanBoot();
          throw new ApiError(er.code, er.message || res.message, er.fields, reason);
        }
        if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Tidak dapat terhubung ke server.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this, ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || (BACA[req.action] ? 30000 : 60000));
      var bolehUlang = BACA[req.action] || req.action === 'batch';
      return fetch(CFG.GAS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // simple request tanpa preflight CORS
        body: JSON.stringify(req),
        redirect: 'follow',
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        clearTimeout(batas);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      }).then(function (t) {
        try { return JSON.parse(t); }
        catch (e) { throw new Error('Respons server bukan JSON valid. Pastikan URL /exec dan akses "Siapa saja" aktif.'); }
      }).then(function (res) {
        self.putus = false;
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) {
          return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        }
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) {
          return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        }
        self.putus = true;
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Periksa koneksi lalu coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
      });
    },
    hangatkan: function (lingkup) {
      if (!configReady()) return;
      try {
        var k = 'alm_warm_' + lingkup, t = Number(sessionStorage.getItem(k) || 0);
        if (Date.now() - t < 240000) return;
        sessionStorage.setItem(k, String(Date.now()));
        fetch(CFG.GAS_API_URL + '?w=' + encodeURIComponent(lingkup), { mode: 'no-cors' }).catch(function () {});
      } catch (e) {}
    }
  };
  var kurasNotif = debounce(function () {
    if (Sesi.ada()) API.panggil('notif.kuras', {}, { diam: true }).catch(function () {});
  }, 600);

  /* ---------- Lapisan Data (SWR + Dedupe + Epoch + Tick Batch + Prefetch + SessionStorage) */
  var Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) {
      var roleKey = Sesi.me ? (Sesi.me.email + ':' + Sesi.me.role + ':' + (Sesi.me.unitId || '')) : 'pub';
      return roleKey + '|' + a + '|' + JSON.stringify(p || {});
    },
    ambil: function (a, p, o) {
      o = o || {};
      var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) {
        if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
        return Promise.resolve(e.d);
      }
      return this._jaringan(a, p, k, false);
    },
    _jaringan: function (a, p, k, latar) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var pr = this._antre(a, p, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
        return d;
      }, function (er) {
        delete self.inflight[k];
        if (latar) return null;
        throw er;
      });
      this.inflight[k] = pr;
      return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) {
          self.antre = [];
          setTimeout(function () { self._kirimAntre(); }, 0);
        }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) {
          var j = paket[0];
          API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal);
          continue;
        }
        (function (pk) {
          var allDiam = pk.every(function (x) { return x.diam; });
          API.panggil('batch', { calls: pk.map(function (x) { return { action: x.a, payload: x.p || {} }; }) }, { diam: allDiam })
            .then(function (hasil) {
              pk.forEach(function (x, i) {
                var r = (hasil || [])[i] || {};
                if (r.tokenBaru) Sesi.simpanToken(r.tokenBaru);
                if (r.ok) x.ok(r.data);
                else {
                  var er = r.error || {};
                  if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message);
                  x.gagal(new ApiError(er.code, er.message || r.message, er.fields, er.reason || r.reason));
                }
              });
            }, function (err) { pk.forEach(function (x) { x.gagal(err); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++;
      var self = this;
      Object.keys(this.c).forEach(function (k) { self.c[k].basi = true; self.c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) {
        var q = minta && minta[i];
        if (r && r.ok && q) {
          var k = self.kunci(q[0], q[1] || {});
          self.c[k] = { d: r.data, t: Date.now(), h: hashData(r.data) };
        }
      });
    },
    hapusSemua: function (uidOpt) {
      this.c = {}; this.inflight = {}; this.epoch++; this.dipakai = {};
      try { sessionStorage.removeItem('alm_swr_' + (uidOpt || Sesi.uid || 'pub')); } catch (e) {}
    },
    prefetch: function (daftar, segera) {
      if (!daftar || !daftar.length) return;
      var self = this;
      var fn = function () {
        daftar.forEach(function (x) {
          if (!x || !x[0]) return;
          var k = self.kunci(x[0], x[1] || {});
          if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true);
        });
      };
      if (segera) fn();
      else if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 2500 });
      else setTimeout(fn, 900);
    },
    simpanSesi: debounce(function () {
      try {
        var o = {};
        Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30)
          .forEach(function (k) { o[k] = Data.c[k]; });
        sessionStorage.setItem('alm_swr_' + (Sesi.uid || 'pub'), JSON.stringify(o));
      } catch (e) {}
    }, 1000),
    pulihkanSesi: function () {
      try {
        var o = JSON.parse(sessionStorage.getItem('alm_swr_' + (Sesi.uid || 'pub')) || '{}');
        Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; });
      } catch (e) {}
    }
  };
  function Q(a, p, o) { return Data.ambil(a, p, o); }
  function T(a, p, o) { return API.panggil(a, p, o); }

  /* ---------- Router Instan (seq guard, 90ms skeleton, segarkan diam) */
  var Pages = {};
  var Router = {
    seq: 0,
    aktif: '',
    aktifParams: {},
    daftar: function (id, def) { Pages[id] = def; },
    parse: function () {
      var raw = (location.hash || '#/').replace(/^#\/?/, '');
      var parts = raw.split('?'), path = (parts[0] || 'beranda').replace(/\/+$/, '') || 'beranda';
      var q = {};
      if (parts[1]) {
        parts[1].split('&').forEach(function (kv) {
          var p = kv.split('=');
          if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' '));
        });
      }
      return { id: path, q: q };
    },
    tampilkan: function (isSilent) {
      var r = this.parse();
      var def = Pages[r.id] || Pages.beranda;
      var mySeq = ++this.seq;
      var isPub = !!def.publik;

      // Penjaga login untuk halaman internal
      if (!isPub && !Sesi.ada()) {
        if (location.hash !== '#/masuk') location.hash = '#/masuk?next=' + encodeURIComponent(r.id);
        return;
      }

      this.aktif = r.id;
      this.aktifParams = r.q;
      Data.dipakai = {};
      if (window.App && App.renderShell) App.renderShell(isPub, r.id);

      var root = document.getElementById('page-root');
      if (!root) return;
      var scrollY = isSilent ? window.scrollY : 0;

      // Skeleton hanya muncul bila > 90ms (data cache langsung tampil tanpa kedip!)
      var skelTimer = null;
      if (!isSilent && !def.tanpaSkeleton) {
        skelTimer = setTimeout(function () {
          if (mySeq === Router.seq) root.innerHTML = UI.skeleton(def.kerangka || 'kartu');
        }, 90);
      }

      var container = document.createElement('div');
      var ctx = {
        el: container,
        q: r.q,
        id: r.id,
        basi: function () { return mySeq !== Router.seq; },
        silent: !!isSilent,
        nanti: function (fn) { setTimeout(function () { if (mySeq === Router.seq) fn(container); }, 0); }
      };

      var ret;
      try { ret = def.render(ctx); }
      catch (e) { ret = Promise.reject(e); }

      Promise.resolve(ret).then(function () {
        clearTimeout(skelTimer);
        if (mySeq !== Router.seq) return;
        root.innerHTML = '';
        root.appendChild(container);
        root.classList.remove('memuat-ulang');
        if (isSilent) window.scrollTo(0, scrollY);
        else if (!def.publik || r.id !== 'beranda') window.scrollTo(0, 0);
        if (def.afterRender) def.afterRender(root, ctx);
        // Pasang label responsif untuk tabel stack
        root.querySelectorAll('table.tbl-stack').forEach(UI.siapkanTabelStack);
      }, function (err) {
        clearTimeout(skelTimer);
        if (mySeq !== Router.seq) return;
        root.classList.remove('memuat-ulang');
        if (err && err.code === 'FORBIDDEN') {
          root.innerHTML = UI.stateDenied(err.message);
        } else {
          root.innerHTML = UI.stateError(err && err.message ? err.message : 'Gagal memuat halaman.', function () { Router.muatUlang(); });
          var btn = root.querySelector('[data-retry]');
          if (btn) btn.onclick = function () { Router.muatUlang(); };
        }
      });
    },
    segarkanDiam: debounce(function () { Router.tampilkan(true); }, 120),
    muatUlang: function () {
      var root = document.getElementById('page-root');
      if (root) root.classList.add('memuat-ulang');
      Router.tampilkan(false);
    }
  };

  /* ---------- UI Helpers (Zero emoji, Clearday style) */
  function toast(pesan, tipe) {
    var wrap = document.getElementById('toast-wrap');
    if (!wrap) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (tipe === 'ok' ? 'ok' : (tipe === 'err' ? 'err' : ''));
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = ic(tipe === 'ok' ? 'check-circle' : (tipe === 'err' ? 'alert-circle' : 'info'), 'icon-sm') + '<span>' + esc(pesan) + '</span>';
    wrap.appendChild(el);
    setTimeout(function () { el.remove(); }, 3600);
  }

  function modal(opts) {
    var prevFocus = document.activeElement;
    var bd = document.createElement('div');
    bd.className = 'backdrop';
    bd.innerHTML =
      '<div class="dialog ' + (opts.wide ? 'wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(opts.title || 'Dialog') + '">' +
        '<div class="dialog-head"><h3>' + esc(opts.title || '') + '</h3>' +
        '<button type="button" class="btn btn-sm" data-close aria-label="Tutup dialog">' + ic('x', 'icon-sm') + '<span>Tutup</span></button></div>' +
        '<div class="dialog-body">' + (opts.body || '') + '</div>' +
        (opts.buttons && opts.buttons.length ? '<div class="dialog-foot"></div>' : '') +
      '</div>';
    document.body.appendChild(bd);

    function tutup() {
      bd.remove();
      document.removeEventListener('keydown', onKey);
      if (prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (e) {}
    }
    function onKey(e) {
      if (e.key === 'Escape') tutup();
      if (e.key === 'Tab') {
        var focusables = bd.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!focusables.length) return;
        var first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey);
    bd.querySelector('[data-close]').onclick = tutup;
    bd.addEventListener('click', function (e) { if (e.target === bd) tutup(); });

    if (opts.buttons && opts.buttons.length) {
      var foot = bd.querySelector('.dialog-foot');
      opts.buttons.forEach(function (b) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn ' + (b.cls || '');
        btn.innerHTML = b.html || esc(b.label || 'OK');
        btn.onclick = function () {
          if (b.onClick) {
            var r = b.onClick(bd, tutup);
            if (r === false) return;
          }
          tutup();
        };
        foot.appendChild(btn);
      });
    }
    var firstIn = bd.querySelector('input, select, textarea, button.btn-primary, button[data-close]');
    if (firstIn) setTimeout(function () { firstIn.focus(); }, 20);
    return { el: bd, tutup: tutup };
  }

  function konfirmasi(pesanHtml, o) {
    o = o || {};
    return new Promise(function (resolve) {
      modal({
        title: o.title || 'Konfirmasi tindakan',
        body: '<p class="small">' + pesanHtml + '</p>',
        buttons: [
          { label: 'Batal', onClick: function () { resolve(false); } },
          { label: o.ya || 'Ya, lanjutkan', cls: o.bahaya ? 'btn-danger-solid' : 'btn-primary', onClick: function () { resolve(true); } }
        ]
      });
    });
  }

  var UI = {
    chip: function (text, kind) {
      var cls = kind === 'ok' ? 'chip-ok' : (kind === 'err' ? 'chip-err' : (kind === 'primary' ? 'chip-primary' : ''));
      return '<span class="chip ' + cls + '">' + esc(text) + '</span>';
    },
    skeleton: function (jenis) {
      if (jenis === 'tabel') {
        return '<div class="container dash-stack"><div class="skeleton" style="height:40px;width:240px"></div><div class="card dash-stack"><div class="skeleton" style="height:44px"></div><div class="skeleton" style="height:44px"></div><div class="skeleton" style="height:44px"></div></div></div>';
      }
      return '<div class="container dash-stack"><div class="skeleton" style="height:110px;border-radius:28px"></div><div class="grid-12"><div class="skeleton col-3" style="height:120px;border-radius:20px"></div><div class="skeleton col-3" style="height:120px;border-radius:20px"></div><div class="skeleton col-3" style="height:120px;border-radius:20px"></div><div class="skeleton col-3" style="height:120px;border-radius:20px"></div></div></div>';
    },
    stateEmpty: function (judul, ket, aksiHtml) {
      return '<div class="state-box">' + ic('info', 'icon-lg accent') + '<h4>' + esc(judul) + '</h4><p class="small muted" style="max-width:46ch">' + esc(ket) + '</p>' + (aksiHtml || '') + '</div>';
    },
    stateError: function (pesan) {
      return '<div class="container"><div class="state-box err">' + ic('alert-circle', 'icon-lg') + '<h4>Tidak dapat memuat data</h4><p class="small muted">' + esc(pesan) + '</p><button type="button" class="btn btn-primary" data-retry>Coba lagi</button></div></div>';
    },
    stateDenied: function (pesan) {
      return '<div class="container"><div class="state-box err">' + ic('lock', 'icon-lg') + '<h4>Akses dibatasi</h4><p class="small muted">' + esc(pesan || 'Peran atau unit aktif Anda tidak memiliki izin untuk halaman ini.') + '</p><a class="btn" href="#/">Kembali ke Beranda</a></div></div>';
    },
    siapkanTabelStack: function (tbl) {
      var ths = [].map.call(tbl.querySelectorAll('thead th'), function (th) { return th.textContent.trim(); });
      tbl.querySelectorAll('tbody tr').forEach(function (tr) {
        [].forEach.call(tr.querySelectorAll('td'), function (td, i) {
          if (!td.hasAttribute('data-label') && ths[i]) td.setAttribute('data-label', ths[i]);
        });
      });
    },
    lineChartSvg: function (items) {
      if (!items || !items.length) return '<p class="small muted">Belum ada data tren.</p>';
      var w = 520, h = 170, pad = 28;
      var max = Math.max.apply(null, items.map(function (x) { return Number(x.total || 0); }).concat([1]));
      var pts = items.map(function (x, i) {
        var px = items.length === 1 ? w / 2 : pad + (i / (items.length - 1)) * (w - pad * 2);
        var py = h - pad - ((Number(x.total || 0) / max) * (h - pad * 2));
        return { x: Math.round(px), y: Math.round(py), label: x.label, val: x.total };
      });
      var poly = pts.map(function (p) { return p.x + ',' + p.y; }).join(' ');
      var dots = pts.map(function (p) {
        return '<circle cx="' + p.x + '" cy="' + p.y + '" r="4.5" fill="#1257E3" stroke="#FFFFFF" stroke-width="2"/>' +
          '<text x="' + p.x + '" y="' + (h - 8) + '" text-anchor="middle" font-size="11" fill="#5A6475">' + esc(p.label) + '</text>' +
          '<text x="' + p.x + '" y="' + (p.y - 10) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#0B1220">' + esc(p.val) + '</text>';
      }).join('');
      return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto" role="img" aria-label="Grafik garis tren">' +
        '<line x1="' + pad + '" y1="' + (h - pad) + '" x2="' + (w - pad) + '" y2="' + (h - pad) + '" stroke="rgba(11,18,32,0.1)"/>' +
        (pts.length > 1 ? '<polyline fill="none" stroke="#1257E3" stroke-width="2" points="' + poly + '"/>' : '') +
        dots + '</svg>';
    },
    barList: function (items, maxOpt) {
      if (!items || !items.length) return '<p class="small muted">Belum ada data.</p>';
      var max = maxOpt || Math.max.apply(null, items.map(function (i) { return Number(i.val || 0); }).concat([1]));
      return '<div class="bar-list">' + items.map(function (it) {
        var pct = Math.min(100, Math.round((Number(it.val || 0) / max) * 100));
        var cls = it.kind === 'ok' ? 'ok' : (it.kind === 'err' ? 'err' : '');
        return '<div class="bar-item"><div class="bar-meta"><span>' + esc(it.label) + '</span><span class="num muted">' + esc(it.teks || it.val) + '</span></div>' +
          '<div class="bar-track"><div class="bar-fill ' + cls + '" style="width:' + pct + '%"></div></div></div>';
      }).join('') + '</div>';
    },
    kalenderHtml: function (tenggatArr) {
      var now = new Date(), y = now.getFullYear(), m = now.getMonth(), today = now.getDate();
      var namaBulan = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
      var firstDay = (new Date(y, m, 1).getDay() + 6) % 7; // Senin = 0
      var daysIn = new Date(y, m + 1, 0).getDate();
      var mark = {};
      (tenggatArr || []).forEach(function (t) {
        var d = String(t || '').slice(0, 10);
        if (d.slice(0, 7) === (y + '-' + String(m + 1).padStart(2, '0'))) mark[Number(d.slice(8, 10))] = 1;
      });
      var cells = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(function (h) { return '<div class="cal-hd">' + h + '</div>'; }).join('');
      for (var i = 0; i < firstDay; i++) cells += '<div class="cal-cell dim"></div>';
      for (var d = 1; d <= daysIn; d++) {
        cells += '<div class="cal-cell ' + (d === today ? 'today' : '') + '">' + d + (mark[d] ? '<i class="cal-dot" aria-label="Tenggat"></i>' : '') + '</div>';
      }
      return '<div class="card-head"><span class="card-title">Kalender bulan ini</span><span class="small muted">' + esc(namaBulan) + '</span></div><div class="cal-grid">' + cells + '</div>';
    },
    exportCSV: function (rows, namaFile) {
      if (!rows || !rows.length) { toast('Tidak ada data untuk diunduh.', 'err'); return; }
      var keys = Object.keys(rows[0]);
      var lines = [keys.join(',')].concat(rows.map(function (r) {
        return keys.map(function (k) {
          var v = String(r[k] === null || r[k] === undefined ? '' : r[k]).replace(/"/g, '""');
          return '"' + v + '"';
        }).join(',');
      }));
      var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = namaFile || 'ekspor-al-muhtarom.csv';
      document.body.appendChild(a); a.click(); a.remove();
      toast('Berkas CSV diunduh.', 'ok');
    },
    lazyLib: function (url, checkFn) {
      if (checkFn()) return Promise.resolve(true);
      return new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = url;
        s.onload = function () { resolve(true); };
        s.onerror = function () { reject(new Error('Gagal memuat pustaka eksternal. Periksa koneksi internet.')); };
        document.head.appendChild(s);
      });
    },
    compressImage: function (file, maxPx, quality) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onload = function (ev) {
          var img = new Image();
          img.onload = function () {
            var w = img.width, h = img.height, m = maxPx || 1200;
            if (Math.max(w, h) > m) {
              var scale = m / Math.max(w, h);
              w = Math.round(w * scale); h = Math.round(h * scale);
            }
            var cv = document.createElement('canvas');
            cv.width = w; cv.height = h;
            cv.getContext('2d').drawImage(img, 0, 0, w, h);
            var mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
            resolve({ dataUrl: cv.toDataURL(mime, quality || 0.85), mime: mime, w: w, h: h });
          };
          img.onerror = function () { reject(new Error('Berkas gambar tidak valid.')); };
          img.src = ev.target.result;
        };
        reader.onerror = function () { reject(new Error('Gagal membaca berkas.')); };
        reader.readAsDataURL(file);
      });
    }
  };

  window.esc = esc;
  window.uid = uid;
  window.debounce = debounce;
  window.angka = angka;
  window.tglID = tglID;
  window.Store = Store;
  window.Sesi = Sesi;
  window.API = API;
  window.Data = Data;
  window.Perf = Perf;
  window.Q = Q;
  window.T = T;
  window.Router = Router;
  window.Pages = Pages;
  window.toast = toast;
  window.modal = modal;
  window.konfirmasi = konfirmasi;
  window.UI = UI;
  window.configReady = configReady;
})();
