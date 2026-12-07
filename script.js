/* ================================================================
   script.js — вся интерактивность лендинга на чистом JavaScript.
   Блоки:
     1) бургер-меню для мобильной навигации;
     2) плавная прокрутка по якорным ссылкам (+ JS-fallback);
     3) подсветка активного пункта меню при прокрутке;
     4) кастомная валидация формы обратной связи;
     5) тень у шапки при прокрутке;
     6) переключение светлой/тёмной темы оформления.
   ================================================================ */

'use strict';

/* Ждём загрузку DOM, чтобы все элементы были доступны */
document.addEventListener('DOMContentLoaded', () => {

  /* ---------- Ссылки на часто используемые элементы ---------- */
  const header = document.getElementById('header');
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');
  const navLinks = Array.from(document.querySelectorAll('.nav__link'));

  /* ================================================================
     1. БУРГЕР-МЕНЮ
     На экранах до 768 px навигация превращается в выезжающую панель.
     Кнопка-бургер открывает и закрывает её, синхронизируя
     атрибуты доступности (aria-expanded, aria-label).
     ================================================================ */
  const closeMenu = () => {
    nav.classList.remove('nav--open');
    burger.classList.remove('burger--active');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    document.body.classList.remove('no-scroll');
  };

  burger.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('nav--open');
    burger.classList.toggle('burger--active', isOpen);
    burger.setAttribute('aria-expanded', String(isOpen));
    burger.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
    document.body.classList.toggle('no-scroll', isOpen);
  });

  /* Закрываем меню после выбора пункта, по клавише Esc
     и по клику вне панели навигации */
  navLinks.forEach((link) => link.addEventListener('click', closeMenu));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });

  document.addEventListener('click', (event) => {
    const isMenuOpen = nav.classList.contains('nav--open');
    const clickedInsideMenu = nav.contains(event.target);
    const clickedBurger = burger.contains(event.target);
    if (isMenuOpen && !clickedInsideMenu && !clickedBurger) {
      closeMenu();
    }
  });

  /* ================================================================
     2. ПЛАВНАЯ ПРОКРУТКА ПО ЯКОРЯМ
     В современных браузерах работает CSS-правило
     scroll-behavior: smooth. Для браузеров без его поддержки
     включается ручная анимация на requestAnimationFrame.
     ================================================================ */
  const supportsSmoothScroll = 'scrollBehavior' in document.documentElement.style;

  /* Ручная анимация прокрутки с ease-in-out (fallback) */
  const animateScroll = (targetTop) => {
    const startTop = window.pageYOffset;
    const distance = targetTop - startTop;
    const duration = 600;
    let startTime = null;

    const step = (timestamp) => {
      if (startTime === null) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      /* Квадратичная функция замедления */
      const eased = progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      window.scrollTo(0, startTop + distance * eased);
      if (progress < 1) requestAnimationFrame(step);
    };

    requestAnimationFrame(step);
  };

  /* Перехватываем клики по всем внутренним якорным ссылкам */
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;

      const target = document.querySelector(href);
      if (!target) return;

      event.preventDefault();
      closeMenu(); /* на мобильных сначала прячем меню */

      if (supportsSmoothScroll) {
        /* Отступ от «липкой» шапки учитывает CSS scroll-margin-top */
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        const headerOffset = header.offsetHeight + 8;
        const targetTop = target.getBoundingClientRect().top + window.pageYOffset - headerOffset;
        animateScroll(targetTop);
      }
    });
  });

  /* ================================================================
     3. ПОДСВЕТКА АКТИВНОГО ПУНКТА МЕНЮ
     IntersectionObserver следит за секциями: когда секция
     оказывается в центральной части экрана, соответствующая
     ссылка получает класс .nav__link--active.
     ================================================================ */
  if ('IntersectionObserver' in window) {
    /* Следим только за секциями, которые есть в меню: у дополнительных
       разделов («Услуги», «Как я работаю») своего пункта навигации нет */
    const navTargets = new Set(navLinks.map((link) => link.getAttribute('href').slice(1)));
    const sections = Array.from(document.querySelectorAll('section[id]'))
      .filter((section) => navTargets.has(section.id));

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          const isActive = link.getAttribute('href') === '#' + entry.target.id;
          link.classList.toggle('nav__link--active', isActive);
        });
      });
    }, {
      /* «Окно» срабатывания — середина экрана */
      rootMargin: '-45% 0px -50% 0px',
      threshold: 0
    });

    sections.forEach((section) => observer.observe(section));
  }

  /* ================================================================
     4. КАСТОМНАЯ ВАЛИДАЦИЯ ФОРМЫ ОБРАТНОЙ СВЯЗИ
     Проверяем имя, email (обязательно символ «@» и домен
     с точкой) и длину сообщения. Ошибки выводятся под полями,
     страница при этом не перезагружается (event.preventDefault).
     ================================================================ */
  const form = document.getElementById('contact-form');
  const nameInput = document.getElementById('name');
  const emailInput = document.getElementById('email');
  const messageInput = document.getElementById('message');
  const statusEl = document.getElementById('form-status');

  /* Пары «поле + элемент для вывода ошибки» */
  const fields = [
    { input: nameInput, error: document.getElementById('name-error') },
    { input: emailInput, error: document.getElementById('email-error') },
    { input: messageInput, error: document.getElementById('message-error') }
  ];

  /* --- Правила проверки каждого поля --- */

  const validateName = (value) => {
    const name = value.trim();
    if (name.length === 0) return 'Пожалуйста, укажите имя.';
    if (name.length < 2) return 'Имя должно содержать минимум 2 символа.';
    return '';
  };

  /* Проверка email: наличие «@», непустые части до и после него,
     точка в домене и соответствие общему шаблону адреса. */
  const validateEmail = (value) => {
    const email = value.trim();
    if (email.length === 0) return 'Пожалуйста, укажите адрес электронной почты.';
    if (/\s/.test(email)) return 'Адрес email не должен содержать пробелов.';
    if (email.indexOf('@') === -1) return 'В адресе email отсутствует символ «@».';

    const parts = email.split('@');
    if (parts.length !== 2) return 'В адресе email должен быть ровно один символ «@».';

    const localPart = parts[0];
    const domain = parts[1];

    if (localPart.length === 0) return 'Перед символом «@» должно быть имя пользователя.';
    if (domain.length === 0) return 'После символа «@» укажите домен, например example.ru.';
    if (domain.indexOf('.') === -1) return 'Домен должен содержать точку, например example.ru.';
    if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)) {
      return 'Адрес email выглядит некорректно, проверьте написание.';
    }
    return '';
  };

  const validateMessage = (value) => {
    const message = value.trim();
    if (message.length === 0) return 'Пожалуйста, напишите сообщение.';
    if (message.length < 10) return 'Сообщение должно содержать минимум 10 символов.';
    return '';
  };

  /* Выводим сообщение об ошибке под полем и подсвечиваем его.
     Возвращает true, если поле валидно. */
  const showError = (field, message) => {
    field.error.textContent = message;
    field.input.classList.toggle('form__input--invalid', message !== '');
    return message === '';
  };

  /* Как только пользователь начал исправлять поле — убираем ошибку */
  fields.forEach((field) => {
    field.input.addEventListener('input', () => showError(field, ''));
  });

  /* Обработчик отправки формы */
  form.addEventListener('submit', (event) => {
    event.preventDefault(); /* отменяем стандартную перезагрузку страницы */

    /* Проверяем все поля; ошибки выводятся сразу под каждым */
    let isValid = true;
    isValid = showError(fields[0], validateName(nameInput.value)) && isValid;
    isValid = showError(fields[1], validateEmail(emailInput.value)) && isValid;
    isValid = showError(fields[2], validateMessage(messageInput.value)) && isValid;

    if (!isValid) {
      statusEl.textContent = 'Форма содержит ошибки — исправьте выделенные поля.';
      statusEl.className = 'form__status form__status--error';
      return;
    }

    /* В учебном проекте данные не уходят на сервер:
       имитируем успешную отправку и очищаем форму. */
    statusEl.textContent = 'Спасибо! Сообщение отправлено, я свяжусь с вами в ближайшее время.';
    statusEl.className = 'form__status form__status--success';
    form.reset();
  });

  /* ================================================================
     5. ТЕНЬ У ШАПКИ ПРИ ПРОКРУТКЕ
     ================================================================ */
  const toggleHeaderShadow = () => {
    header.classList.toggle('header--scrolled', window.scrollY > 10);
  };

  window.addEventListener('scroll', toggleHeaderShadow, { passive: true });
  toggleHeaderShadow(); /* проверяем состояние сразу после загрузки */

  /* ================================================================
     6. ПЕРЕКЛЮЧЕНИЕ СВЕТЛОЙ/ТЁМНОЙ ТЕМЫ
     Тема задаётся атрибутом data-theme у тега <html> и хранится
     в localStorage; при первом визите учитываются системные настройки
     браузера (значение подставляет инлайн-скрипт в <head>).
     ================================================================ */
  const themeToggle = document.getElementById('theme-toggle');

  /* Подпись кнопки и всплывающая подсказка зависят от текущей темы */
  const updateThemeLabel = () => {
    const isDark = document.documentElement.dataset.theme === 'dark';
    themeToggle.setAttribute('aria-label', isDark ? 'Включить светлую тему' : 'Включить тёмную тему');
    themeToggle.setAttribute('title', isDark ? 'Светлая тема' : 'Тёмная тема');
  };

  themeToggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('theme', next);
    updateThemeLabel();
  });

  updateThemeLabel();
});
