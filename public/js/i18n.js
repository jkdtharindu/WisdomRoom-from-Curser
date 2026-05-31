const I18n = {
  locale: localStorage.getItem('wisdomroot_locale') || 'en',
  translations: {},
  fontMap: {
    en: "'Noto Serif', Georgia, serif",
    si: "'Noto Serif Sinhala', 'Noto Serif', serif",
    hi: "'Noto Serif Devanagari', 'Noto Serif', serif"
  },

  async init(locale) {
    if (locale) {
      this.locale = locale;
      localStorage.setItem('wisdomroot_locale', locale);
    }
    document.documentElement.lang = this.locale;
    document.body.style.fontFamily = this.fontMap[this.locale] || this.fontMap.en;

    try {
      const res = await fetch(`/locales/${this.locale}.json`);
      if (res.ok) {
        this.translations = await res.json();
      }
    } catch (err) {
      console.warn('Failed to load locale file, trying en fallback', err);
      if (this.locale !== 'en') {
        const fallback = await fetch('/locales/en.json');
        if (fallback.ok) this.translations = await fallback.json();
      }
    }

    this.applyTranslations();
    return this;
  },

  t(key, fallback) {
    return this.translations[key] || fallback || key;
  },

  applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const text = this.t(key);
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        if (el.hasAttribute('placeholder')) {
          el.placeholder = text;
        }
      } else {
        el.textContent = text;
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      el.placeholder = this.t(el.getAttribute('data-i18n-placeholder'));
    });

    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      el.title = this.t(el.getAttribute('data-i18n-title'));
    });
  },

  setLocale(locale) {
    return this.init(locale);
  }
};

window.I18n = I18n;
