import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import type { User } from '@supabase/supabase-js';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  ChevronDown,
  Clipboard,
  Download,
  FileText,
  House,
  Info,
  LockKeyhole,
  LogOut,
  Printer,
  ShieldCheck,
  Sparkles,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  deleteAllUserData,
  deleteFoundAccount,
  fromDbStatus,
  insertFoundAccount,
  loadUserData,
  saveRequestProfile,
  toDbStatus,
  updateBankRequestStatus,
  upsertBankRequests,
  type AccountStatus,
  type FoundAccount,
  type Lang,
  type OpenedBy,
  type Profile,
  type Reply,
  type SharesHint,
} from '@/lib/dhukriData';
import { createNouraDemoState, demoBanks, realBanks, type BankInfo } from '@/lib/demoData';
import { LoginPage } from '@/components/LoginPage';
import { FoundAccountsPanel } from '@/components/FoundAccountsPanel';
import { FutureSimulation } from '@/components/FutureSimulation';
import { DanahHelper, type DanahFormFill } from '@/components/DanahHelper';
import { NumberedText } from '@/components/NumberedText';

type Inquiry = {
  id: string;
  bankId: string;
  letter: string;
  letterLanguage: Lang;
  sent: boolean;
  sentAt: string | null;
  reply: Reply;
};

type SavedDemoSession = {
  profile: Profile;
  inquiries: Inquiry[];
  foundAccounts: FoundAccount[];
};

const DEMO_STORAGE_KEY = 'dhukri-noura-demo-v1';

function readDemoSession(): SavedDemoSession | null {
  try {
    const raw = sessionStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedDemoSession;
    if (!parsed || !Array.isArray(parsed.inquiries)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeDemoSession(data: SavedDemoSession) {
  try {
    sessionStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* sessionStorage may be unavailable */
  }
}

function clearDemoSession() {
  try {
    sessionStorage.removeItem(DEMO_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

const queryClient = new QueryClient();
const yearOptions = Array.from({ length: new Date().getFullYear() - 1979 }, (_, index) => String(1980 + index));

const copy = {
  ar: {
    navHome: 'الرئيسية',
    navRequest: 'طلبي',
    navBanks: 'المتابعة',
    navReport: 'التقرير',
    navHow: 'كيف يشتغل',
    navFuture: 'المستقبل',
    waitingCountLabel: 'بنوك بانتظار الرد',
    lang: 'English',
    pageTitle: 'ذُخري | خيط يوصلك لحقّك',
    heroPill: 'خيط يوصلك لحقّك',
    mobileHeroPill: 'في بنوك الكويت 90 مليون د.ك منسية',
    headline: 'وين راحت حساباتي؟',
    homeSubtitle: 'اكتب بياناتك مرة وحدة، ونجهّز لك خطاب رسمي لكل بنك في الكويت، وتتابع الردود من مكان واحد.',
    moneyMessage: 'ما ننقل أي فلوس، ونجهز لك الخطابات وأنت ترسلها للبنوك عبر قنواتها الرسمية',
    start: 'ابدأ البحث',
    startNow: 'ابدأ بحثك الحين',
    demo: 'شوف تجربة نورة',
    demoBanner: 'تجربة نورة · بنوك وهمية للتوضيح فقط',
    exitDemo: 'خروج من التجربة',
    exitDemoShort: 'خروج',
    demoExitedToast: 'خرجت من تجربة نورة. تقدر تبدأ طلبك الحين',
    demoReportCta: 'شوف تقرير نورة',
    demoReportHeroTitle: 'ردّ بنكين إن عند نورة حساب',
    demoReportHeroAmount: '1,552.500 د.ك',
    demoReportHeroNote: 'بيانات وهمية للتوضيح',
    futureBanner: 'نموذج توضيحي · محاكاة لذُخري بعد الربط مع البنوك',
    futureCardTitle: 'شوف ذُخري في المستقبل',
    futureSimulationBadge: 'محاكاة',
    futureCardSubtitle: 'محاكاة: كيف يشتغل ذُخري لما يرتبط بالبنوك',
    statLead: 'في بنوك الكويت حسابات منسية بقيمة',
    statNumber: '90 مليون د.ك',
    statDesc: 'أغلبها حسابات فُتحت لأطفال، وأصحابها ما يدرون عنها.',
    statSource: 'المصدر: مصادر مصرفية عبر الراي / عرب تايمز، ديسمبر 2023',
    trustPasswords: 'ما نطلب كلمات مرور البنوك',
    trustMoney: 'ما ننقل أي فلوس',
    trustMade: 'مصمم للكويت',
    steps: ['اكتب بياناتك مرة وحدة', 'أرسل الخطابات الجاهزة وتابع الردود', 'شوف تقريرك وطالب بفلوسك'],
    stepText: [
      'نستخدم اسمك وإيميلك بس عشان نحفظ طلبك.',
      'خطاب منفصل لكل بنك، وخانة الهوية تتركها فاضية وتكتبها بخط يدك.',
      'تابع رد كل بنك، وإذا فيه فلوس لك، امشِ على خطوات البنك.',
    ],
    inquiries: 'طلباتك',
    noInquiries: 'ما بديت للحين.',
    noInquiryText: 'اكتب بياناتك مرة وحدة ونجهز خطاب لكل بنك.',
    noBanksPreview: 'بعد ما تجهّز طلبك، بتشوف هنا حالة كل بنك.',
    noReportPreview: 'بعد ما ترسل خطاباتك وتسجّل الردود، بتشوف هنا ملخصك الكامل والحسابات اللي انوجدت.',
    newRequest: 'إنشاء طلب',
    viewAll: 'عرض الكل',
    privacy: 'خصوصيتك أولاً',
    privacyText: 'بياناتك محفوظة في حسابك الخاص، ومحد يشوفها غيرك. لا نطلب رقم البطاقة المدنية أو رقم حساب مصرفي أو رقم سري.',
    profile: 'ملفك',
    profileEmpty: 'لم تضف اسمك بعد',
    localOnly: 'محفوظ في حسابك الخاص',
    requestTitle: 'جهّز طلبك',
    requestSubtitle: 'اكتب اللي نحتاجه بس، واختار البنوك',
    details: 'بياناتك الأساسية',
    nameLabel: 'الاسم الكامل',
    namePlaceholder: 'مثل ما تبي يطلع بالخطاب',
    emailLabel: 'البريد الإلكتروني (اختياري)',
    emailPlaceholder: 'name@example.com',
    nameHelp: 'لا تكتب رقم مدني ولا رقم حساب ولا كلمة سر.',
    bankTitle: 'اختار البنوك',
    bankHelp: 'القائمة فيها 10 بنوك محلية و10 فروع بنوك أجنبية مسجلة عند بنك الكويت المركزي. أنت ترسل كل خطاب بنفسك من القنوات الرسمية للبنك.',
    demoBankHelp: 'هذي بنوك وهمية للتجربة بس.',
    selected: 'بنك مختار',
    demoLettersReady: 'خطابات نورة كلها جاهزة',
    demoTrackerCta: 'شوف خطابات نورة في المتابعة',
    generate: (count: number) => `جهّز خطاباتي (${count})`,
    requestSaveCaption: 'بنطلب منك تسجيل سريع عشان نحفظ خطاباتك',
    saveProfile: 'احفظ وكمل',
    nameRequired: 'اكتب اسمك الكامل.',
    emailInvalid: 'اكتب إيميل صحيح أو خله فاضي.',
    bankRequired: 'اختار بنك واحد على الأقل.',
    saved: 'جهّزنا خطاباتك. أرسل كل خطاب بنفسك من القنوات الرسمية للبنك.',
    updateLetters: (count: number) => `حدّث خطاباتي (${count})`,
    viewExistingLetters: 'شوف خطاباتك في المتابعة',
    updatedLettersToast: 'تم تحديث خطاباتك ✓',
    loadingUserLetters: 'نحمّل خطاباتك...',
    openedByLabel: 'مين ممكن فتح لك الحساب؟',
    openedByPlaceholder: 'اختار (اختياري)',
    openedByOptions: {
      father: 'الأب',
      mother: 'الأم',
      grandfather: 'الجد',
      grandmother: 'الجدة',
      relative: 'قريب آخر',
      myself: 'أنا بنفسي',
      unsure: 'ما أدري',
    },
    sharesHintLabel: 'ممكن أحد اشترى لك أسهم، أو ورثت أسهم؟',
    sharesHintPlaceholder: 'اختار (اختياري)',
    sharesHintOptions: { yes: 'نعم', unsure: 'ما أدري', no: 'لا' },
    sharesCardPill: 'أسهم وأرباح',
    sharesCardTitle: 'ممكن عندك أرباح أسهم ما استلمتها؟',
    sharesCardText: 'إذا أحد اشترى لك أسهم وأنت صغير، أو ورثت أسهم، أرباحها ممكن تكون محفوظة باسمك. البنوك ما تشوفها، لأنها مسجلة عند الشركة الكويتية للمقاصة.',
    sharesCardSteps: [
      'كلم الشركة الكويتية للمقاصة واسألهم إذا فيه أسهم مسجلة باسمك، وتأكد شنو الأوراق المطلوبة.',
      'اشترك بخدمة التوزيعات الإلكترونية من تطبيق بنكك، عشان توصلك الأرباح على حسابك مباشرة.',
      'لأسهم الأطفال أو الورثة، اسأل المقاصة عن الإجراء الخاص فيها.',
    ],
    sharesCardLink: 'موقع المقاصة الرسمي',
    sharesCardSourceBefore: 'المصدر: الشركة الكويتية للمقاصة (',
    sharesCardSourceAfter: '). ذُخري لا يطّلع على سجلات الأسهم.',
    openedYearPrefix: 'فُتح',
    reportFoundTitle: 'الحسابات اللي انوجدت',
    reportAccountDetailsPrompt: 'أضف التفاصيل اللي عطاك إياها البنك (اختياري)',
    addAccountDetails: 'أضف التفاصيل',
    accountDetailsNotAdded: 'تفاصيل الحساب غير مضافة',
    accountHistoryNotRecorded: 'تفاصيل الفتح غير مسجلة',
    accountStatusNotRecorded: 'الحالة غير مسجلة',
    amountNotRecorded: 'المبلغ غير مسجل',
    claimStepsLink: 'شوف خطوات المطالبة',
    yearRangeLabel: 'تقريباً بأي سنة؟ (اختياري)',
    yearFromLabel: 'من',
    yearToLabel: 'إلى',
    yearSelectPlaceholder: 'اختار سنة',
    letterLanguageLabel: 'لغة الخطاب',
    arabicOption: 'العربية',
    englishOption: 'الإنجليزية',
    localBanksLabel: 'البنوك المحلية (10)',
    foreignBanksLabel: 'فروع البنوك الأجنبية (10)',
    demoLocalBanksLabel: 'بنوك تجريبية: المجموعة 1 (10)',
    demoForeignBanksLabel: 'بنوك تجريبية: المجموعة 2 (10)',
    selectAllBanks: 'حدد الكل',
    clearAllBanks: 'شيل التحديد',
    alreadyPrepared: 'خطابه جاهز',
    banksTitle: 'المتابعة',
    banksSubtitle: 'تابع خطاباتك، وسجّل إذا أرسلتها وشنو رد كل بنك.',
    noBanks: 'ما عندك خطابات تتابعها',
    noBanksText: 'جهّز خطاب لكل بنك تبي تراسله.',
    letter: 'الخطاب الجاهز',
    copy: 'نسخ',
    copied: 'نسخنا الخطاب',
    print: 'طباعة',
    markSent: 'علّمها انرسلت',
    sentToast: 'سجلنا الإرسال',
    notSent: 'ما انرسل',
    sentWaiting: 'بانتظار الرد',
    replyLabel: 'اختار رد البنك',
    pending: 'بانتظار الرد',
    found: 'انوجد حساب',
    none: 'ما فيه حساب',
    more: 'يطلبون معلومات',
    updated: 'حدّثنا الحالة',
    letterHint: 'اكتب رقمك المدني بخط يدك قبل ما ترسل، وتأكد من طلبات البنك وقناته الرسمية.',
    viewLetter: 'شوف الخطاب',
    hideLetter: 'إخفاء الخطاب',
    downloadAll: 'نزّل كل الخطابات',
    shortFound: 'انوجد حساب',
    shortWaiting: 'بانتظار الرد',
    shortMore: 'يطلبون معلومات',
    shortNone: 'ما فيه حساب',
    groupFound: 'انوجد حساب',
    groupMore: 'يطلبون معلومات',
    groupWaiting: 'بانتظار الرد',
    groupNone: 'ما فيه حساب',
    groupNotSent: 'ما انرسل',
    showUnsent: (count: number) => `عرض (${count})`,
    hideUnsent: 'إخفاء',
    showAllPending: (count: number) => `عرض الكل (${count})`,
    showFewerPending: 'عرض أقل',
    seeReport: 'شوف التقرير',
    demoMoreReplyExampleLabel: 'مثال:',
    demoMoreReplyExampleText: 'البنك طلب إثبات هوية. رد عليه من قناته الرسمية.',
    mobileReportSent: 'انرسل',
    mobileReportReplies: 'وصلت ردود',
    mobileReportWaiting: 'بانتظار',
    sentSummary: 'انرسلت',
    repliedSummary: 'ردّوا عليها',
    of: 'من',
    reportTitle: 'ملخص طلباتك',
    reportSubtitle: 'ملخص خاص باللي سجلته أنت. ما يأكد إن فيه فلوس أو إن لك حق فيها.',
    total: 'مجموع الخطابات',
    sentCount: 'انرسلت',
    foundCount: 'ردود تقول يمكن عندك حساب',
    noAccountCount: 'ردود تقول ما عندك حساب',
    pendingCount: 'بانتظار الرد',
    moreCount: 'يطلبون معلومات',
    foundListTitle: 'البنوك اللي قالت يمكن عندك حساب',
    foundListEmpty: 'ما فيه ردود تشير لحساب للحين.',
    nextTitle: 'إذا قال لك البنك إن ممكن عندك حساب',
    nextText: 'كلم البنك مباشرة من موقعه أو فرعه الرسمي، واسأل عن الأوراق والخطوات الحالية. لا ترسل أوراق حساسة من روابط ما تثق فيها.',
    nextSteps: [
      'كلم البنك من قناة رسمية تلقاها بنفسك.',
      'اسأل عن إثبات هويتك والأوراق المطلوبة وشلون تتأكد إن الحساب لك.',
      'لا تدفع لوسيط ولا تشارك كلمة سر أو رمز تأكيد.',
    ],
    safety: 'انتبه',
    safetyText: 'ذُخري أداة تنظيم مجانية بس. ما يضمن إنك تلقى حساب أو تسترجع فلوس، ولا يمثل أي بنك أو جهة حكومية. ما فيه أي دفع، ولا نرسل شي عنك.',
    footer: 'خيط يوصلك لحقّك',
    footerNote: 'لا تشارك أرقام الهوية أو الحسابات أو كلمات المرور هنا.',
    footerHow: 'كيف يشتغل في الواقع',
    footerPrivacy: 'الخصوصية',
    competitionPrefix: 'صُمم لمسابقة ',
    competitionName: 'UniCODE · Web with AI',
    competitionSuffix: '',
    howTitle: 'كيف يشتغل في الواقع',
    howSubtitle: 'ذُخري ينظّم طلبك ومتابعتك، وأنت اللي تتواصل مع البنوك.',
    howSteps: [
      'اكتب اسمك وبريدك مرة وحدة.',
      'ذُخري يجهّز خطاب لكل بنك، وخانة الرقم المدني تتركها فاضية وتكتبها بخط يدك.',
      'أرسل كل خطاب بنفسك من القناة الرسمية للبنك، وسجّل الرد في ذُخري.',
      'إذا قال البنك إن فيه حساب، تواصل معاه مباشرة عشان تتأكد وتعرف خطوات المطالبة.',
    ],
    privacyPageTitle: 'الخصوصية',
    privacyPageSubtitle: 'شلون نحمي بياناتك؟',
    privacyPoints: [
      'ما أحد غيرك يقدر يشوف أو يعدّل بياناتك',
      'ما نطلب ولا نحفظ رقمك المدني ولا رقم حسابك ولا أرقامك السرية.',
      'تقدر تحذف كل بياناتك بأي وقت من هالصفحة.',
    ],
    letterSubject: 'الموضوع: طلب التحقق من حساب مصرفي قديم محتمل',
    letterGreeting: 'السادة / فريق خدمة العملاء المحترمين،',
    letterBody: 'أرجو مساعدتي في التحقق مما إذا كان لديكم حساب مصرفي قديم مسجل باسمي، أو حساب سبق أن فُتح باسمي.',
    letterIdentity: 'الرقم المدني: ____________________________________ (يُستكمل بخط اليد)',
    letterRequest: 'يرجى إرشادي إلى إجراءات التحقق والمستندات المطلوبة عبر قنواتكم الرسمية. لن أرسل أي بيانات أو مستندات حساسة ما لم تطلبها الجهة المختصة بطريقة آمنة.',
    letterThanks: 'وتفضلوا بقبول فائق الاحترام،',
    letterName: 'الاسم:',
    letterContact: 'البريد الإلكتروني (اختياري):',
    letterDate: 'التاريخ:',
    letterChildBy: 'قد يكون الحساب قد فُتح لي في طفولتي من قبل',
    letterSelfContext: 'قد أكون فتحت الحساب بنفسي',
    letterUnsureContext: 'قد يكون الحساب قد فُتح لي، لكنني غير متأكد ممن فتحه',
    letterAround: 'تقريباً في',
    letterYearOnlyLead: 'قد يكون الحساب قد فُتح تقريباً في',
    relationshipSentenceLabels: {
      father: 'والدي',
      mother: 'والدتي',
      grandfather: 'جدي',
      grandmother: 'جدتي',
      relative: 'أحد أقاربي',
    },
    back: 'رجوع',
    reportCta: 'عرض الملخص',
    notFoundTitle: 'ما لقينا الصفحة',
    notFoundText: 'ما قدرنا نلقى هالصفحة.',
    authEyebrow: 'الحساب',
    authTitle: 'حسابك في ذُخري',
    authSubtitle: 'سوّ حساب أو سجّل دخولك',
    authTabCreate: 'سوّ حساب',
    authTabLogin: 'سجّل دخولك',
    authNameLabel: 'الاسم',
    authNamePlaceholder: 'الاسم الكامل',
    authEmailLabel: 'البريد الإلكتروني',
    authPasswordLabel: 'كلمة المرور',
    authPasswordPlaceholder: '6 حروف على الأقل',
    authCreateSubmit: 'سوّ حساب',
    authLoginSubmit: 'سجّل دخولك',
    authLoading: 'لحظة، نجهّز حسابك...',
    authNameRequired: 'اكتب اسمك.',
    authEmailRequired: 'اكتب إيميل صحيح.',
    authPasswordRequired: 'كلمة السر لازم تكون 6 حروف على الأقل.',
    authConfirmEmail: 'حسابك صار جاهز. أكّد إيميلك من الرسالة اللي وصلتك، وبعدها سجّل دخولك.',
    authWelcomeToast: 'حياك، سجلت دخولك بنجاح.',
    authCreatedToast: 'سوّيت حسابك بنجاح.',
    authLogout: 'سجّل خروجك',
    authLoggedOutToast: 'سجلت خروجك.',
    authNotConfigured: 'خدمة الحسابات مو مفعّلة الحين.',
    deleteDataTitle: 'حذف كل بياناتي',
    deleteDataButton: 'احذف كل بياناتي',
    deleteDataConfirmText: 'متأكد؟ بنحذف طلبك وحالات البنوك والحسابات المسجلة نهائياً، وما تقدر ترجعها.',
    deleteDataConfirmButton: 'إي، احذف كل بياناتي',
    deleteDataDeleting: 'نحذف بياناتك...',
    deleteDataCancel: 'إلغاء',
    deleteDataSuccess: 'حذفنا كل بياناتك المحفوظة.',
    deleteDataError: 'ما قدرنا نحذف بياناتك الحين. جرّب مرة ثانية.',
    foundAccountsHeading: 'تفاصيل الحسابات اللي انوجدت (اختياري)',
    addFoundAccount: 'أضف تفاصيل حساب',
    accountTypeLabel: 'نوع الحساب',
    accountTypePlaceholder: 'مثال: حساب توفير',
    yearOpenedLabel: 'سنة الفتح',
    accountStatusLabel: 'حالة الحساب',
    accountStatusPlaceholder: 'اختار الحالة',
    accountStatusOptions: { active: 'نشط', dormant: 'خامل', closed: 'مغلق' },
    balanceLabel: 'الرصيد (د.ك)',
    balancePlaceholder: '0.000',
    saveAccount: 'احفظ الحساب',
    saving: 'نحفظ...',
    danahFilledToast: 'دانة عبّت الخانات ✓',
    accountSaved: 'حفظنا تفاصيل الحساب.',
    accountDeleted: 'حذفنا سجل الحساب.',
    removeAccount: 'احذف',
    saveError: 'ما قدرنا نحفظ التغييرات الحين. جرّب مرة ثانية.',
    currencyKd: 'د.ك',
    sentOnLabel: 'أُرسل في',
    openedByPrefix: 'فتحه',
  },
  en: {
    navHome: 'Home',
    navRequest: 'My request',
    navBanks: 'Tracker',
    navReport: 'Report',
    navHow: 'How it works',
    navFuture: 'The future',
    waitingCountLabel: 'banks waiting for a reply',
    lang: 'العربية',
    pageTitle: "Dhukri | The thread back to what's yours",
    heroPill: "The thread back to what's yours",
    mobileHeroPill: 'KD 90 million forgotten in Kuwaiti banks',
    headline: 'What happened to my accounts?',
    homeSubtitle: 'Enter your details once, we prepare an official letter for every bank in Kuwait, and you track all replies in one place.',
    moneyMessage: "We never move money. We prepare the letters, and you send them through each bank's official channels",
    start: 'Start my search',
    startNow: 'Start your search now',
    demo: "See Noura's demo",
    demoBanner: "Noura's demo · fictional banks for illustration only",
    exitDemo: 'Exit demo',
    exitDemoShort: 'Exit',
    demoExitedToast: "You've left Noura's demo. You can start your request now.",
    demoReportCta: "See Noura's report",
    demoReportHeroTitle: '2 banks say Noura has an account',
    demoReportHeroAmount: 'KD 1,552.500',
    demoReportHeroNote: 'Fictional data for illustration only',
    futureBanner: 'Demo prototype · a simulation of Dhukri once connected to banks',
    futureCardTitle: 'See Dhukri in the future',
    futureSimulationBadge: 'Simulation',
    futureCardSubtitle: 'Simulation: how Dhukri works once connected to banks',
    statLead: 'Forgotten accounts in Kuwaiti banks total',
    statNumber: 'KD 90 million',
    statDesc: "Mostly accounts opened for children, and their owners don't know they exist.",
    statSource: 'Banking sources via Al-Rai / Arab Times, Dec 2023',
    trustPasswords: 'We never ask for bank passwords',
    trustMoney: 'We never move money',
    trustMade: 'Made for Kuwait',
    steps: ['Enter your details once', 'Send the ready letters and track the replies', 'See your report and claim your money'],
    stepText: [
      'We only use your name and email to save your request.',
      'A separate letter for every bank, with the ID field left blank for handwriting.',
      'Track every reply, then follow the bank’s steps to claim any eligible money.',
    ],
    inquiries: 'Your request',
    noInquiries: 'You haven’t started yet.',
    noInquiryText: 'Enter your details once and we’ll prepare a letter for every bank.',
    noBanksPreview: "Once you prepare your request, you'll see every bank's status right here.",
    noReportPreview: "Once you send your letters and log replies, you'll see your full summary and any found accounts here.",
    newRequest: 'Create a request',
    viewAll: 'View all',
    privacy: 'Your privacy comes first',
    privacyText: 'Your data is saved in your private account, and only you can see it. We never ask for a Civil ID, bank account number, or PIN.',
    profile: 'Your profile',
    profileEmpty: 'Your name is not added yet',
    localOnly: 'Saved in your private account',
    requestTitle: 'Prepare your request',
    requestSubtitle: 'Enter only what you need, then choose banks.',
    details: 'Your basic details',
    nameLabel: 'Full name',
    namePlaceholder: 'As you want it to appear on the letter',
    emailLabel: 'Email (optional)',
    emailPlaceholder: 'name@example.com',
    nameHelp: 'Do not enter an ID number, account details, or password.',
    bankTitle: 'Choose banks',
    bankHelp: "This list includes 10 local banks and 10 foreign bank branches listed by the Central Bank of Kuwait. You send each letter yourself through the bank's official channels.",
    demoBankHelp: 'These are fictional banks for the demo only.',
    selected: 'banks selected',
    demoLettersReady: "Noura's letters are all ready",
    demoTrackerCta: "See Noura's letters in Tracker",
    generate: (count: number) => `Prepare ${count} ${count === 1 ? 'letter' : 'letters'}`,
    requestSaveCaption: 'We’ll ask you to sign in briefly to save your letters.',
    saveProfile: 'Save and continue',
    nameRequired: 'Enter your full name.',
    emailInvalid: 'Enter a valid email address or leave it blank.',
    bankRequired: 'Select at least one bank.',
    saved: 'Your letters are ready. You send each letter yourself through the bank’s official channels.',
    updateLetters: (count: number) => `Update my letters (${count})`,
    viewExistingLetters: 'See my letters in Tracker',
    updatedLettersToast: 'Your letters were updated ✓',
    loadingUserLetters: 'Loading your letters...',
    openedByLabel: 'Who might have opened an account for you?',
    openedByPlaceholder: 'Choose an option (optional)',
    openedByOptions: {
      father: 'Father',
      mother: 'Mother',
      grandfather: 'Grandfather',
      grandmother: 'Grandmother',
      relative: 'Another relative',
      myself: 'Myself',
      unsure: 'Not sure',
    },
    sharesHintLabel: 'Could someone have bought you shares, or did you inherit shares?',
    sharesHintPlaceholder: 'Choose an option (optional)',
    sharesHintOptions: { yes: 'Yes', unsure: 'Not sure', no: 'No' },
    sharesCardPill: 'Shares & dividends',
    sharesCardTitle: 'Could you have unclaimed share dividends?',
    sharesCardText: 'If someone bought shares for you when you were young, or you inherited shares, their dividends may be held in your name. Banks cannot see them because they are registered with the Kuwait Clearing Company.',
    sharesCardSteps: [
      'Contact the Kuwait Clearing Company and ask whether any shares are registered in your name. Confirm which documents are required.',
      'Enroll in electronic dividend distribution through your bank’s app so dividends can be paid directly into your account.',
      'For children’s shares or inherited shares, ask the Clearing Company about the specific procedure.',
    ],
    sharesCardLink: 'Official Clearing Company website',
    sharesCardSourceBefore: 'Source: Kuwait Clearing Company (',
    sharesCardSourceAfter: '). Dhukri cannot access share records.',
    openedYearPrefix: 'Opened',
    reportFoundTitle: 'Accounts found',
    reportAccountDetailsPrompt: 'Add the details the bank gave you (optional)',
    addAccountDetails: 'Add details',
    accountDetailsNotAdded: 'Account details not added',
    accountHistoryNotRecorded: 'Opening details not recorded',
    accountStatusNotRecorded: 'Status not recorded',
    amountNotRecorded: 'Amount not recorded',
    claimStepsLink: 'View claim steps',
    yearRangeLabel: 'Roughly when? (optional)',
    yearFromLabel: 'From',
    yearToLabel: 'To',
    yearSelectPlaceholder: 'Select year',
    letterLanguageLabel: 'Letter language',
    arabicOption: 'Arabic',
    englishOption: 'English',
    localBanksLabel: 'Local banks (10)',
    foreignBanksLabel: 'Foreign bank branches (10)',
    demoLocalBanksLabel: 'Fictional banks — Group 1 (10)',
    demoForeignBanksLabel: 'Fictional banks — Group 2 (10)',
    selectAllBanks: 'Select all',
    clearAllBanks: 'Clear all',
    alreadyPrepared: 'Letter ready',
    banksTitle: 'Tracker',
    banksSubtitle: 'Track your letters and record when each bank replies.',
    noBanks: 'No letters to track',
    noBanksText: 'Prepare a letter for each bank you want to contact.',
    letter: 'Prepared letter',
    copy: 'Copy',
    copied: 'Letter copied',
    print: 'Print',
    markSent: 'Mark as sent',
    sentToast: 'Send recorded',
    notSent: 'Not sent',
    sentWaiting: 'Waiting',
    replyLabel: 'Record the bank’s reply',
    pending: 'Waiting',
    found: 'Found',
    none: 'No account',
    more: 'More info',
    updated: 'Status updated',
    letterHint: 'Fill the Civil ID blank by hand before sending. Check the bank’s requirements and official channel.',
    viewLetter: 'View letter',
    hideLetter: 'Hide letter',
    downloadAll: 'Download all letters',
    shortFound: 'Found',
    shortWaiting: 'Waiting',
    shortMore: 'More info',
    shortNone: 'No account',
    groupFound: 'Found account',
    groupMore: 'More information requested',
    groupWaiting: 'Waiting for reply',
    groupNone: 'No account',
    groupNotSent: 'Not sent',
    showUnsent: (count: number) => `Show (${count})`,
    hideUnsent: 'Hide',
    showAllPending: (count: number) => `Show all (${count})`,
    showFewerPending: 'Show less',
    seeReport: 'See report',
    demoMoreReplyExampleLabel: 'Example:',
    demoMoreReplyExampleText: 'The bank asked for proof of identity. Reply through its official channel.',
    mobileReportSent: 'Sent',
    mobileReportReplies: 'Replies',
    mobileReportWaiting: 'Waiting',
    sentSummary: 'sent',
    repliedSummary: 'replied',
    of: 'of',
    reportTitle: 'Your request summary',
    reportSubtitle: 'A private summary of what you recorded. It does not confirm money exists or that you can claim it.',
    total: 'Total letters',
    sentCount: 'Marked sent',
    foundCount: 'Replies indicating an account',
    noAccountCount: 'Replies with no account',
    pendingCount: 'Waiting for a reply',
    moreCount: 'More info',
    foundListTitle: 'Banks that reported a possible account',
    foundListEmpty: 'No replies indicating a possible account yet.',
    nextTitle: 'If a bank says an account may exist',
    nextText: 'Contact the bank directly using its official website or branch to learn current documents and procedures. Never send sensitive documents through untrusted links.',
    nextSteps: [
      'Contact the bank through an official channel you find independently.',
      'Ask about identity verification, required documents, and how to prove your entitlement.',
      'Do not pay an intermediary or share a password or verification code.',
    ],
    safety: 'Please note',
    safetyText: 'Dhukri is a free organizing tool only. It cannot guarantee an account or recovery of money, and is not a bank or government service. No payment or automatic sending is involved.',
    footer: "The thread back to what's yours",
    footerNote: 'Do not share ID numbers, account numbers, or passwords here.',
    footerHow: 'How it works for real',
    footerPrivacy: 'Privacy',
    competitionPrefix: 'Built for the ',
    competitionName: 'UniCODE · Web with AI',
    competitionSuffix: ' competition',
    howTitle: 'How it works for real',
    howSubtitle: 'Dhukri organizes your request and tracking; you contact the banks yourself.',
    howSteps: [
      'Enter your name and optional email once.',
      'Dhukri prepares a letter for every bank. Leave the Civil ID blank and fill it in by hand.',
      'Send each letter yourself through the bank’s official channel, then record the reply in Dhukri.',
      'If a bank reports a possible account, contact it directly to verify ownership and claim steps.',
    ],
    privacyPageTitle: 'Privacy',
    privacyPageSubtitle: 'How your data is protected',
    privacyPoints: [
      'Your data is saved in your private account, and only you can see it.',
      'No other user can see or change your data',
      'We never ask for or store Civil ID numbers, bank account numbers, or bank PINs.',
      'You can delete all of your saved data at any time from this page.',
    ],
    letterSubject: 'Request to check for a possible old bank account',
    letterGreeting: 'Dear Customer Service Team,',
    letterBody: 'Please help me check whether an old bank account may be registered in my name, or whether I may have opened an account in the past.',
    letterIdentity: 'Civil ID: ____________________________________ (to be completed by hand)',
    letterRequest: 'Please guide me to your official verification procedure and required documents. I will not send sensitive details or documents with this letter unless requested securely by the appropriate team.',
    letterThanks: 'Sincerely,',
    letterName: 'Name:',
    letterContact: 'Email (optional):',
    letterDate: 'Date:',
    letterChildBy: 'The account may have been opened for me as a child by',
    letterSelfContext: 'I may have opened the account myself',
    letterUnsureContext: 'The account may have been opened for me, but I am not sure who opened it',
    letterAround: 'around',
    letterYearOnlyLead: 'The account may have been opened around',
    relationshipSentenceLabels: {
      father: 'my father',
      mother: 'my mother',
      grandfather: 'my grandfather',
      grandmother: 'my grandmother',
      relative: 'another relative',
    },
    back: 'Back',
    reportCta: 'View summary',
    notFoundTitle: 'Page not found',
    notFoundText: 'We could not find that page.',
    authEyebrow: 'Account',
    authTitle: 'Your Dhukri account',
    authSubtitle: 'Create an account or sign in',
    authTabCreate: 'Create account',
    authTabLogin: 'Log in',
    authNameLabel: 'Name',
    authNamePlaceholder: 'Full name',
    authEmailLabel: 'Email',
    authPasswordLabel: 'Password',
    authPasswordPlaceholder: 'At least 6 characters',
    authCreateSubmit: 'Create account',
    authLoginSubmit: 'Log in',
    authLoading: 'Please wait...',
    authNameRequired: 'Enter your name.',
    authEmailRequired: 'Enter a valid email address.',
    authPasswordRequired: 'Enter a password of at least 6 characters.',
    authConfirmEmail: 'Your account was created. Please check your email to confirm your address, then log in.',
    authWelcomeToast: 'Logged in successfully',
    authCreatedToast: 'Account created successfully',
    authLogout: 'Log out',
    authLoggedOutToast: 'Logged out',
    authNotConfigured: 'Account service is not configured right now.',
    deleteDataTitle: 'Delete all my data',
    deleteDataButton: 'Delete all my data',
    deleteDataConfirmText: 'Are you sure? This permanently deletes your request details, bank statuses, and saved found accounts. This cannot be undone.',
    deleteDataConfirmButton: 'Yes, delete all my data',
    deleteDataDeleting: 'Deleting...',
    deleteDataCancel: 'Cancel',
    deleteDataSuccess: 'All your saved data has been deleted',
    deleteDataError: 'Could not delete your data right now. Please try again.',
    foundAccountsHeading: 'Found account details (optional)',
    addFoundAccount: 'Add account details',
    accountTypeLabel: 'Account type',
    accountTypePlaceholder: 'Example: Savings',
    yearOpenedLabel: 'Year opened',
    accountStatusLabel: 'Account status',
    accountStatusPlaceholder: 'Select a status',
    accountStatusOptions: { active: 'Active', dormant: 'Dormant', closed: 'Closed' },
    balanceLabel: 'Balance (KD)',
    balancePlaceholder: '0.000',
    saveAccount: 'Save account',
    saving: 'Saving...',
    danahFilledToast: 'Danah filled the fields ✓',
    accountSaved: 'Account details saved',
    accountDeleted: 'Account entry removed',
    removeAccount: 'Remove',
    saveError: 'Could not save changes. Please try again.',
    currencyKd: 'KD',
    sentOnLabel: 'Sent on',
    openedByPrefix: 'Opened by',
  },
};

function getFirstName(user: User | null, profileName: string): string {
  const full = profileName.trim() || String(user?.user_metadata?.full_name || '').trim();
  if (full) return full.split(/\s+/)[0];
  const email = user?.email || '';
  return email.includes('@') ? email.split('@')[0] : '';
}

function formatBalance(raw: string, lang: Lang): string {
  const n = Number(raw);
  if (Number.isNaN(n)) return raw;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(n);
  return lang === 'ar' ? `${formatted} د.ك` : `KD ${formatted}`;
}

function arabicReplySummary(count: number): ReactNode {
  if (count === 0) return 'ما وصل أي رد';
  if (count === 1) return 'وصل رد واحد';
  if (count === 2) return 'وصلوا ردّين';
  if (count <= 10) return <>وصلت <span dir="ltr">{count}</span> ردود</>;
  return <>وصل <span dir="ltr">{count}</span> رد</>;
}

function arabicSentSummary(sentCount: number, totalCount: number): ReactNode {
  let sentPhrase: ReactNode;
  if (sentCount === 0) sentPhrase = 'ما انرسل أي خطاب';
  else if (sentCount === 1) sentPhrase = 'انرسل خطاب واحد';
  else if (sentCount === 2) sentPhrase = 'انرسل خطابين';
  else if (sentCount <= 10) sentPhrase = <>انرسلت <span dir="ltr">{sentCount}</span> خطابات</>;
  else sentPhrase = <>انرسل <span dir="ltr">{sentCount}</span> خطاب</>;
  return <>{sentPhrase} من <span dir="ltr">{totalCount}</span></>;
}

function makeLetter(bank: BankInfo, p: Profile): string {
  const person = p.name || '____________________________';
  const contact = p.email || '____________________________';
  const letterCopy = copy[p.letterLanguage];
  const yearRange = p.yearFrom && p.yearTo
    ? `${p.yearFrom} ${p.letterLanguage === 'ar' ? 'إلى' : 'to'} ${p.yearTo}`
    : p.yearFrom
      ? `${p.yearFrom} ${p.letterLanguage === 'ar' ? 'أو بعد ذلك' : 'or later'}`
      : p.yearTo
        ? `${p.yearTo} ${p.letterLanguage === 'ar' ? 'أو قبل ذلك' : 'or earlier'}`
        : '';
  const labels = letterCopy.relationshipSentenceLabels as Partial<Record<OpenedBy, string>>;
  let contextSentence = '';
  if (p.openedBy === 'myself') contextSentence = letterCopy.letterSelfContext;
  else if (p.openedBy === 'unsure') contextSentence = letterCopy.letterUnsureContext;
  else if (p.openedBy) contextSentence = `${letterCopy.letterChildBy} ${labels[p.openedBy]}.`;
  if (p.openedBy === 'unsure' && yearRange) {
    contextSentence = p.letterLanguage === 'ar'
      ? `${letterCopy.letterYearOnlyLead} ${yearRange}، لكنني غير متأكد ممن فتحه.`
      : `${letterCopy.letterYearOnlyLead} ${yearRange}, but I am not sure who opened it.`;
  } else if (yearRange) {
    contextSentence = contextSentence
      ? `${contextSentence.replace(/[.!؟。]$/, '')}${p.letterLanguage === 'ar' ? '،' : ','} ${letterCopy.letterAround} ${yearRange}.`
      : `${letterCopy.letterYearOnlyLead} ${yearRange}.`;
  } else if (contextSentence && !/[.!؟。]$/.test(contextSentence)) {
    contextSentence += '.';
  }
  const lines = [
    p.letterLanguage === 'ar' ? bank.ar : bank.en,
    '',
    letterCopy.letterSubject,
    letterCopy.letterGreeting,
    letterCopy.letterBody,
    ...(contextSentence ? [contextSentence] : []),
    letterCopy.letterIdentity,
    letterCopy.letterRequest,
    letterCopy.letterThanks,
    `${letterCopy.letterName} ${person}`,
    `${letterCopy.letterContact} ${contact}`,
    `${letterCopy.letterDate} ____________________`,
  ];
  return lines.join('\n');
}

function Logo({ lang }: { lang: Lang }) {
  return (
    <Link href="/" className="brand" data-testid="link-brand-home" aria-label={lang === 'ar' ? 'شاشة البداية لذُخري' : 'Dhukri start screen'}>
      <img className="brand-logo" src="/assets/dhukri-header-dark.png" alt="ذُخري" />
    </Link>
  );
}

function Sadu() {
  return (
    <div className="sadu" aria-hidden="true">
      <svg width="100%" height="10" preserveAspectRatio="none" viewBox="0 0 160 10">
        <defs>
          <pattern id="sadu-pattern" width="32" height="10" patternUnits="userSpaceOnUse">
            <path d="M0 5h4L8 1l4 4h4l4 4 4-4h4l4-4 4 4" fill="none" stroke="#e0c17d" strokeWidth=".75" />
          </pattern>
        </defs>
        <rect width="100%" height="10" fill="url(#sadu-pattern)" />
      </svg>
    </div>
  );
}

function Shell({
  lang,
  setLang,
  waitingCount,
  notice,
  user,
  firstName,
  isDemoMode,
  onExitDemo,
  onLogout,
  children,
}: {
  lang: Lang;
  setLang: (v: Lang) => void;
  waitingCount: number;
  notice: string;
  user: User | null;
  firstName: string;
  isDemoMode: boolean;
  onExitDemo: () => void;
  onLogout: () => void;
  children: ReactNode;
}) {
  const t = copy[lang];
  const [path] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [path, user]);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointer = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  const desktopNav = [
    { href: '/', label: t.navHome },
    { href: '/request', label: t.navRequest },
    { href: '/banks', label: t.navBanks },
    { href: '/report', label: t.navReport },
    { href: '/how-it-works', label: t.navHow },
    { href: '/future', label: t.navFuture },
  ];

  const mobileNav = [
    { href: '/', label: t.navHome, icon: <House size={19} /> },
    { href: '/request', label: t.navRequest, icon: <Clipboard size={19} /> },
    { href: '/banks', label: t.navBanks, icon: <Banknote size={19} /> },
    { href: '/report', label: t.navReport, icon: <FileText size={19} /> },
  ];

  const isFutureRoute = path === '/future';
  const showMobileNav = path !== '/login' && !isFutureRoute;

  return (
    <div className={`app-shell ${showMobileNav ? 'has-mobile-nav' : ''}`} dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang}>
      <header className="site-header">
        <div className="header-inner">
          <div className="header-top">
            <Logo lang={lang} />
            <nav className="desktop-nav" aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}>
              {desktopNav.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className={`desktop-nav-link ${path === href ? 'active' : ''}`}
                  aria-current={path === href ? 'page' : undefined}
                  aria-label={href === '/banks' && waitingCount > 0 ? `${label}, ${waitingCount} ${t.waitingCountLabel}` : label}
                  data-testid={`link-desktop-nav-${href === '/' ? 'home' : href.slice(1)}`}
                >
                  <span>{label}</span>
                  {href === '/banks' && waitingCount > 0 && (
                    <span className="nav-badge nav-badge-tab" aria-hidden="true" dir="ltr">
                      {waitingCount}
                    </span>
                  )}
                </Link>
              ))}
            </nav>
            <div className="header-tools">
              {user && !isDemoMode && (
                <div className="account-menu" ref={menuRef}>
                  <button
                    type="button"
                    className="account-trigger"
                    onClick={() => setMenuOpen((o) => !o)}
                    aria-expanded={menuOpen}
                    aria-haspopup="menu"
                    data-testid="button-account-menu"
                  >
                    <UserIcon size={14} aria-hidden="true" />
                    <span>{firstName}</span>
                    <ChevronDown size={13} aria-hidden="true" />
                  </button>
                  {menuOpen && (
                    <div className="account-dropdown" role="menu" data-testid="menu-account-dropdown">
                      {user.email && <div className="account-dropdown-name">{user.email}</div>}
                      <button
                        type="button"
                        role="menuitem"
                        className="account-dropdown-item"
                        onClick={() => {
                          setMenuOpen(false);
                          onLogout();
                        }}
                        data-testid="button-logout"
                      >
                        <LogOut size={14} aria-hidden="true" />
                        <span>{t.authLogout}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
              <button
                className="lang-switch"
                lang={lang === 'ar' ? 'en' : 'ar'}
                onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
                data-testid="button-language"
              >
                {t.lang}
              </button>
            </div>
          </div>
          {showMobileNav && (
            <nav className="nav mobile-bottom-nav" aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}>
              {mobileNav.map(({ href, label, icon }) => (
                <Link
                  key={href}
                  href={href}
                  className={`nav-link ${path === href ? 'active' : ''}`}
                  aria-current={path === href ? 'page' : undefined}
                  aria-label={href === '/banks' && waitingCount > 0 ? `${label}, ${waitingCount} ${t.waitingCountLabel}` : label}
                  data-testid={`link-nav-${href === '/' ? 'home' : href.slice(1)}`}
                >
                  <span className="nav-icon" aria-hidden="true">
                    {icon}
                    {href === '/banks' && waitingCount > 0 && <span className="nav-badge nav-badge-icon" dir="ltr">{waitingCount}</span>}
                  </span>
                  <span className="nav-label">{label}</span>
                </Link>
              ))}
            </nav>
          )}
        </div>
        <Sadu />
      </header>
      {isFutureRoute ? (
        <div className="demo-gold-banner" role="status" data-testid="banner-future-simulation">
          <Sparkles size={15} aria-hidden="true" />
          <span className="demo-future-banner-text">{t.futureBanner}</span>
        </div>
      ) : (
        isDemoMode &&
        path !== '/' && (
          <div className="demo-gold-banner" role="status" data-testid="banner-noura-demo">
            <span className="demo-banner-text">
              <Sparkles size={15} aria-hidden="true" />
              <span>{t.demoBanner}</span>
            </span>
            <button type="button" className="demo-exit-link" onClick={onExitDemo} data-testid="button-exit-demo">
              <span className="demo-exit-desktop">{t.exitDemo}</span>
              <span className="demo-exit-mobile">{t.exitDemoShort}</span>
            </button>
          </div>
        )
      )}
      {notice && (
        <div className="toast-message" role="status" aria-live="polite" data-testid="status-toast">
          {notice}
        </div>
      )}
      <main className={`main ${['/report', '/banks', '/request', '/future'].includes(path) ? 'main-narrow' : ''}`}>
        {children}
      </main>
      <Sadu />
      {!isFutureRoute && (
        <footer className="site-footer">
          <div className="footer-inner">
            <div className="footer-brand-block">
              <span className="footer-brand">
                {lang === 'ar' ? (
                  <>
                    ذُخري · <span lang="en">DHUKRI</span>
                  </>
                ) : (
                  <>
                    <span lang="ar">ذُخري</span> · DHUKRI
                  </>
                )}
              </span>
              <div className="footer-tagline">{t.footer}</div>
              <div className="footer-links">
                <Link href="/how-it-works" data-testid="link-footer-how">
                  {t.footerHow}
                </Link>
                <Link href="/privacy" data-testid="link-footer-privacy">
                  {t.footerPrivacy}
                </Link>
              </div>
              <div className="footer-competition">
                {t.competitionPrefix}
                <span lang="en" dir="ltr">
                  {t.competitionName}
                </span>
                {t.competitionSuffix}
              </div>
            </div>
            <div className="footer-disclaimer">
              {t.footerNote} {t.moneyMessage}
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

function PageHead({
  eyebrow,
  title,
  subtitle,
  onBack,
  backLabel,
  rtl = false,
}: {
  eyebrow?: string;
  title: string;
  subtitle: string;
  onBack?: () => void;
  backLabel?: string;
  rtl?: boolean;
}) {
  return (
    <div className="page-head">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      {onBack ? (
        <div className="page-title-row" dir={rtl ? 'rtl' : 'ltr'}>
          <button
            type="button"
            className="page-back-button"
            onClick={onBack}
            aria-label={backLabel || 'Back'}
            data-testid="button-page-back"
          >
            {rtl ? <ArrowRight size={18} /> : <ArrowLeft size={18} />}
          </button>
          <h1 className="page-title">{title}</h1>
        </div>
      ) : (
        <h1 className="page-title">{title}</h1>
      )}
      <p className="page-subtitle">{subtitle}</p>
    </div>
  );
}

function BankBadge({ bank, rtl }: { bank: BankInfo; rtl: boolean }) {
  return (
    <div className="bank-badge" aria-hidden="true">
      {rtl ? bank.initialAr : bank.initialEn}
    </div>
  );
}

const emptyProfile: Profile = {
  name: '',
  email: '',
  openedBy: '',
  sharesHint: '',
  yearFrom: '',
  yearTo: '',
  letterLanguage: 'ar',
};

function Workspace() {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      return localStorage.getItem('dhukri-language') === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });
  const setLang = (v: Lang) => {
    setLangState(v);
    try {
      localStorage.setItem('dhukri-language', v);
    } catch {
      /* language preference is optional */
    }
  };

  const initialDemo = readDemoSession();
  const [user, setUser] = useState<User | null>(null);
  const [loadedUserDataId, setLoadedUserDataId] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => initialDemo !== null);
  const [profile, setProfile] = useState<Profile>(() => initialDemo?.profile ?? emptyProfile);
  const [inquiries, setInquiries] = useState<Inquiry[]>(() => initialDemo?.inquiries ?? []);
  const [foundAccounts, setFoundAccounts] = useState<FoundAccount[]>(() => initialDemo?.foundAccounts ?? []);

  const [requestName, setRequestName] = useState('');
  const [requestEmail, setRequestEmail] = useState('');
  const [requestOpenedBy, setRequestOpenedBy] = useState<OpenedBy | ''>('');
  const [requestSharesHint, setRequestSharesHint] = useState<SharesHint | ''>('');
  const [requestYearFrom, setRequestYearFrom] = useState('');
  const [requestYearTo, setRequestYearTo] = useState('');
  const [requestLanguage, setRequestLanguage] = useState<Lang | null>(null);
  const [danahGlowFields, setDanahGlowFields] = useState({
    openedBy: false,
    sharesHint: false,
    yearFrom: false,
    yearTo: false,
  });
  const [selectedBanks, setSelectedBanks] = useState<string[]>(() =>
    (initialDemo ? demoBanks : realBanks)
      .filter((bank) => !(initialDemo?.inquiries ?? []).some((inquiry) => inquiry.bankId === bank.id))
      .map((bank) => bank.id),
  );
  const [formErrors, setFormErrors] = useState<Partial<Record<'name' | 'email' | 'banks', string>>>({});
  const [savingRequest, setSavingRequest] = useState(false);

  const [notice, setNotice] = useState('');
  const [printingId, setPrintingId] = useState<string | null>(null);
  const [expandedBankId, setExpandedBankId] = useState<string | null>(null);
  const [openLetterId, setOpenLetterId] = useState<string | null>(null);
  const [showUnsentBanks, setShowUnsentBanks] = useState(false);
  const [showAllPendingBanks, setShowAllPendingBanks] = useState(false);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingData, setDeletingData] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const noticeTimerRef = useRef<number | null>(null);
  const danahGlowTimerRef = useRef<number | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const banksSectionRef = useRef<HTMLDivElement>(null);
  const requestFormRef = useRef<HTMLFormElement>(null);
  const isDemoModeRef = useRef(isDemoMode);
  isDemoModeRef.current = isDemoMode;

  const [path, setPath] = useLocation();
  const routeHistoryRef = useRef<string[]>([]);
  const trackedPathRef = useRef(path);
  const t = copy[lang];
  const rtl = lang === 'ar';

  const activeBanks = isDemoMode ? demoBanks : realBanks;
  const sortInquiriesByBankOrder = (items: Inquiry[]) => {
    const order = new Map(activeBanks.map((bank, index) => [bank.id, index] as const));
    return [...items].sort(
      (a, b) => (order.get(a.bankId) ?? Number.MAX_SAFE_INTEGER) - (order.get(b.bankId) ?? Number.MAX_SAFE_INTEGER),
    );
  };

  const bankById = useCallback(
    (id: string): BankInfo => {
      const found =
        activeBanks.find((b) => b.id === id) ||
        realBanks.find((b) => b.id === id) ||
        demoBanks.find((b) => b.id === id);
      if (found) return found;
      return {
        id,
        en: id,
        ar: id,
        initialEn: id.slice(0, 1).toUpperCase() || 'B',
        initialAr: id.slice(0, 1) || 'ب',
      };
    },
    [activeBanks],
  );

  // Persist Noura demo state in sessionStorage (never Supabase)
  useEffect(() => {
    if (isDemoMode) {
      writeDemoSession({ profile, inquiries, foundAccounts });
    }
  }, [isDemoMode, profile, inquiries, foundAccounts]);

  const goBack = () => {
    const previousPath = routeHistoryRef.current.pop() || '/';
    trackedPathRef.current = previousPath;
    setPath(previousPath);
  };

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice('');
      noticeTimerRef.current = null;
    }, 3000);
  }, []);

  const hydrateFromSupabase = useCallback(async (activeUser: User) => {
    setLoadedUserDataId(null);
    try {
      const data = await loadUserData(activeUser.id);
      if (isDemoModeRef.current) return;

      const metaName = String(activeUser.user_metadata?.full_name || '').trim();
      const loadedProfile: Profile = data.request
        ? {
            name: data.request.full_name || metaName,
            email: data.request.contact_email || '',
            openedBy: data.request.opened_by || '',
            sharesHint: data.request.shares_hint || '',
            yearFrom: data.request.year_from != null ? String(data.request.year_from) : '',
            yearTo: data.request.year_to != null ? String(data.request.year_to) : '',
            letterLanguage: data.request.letter_language || 'ar',
          }
        : {
            ...emptyProfile,
            name: metaName,
            email: activeUser.email || '',
          };

      setProfile(loadedProfile);
      setRequestName(loadedProfile.name);
      setRequestEmail(loadedProfile.email);
      setRequestOpenedBy(loadedProfile.openedBy);
      setRequestSharesHint(loadedProfile.sharesHint);
      setRequestYearFrom(loadedProfile.yearFrom);
      setRequestYearTo(loadedProfile.yearTo);
      setRequestLanguage(loadedProfile.name ? loadedProfile.letterLanguage : null);
      const bankOrder = new Map(realBanks.map((b, i) => [b.id, i]));
      const sortedRows = [...data.bankRequests].sort(
        (a, b) => (bankOrder.get(a.bank_key) ?? 999) - (bankOrder.get(b.bank_key) ?? 999),
      );
      setInquiries(
        sortedRows.map((row) => {
          const bank = realBanks.find((b) => b.id === row.bank_key) || {
            id: row.bank_key,
            en: row.bank_name_en,
            ar: row.bank_name_ar,
            initialEn: (row.bank_name_en || 'B').slice(0, 1).toUpperCase(),
            initialAr: (row.bank_name_ar || 'ب').slice(0, 1),
          };
          const mapped = fromDbStatus(row.status);
          return {
            id: row.id,
            bankId: row.bank_key,
            letter: makeLetter(bank, loadedProfile),
            letterLanguage: loadedProfile.letterLanguage,
            sent: mapped.sent,
            sentAt: row.sent_at,
            reply: mapped.reply,
          };
        }),
      );
      setFoundAccounts(data.foundAccounts);
      setLoadedUserDataId(activeUser.id);
    } catch {
      /* Tables may not exist yet before the user runs supabase/setup.sql */
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const nextUser = data.session?.user ?? null;
      setUser(nextUser);
      if (!nextUser) setLoadedUserDataId(null);
      if (nextUser && !isDemoModeRef.current) {
        void hydrateFromSupabase(nextUser);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        if (!isDemoModeRef.current) {
          void hydrateFromSupabase(nextUser);
        }
      } else if (!isDemoModeRef.current) {
        setLoadedUserDataId(null);
        setProfile(emptyProfile);
        setInquiries([]);
        setFoundAccounts([]);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [hydrateFromSupabase]);

  useEffect(() => {
    document.title = t.pageTitle;
    document.documentElement.lang = lang;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
  }, [lang, rtl, t.pageTitle]);

  useLayoutEffect(() => {
    const frame = window.requestAnimationFrame(() => window.scrollTo(0, 0));
    setConfirmDeleteOpen(false);
    setDeleteError('');
    setExpandedBankId(null);
    setOpenLetterId(null);
    return () => window.cancelAnimationFrame(frame);
  }, [path]);

  useLayoutEffect(() => {
    if (path !== '/request' || !user) return;
    clearDemoSession();
    if (!isDemoMode && loadedUserDataId === user.id) return;
    isDemoModeRef.current = false;
    if (isDemoMode) setIsDemoMode(false);
    setLoadedUserDataId(null);
    setProfile(emptyProfile);
    setInquiries([]);
    setFoundAccounts([]);
    void hydrateFromSupabase(user);
  }, [path, user, isDemoMode, loadedUserDataId, hydrateFromSupabase]);

  useEffect(() => {
    if (path === '/request' && user && !isDemoMode) clearDemoSession();
  }, [path, user, isDemoMode]);

  useEffect(() => {
    if (path !== trackedPathRef.current) {
      routeHistoryRef.current.push(trackedPathRef.current);
      trackedPathRef.current = path;
    }
  }, [path]);

  useEffect(() => {
    const invalidTarget = formErrors.name
      ? nameInputRef.current
      : formErrors.email
        ? emailInputRef.current
        : formErrors.banks
          ? banksSectionRef.current
          : null;
    if (invalidTarget) {
      invalidTarget.scrollIntoView({ behavior: 'smooth', block: 'center' });
      invalidTarget.focus({ preventScroll: true });
    }
  }, [formErrors]);

  useEffect(() => {
    if (path === '/request') {
      setRequestName(profile.name);
      setRequestEmail(profile.email);
      setRequestOpenedBy(profile.openedBy);
      setRequestSharesHint(profile.sharesHint || '');
      setRequestYearFrom(profile.yearFrom);
      setRequestYearTo(profile.yearTo);
      setRequestLanguage(profile.name ? profile.letterLanguage : null);
      setSelectedBanks(activeBanks.map((bank) => bank.id));
      setFormErrors({});
    }
  }, [path, profile, inquiries, activeBanks]);

  // Keep demo letters and demo labels localized if user toggles AR/EN while in demo mode
  useEffect(() => {
    if (!isDemoMode) return;
    setProfile((prev) => {
      const updated: Profile = {
        ...prev,
        name: lang === 'ar' ? 'نورة العبدالله' : 'Noura Al-Abdullah',
        letterLanguage: lang,
      };
      setInquiries((old) =>
        old.map((q) => ({
          ...q,
          letterLanguage: lang,
          letter: makeLetter(bankById(q.bankId), updated),
        })),
      );
      return updated;
    });
    setFoundAccounts((old) =>
      old.map((acc) => {
        if (acc.id === 'demo-found-1') {
          return { ...acc, accountType: lang === 'ar' ? 'حساب توفير للأطفال' : 'Children’s savings account' };
        }
        if (acc.id === 'demo-found-2') {
          return { ...acc, accountType: lang === 'ar' ? 'حساب توفير' : 'Savings account' };
        }
        return acc;
      }),
    );
  }, [lang, isDemoMode, bankById]);

  useEffect(
    () => () => {
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
      if (danahGlowTimerRef.current !== null) window.clearTimeout(danahGlowTimerRef.current);
    },
    [],
  );

  const statusLabel = (state: Reply) => ({ pending: t.pending, found: t.found, none: t.none, more: t.more }[state]);

  const handleMarkSent = async (item: Inquiry) => {
    const now = new Date().toISOString();
    setInquiries((old) => old.map((q) => (q.id === item.id ? { ...q, sent: true, sentAt: now } : q)));
    showNotice(t.sentToast);
    if (user && !isDemoMode) {
      try {
        await updateBankRequestStatus(user.id, item.id, toDbStatus(true, item.reply), now);
      } catch {
        showNotice(t.saveError);
      }
    }
  };

  const handleUpdateReply = async (item: Inquiry, reply: Reply) => {
    setInquiries((old) => old.map((q) => (q.id === item.id ? { ...q, reply } : q)));
    showNotice(t.updated);
    if (user && !isDemoMode) {
      try {
        await updateBankRequestStatus(user.id, item.id, toDbStatus(item.sent, reply));
      } catch {
        showNotice(t.saveError);
      }
    }
  };

  const handleAddFoundAccount = async (input: {
    bankRequestId: string;
    accountType: string;
    openedBy: OpenedBy | '';
    yearOpened: string;
    accountStatus: AccountStatus;
    balance: string;
  }): Promise<boolean> => {
    if (user && !isDemoMode) {
      try {
        const created = await insertFoundAccount(user.id, input);
        setFoundAccounts((old) => [...old, created]);
        showNotice(t.accountSaved);
        return true;
      } catch {
        showNotice(t.saveError);
        return false;
      }
    }
    const localAcc: FoundAccount = {
      id: `local-acc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      bankRequestId: input.bankRequestId,
      accountType: input.accountType.trim(),
      openedBy: input.openedBy,
      yearOpened: input.yearOpened,
      accountStatus: input.accountStatus,
      balance: input.balance.trim(),
      createdAt: new Date().toISOString(),
    };
    setFoundAccounts((old) => [...old, localAcc]);
    showNotice(t.accountSaved);
    return true;
  };

  const handleDeleteFoundAccount = async (foundAccountId: string) => {
    setFoundAccounts((old) => old.filter((acc) => acc.id !== foundAccountId));
    if (user && !isDemoMode) {
      try {
        await deleteFoundAccount(user.id, foundAccountId);
        showNotice(t.accountDeleted);
      } catch {
        showNotice(t.saveError);
      }
    } else {
      showNotice(t.accountDeleted);
    }
  };

  const exitDemo = () => {
    clearDemoSession();
    setIsDemoMode(false);
    isDemoModeRef.current = false;
    setExpandedBankId(null);
    setOpenLetterId(null);
    if (user) {
      void hydrateFromSupabase(user);
    } else {
      setProfile(emptyProfile);
      setInquiries([]);
      setFoundAccounts([]);
    }
    setPath('/');
    showNotice(t.demoExitedToast);
  };

  const handleLogout = async () => {
    clearDemoSession();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setIsDemoMode(false);
    isDemoModeRef.current = false;
    setLoadedUserDataId(null);
    setProfile(emptyProfile);
    setInquiries([]);
    setFoundAccounts([]);
    showNotice(t.authLoggedOutToast);
    setPath('/');
  };

  const handleDeleteAllData = async () => {
    if (!user) return;
    setDeletingData(true);
    setDeleteError('');
    try {
      await deleteAllUserData(user.id);
      const metaName = String(user.user_metadata?.full_name || '').trim();
      setProfile({ ...emptyProfile, name: metaName, email: user.email || '' });
      setInquiries([]);
      setFoundAccounts([]);
      setConfirmDeleteOpen(false);
      showNotice(t.deleteDataSuccess);
    } catch {
      setDeleteError(t.deleteDataError);
    } finally {
      setDeletingData(false);
    }
  };

  const copyLetter = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showNotice(t.copied);
    } catch {
      showNotice(rtl ? 'ما قدرنا ننسخ الخطاب. حدده وانسخه بنفسك.' : 'Copy unavailable. Select and copy the letter manually.');
    }
  };

  const printLetter = (id: string) => {
    setPrintingId(id);
    window.setTimeout(() => {
      window.print();
      setPrintingId(null);
    }, 120);
  };

  const downloadAllLetters = () => {
    const content = inquiries
      .map((item) => `${item.letterLanguage === 'ar' ? bankById(item.bankId).ar : bankById(item.bankId).en}\n${item.letter}`)
      .join('\n\n----------------------------------------\n\n');
    const blob = new Blob([`\uFEFF${content}`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'dhukri-requests.txt';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const statusFor = (item: Inquiry) => {
    if (!item.sent) return { label: t.notSent, kind: 'not-sent' };
    if (item.reply === 'pending') return { label: t.sentWaiting, kind: 'waiting' };
    return { label: statusLabel(item.reply), kind: item.reply };
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat(rtl ? 'ar-KW-u-nu-latn' : 'en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
        .format(new Date(iso))
        .replace(/[\u200E\u200F]/g, '');
    } catch {
      return iso.slice(0, 10);
    }
  };

  const startSearch = () => {
    clearDemoSession();
    if (user) {
      if (isDemoMode) {
        setIsDemoMode(false);
        isDemoModeRef.current = false;
        setLoadedUserDataId(null);
        setProfile(emptyProfile);
        setInquiries([]);
        setFoundAccounts([]);
        void hydrateFromSupabase(user);
      }
      setPath('/request');
    } else {
      setIsDemoMode(false);
      isDemoModeRef.current = false;
      setProfile(emptyProfile);
      setInquiries([]);
      setFoundAccounts([]);
      setPath('/login');
    }
  };

  const startRequestFromEmpty = () => {
    if (user || isDemoMode) {
      setPath('/request');
    } else {
      setPath('/login');
    }
  };

  const startDemo = () => {
    setIsDemoMode(true);
    isDemoModeRef.current = true;
    const demo = createNouraDemoState(lang);
    const builtInquiries: Inquiry[] = demo.inquiries.map((item) => {
      const bank = demoBanks.find((b) => b.id === item.bankId)!;
      return {
        ...item,
        letterLanguage: lang,
        letter: makeLetter(bank, demo.profile),
      };
    });
    setProfile(demo.profile);
    setInquiries(builtInquiries);
    setFoundAccounts(demo.foundAccounts);
    setExpandedBankId(null);
    setOpenLetterId(null);
    writeDemoSession({ profile: demo.profile, inquiries: builtInquiries, foundAccounts: demo.foundAccounts });
    setPath('/banks');
  };

  const Home = () => (
    <>
      <section className="home-hero-grid" aria-label={t.headline}>
        <div className="home-hero-visual">
          <img
            className="home-brand-symbol"
            src="/assets/dhukri-symbol-light-transparent.png"
            alt={rtl ? 'شعار ذُخري' : 'Dhukri brand symbol'}
            width={1713}
            height={811}
            fetchPriority="high"
          />
        </div>

        <div className="home-hero-copy">
          <div className="hero-pill" data-testid="pill-hero-tagline">
            <span className="hero-pill-dot" aria-hidden="true" />
            <span className="hero-pill-desktop">{t.heroPill}</span>
            <span className="hero-pill-mobile"><NumberedText text={t.mobileHeroPill} /></span>
          </div>
          <h1 className="hero-headline">{t.headline}</h1>
          <p className="hero-subline">{t.homeSubtitle}</p>
          <div className="hero-actions">
            <button className="button hero-btn-primary" onClick={startSearch} data-testid="button-start-inquiry">
              {t.start} {rtl ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
            </button>
            <button className="button hero-btn-demo" onClick={startDemo} data-testid="button-demo-noura">
              {t.demo}
            </button>
          </div>
          <Link href="/future" className="future-entry-link" data-testid="link-future-entry">
            <span className="future-entry-label">{t.futureCardTitle}</span>
            <span className="future-entry-badge">{t.futureSimulationBadge}</span>
            {rtl ? <ArrowLeft size={16} aria-hidden="true" /> : <ArrowRight size={16} aria-hidden="true" />}
          </Link>
          <div className="hero-trust-ticks" aria-label={rtl ? 'معلومات الثقة' : 'Trust information'}>
            <span className="hero-trust-tick">
              <Check size={14} aria-hidden="true" />
              {t.trustPasswords}
            </span>
            <span className="hero-trust-sep" aria-hidden="true">·</span>
            <span className="hero-trust-tick">
              <Check size={14} aria-hidden="true" />
              {t.trustMoney}
            </span>
            <span className="hero-trust-sep" aria-hidden="true">·</span>
            <span className="hero-trust-tick">
              <Check size={14} aria-hidden="true" />
              {t.trustMade}
            </span>
          </div>
        </div>

        <div className="home-stat-card" data-testid="card-90m-stat">
          <div className="home-stat-main">
            <span className="home-stat-lead">{t.statLead}</span>
            <strong className="home-stat-number"><NumberedText text={t.statNumber} /></strong>
          </div>
          <div className="home-stat-details">
            <p className="home-stat-desc">{t.statDesc}</p>
            <span className="home-stat-source"><NumberedText text={t.statSource} /></span>
          </div>
        </div>
      </section>

      <div className="steps">
        {t.steps.map((s, i) => (
          <div className="step-card" key={s}>
            <div className="step-no"><span dir="ltr">0{i + 1}</span></div>
            <div>
              <strong>{s}</strong>
              <p>{t.stepText[i]}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="notice home-privacy-notice">
        <ShieldCheck size={18} style={{ flexShrink: 0 }} />
        <div>
          <strong>{t.privacy}</strong>
          <p>{t.privacyText}</p>
        </div>
      </div>
    </>
  );

  const Request = () => {
    const availableBanks = user ? realBanks : activeBanks;
    const isRequestDemo = isDemoMode && !user;
    const userRowsReady = !user || (!isDemoMode && loadedUserDataId === user.id);
    const supabaseInquiryByBankId = new Map<string, Inquiry>(
      userRowsReady && user && !isDemoMode
        ? inquiries.map((inquiry) => [inquiry.bankId, inquiry] as const)
        : [],
    );
    const selectedExistingCount = selectedBanks.filter((id) => supabaseInquiryByBankId.has(id)).length;
    const selectedNewCount = selectedBanks.length - selectedExistingCount;
    const selectedLetterLanguage = requestLanguage ?? lang;
    const requestProfileChanged =
      requestName.trim() !== profile.name ||
      requestEmail.trim() !== profile.email ||
      requestOpenedBy !== profile.openedBy ||
      requestSharesHint !== profile.sharesHint ||
      requestYearFrom !== profile.yearFrom ||
      requestYearTo !== profile.yearTo ||
      selectedLetterLanguage !== profile.letterLanguage;
    const showExistingLettersLink =
      !!user &&
      userRowsReady &&
      selectedBanks.length > 0 &&
      selectedBanks.every((id) => supabaseInquiryByBankId.has(id)) &&
      !requestProfileChanged;
    const submitLabel =
      selectedExistingCount > 0
        ? t.updateLetters(selectedExistingCount)
        : t.generate(selectedNewCount);
    const toggle = (id: string) => {
      setSelectedBanks((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));
      setFormErrors((old) => ({ ...old, banks: undefined }));
    };
    const updateError = (field: 'name' | 'email', value: string) =>
      setFormErrors((old) => ({ ...old, [field]: value || undefined }));
    const renderBank = (bank: BankInfo) => {
      const isSelected = selectedBanks.includes(bank.id);
      const isPrepared = supabaseInquiryByBankId.has(bank.id);
      return (
        <label
          className={`bank-option ${isSelected ? 'selected' : ''}`}
          key={bank.id}
          data-testid={`option-bank-${bank.id}`}
        >
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => toggle(bank.id)}
            data-testid={`checkbox-bank-${bank.id}`}
          />
          <BankBadge bank={bank} rtl={rtl} />
          <div className="bank-meta">
            {rtl ? bank.ar : bank.en}
            {isPrepared && <small className="bank-already-prepared">{t.alreadyPrepared}</small>}
          </div>
          {isSelected && <Check className="bank-option-check" size={16} color="#7C5C24" />}
        </label>
      );
    };

    const submit = async (e: FormEvent) => {
      e.preventDefault();
      if (user && (!userRowsReady || isDemoMode)) {
        showNotice(t.loadingUserLetters);
        return;
      }
      const errors: typeof formErrors = {};
      if (!requestName.trim()) errors.name = t.nameRequired;
      if (requestEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requestEmail.trim())) errors.email = t.emailInvalid;
      const existingInquiryIds = new Set(inquiries.map((inquiry) => inquiry.bankId));
      const newBankIds = selectedBanks.filter((id) => !existingInquiryIds.has(id));
      if (selectedBanks.length === 0) errors.banks = t.bankRequired;
      setFormErrors(errors);
      if (Object.keys(errors).length > 0) return;

      const p: Profile = {
        name: requestName.trim(),
        email: requestEmail.trim(),
        openedBy: requestOpenedBy,
        sharesHint: requestSharesHint,
        yearFrom: requestYearFrom,
        yearTo: requestYearTo,
        letterLanguage: selectedLetterLanguage,
      };

      if (user && !isDemoMode) {
        setSavingRequest(true);
        try {
          await saveRequestProfile(user.id, p);
          const savedRows = await upsertBankRequests(
            user.id,
            selectedBanks.map((bankId) => {
              const existing = supabaseInquiryByBankId.get(bankId);
              return {
                ...bankById(bankId),
                status: existing ? toDbStatus(existing.sent, existing.reply) : 'not_sent',
                sentAt: existing?.sentAt ?? null,
              };
            }),
          );
          setProfile(p);
          const nextInquiries = new Map<string, Inquiry>(
            inquiries.map((inquiry) => [inquiry.bankId, inquiry] as const),
          );
          savedRows.forEach((row) => {
            const mapped = fromDbStatus(row.status);
            const bank = bankById(row.bank_key);
            nextInquiries.set(row.bank_key, {
              id: row.id,
              bankId: row.bank_key,
              letter: makeLetter(bank, p),
              letterLanguage: selectedLetterLanguage,
              sent: mapped.sent,
              sentAt: row.sent_at,
              reply: mapped.reply,
            });
          });
          setInquiries([...nextInquiries.values()]);
          showNotice(t.updatedLettersToast);
          setPath('/banks');
        } catch {
          showNotice(t.saveError);
        } finally {
          setSavingRequest(false);
        }
        return;
      }

      setProfile(p);
      const selectedIds = new Set(selectedBanks);
      const fresh: Inquiry[] = newBankIds.map((bankId) => ({
        id: `req-${bankId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        bankId,
        letter: makeLetter(bankById(bankId), p),
        letterLanguage: selectedLetterLanguage,
        sent: false,
        sentAt: null,
        reply: 'pending' as Reply,
      }));
      setInquiries((old) => [
        ...old.map((q) => ({
          ...q,
          ...(selectedIds.has(q.bankId)
            ? { letter: makeLetter(bankById(q.bankId), p), letterLanguage: selectedLetterLanguage }
            : {}),
        })),
        ...fresh,
      ]);
      showNotice(t.saved);
      setPath('/banks');
    };

    const applyDanahFill = (values: DanahFormFill) => {
      setRequestOpenedBy(values.openedBy);
      setRequestYearFrom(values.yearFrom);
      setRequestYearTo(values.yearTo);
      setRequestSharesHint(values.sharesHint);
      setDanahGlowFields({
        openedBy: !!values.openedBy,
        sharesHint: !!values.sharesHint,
        yearFrom: !!values.yearFrom,
        yearTo: !!values.yearTo,
      });
      if (danahGlowTimerRef.current !== null) window.clearTimeout(danahGlowTimerRef.current);
      danahGlowTimerRef.current = window.setTimeout(() => {
        setDanahGlowFields({ openedBy: false, sharesHint: false, yearFrom: false, yearTo: false });
        danahGlowTimerRef.current = null;
      }, 1500);
      showNotice(t.danahFilledToast);
      window.setTimeout(() => {
        requestFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    };

    return (
      <>
        <PageHead eyebrow={t.navRequest} title={t.requestTitle} subtitle={t.requestSubtitle} onBack={goBack} backLabel={t.back} rtl={rtl} />
        <DanahHelper lang={lang} rtl={rtl} onFillForm={applyDanahFill} />
        <form ref={requestFormRef} className="card form-card" onSubmit={submit} noValidate>
          <div className="card-head">
            <div>
              <h2 className="card-title">{t.details}</h2>
              <p className="card-note">{t.nameHelp}</p>
            </div>
            <LockKeyhole size={19} color="#7C5C24" />
          </div>
          <div className="form-grid">
            <div className="field full">
              <label htmlFor="profile-name">{t.nameLabel} *</label>
              <input
                ref={nameInputRef}
                id="profile-name"
                value={requestName}
                onChange={(e) => {
                  setRequestName(e.target.value);
                  updateError('name', e.target.value.trim() ? '' : formErrors.name || '');
                }}
                placeholder={t.namePlaceholder}
                autoComplete="name"
                aria-invalid={!!formErrors.name}
                aria-describedby={formErrors.name ? 'profile-name-error' : undefined}
                data-testid="input-profile-name"
              />
              {formErrors.name && (
                <p className="error-text" id="profile-name-error" role="alert">
                  {formErrors.name}
                </p>
              )}
            </div>
            <div className="field">
              <label htmlFor="profile-email">{t.emailLabel}</label>
              <input
                ref={emailInputRef}
                id="profile-email"
                type="email"
                value={requestEmail}
                onChange={(e) => {
                  setRequestEmail(e.target.value);
                  updateError('email', '');
                }}
                placeholder={t.emailPlaceholder}
                autoComplete="email"
                aria-invalid={!!formErrors.email}
                aria-describedby={formErrors.email ? 'profile-email-error' : undefined}
                data-testid="input-profile-email"
              />
              {formErrors.email && (
                <p className="error-text" id="profile-email-error" role="alert">
                  {formErrors.email}
                </p>
              )}
            </div>
            <div className={`field ${danahGlowFields.openedBy ? 'danah-filled-glow' : ''}`}>
              <label htmlFor="opened-by">{t.openedByLabel}</label>
              <select
                id="opened-by"
                value={requestOpenedBy}
                onChange={(e) => setRequestOpenedBy(e.target.value as OpenedBy | '')}
              >
                <option value="">{t.openedByPlaceholder}</option>
                {(['father', 'mother', 'grandfather', 'grandmother', 'relative', 'myself', 'unsure'] as OpenedBy[]).map(
                  (option) => (
                    <option value={option} key={option}>
                      {t.openedByOptions[option]}
                    </option>
                  ),
                )}
              </select>
            </div>
            <div className={`field ${danahGlowFields.sharesHint ? 'danah-filled-glow' : ''}`}>
              <label htmlFor="shares-hint">{t.sharesHintLabel}</label>
              <select
                id="shares-hint"
                value={requestSharesHint}
                onChange={(e) => setRequestSharesHint(e.target.value as SharesHint | '')}
                data-testid="select-shares-hint"
              >
                <option value="">{t.sharesHintPlaceholder}</option>
                {(['yes', 'unsure', 'no'] as SharesHint[]).map((option) => (
                  <option value={option} key={option}>
                    {t.sharesHintOptions[option]}
                  </option>
                ))}
              </select>
            </div>
            <div className="field full">
              <label>{t.yearRangeLabel}</label>
              <div className="year-selects">
                <div className="field year-select-field">
                  <label htmlFor="year-from">{t.yearFromLabel}</label>
                  <select
                    id="year-from"
                    className={danahGlowFields.yearFrom ? 'danah-filled-glow-control' : ''}
                    value={requestYearFrom}
                    dir="ltr"
                    onChange={(e) => {
                      const year = e.target.value;
                      setRequestYearFrom(year);
                      if (requestYearTo && year && Number(requestYearTo) < Number(year)) setRequestYearTo('');
                    }}
                  >
                    <option value="">{t.yearSelectPlaceholder}</option>
                    {yearOptions.map((year) => (
                <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field year-select-field">
                  <label htmlFor="year-to">{t.yearToLabel}</label>
                    <select
                      id="year-to"
                      className={danahGlowFields.yearTo ? 'danah-filled-glow-control' : ''}
                      value={requestYearTo}
                      dir="ltr"
                      onChange={(e) => setRequestYearTo(e.target.value)}
                    >
                    <option value="">{t.yearSelectPlaceholder}</option>
                    {yearOptions.map((year) => (
                      <option key={year} value={year} disabled={!!requestYearFrom && Number(year) < Number(requestYearFrom)}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="field full">
              <label htmlFor="letter-language">{t.letterLanguageLabel}</label>
              <select
                id="letter-language"
                value={requestLanguage ?? lang}
                onChange={(e) => setRequestLanguage(e.target.value as Lang)}
              >
                <option value="ar">{t.arabicOption}</option>
                <option value="en">{t.englishOption}</option>
              </select>
            </div>
          </div>
          <div style={{ height: 1, background: '#edf0f2', margin: '23px 0' }} />
          <div className="card-head">
            <div>
              <h2 className="card-title">{t.bankTitle}</h2>
              <p className="card-note"><NumberedText text={isRequestDemo ? t.demoBankHelp : t.bankHelp} /></p>
            </div>
          </div>
          <div className="bank-selection-tools">
            <p className="selection-count">
              {isRequestDemo ? t.demoLettersReady : (
                <>
                  <span dir="ltr">{selectedBanks.length}</span> {t.selected}
                </>
              )}
            </p>
            <button
              className="text-link selection-toggle"
              type="button"
              onClick={() => {
                setSelectedBanks(selectedBanks.length === availableBanks.length ? [] : availableBanks.map((bank) => bank.id));
                setFormErrors((old) => ({ ...old, banks: undefined }));
              }}
            >
              {selectedBanks.length === availableBanks.length ? t.clearAllBanks : t.selectAllBanks}
            </button>
          </div>
          <div className="bank-selection-list" ref={banksSectionRef} tabIndex={-1} aria-label={t.bankTitle}>
            <h3 className="bank-group-title"><NumberedText text={isRequestDemo ? t.demoLocalBanksLabel : t.localBanksLabel} /></h3>
            <div className="bank-grid">{availableBanks.slice(0, 10).map(renderBank)}</div>
            <details className="foreign-bank-group">
              <summary>
                <span>
                  <NumberedText text={isRequestDemo ? t.demoForeignBanksLabel : t.foreignBanksLabel} />
                </span>
              </summary>
              <div className="bank-grid">{availableBanks.slice(10).map(renderBank)}</div>
            </details>
            {formErrors.banks && (
              <p className="error-text" id="banks-error" role="alert">
                {formErrors.banks}
              </p>
            )}
          </div>
          <div className="notice info" style={{ marginTop: 20 }}>
            <Info size={17} style={{ flexShrink: 0 }} />
            <div>
              <strong>{t.privacy}</strong>
              <p>{t.privacyText}</p>
            </div>
          </div>
          <div className="form-actions">
            {isRequestDemo ? (
              <button
                className="button request-generate-button request-demo-tracker-button"
                type="button"
                onClick={() => setPath('/banks')}
                data-testid="button-demo-request-tracker"
              >
                {t.demoTrackerCta}
              </button>
            ) : showExistingLettersLink ? (
              <button
                className="button request-generate-button"
                type="button"
                onClick={() => setPath('/banks')}
                data-testid="button-view-existing-letters"
              >
                {t.viewExistingLetters}
              </button>
            ) : (
              <>
                <button
                  className="button request-generate-button"
                  type="submit"
                  disabled={savingRequest || !userRowsReady}
                  data-testid="button-generate-letters"
                >
                  {savingRequest ? t.saving : userRowsReady ? submitLabel : t.loadingUserLetters}
                  {userRowsReady && !savingRequest && (
                    rtl ? <ArrowLeft size={16} /> : <ArrowRight size={16} />
                  )}
                </button>
                <p className="request-submit-caption">{t.requestSaveCaption}</p>
              </>
            )}
          </div>
        </form>
      </>
    );
  };

  const BanksPage = () => {
    const sentCount = inquiries.filter((item) => item.sent).length;
    const foundCount = inquiries.filter((item) => item.sent && item.reply === 'found').length;
    const waitingCount = inquiries.filter((item) => item.sent && item.reply === 'pending').length;
    const moreCount = inquiries.filter((item) => item.sent && item.reply === 'more').length;
    const noneCount = inquiries.filter((item) => item.sent && item.reply === 'none').length;
    const repliedCount = foundCount + moreCount + noneCount;
    const totalCount = Math.max(inquiries.length, activeBanks.length);
    const replyOptions: Reply[] = ['found', 'none', 'more', 'pending'];
    const groups = [
      { key: 'found', label: t.groupFound, items: sortInquiriesByBankOrder(inquiries.filter((q) => q.sent && q.reply === 'found')) },
      { key: 'more', label: t.groupMore, items: sortInquiriesByBankOrder(inquiries.filter((q) => q.sent && q.reply === 'more')) },
      { key: 'pending', label: t.groupWaiting, items: sortInquiriesByBankOrder(inquiries.filter((q) => q.sent && q.reply === 'pending')) },
      { key: 'none', label: t.groupNone, items: sortInquiriesByBankOrder(inquiries.filter((q) => q.sent && q.reply === 'none')) },
      { key: 'not-sent', label: t.groupNotSent, items: sortInquiriesByBankOrder(inquiries.filter((q) => !q.sent)) },
    ].filter((group) => group.items.length > 0);
    const hasOtherBankGroups = groups.some((group) => group.key !== 'not-sent');
    const onlyUnsentGroup = groups.length === 1 && groups[0]?.key === 'not-sent';
    const isUnsentExpanded = onlyUnsentGroup || showUnsentBanks;

    const toggleExpand = (id: string) => {
      setExpandedBankId((prev) => {
        const next = prev === id ? null : id;
        if (next !== id) setOpenLetterId(null);
        return next;
      });
    };

    return (
      <>
        <PageHead eyebrow={t.navBanks} title={t.banksTitle} subtitle={t.banksSubtitle} onBack={goBack} backLabel={t.back} rtl={rtl} />
        {inquiries.length > 0 && (
          <section className="bank-summary-navy" aria-label={t.banksTitle} data-testid="card-tracker-summary">
            <div className="bank-summary-top">
              <div>
                <strong className="bank-summary-heading" data-testid="text-tracker-heading">
                  {rtl ? (
                    <>
                      {arabicSentSummary(sentCount, totalCount)} · {arabicReplySummary(repliedCount)}
                    </>
                  ) : (
                    <>
                      <span dir="ltr">{sentCount}</span> of <span dir="ltr">{totalCount}</span> sent · <span dir="ltr">{repliedCount}</span> replied
                    </>
                  )}
                </strong>
                <div className="bank-summary-counts" data-testid="text-tracker-counts">
                  <div className="bank-summary-stat found" data-testid="stat-tracker-found">
                    <strong dir="ltr">{foundCount}</strong>
                    <span>{t.shortFound}</span>
                  </div>
                  <div className="bank-summary-stat more" data-testid="stat-tracker-more">
                    <strong dir="ltr">{moreCount}</strong>
                    <span>{t.shortMore}</span>
                  </div>
                  <div className="bank-summary-stat waiting" data-testid="stat-tracker-waiting">
                    <strong dir="ltr">{waitingCount}</strong>
                    <span>{t.shortWaiting}</span>
                  </div>
                  <div className="bank-summary-stat none" data-testid="stat-tracker-none">
                    <strong dir="ltr">{noneCount}</strong>
                    <span>{t.shortNone}</span>
                  </div>
                </div>
              </div>
              <button className="button secondary summary-download-btn" onClick={downloadAllLetters} data-testid="button-download-all">
                <Download size={16} />
                {t.downloadAll}
              </button>
            </div>
            <div
              className="progress-track navy-progress-track"
              role="progressbar"
              aria-label={t.sentSummary}
              aria-valuemin={0}
              aria-valuemax={totalCount}
              aria-valuenow={sentCount}
            >
              <div className="progress-fill" style={{ width: `${(sentCount / totalCount) * 100}%` }} />
            </div>
          </section>
        )}
        {inquiries.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-symbol">
                <FileText size={20} />
              </div>
              <strong>{t.noBanks}</strong>
              <p>{t.noBanksText}</p>
              <p className="empty-preview-hint">{t.noBanksPreview}</p>
              <button className="button" onClick={startRequestFromEmpty} data-testid="button-banks-create">
                {t.requestTitle}
              </button>
            </div>
          </div>
        ) : (
          <div className="bank-request-list">
            {groups.map((group) => (
              <section
                className={`tracker-status-group tracker-group-${group.key} ${group.key === 'pending' && showAllPendingBanks ? 'show-all' : ''}`}
                key={group.key}
              >
                <div className="tracker-group-heading">
                  <h3>{group.label} <span dir="ltr">({group.items.length})</span></h3>
                  {group.key === 'not-sent' && hasOtherBankGroups && (
                    <button
                      type="button"
                      className="tracker-unsent-toggle"
                      onClick={() => setShowUnsentBanks((visible) => !visible)}
                      aria-expanded={isUnsentExpanded}
                      data-testid="button-toggle-unsent-banks"
                    >
                      {isUnsentExpanded ? t.hideUnsent : t.showUnsent(group.items.length)}
                    </button>
                  )}
                </div>
                {(group.key !== 'not-sent' || isUnsentExpanded) && (
                  <div className="tracker-group-items">
                    {group.items.map((q) => {
              const bank = bankById(q.bankId);
              const status = statusFor(q);
              const isExpanded = expandedBankId === q.id || printingId === q.id;
              const isLetterOpen = openLetterId === q.id || printingId === q.id;
              const bankFoundAccounts = foundAccounts.filter((acc) => acc.bankRequestId === q.id);

              return (
                <article
                  className={`card bank-compact-card print-target ${isExpanded ? 'is-expanded' : ''} ${printingId === q.id ? 'is-printing' : ''}`}
                  key={q.id}
                  data-testid={`card-bank-inquiry-${q.id}`}
                >
                  <button
                    type="button"
                    className="bank-row-trigger"
                    onClick={() => toggleExpand(q.id)}
                    aria-expanded={isExpanded}
                    data-testid={`button-expand-bank-${q.id}`}
                  >
                    <BankBadge bank={bank} rtl={rtl} />
                    <div className="bank-meta">
                      <div className="bank-name">{rtl ? bank.ar : bank.en}</div>
                      {q.sent && q.sentAt && (
                        <div className="sent-date-note">
                          {t.sentOnLabel}: {formatDate(q.sentAt)}
                        </div>
                      )}
                    </div>
                    <span className={`status-pill ${status.kind}`}>{status.label}</span>
                    <ChevronDown size={17} className={`bank-chevron ${isExpanded ? 'open' : ''}`} aria-hidden="true" />
                  </button>

                  {isExpanded && (
                    <div className="bank-expanded-body">
                      <div className="bank-actions">
                        <button
                          className="button secondary small"
                          onClick={() => setOpenLetterId(isLetterOpen ? null : q.id)}
                          aria-expanded={isLetterOpen}
                          data-testid={`button-view-letter-${q.id}`}
                        >
                          {isLetterOpen ? t.hideLetter : t.viewLetter}
                        </button>
                        <button
                          className="button secondary small"
                          onClick={() => void copyLetter(q.letter)}
                          data-testid={`button-copy-letter-${q.id}`}
                        >
                          <Clipboard size={14} />
                          {t.copy}
                        </button>
                        {!q.sent && (
                          <button
                            className="button small"
                            onClick={() => void handleMarkSent(q)}
                            data-testid={`button-mark-sent-${q.id}`}
                          >
                            <Check size={14} />
                            {t.markSent}
                          </button>
                        )}
                      </div>

                      {isLetterOpen && (
                        <div className="bank-letter-panel">
                          <p className="card-note">{t.letterHint}</p>
                          <div
                            className="letter-paper"
                            dir={q.letterLanguage === 'ar' ? 'rtl' : 'ltr'}
                            lang={q.letterLanguage}
                            data-testid={`text-letter-${q.id}`}
                          >
                            {q.letter}
                          </div>
                          <div className="letter-toolbar">
                            <button
                              className="button secondary small"
                              onClick={() => printLetter(q.id)}
                              data-testid={`button-print-letter-${q.id}`}
                            >
                              <Printer size={14} />
                              {t.print}
                            </button>
                          </div>
                        </div>
                      )}

                      {q.sent && (
                        <div className="reply-actions">
                          <span className="reply-label">{t.replyLabel}</span>
                          <div className="reply-choices">
                            {replyOptions.map((reply) => (
                              <button
                                key={reply}
                                type="button"
                                className={`reply-choice ${reply} ${q.reply === reply ? 'active' : ''}`}
                                aria-pressed={q.reply === reply}
                                onClick={() => void handleUpdateReply(q, reply)}
                                data-testid={`button-reply-${q.id}-${reply}`}
                              >
                                {t[reply]}
                              </button>
                            ))}
                          </div>
                          {q.reply === 'found' && (
                            <FoundAccountsPanel
                              bankRequestId={q.id}
                              accounts={bankFoundAccounts}
                              yearOptions={yearOptions}
                              copy={t}
                              onAdd={handleAddFoundAccount}
                              onDelete={handleDeleteFoundAccount}
                            />
                          )}
                        </div>
                      )}
                      {isDemoMode && q.sent && q.reply === 'more' && (
                        <p className="demo-more-reply-note">
                          <strong>{t.demoMoreReplyExampleLabel}</strong> {t.demoMoreReplyExampleText}
                        </p>
                      )}
                    </div>
                  )}
                </article>
                    );
                    })}
                  </div>
                )}
                {group.key === 'pending' && group.items.length > 3 && (
                  <button
                    type="button"
                    className="tracker-pending-toggle"
                    onClick={() => setShowAllPendingBanks((showAll) => !showAll)}
                    aria-expanded={showAllPendingBanks}
                    data-testid="button-toggle-pending-banks"
                  >
                    {showAllPendingBanks ? t.showFewerPending : t.showAllPending(group.items.length)}
                  </button>
                )}
              </section>
            ))}
            {isDemoMode && (
              <div className="demo-bottom-cta">
                <button
                  type="button"
                  className="button hero-btn-primary"
                  onClick={() => setPath('/report')}
                  data-testid="button-demo-see-report"
                >
                  {t.demoReportCta} {rtl ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
                </button>
              </div>
            )}
            <div className="notice tracker-privacy-notice">
              <ShieldCheck size={18} style={{ flexShrink: 0 }} />
              <div>
                <strong>{t.privacy}</strong>
                <p>
                  {t.privacyText} {t.letterHint}
                </p>
              </div>
            </div>
          </div>
        )}
        {(isDemoMode || repliedCount > 0) && (
          <>
            <div className="tracker-sticky-spacer" aria-hidden="true" />
            <div className="tracker-sticky-report">
              <button
                type="button"
                className="button tracker-sticky-report-button"
                onClick={() => setPath('/report')}
                data-testid="button-sticky-see-report"
              >
                {t.seeReport} {rtl ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
              </button>
            </div>
          </>
        )}
      </>
    );
  };

  const Report = () => {
    const sentCount = inquiries.filter((q) => q.sent).length;
    const count = (r: Reply) => inquiries.filter((q) => q.sent && q.reply === r).length;
    const repliedCount = count('found') + count('none') + count('more');
    const pendingCount = count('pending');
    const totalCount = Math.max(inquiries.length, activeBanks.length);
    const sharesGuidanceFirst = profile.sharesHint === 'yes' || profile.sharesHint === 'unsure';
    const sharesGuidanceCard = (placement: 'top' | 'bottom') => (
      <section
        className={`shares-guidance-card ${placement === 'bottom' ? 'bottom' : ''}`}
        dir={rtl ? 'rtl' : 'ltr'}
        aria-labelledby="shares-guidance-title"
        data-testid="card-shares-guidance"
      >
        <span className="shares-guidance-pill">{t.sharesCardPill}</span>
        <h2 className="shares-guidance-title" id="shares-guidance-title">
          {t.sharesCardTitle}
        </h2>
        <p className="shares-guidance-text">{t.sharesCardText}</p>
        <ol className="shares-guidance-steps">
          {t.sharesCardSteps.map((step, index) => (
            <li key={step}>
              <span className="shares-guidance-number" aria-hidden="true">
                <span dir="ltr">{index + 1}</span>
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <a
          className="shares-guidance-link"
          href="https://www.maqasa.com"
          target="_blank"
          rel="noopener"
        >
          {t.sharesCardLink}
        </a>
        <p className="shares-guidance-source">
          {t.sharesCardSourceBefore}
          <span dir="ltr" lang="en">maqasa.com</span>
          {t.sharesCardSourceAfter}
        </p>
      </section>
    );
    const stats = [
      ['total', inquiries.length],
      ['sentCount', sentCount],
      ['foundCount', count('found')],
      ['noAccountCount', count('none')],
      ['moreCount', count('more')],
      ['pendingCount', count('pending')],
    ] as const;
    const foundInquiries = sortInquiriesByBankOrder(inquiries.filter((q) => q.sent && q.reply === 'found'));
    const reportAccountCopy = rtl
      ? {
          ...t,
          balanceLabel: 'المبلغ (د.ك)',
          accountStatusOptions: { active: 'فعّال', dormant: 'خامل', closed: 'مقفل' },
        }
      : t;
    const moveSharesCardToTop = foundInquiries.length === 0 && sharesGuidanceFirst;
    const foundAccountCards = foundInquiries.flatMap((q) => {
      const bank = bankById(q.bankId);
      const bankAccounts = foundAccounts.filter((acc) => acc.bankRequestId === q.id);
      const accountRows = bankAccounts.length > 0 ? bankAccounts : [null];
      return accountRows.map((acc, index) => (
        <article
          className="report-account-card"
          key={acc?.id ?? `${q.id}-unrecorded`}
          data-testid={`row-found-account-${q.id}-${index}`}
        >
          <div className="report-account-head" dir={rtl ? 'rtl' : 'ltr'}>
            <div className="report-account-bank">
              <BankBadge bank={bank} rtl={rtl} />
              <span className="bank-name" title={rtl ? bank.ar : bank.en}>{rtl ? bank.ar : bank.en}</span>
            </div>
            <span className="status-pill found">{t.shortFound}</span>
          </div>
          {acc ? (
            <>
              {acc.balance !== '' && (
            <strong className="report-account-amount" dir="ltr">
              {formatBalance(acc.balance, lang)}
            </strong>
              )}
              <div className="report-account-chips">
                {acc.accountType && (
                  <span className="report-account-meta-text"><NumberedText text={acc.accountType} /></span>
                )}
                {acc.yearOpened && (
                  <span className="report-account-chip">
                    {t.openedYearPrefix} <span dir="ltr">{acc.yearOpened}</span>
                  </span>
                )}
                {acc.openedBy && (
                  <span className="report-account-meta-text">
                    {t.openedByPrefix}{' '}
                    {lang === 'en'
                      ? t.openedByOptions[acc.openedBy].toLocaleLowerCase('en')
                      : t.openedByOptions[acc.openedBy]}
                  </span>
                )}
                <span className="report-account-chip">
                  {reportAccountCopy.accountStatusOptions[acc.accountStatus]}
                </span>
              </div>
              <a className="report-account-claim-link" href="#claim-guidance">{t.claimStepsLink}</a>
            </>
          ) : (
            <FoundAccountsPanel
              bankRequestId={q.id}
              accounts={[]}
              yearOptions={yearOptions}
              copy={reportAccountCopy}
              onAdd={handleAddFoundAccount}
              onDelete={handleDeleteFoundAccount}
              compact
              emptyPrompt={t.reportAccountDetailsPrompt}
              addButtonLabel={t.addAccountDetails}
            />
          )}
        </article>
      ));
    });

    if (sentCount === 0) {
      return (
        <>
          <PageHead eyebrow={t.navReport} title={t.reportTitle} subtitle={t.reportSubtitle} onBack={goBack} backLabel={t.back} rtl={rtl} />
          {moveSharesCardToTop && sharesGuidanceCard('top')}
          <div className="card">
            <div className="empty-state">
              <div className="empty-symbol">
                <FileText size={20} />
              </div>
              <strong>{t.noInquiries}</strong>
              <p>{t.noInquiryText}</p>
              <p className="empty-preview-hint">{t.noReportPreview}</p>
              <button className="button" onClick={startRequestFromEmpty} data-testid="button-report-create">
                {t.requestTitle}
              </button>
            </div>
          </div>
          {!moveSharesCardToTop && sharesGuidanceCard('bottom')}
        </>
      );
    }

    return (
      <>
        <PageHead eyebrow={t.navReport} title={t.reportTitle} subtitle={t.reportSubtitle} onBack={goBack} backLabel={t.back} rtl={rtl} />

        {isDemoMode && (
          <div className="demo-report-hero" data-testid="card-demo-report-hero">
            <span className="demo-report-hero-title"><NumberedText text={t.demoReportHeroTitle} /></span>
            <strong className="demo-report-hero-amount" dir="ltr">
              {t.demoReportHeroAmount}
            </strong>
            <span className="demo-report-hero-note">{t.demoReportHeroNote}</span>
          </div>
        )}

        {moveSharesCardToTop && sharesGuidanceCard('top')}

        <section className="report-found-list" data-testid="list-found-accounts">
          <h2 className="card-title">{t.reportFoundTitle}</h2>
          {foundInquiries.length === 0 ? (
            <p className="card-note">{t.foundListEmpty}</p>
          ) : (
            <div className="report-account-list">{foundAccountCards}</div>
          )}
        </section>

        {!moveSharesCardToTop && sharesGuidanceCard('bottom')}

        <section className="card report-stats-card">
          <h2 className="card-title">{t.inquiries}</h2>
          <div className="report-mobile-summary" aria-label={t.inquiries} data-testid="report-mobile-summary">
            <div className="report-mobile-summary-chip">
              {rtl ? (
                <strong className="report-mobile-summary-phrase" dir="rtl">
                  {arabicSentSummary(sentCount, totalCount)}
                </strong>
              ) : (
                <>
                  <strong dir="ltr">{sentCount}</strong>
                  <span>{t.mobileReportSent}</span>
                </>
              )}
            </div>
            <div className="report-mobile-summary-chip">
              {rtl ? (
                <strong className="report-mobile-summary-phrase" dir="rtl">
                  {arabicReplySummary(repliedCount)}
                </strong>
              ) : (
                <>
                  <strong dir="ltr">{repliedCount}</strong>
                  <span>{t.mobileReportReplies}</span>
                </>
              )}
            </div>
            <div className="report-mobile-summary-chip">
              <strong dir="ltr">{pendingCount}</strong>
              <span>{t.mobileReportWaiting}</span>
            </div>
          </div>
          {stats.map(([key, value]) => (
            <div className="report-stat" key={key} data-testid={`stat-${key}`}>
              <div className="stat-value" dir="ltr">{value}</div>
              <div className="stat-label">{t[key]}</div>
            </div>
          ))}
        </section>

        <section className="card report-claim-guidance" id="claim-guidance">
          <div className="empty-symbol"><Sparkles size={18} /></div>
          <h2 className="card-title">{t.nextTitle}</h2>
          <p className="card-note" style={{ lineHeight: 1.7 }}>{t.nextText}</p>
          <ol className="guidance-list">
            {t.nextSteps.map((item) => <li key={item}>{item}</li>)}
          </ol>
        </section>
        <div className="notice report-safety-notice">
          <ShieldCheck size={18} style={{ flexShrink: 0 }} />
          <div>
            <strong>{t.safety}</strong>
            <p>{t.safetyText}</p>
          </div>
        </div>
        {isDemoMode && (
          <div className="demo-report-end-actions" data-testid="section-demo-report-actions">
            <button
              type="button"
              className="button hero-btn-primary"
              onClick={startSearch}
              data-testid="button-demo-start-search"
            >
              {t.startNow} {rtl ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
            </button>
            <button
              type="button"
              className="button hero-btn-demo"
              onClick={exitDemo}
              data-testid="button-demo-report-exit"
            >
              {t.exitDemo}
            </button>
          </div>
        )}
      </>
    );
  };

  const HowItWorksPage = () => (
    <>
      <PageHead eyebrow={t.footerHow} title={t.howTitle} subtitle={t.howSubtitle} onBack={goBack} backLabel={t.back} rtl={rtl} />
      <div className="card">
        <ol className="guidance-list">
          {t.howSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <div className="notice" style={{ marginTop: 20 }}>
          <ShieldCheck size={18} style={{ flexShrink: 0 }} />
          <div>
            <strong>{t.safety}</strong>
            <p>{t.moneyMessage}</p>
          </div>
        </div>
      </div>
    </>
  );

  const PrivacyPage = () => (
    <>
      <PageHead
        eyebrow={t.footerPrivacy}
        title={t.privacyPageTitle}
        subtitle={t.privacyPageSubtitle}
        onBack={goBack}
        backLabel={t.back}
        rtl={rtl}
      />
      <div className="card">
        <ul className="guidance-list">
          {t.privacyPoints.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>

        {user && !isDemoMode && (
          <div className="danger-zone" data-testid="section-delete-data">
            {!confirmDeleteOpen ? (
              <button
                type="button"
                className="button outline"
                onClick={() => {
                  setDeleteError('');
                  setConfirmDeleteOpen(true);
                }}
                data-testid="button-delete-all-data"
              >
                <Trash2 size={15} />
                {t.deleteDataButton}
              </button>
            ) : (
              <div className="danger-confirm-box" role="alertdialog" aria-label={t.deleteDataTitle}>
                <p>{t.deleteDataConfirmText}</p>
                {deleteError && (
                  <p className="error-text" role="alert" style={{ marginBottom: 12 }}>
                    {deleteError}
                  </p>
                )}
                <div className="danger-confirm-actions">
                  <button
                    type="button"
                    className="button danger"
                    disabled={deletingData}
                    onClick={() => void handleDeleteAllData()}
                    data-testid="button-confirm-delete-all-data"
                  >
                    <Trash2 size={15} />
                    {deletingData ? t.deleteDataDeleting : t.deleteDataConfirmButton}
                  </button>
                  <button
                    type="button"
                    className="button outline"
                    disabled={deletingData}
                    onClick={() => {
                      setConfirmDeleteOpen(false);
                      setDeleteError('');
                    }}
                    data-testid="button-cancel-delete-all-data"
                  >
                    {t.deleteDataCancel}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );

  const LocalizedNotFound = () => (
    <>
      <PageHead title={t.notFoundTitle} subtitle={t.notFoundText} onBack={goBack} backLabel={t.back} rtl={rtl} />
      <div className="card empty-state">
        <div className="empty-symbol">
          <Info size={20} />
        </div>
        <Link className="button small" href="/" data-testid="link-not-found-start">
          {t.start}
        </Link>
      </div>
    </>
  );

  const handleAuthSuccess = (mode: 'login' | 'signup') => {
    clearDemoSession();
    if (isDemoModeRef.current) {
      setProfile(emptyProfile);
      setInquiries([]);
      setFoundAccounts([]);
    }
    setIsDemoMode(false);
    isDemoModeRef.current = false;
    setLoadedUserDataId(null);
    showNotice(mode === 'signup' ? t.authCreatedToast : t.authWelcomeToast);
    setPath('/request');
  };

  return (
    <ErrorBoundary resetKey={path}>
      <Shell
        lang={lang}
        setLang={setLang}
        waitingCount={inquiries.filter((item) => item.sent && item.reply === 'pending').length}
        notice={notice}
        user={user}
        firstName={getFirstName(user, profile.name)}
        isDemoMode={isDemoMode}
        onExitDemo={exitDemo}
        onLogout={() => void handleLogout()}
      >
        <Switch>
          <Route path="/">{() => Home()}</Route>
          <Route path="/login">
            {() => <LoginPage lang={lang} rtl={rtl} copy={t} onBack={goBack} onSuccess={handleAuthSuccess} />}
          </Route>
          <Route path="/future">
            {() => (
              <FutureSimulation
                lang={lang}
                rtl={rtl}
                onExitBack={goBack}
                onGoRequest={() => setPath('/request')}
                onGoHome={() => setPath('/')}
              />
            )}
          </Route>
          <Route path="/request">{() => Request()}</Route>
          <Route path="/banks">{() => BanksPage()}</Route>
          <Route path="/report">{() => Report()}</Route>
          <Route path="/how-it-works">{() => HowItWorksPage()}</Route>
          <Route path="/privacy">{() => PrivacyPage()}</Route>
          <Route>{() => LocalizedNotFound()}</Route>
        </Switch>
      </Shell>
    </ErrorBoundary>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Workspace />
          <Toaster />
        </WouterRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
