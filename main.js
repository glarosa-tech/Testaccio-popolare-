/* TESTACCIO (POP)OLARE — motion
   Principi: ease-out, intenzionale, reduced-motion first, contenuto sempre visibile. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- helpers ---------- */
  function $(s, c) { return (c || document).querySelector(s); }
  function $all(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  /* ---------- reveal on scroll ---------- */
  function setStagger() {
    $all('[data-stagger]').forEach(function (group) {
      $all('.reveal', group).forEach(function (el, i) {
        if (el.parentElement.closest('[data-stagger]') === group || el.closest('[data-stagger]') === group) {
          el.style.setProperty('--rd', (i * 70) + 'ms');
        }
      });
    });
    $all('[data-reveal-delay]').forEach(function (el) {
      el.style.setProperty('--rd', (parseInt(el.getAttribute('data-reveal-delay'), 10) * 110) + 'ms');
    });
  }

  function revealAll() {
    $all('.reveal').forEach(function (el) { el.classList.add('is-in'); });
  }

  setStagger();

  if (reduce || !('IntersectionObserver' in window)) {
    revealAll();
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    $all('.reveal').forEach(function (el) { io.observe(el); });

    /* safety net: if anything is still hidden after load (headless / hidden tab), show it */
    window.addEventListener('load', function () {
      setTimeout(function () {
        $all('.reveal:not(.is-in)').forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.top < window.innerHeight) el.classList.add('is-in');
        });
      }, 600);
    });
    setTimeout(revealAll, 4000);
  }

  /* ---------- nav: appear past the hero, scrollspy ---------- */
  var nav = $('[data-nav]');
  var sections = $all('main section[id], main [id].cta, #cta');
  var navLinks = $all('.nav__links a');
  var ticking = false;

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (nav) {
      var past = y > window.innerHeight * 0.66;
      nav.classList.toggle('is-visible', past);
      nav.classList.toggle('is-solid', past);
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { window.requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  /* scrollspy: mark current section in nav */
  if ('IntersectionObserver' in window && navLinks.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          var id = e.target.getAttribute('id');
          navLinks.forEach(function (a) {
            a.toggleAttribute('data-current', a.getAttribute('href') === '#' + id);
          });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['radici', 'concept', 'stazioni', 'programma', 'passaporto'].forEach(function (id) {
      var s = document.getElementById(id);
      if (s) spy.observe(s);
    });
  }

  /* ---------- mobile menu ---------- */
  var burger = $('.nav__burger');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('is-menu-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $all('.nav__links a').forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('is-menu-open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- subtle parallax on the dark archival backdrop ---------- */
  if (!reduce) {
    var depth = $('.radici__bg img');
    if (depth) {
      var raf = false;
      function para() {
        var sec = depth.closest('.radici');
        var rect = sec.getBoundingClientRect();
        var prog = (rect.top + rect.height) / (window.innerHeight + rect.height); // 1 -> 0
        depth.style.transform = 'translate3d(0,' + (prog - 0.5) * 7 + '%,0) scale(1.12)';
        raf = false;
      }
      window.addEventListener('scroll', function () {
        if (!raf) { window.requestAnimationFrame(para); raf = true; }
      }, { passive: true });
      para();
    }
  }
})();

/* ---------- Prenotazione workshop ---------- */
(function () {
  'use strict';
  var dialog = document.getElementById('bookDialog');
  if (!dialog) return;
  var form = document.getElementById('bookForm');
  var done = document.getElementById('bdDone');
  var titleEl = document.getElementById('bdTitle');
  var whereEl = document.getElementById('bdWhere');
  var priceEl = document.getElementById('bdPrice');
  var slotSel = document.getElementById('bdSlot');
  var nameEl = document.getElementById('bdName');
  var emailEl = document.getElementById('bdEmail');
  var qtyEl = document.getElementById('bdQty');
  var doneMsg = document.getElementById('bdDoneMsg');
  var KEY = 'tpop_bookings';
  var current = null;

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function persist(arr) { try { localStorage.setItem(KEY, JSON.stringify(arr)); } catch (e) {} }

  function markBooked(card, slot) {
    card.classList.add('is-booked');
    var btn = card.querySelector('.bcard__btn');
    btn.textContent = 'Prenotato ✓';
    btn.disabled = true;
    var posti = card.querySelector('.bcard__posti');
    if (posti) posti.innerHTML = '<b>✓</b> ' + slot;
  }

  // restore previous bookings
  var saved = load();
  Array.prototype.forEach.call(document.querySelectorAll('.bcard'), function (card) {
    var mine = saved.filter(function (x) { return x.workshop === card.dataset.workshop; });
    if (mine.length) markBooked(card, mine[mine.length - 1].slot);
  });

  function openFor(card) {
    current = card;
    titleEl.textContent = card.dataset.workshop;
    whereEl.textContent = card.dataset.where || '';
    if (priceEl) priceEl.textContent = card.dataset.price ? 'Costo · ' + card.dataset.price + ' a persona' : '';
    slotSel.innerHTML = card.dataset.slots.split('|').map(function (s) {
      return '<option>' + s.trim() + '</option>';
    }).join('');
    form.hidden = false; done.hidden = true;
    nameEl.value = ''; emailEl.value = ''; qtyEl.selectedIndex = 0;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    setTimeout(function () { nameEl.focus(); }, 60);
  }

  Array.prototype.forEach.call(document.querySelectorAll('.bcard__btn'), function (btn) {
    btn.addEventListener('click', function () {
      if (btn.disabled) return;
      openFor(btn.closest('.bcard'));
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!nameEl.value.trim()) { nameEl.focus(); nameEl.reportValidity(); return; }
    if (!emailEl.checkValidity()) { emailEl.focus(); emailEl.reportValidity(); return; }
    var slot = slotSel.value;
    var qty = qtyEl.value;
    var arr = load();
    arr.push({ workshop: current.dataset.workshop, slot: slot, name: nameEl.value.trim(), qty: qty });
    persist(arr);
    markBooked(current, slot);
    doneMsg.innerHTML = '<strong>' + current.dataset.workshop + '</strong> · ' + slot +
      '<br>a nome di ' + nameEl.value.trim() + ' — ' + qty + (qty === '1' ? ' persona' : ' persone') + '.';
    form.hidden = true; done.hidden = false;
    var ok = done.querySelector('[data-close]'); if (ok) ok.focus();
  });

  dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
  Array.prototype.forEach.call(dialog.querySelectorAll('[data-close]'), function (b) {
    b.addEventListener('click', function () { dialog.close(); });
  });
})();
