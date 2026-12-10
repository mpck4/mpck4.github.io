/*
 * world.js — ASCII spinning globe for the avatar slot.
 * Drop-in replacement for eye.js: same selector, same cursor box, same defer tag.
 * Swap by commenting one <script> line and uncommenting the other in default.html.
 * inspired by https://aem1k.com/world/black/ by @aemkei
 */
(function () {

  var CFG = {
    selector: '#eye-slot',
    size: 216,
    background: '#000',
    color: [255, 240, 0],   // yellow, matches aem1k palette
    cursorBox: true,
    fps: 30,
  };

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touchOnly = window.matchMedia && matchMedia('(hover: none)').matches;

  var canvas, ctx, W, H, dpr;
  var box, bx = -100, by = -100, bs = 1, bts = 1, bTx = -100, bTy = -100, boxShown = false;
  var mono = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

  // latitude/longitude points for a rough continent outline (WGS-ish)
  // stored as [lat_deg, lon_deg] pairs, NaN = pen-up
  var LAND = (function () {
    // coarse world outline — enough to look like a globe
    var raw = [
      // North America west coast
      [70,-140],[65,-168],[60,-165],[58,-152],[56,-134],[50,-125],[45,-124],[40,-124],[35,-121],[30,-116],[25,-110],[20,-106],[15,-92],[10,-85],[8,-78],
      NaN,
      // North America east coast
      [8,-78],[10,-75],[15,-67],[20,-67],[25,-77],[30,-81],[35,-76],[40,-74],[45,-67],[50,-55],[55,-57],[60,-65],[65,-65],[70,-60],
      NaN,
      // South America west
      [10,-75],[5,-77],[0,-80],[-5,-81],[-10,-76],[-20,-70],[-30,-72],[-40,-74],[-50,-75],[-55,-68],[-55,-64],
      NaN,
      // South America east
      [-55,-64],[-50,-49],[-40,-49],[-30,-50],[-20,-40],[-10,-38],[0,-50],[5,-52],[10,-62],[8,-62],
      NaN,
      // Europe west
      [70,20],[65,15],[60,5],[55,8],[50,0],[45,-2],[40,-9],[37,-9],[36,0],[37,15],
      NaN,
      // Europe / Scandinavia
      [70,20],[68,18],[65,14],[62,5],[58,5],[57,8],[55,10],[54,10],[55,14],[55,18],[57,22],[60,25],[65,26],[68,28],[70,28],[72,25],[70,20],
      NaN,
      // Africa west
      [37,0],[35,0],[30,-5],[25,-15],[20,-17],[15,-17],[10,-15],[5,-5],[0,9],[-5,10],[-10,14],[-20,12],[-30,17],[-35,20],[-35,27],
      NaN,
      // Africa east
      [-35,27],[-30,30],[-20,35],[-10,40],[0,42],[5,42],[10,45],[12,44],[15,42],[20,38],[25,33],[30,33],[35,37],[37,37],[37,0],
      NaN,
      // Asia west / Middle East
      [37,37],[40,36],[45,38],[42,50],[38,56],[25,57],[22,60],[12,45],[10,45],
      NaN,
      // Russia / N Asia rough
      [70,28],[68,32],[65,38],[62,50],[60,60],[58,68],[55,73],[55,83],[55,93],[55,103],[52,108],[50,117],[48,135],[45,135],
      NaN,
      // East Asia
      [45,135],[42,131],[38,122],[35,120],[30,122],[25,120],[22,114],[20,110],[15,108],[10,104],[5,100],[5,103],[1,104],
      NaN,
      // Southeast Asia rough
      [1,104],[5,100],[10,99],[15,100],[20,105],[22,114],
      NaN,
      // India
      [25,68],[22,70],[20,73],[15,74],[10,77],[8,78],[10,80],[12,80],[15,80],[20,87],[22,89],[25,88],[28,85],[30,78],[28,72],[25,68],
      NaN,
      // Japan
      [45,142],[43,144],[40,141],[35,137],[33,131],[34,131],[36,136],[38,141],[40,141],
      NaN,
      // Australia
      [-15,129],[-20,122],[-25,114],[-30,115],[-35,117],[-38,146],[-38,147],[-35,150],[-28,154],[-22,150],[-18,146],[-15,136],[-12,136],[-12,130],[-15,129],
      NaN,
      // Greenland rough
      [83,-35],[80,-18],[76,-20],[72,-25],[70,-24],[68,-52],[66,-54],[68,-58],[72,-56],[76,-63],[80,-52],[83,-35],
    ];
    var pts = [];
    for (var i = 0; i < raw.length; i++) {
      if (raw[i] === NaN || raw[i] !== raw[i] || !Array.isArray(raw[i])) { // NaN sentinel
        pts.push(null);
      } else {
        pts.push([raw[i][0] * Math.PI / 180, raw[i][1] * Math.PI / 180]);
      }
    }
    return pts;
  }());

  function col(a) {
    return 'rgba(' + CFG.color[0] + ',' + CFG.color[1] + ',' + CFG.color[2] + ',' + a + ')';
  }

  /* ── mount canvas into the avatar slot ── */
  function mount() {
    canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Spinning ASCII globe');
    canvas.style.display = 'block';
    if (CFG.background) canvas.style.background = CFG.background;

    var slot = document.querySelector(CFG.selector);
    if (slot) {
      var existing = slot.querySelector('img');
      if (existing) existing.remove();
      canvas.style.width = CFG.size + 'px';
      canvas.style.height = CFG.size + 'px';
      canvas.style.maxWidth = 'none';
      canvas.style.flex = 'none';
      slot.appendChild(canvas);
    } else {
      canvas.style.cssText =
        'position:fixed;z-index:50;left:35px;top:29px;width:' + CFG.size + 'px;height:' + CFG.size + 'px;';
      document.body.appendChild(canvas);
    }

    ctx = canvas.getContext('2d');
    fit();
    window.addEventListener('resize', fit);
  }

  function fit() {
    dpr = window.devicePixelRatio || 1;
    var r = canvas.getBoundingClientRect();
    W = Math.max(40, r.width);
    H = Math.max(40, r.height);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* ── cursor box (identical to eye.js) ── */
  function mountBox() {
    if (!CFG.cursorBox || touchOnly) return;
    box = document.createElement('div');
    box.setAttribute('aria-hidden', 'true');
    box.style.cssText =
      'position:fixed;left:0;top:0;width:18px;height:18px;box-sizing:border-box;' +
      'border:1px solid rgba(230,230,230,.7);pointer-events:none;z-index:2147483000;' +
      'opacity:0;transition:opacity .2s;will-change:transform';
    document.body.appendChild(box);
    document.addEventListener('mouseleave', function () { box.style.opacity = '0'; boxShown = false; });
    document.addEventListener('mouseenter', function () { if (bTx > -50) { box.style.opacity = '1'; boxShown = true; } });
    document.addEventListener('mousedown', function () { bts = 0.7; });
    document.addEventListener('mouseup',   function () { bts = 1; });
    document.addEventListener('pointermove', function (e) {
      bTx = e.clientX; bTy = e.clientY;
      if (!boxShown) { bx = bTx; by = bTy; box.style.opacity = '1'; boxShown = true; }
      var t = e.target;
      bts = t && t.closest && t.closest('a,button,[role="button"],input,select,textarea,summary,label') ? 1.7 : 1;
    }, { passive: true });
  }

  function tickBox() {
    if (!box || !boxShown) return;
    var bl = reduce ? 1 : 0.35;
    bx += (bTx - bx) * bl;
    by += (bTy - by) * bl;
    bs += (bts - bs) * 0.2;
    box.style.transform = 'translate3d(' + (bx - 9) + 'px,' + (by - 9) + 'px,0) scale(' + bs.toFixed(3) + ')';
  }

  /* ── globe drawing ── */
  var cw = 6, chh = 9;  // char cell size

  function projectPoint(lat, lon, rot) {
    // rotate around Y axis (spin)
    var x3 = Math.cos(lat) * Math.cos(lon + rot);
    var y3 = Math.sin(lat);
    var z3 = Math.cos(lat) * Math.sin(lon + rot);
    // orthographic projection
    var cols = Math.floor(W / cw);
    var rows = Math.floor(H / chh);
    var rx = cols * 0.42, ry = rows * 0.42;
    var cx = cols / 2, cy = rows / 2;
    // only show front hemisphere
    if (z3 < 0) return null;
    return [cx + x3 * rx, cy - y3 * ry, z3];
  }

  function draw(t) {
    var rot = (reduce ? 0 : t * 0.0004);
    var cols = Math.floor(W / cw);
    var rows = Math.floor(H / chh);
    var rx = cols * 0.42, ry = rows * 0.42;
    var cx = cols / 2, cy = rows / 2;

    ctx.clearRect(0, 0, W, H);
    ctx.textBaseline = 'top';
    ctx.font = '8px ' + mono;

    // draw globe outline (circle of dots)
    var circleSteps = 180;
    for (var a = 0; a < circleSteps; a++) {
      var angle = (a / circleSteps) * Math.PI * 2;
      var gx = cx + Math.cos(angle) * rx;
      var gy = cy + Math.sin(angle) * ry;
      ctx.fillStyle = col(0.35);
      ctx.fillText('.', gx * cw, gy * chh);
    }

    // draw latitude grid lines (every 30deg)
    for (var latDeg = -60; latDeg <= 60; latDeg += 30) {
      var lat = latDeg * Math.PI / 180;
      for (var lonDeg = -180; lonDeg < 180; lonDeg += 4) {
        var lon = lonDeg * Math.PI / 180;
        var p = projectPoint(lat, lon, rot);
        if (!p) continue;
        var gx2 = Math.round(p[0]);
        var gy2 = Math.round(p[1]);
        if (gx2 < 0 || gx2 >= cols || gy2 < 0 || gy2 >= rows) continue;
        ctx.fillStyle = col(0.15);
        ctx.fillText('+', gx2 * cw, gy2 * chh);
      }
    }

    // draw longitude grid lines (every 30deg)
    for (var lonDeg2 = -180; lonDeg2 < 180; lonDeg2 += 30) {
      var lon2 = lonDeg2 * Math.PI / 180;
      for (var latDeg2 = -90; latDeg2 <= 90; latDeg2 += 3) {
        var lat2 = latDeg2 * Math.PI / 180;
        var p2 = projectPoint(lat2, lon2, rot);
        if (!p2) continue;
        var gx3 = Math.round(p2[0]);
        var gy3 = Math.round(p2[1]);
        if (gx3 < 0 || gx3 >= cols || gy3 < 0 || gy3 >= rows) continue;
        ctx.fillStyle = col(0.15);
        ctx.fillText('+', gx3 * cw, gy3 * chh);
      }
    }

    // draw continents
    var penDown = false, prevGx = 0, prevGy = 0;
    for (var i = 0; i < LAND.length; i++) {
      var pt = LAND[i];
      if (!pt) { penDown = false; continue; }
      var p3 = projectPoint(pt[0], pt[1], rot);
      if (!p3) { penDown = false; continue; }
      var gx4 = Math.round(p3[0]);
      var gy4 = Math.round(p3[1]);
      if (gx4 < 0 || gx4 >= cols || gy4 < 0 || gy4 >= rows) { penDown = false; continue; }

      var bright = 0.5 + p3[2] * 0.5;  // brighter on the near side
      ctx.fillStyle = col(bright);

      if (penDown) {
        // fill in gaps between points with interpolated chars
        var dx = gx4 - prevGx, dy = gy4 - prevGy;
        var steps = Math.max(Math.abs(dx), Math.abs(dy));
        for (var s = 0; s <= steps; s++) {
          var ix = Math.round(prevGx + dx * s / Math.max(steps, 1));
          var iy = Math.round(prevGy + dy * s / Math.max(steps, 1));
          if (ix >= 0 && ix < cols && iy >= 0 && iy < rows) {
            ctx.fillText('#', ix * cw, iy * chh);
          }
        }
      } else {
        ctx.fillText('#', gx4 * cw, gy4 * chh);
      }

      penDown = true;
      prevGx = gx4;
      prevGy = gy4;
    }

    tickBox();
    requestAnimationFrame(draw);
  }

  function init() {
    mount();
    mountBox();
    requestAnimationFrame(draw);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
