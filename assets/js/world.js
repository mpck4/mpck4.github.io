/*
 * world.js — ASCII spinning globe for the avatar slot.
 * Drop-in replacement for eye.js: same selector, same cursor box, same defer tag.
 * Swap by commenting one <script> line and uncommenting the other in default.html.
 * inspired by https://aem1k.com/world/black/ by @aemkei
 *
 * How it works: every character cell inside the disc is inverse-projected
 * (orthographic) back to lat/lon, looked up in a 2-degree land bitmask,
 * and shaded by a fixed light. Each cell is drawn exactly once per frame.
 * Click the globe to pause/resume the spin.
 */
(function () {
  'use strict';

  var CFG = {
    selector: '#eye-slot',
    size: 216,              // only used for the fixed-position fallback
    background: null,       // null = transparent, so the slot's theme bg shows through
    color: [255, 240, 0],   // yellow, matches aem1k palette
    cols: 40,               // character columns across the canvas
    radius: 0.46,           // globe radius as a fraction of the canvas
    tilt: 18,               // degrees the north pole leans toward the viewer
    speed: 12,              // degrees of spin per second
    start: -75,             // longitude facing the viewer on load (Americas)
    cursorBox: true,
    fps: 30,
  };

  // land bitmask: 180 x 90 cells (2deg each), row 0 = 90N, col 0 = 180W, LSB-first
  // generated from Natural Earth 110m land (world-atlas)
  var MASK_B64 = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAfAP8HAAAAAAAAAAAAAAAAAAAAAADo//z//wcAAAAAAAACAAAAAAAAAAAAhvvw//8PAPABAAAAwAMAAAAAAAAAwADkw////wEABAAAAABgAAAAAAAAAADAUT8A/v8PAAAAAAwA/j8AuAEAAAAAcBHtDcD/fwAAAAAwAPz/fwMAABCAAQD5w/wD8P8FAAAcAIL7//9//xOAAP/ff0668QD/HwAA+A8At///////v3/w/////x8++B8AAOD/1//7////////jP////+/+AE/gAcAn9f//////////w/w/////wEs4AEAAHz+////////////gL////8HeAAcAADg5///////////9ADgAf7/f4AnAAAAAH78////////H0QAAAiA//8f8AcAAIBB4////////38ADwAQAOD//5//AQAAHAT/////////A3AAAAAA/v//+T8AAGDz//////////8DAQAAAMD/////AwAAsP//////////LwAAAAAA6P///2IAAAD+//////////8CAAAAAAD///8/CAAA4P//////////JwAAAAAA8P///wYAAAD+/unz/////z8AAAAAAAD///8HAAAA/pgPPP//////MQAAAAAA8P//PwAAAMBD9v7n/////wcBAAAAAAD///8AAAAAPkD7f/7///8hEAAAAAAA4P//DwAAAIDhAv/n////f8YAAAAAAAD8//8AAAAA+AdE//////8jDwAAAAAAgP//AwAAAMD/APD/////PxgAAAAAAADw/x8AAAAA/n/v//////8HAAAAAAAAAPwDAgAAAOD////7////fwAAAAAAAACgHyAAAACA//9/f/7///8DAAAAAAAAAPQBAAAAAPj//+cv+P//PwAAAAAAAAAAHjAAAADA/////g/+//8EAAAAAAAAAOBhCAAAAP7//99/4D//AAAAAAAAAAAAPAMEAADA////+Qf84BcAAAAAAAAAAAA/AAAAAPz//58fgAf+QAAAAAAAAAAAAA8AAADg////ewA4gA8EAAAAAAAAAADAAAAAAPz//38BgAP4QQAAAAAAAAAAAAgPAADA////zwAwgAwQAAAAAAAAAAAA9Q8AAPj///8HAAVIAAAAAAAAAAAAAID/AQAA////fwBAAAAQAAAAAAAAAAAA+P8AAGDh//8DAAA0GAAAAAAAAAAAAID/HwAAAPj/HwAAgMIBAAAAAAAAAAAA/P8BAACA//8AAAAYXgAAAAAAAAAAAMD/fwAAAPz/BwAAAOOBAQAAAAAAAAAA/P8/AACA/z8AAABgbtQBAAAAAAAAAOD//w8AAPD/AwAAAAQIeAAAAAAAAAAA/P//AQAA/z8AAACAA4APAQAAAAAAAID//w8AAPD/AwAAAAARsEAAAAAAAAAA+P9/AAAA/j8AAAAAAAAAAAAAAAAAAAD//wcAAPD/QwAAAACAIwAAAAAAAAAA8P9/AAAA/z8EAAAAAD8GIAAAAAAAAAD8/wMAAPD/cQAAAAD4ZwAAAAAAAAAAgP8/AAAA/w8HAAAAgP8HAAAAAAAAAAD4/wMAAOD/MAAAAAD//wEBAAAAAAAAgP8PAAAA/g8DAAAA+P8fAAAAAAAAAAD4PwAAAOB/EAAAAID//wMAAAAAAAAAgP8DAAAA/AMAAAAA+P9/AAAAAAAAAAD8HwAAAMA/AAAAAID//wcAAAAAAAAAwP8BAAAA+AEAAAAA8P9/AAAAAAAAAAD8DwAAAIAPAAAAAAAP/gMAAAAAAAAAwB8AAAAAAAAAAAAAEIAfAAEAAAAAAAD+AwAAAAAAAAAAAAAA8AEgAAAAAAAA4AcAAAAAAAAAAAAAAAAAAAYAAAAAAABeAAAAAAAAAAAAAAAAwAAwAAAAAAAAwAMAAAAAAAAAAAAAAAAIgAEAAAAAAAAeAAAAAAAAAAAAAAAAAAAMAAAAAAAA4AEAAAAAAAAAAAAAAAAAAAAAAAAAAAAPAAAAAAAAAAABAAAAAAAAAAAAAAAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAB4AEDwn/8HAAAAAAAAAAAwAAAAAACA/P/h/////w8AAAAAAAAAwAcAAAD4////z///////PwAAAAAAHALwAACA//////////////8HAADw/y///wMAAP7/////////////HwAA+P///38AAID///////////////8AAPL/////BwAO////////////////DwAA8P////8HEPD//////////////z8AAOD/////////////////////////H/AfwP//////////////////////////////////////////////////////////////////////////////////////';
  var MASK_W = 180, MASK_H = 90;
  var MASK = (function () {
    var s = atob(MASK_B64), out = new Uint8Array(MASK_W * MASK_H);
    for (var i = 0; i < out.length; i++) out[i] = (s.charCodeAt(i >> 3) >> (i & 7)) & 1;
    return out;
  }());

  var LAND_RAMP = '-=+*#%@';   // dim -> bright
  var SEA_RAMP = '..::';

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touchOnly = window.matchMedia && matchMedia('(hover: none)').matches;

  var canvas, ctx, W = 0, H = 0, dpr = 1;
  var cells = [];              // precomputed per-cell geometry
  var cw, chh, fontPx;
  var rot = -CFG.start * Math.PI / 180;   // lon at screen centre = -rot
  var paused = false, visible = true, lastDraw = 0, lastT = 0;
  var box, bx = -100, by = -100, bs = 1, bts = 1, bTx = -100, bTy = -100, boxShown = false;
  var mono = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

  function col(a) {
    return 'rgba(' + CFG.color[0] + ',' + CFG.color[1] + ',' + CFG.color[2] + ',' + a.toFixed(3) + ')';
  }

  /* ── mount canvas into the avatar slot ── */
  function mount() {
    canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Spinning ASCII globe. Click to pause.');
    canvas.style.display = 'block';
    if (CFG.background) canvas.style.background = CFG.background;

    var slot = document.querySelector(CFG.selector);
    if (slot) {
      var existing = slot.querySelector('img');
      if (existing) existing.remove();
      // let the slot's CSS decide the size (.avatar--eye canvas {width:100%;height:100%})
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      slot.appendChild(canvas);
    } else {
      canvas.style.cssText =
        'position:fixed;z-index:50;left:35px;top:29px;width:' + CFG.size + 'px;height:' + CFG.size + 'px;';
      document.body.appendChild(canvas);
    }

    ctx = canvas.getContext('2d');
    fit();

    if (window.ResizeObserver) new ResizeObserver(fit).observe(canvas);
    else window.addEventListener('resize', fit);

    if (window.IntersectionObserver) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(canvas);
    }

    canvas.addEventListener('click', function () { paused = !paused; });
  }

  function fit() {
    var r = canvas.getBoundingClientRect();
    var nw = Math.max(40, r.width), nh = Math.max(40, r.height);
    var ndpr = window.devicePixelRatio || 1;
    if (nw === W && nh === H && ndpr === dpr && cells.length) return;
    W = nw; H = nh; dpr = ndpr;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildCells();
    lastDraw = 0;            // force a redraw at the new size
  }

  /* precompute everything that doesn't change while spinning */
  function buildCells() {
    cw = W / CFG.cols;
    fontPx = cw / 0.6;       // monospace glyphs are ~0.6em wide
    chh = fontPx;
    var rows = Math.floor(H / chh);
    var offY = (H - rows * chh) / 2;
    var R = Math.min(W, H) * CFG.radius;
    var cx = W / 2, cy = H / 2;
    var tilt = CFG.tilt * Math.PI / 180, ct = Math.cos(tilt), st = Math.sin(tilt);
    // light from upper-left, slightly in front
    var lx = -0.5, ly = 0.55, lz = 0.67, ll = Math.sqrt(lx * lx + ly * ly + lz * lz);
    lx /= ll; ly /= ll; lz /= ll;

    cells = [];
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < CFG.cols; c++) {
        var px = (c + 0.5) * cw, py = offY + (r + 0.5) * chh;
        var u = (px - cx) / R, v = -(py - cy) / R;
        var d = u * u + v * v;
        if (d > 1) continue;
        var z = Math.sqrt(1 - d);
        // undo the axial tilt (rotation about the screen x-axis)
        var wy = v * ct + z * st;
        var wz = -v * st + z * ct;
        var lat = Math.asin(Math.max(-1, Math.min(1, wy)));
        var row = Math.min(MASK_H - 1, Math.max(0, Math.floor((90 - lat * 180 / Math.PI) / 2)));
        var shade = 0.3 + 0.7 * Math.max(0, u * lx + v * ly + z * lz);   // ambient + diffuse
        cells.push({
          x: px, y: py,
          lon0: Math.atan2(u, wz),  // longitude before spin is applied
          row: row,
          shade: shade,
          rim: d > 0.86,
        });
      }
    }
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
      bts = t && t.closest && t.closest('a,button,[role="button"],input,select,textarea,summary,label,canvas') ? 1.7 : 1;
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
  var TAU = Math.PI * 2;

  function drawGlobe() {
    ctx.clearRect(0, 0, W, H);
    ctx.font = fontPx.toFixed(2) + 'px ' + mono;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (var i = 0; i < cells.length; i++) {
      var k = cells[i];
      var lon = k.lon0 - rot;
      lon -= TAU * Math.floor((lon + Math.PI) / TAU);       // wrap to [-PI, PI)
      var mc = Math.floor((lon * 180 / Math.PI + 180) / 2);
      if (mc >= MASK_W) mc = MASK_W - 1;
      var land = MASK[k.row * MASK_W + mc];

      var ch, a;
      if (land) {
        var li = Math.min(LAND_RAMP.length - 1, Math.floor(k.shade * LAND_RAMP.length));
        ch = LAND_RAMP.charAt(li);
        a = 0.4 + 0.6 * k.shade;
      } else {
        ch = SEA_RAMP.charAt(Math.min(SEA_RAMP.length - 1, Math.floor(k.shade * SEA_RAMP.length)));
        a = k.rim ? 0.3 : 0.06 + 0.2 * k.shade;
      }
      ctx.fillStyle = col(a);
      ctx.fillText(ch, k.x, k.y);
    }
  }

  function loop(t) {
    var dt = lastT ? Math.min(100, t - lastT) : 0;
    lastT = t;
    var spinning = !reduce && !paused && visible && !document.hidden;
    if (spinning) rot += (CFG.speed * Math.PI / 180) * dt / 1000;

    if (visible && (lastDraw === 0 || (spinning && t - lastDraw >= 1000 / CFG.fps))) {
      drawGlobe();
      lastDraw = t || 1;
    }

    tickBox();
    requestAnimationFrame(loop);
  }

  function init() {
    mount();
    mountBox();
    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
