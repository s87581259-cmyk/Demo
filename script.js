/* ============================================
   MUKHANOV — Interactions
   Without any external libraries
   ============================================ */
(function () {
  'use strict';

  const header = document.getElementById('header');
  const toTop = document.getElementById('toTop');
  const navToggle = document.getElementById('navToggle');
  const nav = document.getElementById('nav');
  const form = document.getElementById('contactForm');
  const feedback = document.getElementById('formFeedback');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Header state on scroll ---------- */
  function updateScrollState() {
    const y = window.scrollY || window.pageYOffset || 0;
    if (header) header.classList.toggle('is-scrolled', y > 40);
    if (toTop) toTop.classList.toggle('is-visible', y > 600);
  }

  function handleResize() {
    updateScrollState();
    if (window.innerWidth > 860 && nav && nav.classList.contains('is-open')) {
      setMenu(false);
    }
  }

  window.addEventListener('scroll', updateScrollState, { passive: true });
  window.addEventListener('resize', handleResize);
  updateScrollState();

  /* ---------- Mobile navigation ---------- */
  function setMenu(open) {
    if (!navToggle || !nav) return;
    navToggle.classList.toggle('is-open', open);
    nav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.body.classList.toggle('nav-open', open);
  }

  if (navToggle && nav) {
    navToggle.addEventListener('click', function () {
      setMenu(!nav.classList.contains('is-open'));
    });

    nav.querySelectorAll('.nav__link').forEach(function (link) {
      link.addEventListener('click', function () {
        setMenu(false);
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenu(false);
        navToggle.focus();
      }
    });

    document.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && header && !header.contains(e.target)) {
        setMenu(false);
      }
    });
  }

  /* ---------- Reveal on scroll ---------- */
  const revealElements = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -60px 0px', threshold: 0.08 });

    revealElements.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealElements.forEach(function (el) {
      el.classList.add('is-visible');
    });
  }

  /* ---------- Smooth anchor scrolling with fixed header offset ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (!href || href === '#') return;

      let target;
      try {
        target = document.querySelector(href);
      } catch (err) {
        return;
      }
      if (!target) return;

      e.preventDefault();
      const offset = header ? header.offsetHeight : 0;
      const top = target.getBoundingClientRect().top + (window.scrollY || 0) - offset + 1;

      window.scrollTo({
        top: Math.max(top, 0),
        behavior: reduceMotion.matches ? 'auto' : 'smooth'
      });

      try {
        history.replaceState(null, '', href);
      } catch (err) {
        void err;
      }
    });
  });

  /* ---------- Back to top ---------- */
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({
        top: 0,
        behavior: reduceMotion.matches ? 'auto' : 'smooth'
      });
    });
  }

  /* ---------- Form validation ---------- */
  if (form && feedback) {
    const rules = {
      name: function (value) {
        const text = value.trim();
        if (!text) return 'Укажите ваше имя';
        if ((text.match(/[\p{L}]/gu) || []).length < 2) return 'Имя должно содержать минимум 2 буквы';
        return '';
      },
      phone: function (value) {
        const text = value.trim();
        if (!text) return 'Укажите телефон или мессенджер';
        if (!/^[+\d()\-\s]+$/.test(text)) return 'Допустимы только цифры и символы телефона';
        const digits = text.replace(/\D/g, '');
        if (digits.length < 10 || digits.length > 15) return 'Проверьте номер — нужно от 10 до 15 цифр';
        return '';
      }
    };

    function showError(field, message) {
      const errorEl = document.getElementById(field.id + 'Error');
      field.classList.toggle('is-invalid', Boolean(message));
      field.setAttribute('aria-invalid', String(Boolean(message)));
      if (errorEl) errorEl.textContent = message;
    }

    function validateField(field) {
      const rule = rules[field.name];
      if (!rule) return true;
      const message = rule(field.value);
      showError(field, message);
      return !message;
    }

    Object.keys(rules).forEach(function (name) {
      const field = form.elements[name];
      if (!field) return;

      field.addEventListener('blur', function () {
        if (field.value.trim() || field.classList.contains('is-invalid')) {
          validateField(field);
        }
      });

      field.addEventListener('input', function () {
        if (field.classList.contains('is-invalid')) validateField(field);
        feedback.textContent = '';
      });
    });

    function setSending(isSending) {
      const btn = form.querySelector('button[type="submit"]');
      if (!btn) return;
      const label = btn.querySelector('span');
      btn.disabled = isSending;
      if (label) label.textContent = isSending ? 'Отправка…' : 'Отправить заявку';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      feedback.textContent = '';
      form.classList.remove('is-sent');

      let valid = true;
      let firstInvalid = null;

      Object.keys(rules).forEach(function (name) {
        const field = form.elements[name];
        if (!field) return;
        if (!validateField(field) && !firstInvalid) {
          firstInvalid = field;
          valid = false;
        }
      });

      if (!valid && firstInvalid) {
        firstInvalid.focus();
        return;
      }

      const endpoint = (form.dataset.endpoint || '').trim();

      if (!endpoint) {
        feedback.textContent = 'Данные проверены. Для приёма заявок подключите обработчик формы.';
        form.reset();
        return;
      }

      setSending(true);
      fetch(endpoint, {
        method: 'POST',
        body: new FormData(form),
        headers: { 'Accept': 'application/json' }
      })
        .then(function (response) {
          if (!response.ok) throw new Error('Request failed');
          feedback.textContent = 'Спасибо! Заявка отправлена — мы свяжемся с вами.';
          form.classList.add('is-sent');
          form.reset();
        })
        .catch(function () {
          feedback.textContent = 'Не удалось отправить заявку. Попробуйте ещё раз позже.';
        })
        .then(function () {
          setSending(false);
        });
    });
  }

  /* ---------- Current year in footer ---------- */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
