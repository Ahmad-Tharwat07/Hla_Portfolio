(function () {
  // Duplicate the strip so the marquee loops seamlessly.
  var track = document.querySelector('.track');
  var set = track && track.querySelector('.track-set');
  if (set) {
    var copy = set.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('img').forEach(function (img) { img.alt = ''; });
    track.appendChild(copy);
  }

  document.getElementById('year').textContent = new Date().getFullYear();

  // ---------- Archive strip: auto-slide + swipe / drag ----------
  var strip = document.querySelector('.strip');
  if (strip && set) {
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var SPEED = reduceMotion ? 0 : 0.035;   // px per ms of auto-slide
    var x = 0;               // current offset (<= 0)
    var velocity = 0;        // momentum after a swipe, px per ms
    var hovering = false;
    var dragging = false;
    var pointerDown = false;
    var startX = 0, startY = 0, startOffset = 0;
    var lastX = 0, lastT = 0;
    var suppressClick = false;
    var resumeAt = 0;        // pause auto-slide briefly after a swipe
    var prev = performance.now();

    function loopWidth() { return set.offsetWidth; }
    function wrap() {
      var w = loopWidth();
      if (!w) return;
      while (x <= -w) x += w;
      while (x > 0) x -= w;
    }
    function render() { track.style.transform = 'translate3d(' + x + 'px,0,0)'; }

    function tick(now) {
      var dt = Math.min(now - prev, 64);
      prev = now;
      if (!dragging) {
        if (Math.abs(velocity) > 0.01) {
          x += velocity * dt;
          velocity *= Math.pow(0.95, dt / 16);
        } else {
          velocity = 0;
          if (!hovering && now > resumeAt) x -= SPEED * dt;
        }
        wrap();
        render();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    // Shared drag logic for mouse and touch.
    function begin(cx, cy) {
      pointerDown = true;
      dragging = false;
      suppressClick = false;
      startX = lastX = cx;
      startY = cy;
      startOffset = x;
      lastT = performance.now();
      velocity = 0;
    }
    // Returns true while the gesture is a horizontal drag of the strip.
    function move(cx, cy) {
      if (!pointerDown) return false;
      var dx = cx - startX;
      var dy = cy - startY;
      if (!dragging) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return false;
        if (Math.abs(dx) <= Math.abs(dy)) { pointerDown = false; return false; } // vertical: let the page scroll
        dragging = true;
        strip.classList.add('dragging');
      }
      var now = performance.now();
      var step = now - lastT;
      if (step > 0) velocity = (cx - lastX) / step;
      lastX = cx;
      lastT = now;
      x = startOffset + dx;
      wrap();
      startOffset = x - dx;  // keep finger anchored after wrapping
      render();
      return true;
    }
    function endDrag() {
      if (!pointerDown && !dragging) return;
      pointerDown = false;
      if (dragging) {
        dragging = false;
        suppressClick = true;
        strip.classList.remove('dragging');
        if (performance.now() - lastT > 80) velocity = 0;  // finger stopped before release
        velocity = Math.max(-3, Math.min(3, velocity));
        resumeAt = performance.now() + 1500;
      }
    }

    // Touch (phones / tablets)
    strip.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { endDrag(); return; }
      begin(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    strip.addEventListener('touchmove', function (e) {
      if (e.touches.length !== 1) return;
      if (move(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault();
    }, { passive: false });
    strip.addEventListener('touchend', endDrag);
    strip.addEventListener('touchcancel', endDrag);

    // Mouse (desktop): drag + pause on hover
    strip.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hovering = true; });
    strip.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hovering = false; });
    strip.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      begin(e.clientX, e.clientY);
    });
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse') move(e.clientX, e.clientY);
    });
    window.addEventListener('pointerup', function (e) { if (e.pointerType === 'mouse') endDrag(); });

    // A drag must not also open the lightbox.
    strip.addEventListener('click', function (e) {
      if (suppressClick) { e.stopPropagation(); e.preventDefault(); suppressClick = false; }
    }, true);

    window.addEventListener('resize', wrap);
  }

  // Lightbox over every photo on the page (duplicated strip excluded).
  var imgs = Array.prototype.slice.call(
    document.querySelectorAll('.photo img')
  ).filter(function (img) { return !img.closest('[aria-hidden="true"]'); });

  var box = document.getElementById('lightbox');
  var big = box.querySelector('img');
  var count = box.querySelector('.lb-count');
  var current = 0;

  function show(i) {
    current = (i + imgs.length) % imgs.length;
    big.src = imgs[current].src;
    big.alt = imgs[current].alt;
    count.textContent = (current + 1) + ' / ' + imgs.length;
  }
  function open(i) { show(i); box.classList.add('open'); document.body.style.overflow = 'hidden'; }
  function close() { box.classList.remove('open'); document.body.style.overflow = ''; }

  document.addEventListener('click', function (e) {
    var img = e.target.closest('.photo img');
    if (!img) return;
    var i = imgs.indexOf(img);
    if (i < 0) i = imgs.findIndex(function (x) { return x.src === img.src; });
    open(i);
  });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  box.querySelector('.lb-close').addEventListener('click', close);
  box.querySelector('.lb-prev').addEventListener('click', function () { show(current - 1); });
  box.querySelector('.lb-next').addEventListener('click', function () { show(current + 1); });
  // Swipe left / right inside the lightbox on touch screens.
  var touchX = null, touchY = null;
  box.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { touchX = null; return; }
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
  }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    var dy = e.changedTouches[0].clientY - touchY;
    touchX = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      show(current + (dx < 0 ? 1 : -1));
      e.preventDefault();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (!box.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
})();
