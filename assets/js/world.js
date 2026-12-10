/*
 * world.js — aem1k's rotating ASCII world map, adapted for the avatar slot.
 * Replaces img[alt="Charlie Kruger"], same slot as eye.js.
 * No dependencies. Add one <script defer> tag to your layout.
 *
 * Original: https://aem1k.com/world/black/ by @aemkei
 */
(function () {

  var CFG = {
    selector: '#eye-slot',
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
      'background:#000;color:#FF0;box-sizing:border-box;cursor:default;font-size:5px;';

    var slot = document.querySelector(CFG.selector);
    if (slot) {
      // remove any broken img (avatar: "" renders a blank <img> via Liquid)
      var existing = slot.querySelector('img');
      if (existing) existing.remove();
      slot.appendChild(pre);
    } else {
      pre.style.cssText += ';position:fixed;z-index:50;left:35px;top:29px;';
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

  /* ── aem1k world core ── */
  // must run outside strict mode — uses `with(Math)` and implicit globals
  var f = new Function('pre', 'tickBox', 'reduce', [
    'var p="",n,e,x,r,i,o,c,y;',
    'n=`4zw2/*  ,.oq#+     ,._, */4l6k4e3t4jnt4qj24xh2\n',
    '42kty24wrt413n2 WRLD/* =<,m#F^    A W###q. */!43n9h243pdxt41csb\n',
    '43iyb6k43pk7243nmr2/* #K       q##H######Am */`.split(4);',
    'with(Math)for(y in n){',
    '  for(c of parseInt(n[y],36)+(e=x=r=[])) for(r=!r,i=c*20;i--;)',
    '    x-=.05,cos(o=new Date/1e3-x/PI)>0&&(e[32*sin(o)*sin(.36+y/7)+64|0]=-~r);',
    '  for(x=!42;x<128;) p+="XX +#"[e[x++]+e[x++]]||"";',
    '  p+="\\n";',
    '}',
    'pre.textContent=p;',
    'tickBox();',
    'if(!reduce)setTimeout(function(){f(pre,tickBox,reduce);},9);',
  ].join(''));

  function tick() { f(pre, tickBox, reduce); }

  function init() {
    mount();
    mountBox();
    tick();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
