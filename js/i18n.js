/* i18n — 3 versions of the app: Arabic, French, English */
(function () {
  const STRINGS = {
    ar: {
      'stats.posts': 'منشور',
      'stats.followers': 'متابع',
      'stats.following': 'تابع',
      'bio.category': 'شركة مجوهرات وساعات',
      'bio.line1': 'المنصوري للذهب والمجوهرات',
      'bio.line2': 'نصنع ما يميّزك',
      'bio.line3': 'صناعة سعودية بروح إيطالية منذ 1431هـ',
      'bio.line4': 'عيار 21 | وعيار 18 حسب الطلب',
      'bio.line5': 'تصميم | تصنيع',
      'bio.more': 'المزيد',
      'bio.less': 'أقل',
      'bio.seeTranslation': 'عرض الترجمة',
      'bio.location': 'سوق الذهب، جدة، المملكة العربية السعودية',
      'allMonths': 'كل الشهور',
      'noMonths': 'لا توجد شهور',
      'monthCount': (n) => n === 1 ? 'صورة واحدة' : n === 2 ? 'صورتان' : (n >= 3 && n <= 10) ? `${n} صور` : `${n} صورة`,
      'followUs': 'متابعة',
      'message': 'رسالة',
      'contact': 'اتصال',
      'manageGrid': 'إدارة الشبكة',
      'validate': 'تم',
      'cancel': 'إلغاء',
      'manageHint': 'حرّك صورة: أمسك ⠿، ضعها على الهدف — إلغاء يفكّ المهمة، تم يحفظها',
      'dragHandle': 'اسحب للتحريك',
      'upload': 'تحميل صورة',
      'quit': 'خروج',
      'quitConfirm': 'هل تريد حقاً الخروج؟',
      'quitYes': 'نعم',
      'quitNo': 'لا',
      'quitIOS': 'لا يمكن لتطبيق iPhone إغلاق نفسه. أغلق التطبيق بنفسك: اسحب من أسفل الصفحة للأعلى أو اضغط زر الرئيسية.',
      'quitGotIt': 'حسناً',
      'installBanner': 'إضافة إلى الشاشة الرئيسية: في سفاري، مشاركة ← « إضافة إلى الشاشة الرئيسية »',
      'downloadGrid': 'تحميل الشبكة',
      'exportNote': 'تصدير JPEG للشهور التالية:',
      'exportJpeg': 'تصدير (JPEG)',
      'exporting': 'جارٍ التصدير…',
      'empty': 'لا توجد صور لتعرضها.',
      'slot': 'خلية',
      'progress': 'قيد المعالجة…',
      'syncGitHub': 'مزامنة GitHub…',
      'syncDone': 'مزامنة GitHub ✓',
      'syncError': 'خطأ في المزامنة',
      'pushViaPc': 'دفع عبر تطبيق PC',
      'settings.title': 'إعدادات GitHub',
      'settings.ownerRepo': 'المالك / المستودع',
      'settings.token': 'التوكن (PAT مخصّص)',
      'settings.save': 'حفظ',
      'settings.close': 'إغلاق',
      'settings.note': 'هذا التوكن يبقى في هذا المتصفح. لا تشاركه أبدًا.',
      'lightbox.download': 'تحميل',
      'lightbox.photo': 'صورة',
      'langName': 'العربية',
    },
    fr: {
      'stats.posts': 'publications',
      'stats.followers': 'abonnés',
      'stats.following': 'abonnements',
      'bio.category': 'Maison de bijoux et montres',
      'bio.line1': 'المنصوري للذهب والمجوهرات',
      'bio.line2': 'Notre savoir-faire, une touche qui vous distingue',
      'bio.line3': 'Artisanat saoudien à l’esprit italien depuis 1431h',
      'bio.line4': 'Or 21 carats | or 18 carats sur demande',
      'bio.line5': 'Design | Fabrication',
      'bio.more': 'plus',
      'bio.less': 'moins',
      'bio.seeTranslation': 'Voir la traduction',
      'bio.location': 'Galerie d’or, Jeddah, Arabie Saoudite',
      'allMonths': 'Tous les mois',
      'noMonths': 'Aucun mois',
      'monthCount': (n) => n === 1 ? '1 photo' : `${n} photos`,
      'followUs': 'Suivre',
      'message': 'Message',
      'contact': 'Contact',
      'manageGrid': 'Gérer la grille',
      'validate': 'Validé',
      'cancel': 'Annuler',
      'manageHint': 'Déplace une photo : attrape ⠿, dépose sur la cible — Annuler défait tout, Validé enregistre',
      'dragHandle': 'Glisser pour déplacer',
      'upload': 'Uploader une photo',
      'quit': 'Quitter',
      'quitConfirm': 'Tu veux vraiment quitter ?',
      'quitYes': 'Oui',
      'quitNo': 'Non',
      'quitIOS': 'Le téléphone ne permet pas à l’app de se fermer elle-même. Ferme-la toi-même : swipe vers le haut depuis l’écran d’accueil, ou appuie sur le bouton d’accueil.',
      'quitGotIt': 'Compris',
      'installBanner': 'Ajouter à l’écran d’accueil : dans Safari, Partager → « Ajouter à l’écran d’accueil »',
      'downloadGrid': 'Télécharger la grid',
      'exportNote': 'Exporter en JPEG les mois suivants :',
      'exportJpeg': 'Exporter (JPEG)',
      'exporting': 'Export…',
      'empty': 'Aucune photo à afficher.',
      'slot': 'Slot',
      'progress': 'Progress…',
      'syncGitHub': 'Synchro GitHub…',
      'syncDone': 'Synchro GitHub ✓',
      'syncError': 'Erreur synchro',
      'pushViaPc': 'Push via app PC',
      'settings.title': 'Réglages GitHub',
      'settings.ownerRepo': 'Owner / repo',
      'settings.token': 'Token (fine-grained PAT)',
      'settings.save': 'Enregistrer',
      'settings.close': 'Fermer',
      'settings.note': 'Ce token reste dans ce navigateur. Ne le partage jamais.',
      'lightbox.download': 'Télécharger',
      'lightbox.photo': 'Photo',
      'langName': 'Français',
    },
    en: {
      'stats.posts': 'posts',
      'stats.followers': 'followers',
      'stats.following': 'following',
      'bio.category': 'Jewelry & Watches Company',
      'bio.line1': 'المنصوري للذهب والمجوهرات',
      'bio.line2': 'Our craftsmanship — a touch that sets you apart',
      'bio.line3': 'Saudi craftsmanship with an Italian soul since 1431 AH',
      'bio.line4': '21k gold | 18k on request',
      'bio.line5': 'Design | Manufacturing',
      'bio.more': 'more',
      'bio.less': 'less',
      'bio.seeTranslation': 'See Translation',
      'bio.location': 'Gold mall, Jeddah, Saudi Arabia',
      'allMonths': 'All months',
      'noMonths': 'No months',
      'monthCount': (n) => n === 1 ? '1 photo' : `${n} photos`,
      'followUs': 'Following',
      'message': 'Message',
      'contact': 'Contact',
      'manageGrid': 'Manage grid',
      'validate': 'Validated',
      'cancel': 'Cancel',
      'manageHint': 'Move a photo: grab ⠿, drop on the target — Cancel undoes everything, Validated saves it',
      'dragHandle': 'Drag to move',
      'upload': 'Upload a photo',
      'quit': 'Quit',
      'quitConfirm': 'Really quit?',
      'quitYes': 'Yes',
      'quitNo': 'No',
      'quitIOS': 'On iPhone, the app cannot close itself. Close it yourself: swipe up from the home screen or press the Home button.',
      'quitGotIt': 'Got it',
      'installBanner': 'Add to Home Screen: in Safari, Share → « Add to Home Screen »',
      'downloadGrid': 'Download grid',
      'exportNote': 'Export the following months as JPEG:',
      'exportJpeg': 'Export (JPEG)',
      'exporting': 'Exporting…',
      'empty': 'No photos to show.',
      'slot': 'Slot',
      'progress': 'Progress…',
      'syncGitHub': 'GitHub sync…',
      'syncDone': 'GitHub sync ✓',
      'syncError': 'Sync error',
      'pushViaPc': 'Push via PC app',
      'settings.title': 'GitHub settings',
      'settings.ownerRepo': 'Owner / repo',
      'settings.token': 'Token (fine-grained PAT)',
      'settings.save': 'Save',
      'settings.close': 'Close',
      'settings.note': 'This token stays in this browser. Never share it.',
      'lightbox.download': 'Download',
      'lightbox.photo': 'Photo',
      'langName': 'English',
    },
  };

  const LANGS = ['ar', 'fr', 'en'];
  const STORAGE_KEY = 'app-lang';
  let current = 'ar';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && LANGS.includes(saved)) current = saved;
  } catch (e) { /* ignore */ }

  function dict(lang) { return STRINGS[lang] || STRINGS.en; }

  function t(key, ...args) {
    const s = dict(current)[key] ?? dict('en')[key] ?? key;
    if (typeof s === 'function') return s(...args);
    return args.length ? s.replace(/\{(\d)\}/g, (_, i) => String(args[i])) : s;
  }

  function langName() { return dict(current)['langName'] || current; }

  function monthLabel(monthStr, narrow) {
    // monthStr = 'YYYY-MM' — Intl.DateTimeFormat gives a localized month label
    const [y, m] = monthStr.split('-').map(Number);
    if (!y || !m) return monthStr;
    const d = new Date(y, m - 1, 1);
    return new Intl.DateTimeFormat(current, { month: narrow ? 'short' : 'long', year: 'numeric' }).format(d);
  }

  function monthFileSlug(monthStr) {
    // slug for filename — keep it locale-independent and compact
    return monthStr; // "2026-10" — never wrong, never bad for a filename
  }

  function setLang(lang) {
    if (!LANGS.includes(lang)) return;
    current = lang;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }
    applyDocMeta();
    window.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
  }

  function applyDocMeta() {
    const doc = document.documentElement;
    doc.lang = current;
    doc.dir = 'ltr'; // layout stays identical to FR/EN in all languages (per Aymen)
    // bio stays Arabic regardless of UI language — meta description as well
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', 'شركة مجوهرات وساعات');
  }

  function nextLang() {
    const i = LANGS.indexOf(current);
    setLang(LANGS[(i + 1) % LANGS.length]);
  }

  function getLang() { return current; }

  // apply on load so the HTML doesn't flash French
  applyDocMeta();
  window.I18N = { t, monthLabel, monthFileSlug, setLang, nextLang, getLang, LANGS, langName, currentLang: current };

  // wire the language button IMMEDIATELY — even if app.js hasn't loaded yet
  // (slow phone connection: the button must respond on first tap)
  (function () {
    var btn = document.getElementById('langBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      nextLang();
      var codeEl = document.getElementById('langCode');
      if (codeEl) codeEl.textContent = current === 'ar' ? 'ع' : current.toUpperCase();
    });
  })();
})();
