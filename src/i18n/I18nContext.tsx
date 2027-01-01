import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type AppLang = 'fr' | 'ar';

const LANG_KEY = 'batiment54_lang_v1';
const AUTO_TRANSLATE_KEY = 'batiment54_autotranslate_v1';

interface I18nStrings {
  brand: string;
  tagline: string;
  navFeed: string;
  navWorks: string;
  navDues: string;
  navMessages: string;
  navDirectory: string;
  navAdmin: string;
  navNotifications: string;
  logout: string;
  install: string;
  online: string;
  offline: string;
  neighbors: string;
  searchNeighbor: string;
  seeAllNeighbors: string;
  openGeneralGroup: string;
  purgeNoteShort: string;
  purgeBanner: string;
  loginTitle: string;
  loginSubtitle: string;
  loginHeroTitle: string;
  loginHeroDesc: string;
  identifier: string;
  password: string;
  signIn: string;
  noSignupNote: string;
  demoAccounts: string;
  whatsNew: string;
  photo: string;
  video: string;
  publish: string;
  cancel: string;
  allPosts: string;
  officialPosts: string;
  worksPosts: string;
  neighborPosts: string;
  react: string;
  comment: string;
  reply: string;
  writeComment: string;
  translateToAr: string;
  translateToFr: string;
  translating: string;
  hideTranslation: string;
  translatedFromAr: string;
  translatedFromFr: string;
  autoTranslate: string;
  autoTranslateOn: string;
  autoTranslateOff: string;
  mediaStorageTitle: string;
  mediaRetentionDesc: string;
  cleanExpired: string;
  filesStored: string;
  expiredMediaTitle: string;
  worksTitle: string;
  worksSubtitle: string;
  duesTitle: string;
  duesAdminTitle: string;
  directoryTitle: string;
  notificationsTitle: string;
  markAllRead: string;
  messagesTitle: string;
  newGroup: string;
  testPurge: string;
  simulateCall: string;
  voiceCall: string;
  videoCall: string;
  adminTitle: string;
  newFeeCampaign: string;
  tabFinance: string;
  tabWorks: string;
  tabTenants: string;
  tabStorage: string;
  totalCollected: string;
  totalPending: string;
  totalOverdue: string;
  recoveryRate: string;
}

const FR_STRINGS: I18nStrings = {
  brand: 'Bâtiment 54',
  tagline: '40 appartements sur 5 étages',
  navFeed: 'Accueil',
  navWorks: 'Travaux',
  navDues: 'Cotisations',
  navMessages: 'Messagerie',
  navDirectory: 'Voisins',
  navAdmin: 'Syndic',
  navNotifications: 'Notifications',
  logout: 'Se déconnecter',
  install: 'Installer',
  online: 'En ligne',
  offline: 'Hors ligne',
  neighbors: 'Voisins',
  searchNeighbor: 'Chercher un voisin ou appt…',
  seeAllNeighbors: 'Voir les 40 voisins',
  openGeneralGroup: 'Ouvrir le groupe général',
  purgeNoteShort: 'Messages, photos et vidéos sont purgés automatiquement après 10 jours.',
  purgeBanner: 'Les messages, photos et vidéos sont automatiquement supprimés après 10 jours pour libérer de l’espace.',
  loginTitle: 'Connexion',
  loginSubtitle: 'Accès réservé aux résidents et au syndic.',
  loginHeroTitle: 'La vie de votre immeuble, réunie au même endroit.',
  loginHeroDesc:
    'Échangez en français ou en arabe avec vos voisins, suivez les travaux en cours, consultez vos cotisations et partagez photos ou vidéos (conservées 10 jours).',
  identifier: 'Identifiant',
  password: 'Mot de passe',
  signIn: 'Se connecter',
  noSignupNote: 'Aucune inscription libre. En cas d’oubli, contactez le syndic pour réinitialiser votre accès.',
  demoAccounts: 'Afficher les comptes de démonstration',
  whatsNew: 'Quoi de neuf',
  photo: 'Photo',
  video: 'Vidéo',
  publish: 'Publier',
  cancel: 'Annuler',
  allPosts: 'Tout voir',
  officialPosts: 'Annonces officielles',
  worksPosts: 'Travaux',
  neighborPosts: 'Discussions voisins',
  react: 'Réagir',
  comment: 'Commenter',
  reply: 'Répondre',
  writeComment: 'Écrire un commentaire…',
  translateToAr: 'Traduire en arabe',
  translateToFr: 'Traduire en français',
  translating: 'Traduction…',
  hideTranslation: 'Masquer la traduction',
  translatedFromAr: 'Traduit de l’arabe',
  translatedFromFr: 'Traduit du français',
  autoTranslate: 'Traduction auto FR ⇄ AR',
  autoTranslateOn: 'Traduction auto activée',
  autoTranslateOff: 'Traduction auto désactivée',
  mediaStorageTitle: 'Stockage photos & vidéos (10 jours)',
  mediaRetentionDesc:
    'Les fichiers photos, vidéos et vocaux sont enregistrés dans le stockage IndexedDB haute capacité avec compression automatique et suppression après 10 jours.',
  cleanExpired: 'Purger les fichiers expirés',
  filesStored: 'fichiers conservés',
  expiredMediaTitle: 'Fichier supprimé automatiquement après 10 jours',
  worksTitle: 'Travaux & entretien',
  worksSubtitle: 'Suivi des interventions en cours et du calendrier prévisionnel de l’immeuble.',
  duesTitle: 'Mes cotisations',
  duesAdminTitle: 'Cotisations de la copropriété',
  directoryTitle: 'Annuaire & voisins',
  notificationsTitle: 'Notifications',
  markAllRead: 'Tout marquer lu',
  messagesTitle: 'Messagerie',
  newGroup: 'Groupe',
  testPurge: 'Tester la purge',
  simulateCall: 'Simuler un appel',
  voiceCall: 'Appel vocal',
  videoCall: 'Appel vidéo',
  adminTitle: 'Espace Syndic — Administration',
  newFeeCampaign: 'Lancer une nouvelle cotisation',
  tabFinance: 'Finances & cotisations',
  tabWorks: 'Travaux & annonces',
  tabTenants: 'Locataires (40)',
  tabStorage: 'Stockage médias',
  totalCollected: 'Total encaissé',
  totalPending: 'Total en attente',
  totalOverdue: 'Total en retard',
  recoveryRate: 'Taux de recouvrement',
};

const AR_STRINGS: I18nStrings = {
  brand: 'عمارة 54',
  tagline: '40 شقة على 5 طوابق',
  navFeed: 'الرئيسية',
  navWorks: 'الأشغال',
  navDues: 'المستحقات',
  navMessages: 'الرسائل',
  navDirectory: 'الجيران',
  navAdmin: 'الإدارة',
  navNotifications: 'الإشعارات',
  logout: 'تسجيل الخروج',
  install: 'تثبيت',
  online: 'متصل',
  offline: 'غير متصل',
  neighbors: 'الجيران',
  searchNeighbor: 'ابحث عن جار أو شقة…',
  seeAllNeighbors: 'عرض كل الجيران (40)',
  openGeneralGroup: 'فتح المجموعة العامة',
  purgeNoteShort: 'تُحذف الرسائل والصور والفيديوهات تلقائياً بعد 10 أيام.',
  purgeBanner: 'يتم حذف الرسائل والصور والفيديوهات تلقائياً بعد 10 أيام لتوفير مساحة التخزين.',
  loginTitle: 'تسجيل الدخول',
  loginSubtitle: 'دخول مخصص للسكان وإدارة العمارة فقط.',
  loginHeroTitle: 'حياة عمارتكم، في مكان واحد.',
  loginHeroDesc:
    'تواصل مع جيرانك بالفرنسية أو العربية، تابع الأشغال، راقب المستحقات وشارك الصور والفيديوهات (تُحفظ لمدة 10 أيام).',
  identifier: 'اسم المستخدم',
  password: 'كلمة المرور',
  signIn: 'دخول',
  noSignupNote: 'لا يوجد تسجيل مفتوح. عند نسيان كلمة المرور يرجى التواصل مع إدارة العمارة.',
  demoAccounts: 'عرض حسابات التجربة',
  whatsNew: 'ما الجديد',
  photo: 'صورة',
  video: 'فيديو',
  publish: 'نشر',
  cancel: 'إلغاء',
  allPosts: 'الكل',
  officialPosts: 'إعلانات رسمية',
  worksPosts: 'الأشغال',
  neighborPosts: 'نقاشات الجيران',
  react: 'تفاعل',
  comment: 'تعليق',
  reply: 'رد',
  writeComment: 'اكتب تعليقاً…',
  translateToAr: 'ترجمة إلى العربية',
  translateToFr: 'ترجمة إلى الفرنسية',
  translating: 'جاري الترجمة…',
  hideTranslation: 'إخفاء الترجمة',
  translatedFromAr: 'مترجم من العربية',
  translatedFromFr: 'مترجم من الفرنسية',
  autoTranslate: 'ترجمة تلقائية FR ⇄ AR',
  autoTranslateOn: 'الترجمة التلقائية مفعّلة',
  autoTranslateOff: 'الترجمة التلقائية متوقفة',
  mediaStorageTitle: 'تخزين الصور والفيديو (10 أيام)',
  mediaRetentionDesc:
    'تُحفظ الصور والفيديوهات والتسجيلات الصوتية في تخزين IndexedDB عالي السعة مع ضغط تلقائي للصور وحذف بعد 10 أيام.',
  cleanExpired: 'حذف الملفات المنتهية',
  filesStored: 'ملف محفوظ',
  expiredMediaTitle: 'تم حذف هذا الملف تلقائياً بعد مرور 10 أيام',
  worksTitle: 'الأشغال والصيانة',
  worksSubtitle: 'متابعة الأشغال الجارية والجدول الزمني لأعمال العمارة.',
  duesTitle: 'مستحقاتي',
  duesAdminTitle: 'مستحقات العمارة',
  directoryTitle: 'دليل الجيران',
  notificationsTitle: 'الإشعارات',
  markAllRead: 'تحديد الكل كمقروء',
  messagesTitle: 'الرسائل',
  newGroup: 'مجموعة',
  testPurge: 'اختبار الحذف',
  simulateCall: 'محاكاة مكالمة',
  voiceCall: 'مكالمة صوتية',
  videoCall: 'مكالمة فيديو',
  adminTitle: 'لوحة إدارة العمارة',
  newFeeCampaign: 'إطلاق مستحق جديد',
  tabFinance: 'المالية والمستحقات',
  tabWorks: 'الأشغال والإعلانات',
  tabTenants: 'السكان (40)',
  tabStorage: 'تخزين الوسائط',
  totalCollected: 'إجمالي المحصّل',
  totalPending: 'قيد الانتظار',
  totalOverdue: 'متأخر السداد',
  recoveryRate: 'نسبة التحصيل',
};

interface I18nContextValue {
  lang: AppLang;
  isRtl: boolean;
  t: I18nStrings;
  setLang: (lang: AppLang) => void;
  toggleLang: () => void;
  autoTranslate: boolean;
  setAutoTranslate: (val: boolean) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLang>(() => {
    try {
      const saved = window.localStorage.getItem(LANG_KEY);
      return saved === 'ar' ? 'ar' : 'fr';
    } catch {
      return 'fr';
    }
  });

  const [autoTranslate, setAutoTranslateState] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(AUTO_TRANSLATE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const isRtl = lang === 'ar';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang, isRtl]);

  const setLang = useCallback((next: AppLang) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'fr' ? 'ar' : 'fr'));
  }, []);

  const setAutoTranslate = useCallback((val: boolean) => {
    setAutoTranslateState(val);
    try {
      window.localStorage.setItem(AUTO_TRANSLATE_KEY, String(val));
    } catch {
      // ignore
    }
  }, []);

  const t = lang === 'ar' ? AR_STRINGS : FR_STRINGS;

  return (
    <I18nContext.Provider
      value={{ lang, isRtl, t, setLang, toggleLang, autoTranslate, setAutoTranslate }}
    >
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
