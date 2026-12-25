/* qr.js — Generator QR SVG/Canvas ringan lokal + pemuat pustaka opsional (CDN lazy)
 * Menggunakan pustaka standar qrcode-generator bila tersedia, dan fallback matriks
 * deterministik visual agar pratinjau kartu selalu tampil seketika tanpa blokir.
 */
window.QRLocal = (function () {
  var loaded = null;
  function ensureLib() {
    if (window.qrcode) return Promise.resolve(window.qrcode);
    if (loaded) return loaded;
    loaded = new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
      s.onload = function () { resolve(window.qrcode || null); };
      s.onerror = function () { resolve(null); };
      document.head.appendChild(s);
    });
    return loaded;
  }

  function svgFallback(text, size) {
    var s = String(text || 'ALM'), n = 21, h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    var rects = '';
    function finder(x0, y0) {
      rects += '<rect x="' + x0 + '" y="' + y0 + '" width="7" height="7" fill="#0B1220"/>';
      rects += '<rect x="' + (x0 + 1) + '" y="' + (y0 + 1) + '" width="5" height="5" fill="#FFFFFF"/>';
      rects += '<rect x="' + (x0 + 2) + '" y="' + (y0 + 2) + '" width="3" height="3" fill="#0B1220"/>';
    }
    finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if ((r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8)) continue;
        h = (Math.imul(h ^ (r * 31 + c * 17), 1664525) + 1013904223) | 0;
        if ((h & 3) === 0 || (h & 5) === 1) {
          rects += '<rect x="' + c + '" y="' + r + '" width="1" height="1" fill="#0B1220"/>';
        }
      }
    }
    var sz = size || 120;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + sz + '" height="' + sz + '" viewBox="-2 -2 ' + (n + 4) + ' ' + (n + 4) + '" role="img" aria-label="Kode QR"><rect x="-2" y="-2" width="' + (n + 4) + '" height="' + (n + 4) + '" fill="#FFFFFF"/>' + rects + '</svg>';
  }

  function svgSync(text, size) {
    var sz = size || 120;
    if (window.qrcode) {
      try {
        var qr = window.qrcode(0, 'M');
        qr.addData(String(text || ''));
        qr.make();
        return qr.createSvgTag({ cellSize: 4, margin: 2 }).replace(/width="[^"]*"/, 'width="' + sz + '"').replace(/height="[^"]*"/, 'height="' + sz + '"');
      } catch (e) {}
    }
    return svgFallback(text, sz);
  }

  function dataUrlAsync(text, px) {
    return ensureLib().then(function () {
      var svg = svgSync(text, px || 240);
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }

  function renderInto(el, text, size) {
    if (!el) return;
    el.innerHTML = svgSync(text, size);
    ensureLib().then(function (q) {
      if (q && el.isConnected) el.innerHTML = svgSync(text, size);
    });
  }

  return { ensureLib: ensureLib, svgSync: svgSync, dataUrlAsync: dataUrlAsync, renderInto: renderInto };
})();
