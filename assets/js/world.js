/*
 * world.js — aem1k's rotating ASCII world map, adapted for the avatar slot.
 * Replaces img[alt="Charlie Kruger"], same slot as eye.js.
 * No dependencies. Add one <script defer> tag to your layout.
 *
 * Original: https://aem1k.com/world/black/ by @aemkei
 */
(function () {
  'use strict';

  var CFG = {
    selector: 'img[alt="Charlie Kruger"]',
    fallbackLeft: 35,
    fallbackTop: 29,
    size: 216,
    cursorBox: true,
  };

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touchOnly = window.matchMedia && matchMedia('(hover: none)').matches;

  var pre, box, bx = -100, by = -100, bs = 1, bts = 1, bTx = -100, bTy = -100, boxShown = false;

  /* ── mount <pre> into the avatar slot ── */
  function mount() {
    pre = document.createElement('pre');
    pre.setAttribute('role', 'img');
    pre.setAttribute('aria-label', 'Rotating ASCII world map');
    pre.style.cssText =
      'display:block;margin:0;padding:2px;overflow:hidden;line-height:1.05;' +
      'width:' + CFG.size + 'px;height:' + CFG.size + 'px;' +
      'background:#000;color:#FF0;box-sizing:border-box;cursor:default;';

    var img = document.querySelector(CFG.selector);
    if (img) {
      pre.className = img.className;
      pre.style.maxWidth = 'none';
      pre.style.flex = 'none';
      img.parentNode.replaceChild(pre, img);
    } else {
      pre.style.cssText += ';position:fixed;z-index:50;left:' + CFG.fallbackLeft + 'px;top:' + CFG.fallbackTop + 'px;';
      document.body.appendChild(pre);
    }
  }

  /* ── square cursor marker, identical to eye.js ── */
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

  /* ── aem1k world core — original loop, verbatim ── */
  var f = function () {
    var p = "";
    with (Math) for (var y in n = `4zw2/*  ,.oq#+     ,._, */4l6k4e3t4jnt4qj24xh2
42kty24wrt413n2 WRLD/* =<,m#F^    A W###q. */!43n9h243pdxt41csb
43iyb6k43pk7243nmr2/* #K       q##H######Am */`.split(4)) {
      for (var c of parseInt(n[y], /* dP      cpq#q##########b,*/ +36) + (e = x = r = []))
        for (r = !r, i = c * 20; /* aem1k.com */ i--;)
          x -= .05, cos(o = new Date / 1e3 - x / Math.PI) > 0 && (e[32 * sin(o) * sin(.36 + y / 7) + 64 | 0] = -~r);
      for (x = !42; x < 128;)
        p += "XX +#"[e[x++] + e[x++]] || "";
      p += "\n";
    }
    pre.textContent = p;
    tickBox();
    if (!reduce) setTimeout(f, 9);
  };

  function init() {
    mount();
    mountBox();
    f();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
