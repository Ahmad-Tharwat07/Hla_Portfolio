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
  document.addEventListener('keydown', function (e) {
    if (!box.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
})();
