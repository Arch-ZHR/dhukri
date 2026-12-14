import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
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
  Info,
  LockKeyhole,
  LogOut,
  MapPin,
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
} from '@/lib/dhukriData';
import { LoginPage } from '@/components/LoginPage';
import { FoundAccountsPanel } from '@/components/FoundAccountsPanel';

type Bank = { id: string; en: string; ar: string; initial: string; color: string; tint: string };
type Inquiry = {
  id: string;
  bankId: string;
  letter: string;
  letterLanguage: Lang;
  sent: boolean;
  sentAt: string | null;
  reply: Reply;
};

const queryClient = new QueryClient();
const banks: Bank[] = [
  { id:'nbk', en:'National Bank of Kuwait', ar:'بنك الكويت الوطني', initial:'N', color:'#245b50', tint:'#e8f1ee' },
  { id:'cbk', en:'Commercial Bank of Kuwait', ar:'البنك التجاري الكويتي', initial:'C', color:'#5a6480', tint:'#eef0f5' },
  { id:'gulf', en:'Gulf Bank', ar:'بنك الخليج', initial:'G', color:'#4b648b', tint:'#ebeff5' },
  { id:'abk', en:'Al Ahli Bank of Kuwait', ar:'البنك الأهلي الكويتي', initial:'A', color:'#627952', tint:'#eef2ea' },
  { id:'burgan', en:'Burgan Bank', ar:'بنك برقان', initial:'B', color:'#a25244', tint:'#f7eeeb' },
  { id:'kib', en:'Kuwait International Bank', ar:'بنك الكويت الدولي', initial:'K', color:'#4f7c79', tint:'#e9f1f0' },
  { id:'kfh', en:'Kuwait Finance House', ar:'بيت التمويل الكويتي', initial:'K', color:'#9a7433', tint:'#f4efe4' },
  { id:'boubyan', en:'Boubyan Bank', ar:'بنك بوبيان', initial:'B', color:'#7a647f', tint:'#f1edf2' },
  { id:'warba', en:'Warba Bank', ar:'بنك وربة', initial:'W', color:'#4f7c79', tint:'#e9f1f0' },
  { id:'ibk', en:'The Industrial Bank of Kuwait', ar:'بنك الكويت الصناعي', initial:'I', color:'#6e657e', tint:'#f0eef3' },
  { id:'bbk', en:'Bank of Bahrain and Kuwait — Kuwait Branch', ar:'بنك البحرين والكويت — فرع الكويت', initial:'B', color:'#915f52', tint:'#f5eeeb' },
  { id:'bnp', en:'BNP Paribas — Kuwait Branch', ar:'بي إن بي باريبا — فرع الكويت', initial:'B', color:'#557849', tint:'#edf2eb' },
  { id:'hsbc', en:'HSBC Bank Middle East — Kuwait Branch', ar:'إتش إس بي سي الشرق الأوسط — فرع الكويت', initial:'H', color:'#9d514a', tint:'#f6eded' },
  { id:'fab', en:'First Abu Dhabi Bank — Kuwait Branch', ar:'بنك أبوظبي الأول — فرع الكويت', initial:'F', color:'#4d6681', tint:'#edf1f5' },
  { id:'citi', en:'Citibank — Kuwait Branch', ar:'سيتي بنك — فرع الكويت', initial:'C', color:'#4c6c9a', tint:'#edf1f7' },
  { id:'qnb', en:'Qatar National Bank — Kuwait Branch', ar:'بنك قطر الوطني — فرع الكويت', initial:'Q', color:'#7e5969', tint:'#f3edf0' },
  { id:'doha', en:'Doha Bank — Kuwait Branch', ar:'بنك الدوحة — فرع الكويت', initial:'D', color:'#557665', tint:'#edf2ef' },
  { id:'mashreq', en:'Mashreq Bank — Kuwait Branch', ar:'بنك المشرق — فرع الكويت', initial:'M', color:'#a06945', tint:'#f6f0eb' },
  { id:'rajhi', en:'Al Rajhi Bank — Kuwait Branch', ar:'مصرف الراجحي — فرع الكويت', initial:'R', color:'#517a67', tint:'#edf3ef' },
  { id:'icbc', en:'Industrial and Commercial Bank of China — Kuwait Branch', ar:'البنك الصناعي والتجاري الصيني — فرع الكويت', initial:'I', color:'#a14e4c', tint:'#f7eded' },
];
const yearOptions=Array.from({length:new Date().getFullYear()-1979},(_,index)=>String(1980+index));

const copy = {
  ar: {
    navRequest:'طلبي', navBanks:'المتابعة', navReport:'التقرير', waitingCountLabel:'بنوك بانتظار الرد',
    lang:'English', pageTitle:'ذُخري | خيط يوصلك لحقّك', eyebrow:'حوالي ٩٠ مليون دينار منسية في بنوك الكويت', headline:'وين راحت حساباتي؟', homeSubtitle:'اكتب بياناتك مرة وحدة، ونجهز لك طلب لكل بنك في الكويت.', moneyMessage:'ما ننقل أي فلوس، ونجهز لك الطلبات وأنت ترسلها للبنوك عبر قنواتها الرسمية', welcome:'طلب واحد جاهز لكل بنك، وتتبع الردود بضغطة',
    start:'ابدأ البحث', demo:'جرّب كـ نورة (تجربة)', demoNotice:'هذه تجربة باسم نورة؛ لم يُرسل أي طلب إلى أي بنك ولن يُحفظ شيء.',
    trustMade:'مصمم في الكويت', trustPasswords:'بدون كلمات مرور', trustMoney:'ما ننقل أي فلوس',
    steps:['اكتب بياناتك مرة وحدة','أرسل الطلبات الجاهزة وتابع الردود','شوف تقريرك وطالب بفلوسك'], stepText:['نستخدم الاسم والبريد الإلكتروني الاختياري فقط.','خطاب منفصل لكل بنك، مع خانة هوية فارغة للتعبئة اليدوية.','تابع رد كل بنك، ثم اتبع إجراءاته للمطالبة بأي أموال مستحقة.'],
    inquiries:'طلباتك', noInquiries:'ما بديت للحين.', noInquiryText:'اكتب بياناتك مرة وحدة ونجهز طلب لكل بنك.', newRequest:'إنشاء طلب', viewAll:'عرض الكل',
    privacy:'خصوصيتك أولاً', privacyText:'بياناتك محفوظة في حسابك الخاص، ومحد يشوفها غيرك. لا نطلب رقم البطاقة المدنية أو رقم حساب مصرفي أو رقم سري.',
    profile:'ملفك', profileEmpty:'لم تضف اسمك بعد', localOnly:'محفوظ في حسابك الخاص',
    requestTitle:'جهّز طلبك', requestSubtitle:'أدخل الحد الأدنى من المعلومات، ثم اختر بنكاً أو أكثر لإعداد خطاب مستقل لكل بنك.',
    details:'بياناتك الأساسية', nameLabel:'الاسم الكامل', namePlaceholder:'كما تود أن يظهر في الخطاب', emailLabel:'البريد الإلكتروني (اختياري)', emailPlaceholder:'name@example.com', nameHelp:'لا تدخل أي رقم هوية أو بيانات حساب أو كلمة مرور.', bankTitle:'اختر البنوك', bankHelp:'القائمة تضم ١٠ بنوك محلية و١٠ فروع لبنوك أجنبية مدرجة لدى بنك الكويت المركزي. ترسل كل خطاب بنفسك عبر القنوات الرسمية للبنك.', selected:'بنوك مختارة', generate:'إنشاء الخطابات', saveProfile:'احفظ وتابع', nameRequired:'يرجى إدخال الاسم الكامل.', emailInvalid:'يرجى إدخال بريد إلكتروني صحيح أو تركه فارغاً.', bankRequired:'اختر بنكاً واحداً على الأقل.',
    saved:'تم تجهيز طلباتك. أرسل كل خطاب بنفسك عبر القنوات الرسمية للبنك.', openedByLabel:'من المحتمل أنه فتح لك الحساب؟', openedByPlaceholder:'اختر إجابة (اختياري)', openedByOptions:{father:'الأب',mother:'الأم',grandfather:'الجد',grandmother:'الجدة',relative:'قريب آخر',myself:'أنا',unsure:'غير متأكد'}, yearRangeLabel:'تقريباً متى؟ (اختياري)', yearFromLabel:'من', yearToLabel:'إلى', yearSelectPlaceholder:'اختر سنة', letterLanguageLabel:'لغة الخطاب', arabicOption:'العربية', englishOption:'الإنجليزية',
    localBanksLabel:'البنوك المحلية (10)', foreignBanksLabel:'فروع البنوك الأجنبية (10)', selectAllBanks:'تحديد الكل', clearAllBanks:'إلغاء التحديد', alreadyPrepared:'تم إعداد طلب لهذا البنك مسبقاً',
    banksTitle:'البنوك والردود', banksSubtitle:'تابع طلباتك وسجّل حالة الإرسال والرد من كل بنك.',
    noBanks:'لا توجد طلبات للمتابعة', noBanksText:'أنشئ طلباً لكل بنك تود مراسلته.', letter:'الخطاب الجاهز', copy:'نسخ', copied:'تم نسخ الخطاب', print:'طباعة', markSent:'تحديد كمرسل', sentToast:'تم تسجيل الإرسال', notSent:'لم يُرسل بعد', sentWaiting:'أُرسل، بانتظار الرد', replyLabel:'اختر رد البنك', pending:'بانتظار الرد', found:'تم العثور على حساب محتمل', none:'لا يوجد حساب', more:'معلومات إضافية مطلوبة', updated:'تم تحديث الحالة', letterHint:'أكمل خانة الرقم المدني بخط اليد قبل الإرسال. تحقق من متطلبات البنك وقناته الرسمية.', viewLetter:'عرض الخطاب', hideLetter:'إخفاء الخطاب', downloadAll:'تنزيل كل الخطابات', sentSummary:'تم إرسالها', repliedSummary:'تم الرد عليها', of:'من',
    reportTitle:'ملخص طلباتك', reportSubtitle:'ملخص خاص لما أدخلته أنت. النتيجة لا تؤكد وجود أموال أو حقاً في المطالبة.',
    total:'إجمالي الطلبات', sentCount:'تم إرسالها', foundCount:'ردود تشير إلى حساب', noAccountCount:'ردود بعدم وجود حساب', pendingCount:'بانتظار الرد', moreCount:'تحتاج معلومات إضافية', foundListTitle:'البنوك التي أفادت باحتمال وجود حساب', foundListEmpty:'لا توجد ردود تشير إلى حساب حتى الآن.',
    nextTitle:'إذا أخبرك البنك بوجود حساب', nextText:'تواصل مباشرةً مع البنك عبر موقعه أو فرعه الرسمي لمعرفة المستندات والإجراءات الحالية. لا ترسل وثائق حساسة عبر روابط غير موثوقة.',
    nextSteps:['اتصل بالبنك باستخدام قناة رسمية تجدها بنفسك.','اسأل عن إثبات الهوية والمستندات المطلوبة وطريقة التحقق من صفتك.','لا تدفع رسوماً لوسيط ولا تشارك كلمة مرور أو رمز تحقق.'],
    safety:'تنبيه مهم', safetyText:'ذُخري أداة تنظيم مجانية فقط. لا تضمن العثور على حساب أو استرداد أموال، ولا تمثل بنكاً أو جهة حكومية. لا توجد مدفوعات أو خدمة إرسال آلي.',
    footer:'خيط يوصلك لحقّك', footerNote:'لا تشارك أرقام الهوية أو الحسابات أو كلمات المرور هنا.', footerHow:'كيف يشتغل في الواقع', footerPrivacy:'الخصوصية', competitionLine:'Built for the UniCODE · Web with AI competition',
    howTitle:'كيف يشتغل في الواقع', howSubtitle:'ذُخري ينظم الطلبات والمتابعة؛ أنت تتواصل مع البنوك بنفسك.', howSteps:['اكتب اسمك وبريدك الإلكتروني الاختياري مرة واحدة.','جهّز ذُخري طلباً لكل بنك. اترك خانة الرقم المدني فارغة واملأها بخط اليد.','أرسل كل طلب بنفسك عبر القناة الرسمية للبنك، ثم سجل الرد في ذُخري.','إذا أشار البنك إلى حساب محتمل، تواصل معه مباشرةً للتحقق من الملكية وخطوات المطالبة.'],
    privacyPageTitle:'الخصوصية', privacyPageSubtitle:'كيف نحمي بياناتك؟', privacyPoints:['بياناتك محفوظة في حسابك الخاص، ومحد يشوفها غيرك.','نستخدم صلاحيات حماية على مستوى الصفوف بحيث لا يمكن لأي مستخدم آخر رؤية أو تعديل بياناتك.','لا نطلب أو نخزن رقم البطاقة المدنية أو رقم الحساب المصرفي أو الأرقام السرية للبنوك.','يمكنك حذف جميع بياناتك المحفوظة في أي وقت من هذه الصفحة.'],
    letterSubject:'الموضوع: طلب التحقق من حساب مصرفي قديم محتمل', letterGreeting:'السادة / فريق خدمة العملاء المحترمين،', letterBody:'أرجو مساعدتي في التحقق مما إذا كان لديكم حساب مصرفي قديم مسجل باسمي، أو حساب سبق أن فُتح باسمي.', letterIdentity:'الرقم المدني: ____________________________________ (يُستكمل بخط اليد)', letterRequest:'يرجى إرشادي إلى إجراءات التحقق والمستندات المطلوبة عبر قنواتكم الرسمية. لن أرسل أي بيانات أو مستندات حساسة ما لم تطلبها الجهة المختصة بطريقة آمنة.', letterThanks:'وتفضلوا بقبول فائق الاحترام،', letterName:'الاسم:', letterContact:'البريد الإلكتروني (اختياري):', letterDate:'التاريخ:', letterChildBy:'قد يكون الحساب قد فُتح لي في طفولتي من قبل', letterSelfContext:'قد أكون فتحت الحساب بنفسي', letterUnsureContext:'قد يكون الحساب قد فُتح لي، لكنني غير متأكد ممن فتحه', letterAround:'تقريباً في', letterYearOnlyLead:'قد يكون الحساب قد فُتح تقريباً في', relationshipSentenceLabels:{father:'والدي',mother:'والدتي',grandfather:'جدي',grandmother:'جدتي',relative:'أحد أقاربي'}, back:'رجوع', reportCta:'عرض الملخص', notFoundTitle:'الصفحة غير موجودة', notFoundText:'لم نتمكن من العثور على هذه الصفحة.',
    authEyebrow:'الحساب', authTitle:'حسابك في ذُخري', authSubtitle:'أنشئ حساباً أو سجّل دخولك لحفظ طلباتك والردود بأمان في حسابك الخاص.', authTabCreate:'إنشاء حساب', authTabLogin:'تسجيل الدخول', authNameLabel:'الاسم', authNamePlaceholder:'الاسم الكامل', authEmailLabel:'البريد الإلكتروني', authPasswordLabel:'كلمة المرور', authPasswordPlaceholder:'6 أحرف على الأقل', authCreateSubmit:'إنشاء حساب', authLoginSubmit:'تسجيل الدخول', authLoading:'جاري المعالجة...', authNameRequired:'يرجى إدخال اسمك.', authEmailRequired:'يرجى إدخال بريد إلكتروني صحيح.', authPasswordRequired:'يرجى إدخال كلمة مرور من 6 أحرف على الأقل.', authConfirmEmail:'تم إنشاء حسابك. يرجى تأكيد بريدك الإلكتروني من الرسالة التي وصلتك ثم تسجيل الدخول.', authWelcomeToast:'تم تسجيل الدخول بنجاح', authCreatedToast:'تم إنشاء حسابك بنجاح', authLogout:'تسجيل الخروج', authLoggedOutToast:'تم تسجيل الخروج', authNotConfigured:'خدمة الحسابات غير مفعلة حالياً.',
    deleteDataTitle:'حذف جميع بياناتي', deleteDataButton:'حذف جميع بياناتي', deleteDataConfirmText:'هل أنت متأكد؟ سيتم حذف بيانات طلبك وحالات البنوك والحسابات المسجلة نهائياً ولا يمكن التراجع عن ذلك.', deleteDataConfirmButton:'نعم، احذف جميع بياناتي', deleteDataDeleting:'جاري الحذف...', deleteDataCancel:'إلغاء', deleteDataSuccess:'تم حذف جميع بياناتك المحفوظة', deleteDataError:'تعذر حذف البيانات الآن. يرجى المحاولة مرة أخرى.',
    foundAccountsHeading:'تفاصيل الحسابات التي تم العثور عليها (اختياري)', addFoundAccount:'إضافة تفاصيل حساب', accountTypeLabel:'نوع الحساب', accountTypePlaceholder:'مثال: حساب توفير', yearOpenedLabel:'سنة الفتح', accountStatusLabel:'حالة الحساب', accountStatusOptions:{active:'نشط',dormant:'خامل',closed:'مغلق'}, balanceLabel:'الرصيد (د.ك)', balancePlaceholder:'0.000', saveAccount:'حفظ الحساب', saving:'جاري الحفظ...', accountSaved:'تم حفظ تفاصيل الحساب', accountDeleted:'تم حذف سجل الحساب', removeAccount:'حذف', saveError:'تعذر حفظ التغييرات. يرجى المحاولة مرة أخرى.', currencyKd:'د.ك', sentOnLabel:'أُرسل في',
  },
  en: {
    navRequest:'My request', navBanks:'Tracker', navReport:'Report', waitingCountLabel:'banks waiting for a reply',
    lang:'العربية', pageTitle:"Dhukri | The thread back to what's yours", eyebrow:'About KD 90 million sits forgotten in Kuwaiti banks', headline:'What happened to my accounts?', homeSubtitle:'Enter your details once, and we prepare a request for every bank in Kuwait.', moneyMessage:"We never move money. We prepare the requests, and you send them through each bank's official channels", welcome:'One ready request for every bank, and track every reply with one tap',
    start:'Start my search', demo:'Try as Noura (demo)', demoNotice:'This is a sample form for Noura; no request has been sent to any bank and nothing is saved.',
    trustMade:'Made in Kuwait', trustPasswords:'No passwords', trustMoney:'We never move money',
    steps:['Enter your details once','Send the ready requests and track the replies','See your report and claim your money'], stepText:['We use only your name and optional email.','A separate request for every bank, with the ID field left blank for handwriting.','Track every reply, then follow the bank’s steps to claim any eligible money.'],
    inquiries:'Your requests', noInquiries:'You haven’t started yet.', noInquiryText:'Enter your details once and we’ll prepare a request for every bank.', newRequest:'Create a request', viewAll:'View all',
    privacy:'Your privacy comes first', privacyText:'Your data is saved in your private account, and only you can see it. We never ask for a Civil ID, bank account number, or PIN.',
    profile:'Your profile', profileEmpty:'Your name is not added yet', localOnly:'Saved in your private account',
    requestTitle:'Prepare your request', requestSubtitle:'Enter only what is needed, then choose one or more banks to prepare a separate letter for each.',
    details:'Your basic details', nameLabel:'Full name', namePlaceholder:'As you want it to appear on the letter', emailLabel:'Email (optional)', emailPlaceholder:'name@example.com', nameHelp:'Do not enter an ID number, account details, or password.', bankTitle:'Choose banks', bankHelp:"This list includes 10 local banks and 10 foreign bank branches listed by the Central Bank of Kuwait. You send each letter yourself through the bank's official channels.", selected:'banks selected', generate:'Prepare letters', saveProfile:'Save and continue', nameRequired:'Enter your full name.', emailInvalid:'Enter a valid email address or leave it blank.', bankRequired:'Select at least one bank.',
    saved:'Your requests are ready. You send each letter yourself through the bank’s official channels.', openedByLabel:'Who might have opened an account for you?', openedByPlaceholder:'Choose an option (optional)', openedByOptions:{father:'Father',mother:'Mother',grandfather:'Grandfather',grandmother:'Grandmother',relative:'Another relative',myself:'Myself',unsure:'Not sure'}, yearRangeLabel:'Roughly when? (optional)', yearFromLabel:'From', yearToLabel:'To', yearSelectPlaceholder:'Select year', letterLanguageLabel:'Letter language', arabicOption:'Arabic', englishOption:'English',
    localBanksLabel:'Local banks (10)', foreignBanksLabel:'Foreign bank branches (10)', selectAllBanks:'Select all', clearAllBanks:'Clear all', alreadyPrepared:'A request is already prepared for this bank',
    banksTitle:'Banks & replies', banksSubtitle:'Track your requests and record when each bank replies.',
    noBanks:'No requests to track', noBanksText:'Prepare a request for each bank you want to contact.', letter:'Prepared letter', copy:'Copy', copied:'Letter copied', print:'Print', markSent:'Mark as sent', sentToast:'Send recorded', notSent:'Not sent', sentWaiting:'Sent, waiting', replyLabel:'Record the bank’s reply', pending:'Waiting for reply', found:'Found an account', none:'No account', more:'More info needed', updated:'Status updated', letterHint:'Fill the Civil ID blank by hand before sending. Check the bank’s requirements and official channel.', viewLetter:'View letter', hideLetter:'Hide letter', downloadAll:'Download all letters', sentSummary:'sent', repliedSummary:'replied', of:'of',
    reportTitle:'Your request summary', reportSubtitle:'A private summary of what you recorded. It does not confirm money exists or that you can claim it.',
    total:'Total requests', sentCount:'Marked sent', foundCount:'Replies indicating an account', noAccountCount:'Replies with no account', pendingCount:'Waiting for a reply', moreCount:'More information needed', foundListTitle:'Banks that reported a possible account', foundListEmpty:'No replies indicating a possible account yet.',
    nextTitle:'If a bank says an account may exist', nextText:'Contact the bank directly using its official website or branch to learn current documents and procedures. Never send sensitive documents through untrusted links.',
    nextSteps:['Contact the bank through an official channel you find independently.','Ask about identity verification, required documents, and how to prove your entitlement.','Do not pay an intermediary or share a password or verification code.'],
    safety:'Please note', safetyText:'Dhukri is a free organizing tool only. It cannot guarantee an account or recovery of money, and is not a bank or government service. No payment or automatic sending is involved.',
    footer:"The thread back to what's yours", footerNote:'Do not share ID numbers, account numbers, or passwords here.', footerHow:'How it works for real', footerPrivacy:'Privacy', competitionLine:'Built for the UniCODE · Web with AI competition',
    howTitle:'How it works for real', howSubtitle:'Dhukri organizes the requests and tracking; you contact the banks yourself.', howSteps:['Enter your name and optional email once.','Dhukri prepares a request for every bank. Leave the Civil ID blank and fill it in by hand.','Send each request yourself through the bank’s official channel, then record the reply in Dhukri.','If a bank reports a possible account, contact it directly to verify ownership and claim steps.'],
    privacyPageTitle:'Privacy', privacyPageSubtitle:'How your data is protected', privacyPoints:['Your data is saved in your private account, and only you can see it.','Row-level security ensures no other user can view or change your records.','We never ask for or store Civil ID numbers, bank account numbers, or bank PINs.','You can delete all of your saved data at any time from this page.'],
    letterSubject:'Request to check for a possible old bank account', letterGreeting:'Dear Customer Service Team,', letterBody:'Please help me check whether an old bank account may be registered in my name, or whether I may have opened an account in the past.', letterIdentity:'Civil ID: ____________________________________ (to be completed by hand)', letterRequest:'Please guide me to your official verification procedure and required documents. I will not send sensitive details or documents with this letter unless requested securely by the appropriate team.', letterThanks:'Sincerely,', letterName:'Name:', letterContact:'Email (optional):', letterDate:'Date:', letterChildBy:'The account may have been opened for me as a child by', letterSelfContext:'I may have opened the account myself', letterUnsureContext:'The account may have been opened for me, but I am not sure who opened it', letterAround:'around', letterYearOnlyLead:'The account may have been opened around', relationshipSentenceLabels:{father:'my father',mother:'my mother',grandfather:'my grandfather',grandmother:'my grandmother',relative:'another relative'}, back:'Back', reportCta:'View summary', notFoundTitle:'Page not found', notFoundText:'We could not find that page.',
    authEyebrow:'Account', authTitle:'Your Dhukri account', authSubtitle:'Create an account or log in to save your requests and replies privately.', authTabCreate:'Create account', authTabLogin:'Log in', authNameLabel:'Name', authNamePlaceholder:'Full name', authEmailLabel:'Email', authPasswordLabel:'Password', authPasswordPlaceholder:'At least 6 characters', authCreateSubmit:'Create account', authLoginSubmit:'Log in', authLoading:'Please wait...', authNameRequired:'Enter your name.', authEmailRequired:'Enter a valid email address.', authPasswordRequired:'Enter a password of at least 6 characters.', authConfirmEmail:'Your account was created. Please check your email to confirm your address, then log in.', authWelcomeToast:'Logged in successfully', authCreatedToast:'Account created successfully', authLogout:'Log out', authLoggedOutToast:'Logged out', authNotConfigured:'Account service is not configured right now.',
    deleteDataTitle:'Delete all my data', deleteDataButton:'Delete all my data', deleteDataConfirmText:'Are you sure? This permanently deletes your request details, bank statuses, and saved found accounts. This cannot be undone.', deleteDataConfirmButton:'Yes, delete all my data', deleteDataDeleting:'Deleting...', deleteDataCancel:'Cancel', deleteDataSuccess:'All your saved data has been deleted', deleteDataError:'Could not delete your data right now. Please try again.',
    foundAccountsHeading:'Found account details (optional)', addFoundAccount:'Add account details', accountTypeLabel:'Account type', accountTypePlaceholder:'Example: Savings', yearOpenedLabel:'Year opened', accountStatusLabel:'Account status', accountStatusOptions:{active:'Active',dormant:'Dormant',closed:'Closed'}, balanceLabel:'Balance (KD)', balancePlaceholder:'0.000', saveAccount:'Save account', saving:'Saving...', accountSaved:'Account details saved', accountDeleted:'Account entry removed', removeAccount:'Remove', saveError:'Could not save changes. Please try again.', currencyKd:'KD', sentOnLabel:'Sent on',
  }
};

function getFirstName(user: User | null, profileName: string): string {
  const full = profileName.trim() || String(user?.user_metadata?.full_name || '').trim();
  if (full) return full.split(/\s+/)[0];
  const email = user?.email || '';
  return email.includes('@') ? email.split('@')[0] : '';
}

function makeLetter(bank: Bank, p: Profile): string {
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
  return <Link href="/" className="brand" data-testid="link-brand-home" aria-label={lang === 'ar' ? 'شاشة البداية لذُخري' : 'Dhukri start screen'}>
    <img className="brand-logo" src="/assets/dhukri-logo-horizontal-dark-transparent.png" alt={lang === 'ar' ? 'ذُخري' : 'Dhukri'} />
  </Link>;
}

function Sadu() {
  return <div className="sadu" aria-hidden="true"><svg width="100%" height="10" preserveAspectRatio="none" viewBox="0 0 160 10">
    <defs><pattern id="sadu-pattern" width="32" height="10" patternUnits="userSpaceOnUse"><path d="M0 5h4L8 1l4 4h4l4 4 4-4h4l4-4 4 4" fill="none" stroke="#e0c17d" strokeWidth=".75"/></pattern></defs>
    <rect width="100%" height="10" fill="url(#sadu-pattern)"/>
  </svg></div>;
}

function Shell({
  lang,
  setLang,
  waitingCount,
  notice,
  user,
  firstName,
  onLogout,
  children,
}: {
  lang: Lang;
  setLang: (v: Lang) => void;
  waitingCount: number;
  notice: string;
  user: User | null;
  firstName: string;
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

  const nav = [
    { href: '/request', label: t.navRequest, icon: <Clipboard size={19} /> },
    { href: '/banks', label: t.navBanks, icon: <Banknote size={19} /> },
    { href: '/report', label: t.navReport, icon: <FileText size={19} /> },
  ];
  const showNavigation = path !== '/' && path !== '/login';

  return (
    <div className={`app-shell ${showNavigation ? 'has-mobile-nav' : ''}`} dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang}>
      <header className="site-header">
        <div className="header-inner">
          <div className="header-top">
            <Logo lang={lang} />
            <div className="header-tools">
              {user && (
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
              <button className="lang-switch" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} data-testid="button-language">
                {t.lang}
              </button>
            </div>
          </div>
          {showNavigation && (
            <nav className="nav mobile-bottom-nav" aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}>
              {nav.map(({ href, label, icon }) => (
                <Link
                  key={href}
                  href={href}
                  className={`nav-link ${path === href ? 'active' : ''}`}
                  aria-current={path === href ? 'page' : undefined}
                  aria-label={href === '/banks' && waitingCount > 0 ? `${label}, ${waitingCount} ${t.waitingCountLabel}` : label}
                  data-testid={`link-nav-${href.slice(1)}`}
                >
                  <span className="nav-icon" aria-hidden="true">
                    {icon}
                    {href === '/banks' && waitingCount > 0 && <span className="nav-badge nav-badge-icon">{waitingCount}</span>}
                  </span>
                  <span className="nav-label">{label}</span>
                  {href === '/banks' && waitingCount > 0 && (
                    <span className="nav-badge nav-badge-tab" aria-hidden="true">
                      {waitingCount}
                    </span>
                  )}
                </Link>
              ))}
            </nav>
          )}
        </div>
        <Sadu />
      </header>
      {notice && (
        <div className="toast-message" role="status" aria-live="polite" data-testid="status-toast">
          {notice}
        </div>
      )}
      <main className="main">{children}</main>
      <Sadu />
      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand-block">
            <span className="footer-brand">ذُخري · DHUKRI</span>
            <div className="footer-tagline">{t.footer}</div>
            <div className="footer-links">
              <Link href="/how-it-works" data-testid="link-footer-how">
                {t.footerHow}
              </Link>
              <Link href="/privacy" data-testid="link-footer-privacy">
                {t.footerPrivacy}
              </Link>
            </div>
            <div className="footer-competition">{t.competitionLine}</div>
          </div>
          <div className="footer-disclaimer">
            {t.footerNote} {t.moneyMessage}
          </div>
        </div>
      </footer>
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

function BankBadge({ bank }: { bank: Bank }) {
  return (
    <div className="bank-badge" style={{ background: bank.tint, color: bank.color }} aria-hidden="true">
      {bank.initial}
    </div>
  );
}

const emptyProfile: Profile = {
  name: '',
  email: '',
  openedBy: '',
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

  const [user, setUser] = useState<User | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [foundAccounts, setFoundAccounts] = useState<FoundAccount[]>([]);

  const [requestName, setRequestName] = useState('');
  const [requestEmail, setRequestEmail] = useState('');
  const [requestOpenedBy, setRequestOpenedBy] = useState<OpenedBy | ''>('');
  const [requestYearFrom, setRequestYearFrom] = useState('');
  const [requestYearTo, setRequestYearTo] = useState('');
  const [requestLanguage, setRequestLanguage] = useState<Lang | null>(null);
  const [selectedBanks, setSelectedBanks] = useState<string[]>([]);
  const [formErrors, setFormErrors] = useState<Partial<Record<'name' | 'email' | 'banks', string>>>({});
  const [savingRequest, setSavingRequest] = useState(false);
  const [demoPrefill, setDemoPrefill] = useState(false);

  const [notice, setNotice] = useState('');
  const [printingId, setPrintingId] = useState<string | null>(null);
  const [openLetterId, setOpenLetterId] = useState<string | null>(null);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingData, setDeletingData] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const noticeTimerRef = useRef<number | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const banksSectionRef = useRef<HTMLDivElement>(null);
  const isDemoModeRef = useRef(isDemoMode);
  isDemoModeRef.current = isDemoMode;

  const [path, setPath] = useLocation();
  const routeHistoryRef = useRef<string[]>([]);
  const trackedPathRef = useRef(path);
  const t = copy[lang];
  const rtl = lang === 'ar';

  const bankById = (id: string) =>
    banks.find((b) => b.id === id) || {
      id,
      en: id,
      ar: id,
      initial: id.slice(0, 1).toUpperCase() || 'B',
      color: '#4b648b',
      tint: '#ebeff5',
    };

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
    try {
      const data = await loadUserData(activeUser.id);
      if (isDemoModeRef.current) return;

      const metaName = String(activeUser.user_metadata?.full_name || '').trim();
      const loadedProfile: Profile = data.request
        ? {
            name: data.request.full_name || metaName,
            email: data.request.contact_email || '',
            openedBy: data.request.opened_by || '',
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
      const bankOrder = new Map(banks.map((b, i) => [b.id, i]));
      const sortedRows = [...data.bankRequests].sort(
        (a, b) => (bankOrder.get(a.bank_key) ?? 999) - (bankOrder.get(b.bank_key) ?? 999),
      );
      setInquiries(
        sortedRows.map((row) => {
          const bank = banks.find((b) => b.id === row.bank_key) || {
            id: row.bank_key,
            en: row.bank_name_en,
            ar: row.bank_name_ar,
            initial: (row.bank_name_en || 'B').slice(0, 1).toUpperCase(),
            color: '#4b648b',
            tint: '#ebeff5',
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

  useEffect(() => {
    window.scrollTo(0, 0);
    setConfirmDeleteOpen(false);
    setDeleteError('');
  }, [path]);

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
      const defaultName = demoPrefill ? (rtl ? 'نورة' : 'Noura') : profile.name;
      setRequestName(defaultName);
      setRequestEmail(demoPrefill ? '' : profile.email);
      setRequestOpenedBy(demoPrefill ? '' : profile.openedBy);
      setRequestYearFrom(demoPrefill ? '' : profile.yearFrom);
      setRequestYearTo(demoPrefill ? '' : profile.yearTo);
      setRequestLanguage(demoPrefill ? null : profile.name ? profile.letterLanguage : null);
      setSelectedBanks(banks.filter((bank) => !inquiries.some((inquiry) => inquiry.bankId === bank.id)).map((bank) => bank.id));
      setFormErrors({});
      setDemoPrefill(false);
    }
  }, [path, profile, inquiries, demoPrefill, rtl]);

  useEffect(
    () => () => {
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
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

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setIsDemoMode(false);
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
      showNotice(rtl ? 'تعذر النسخ. حدد الخطاب وانسخه يدوياً.' : 'Copy unavailable. Select and copy the letter manually.');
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
      return new Intl.DateTimeFormat(rtl ? 'ar-KW' : 'en-GB', { dateStyle: 'medium' }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  };

  const startSearch = () => {
    setDemoPrefill(false);
    if (user) {
      if (isDemoMode) {
        setIsDemoMode(false);
        isDemoModeRef.current = false;
        void hydrateFromSupabase(user);
      }
      setPath('/request');
    } else {
      setIsDemoMode(false);
      setPath('/login');
    }
  };

  const startRequestFromEmpty = () => {
    setDemoPrefill(false);
    if (user || isDemoMode) {
      setPath('/request');
    } else {
      setPath('/login');
    }
  };

  const startDemo = () => {
    setIsDemoMode(true);
    isDemoModeRef.current = true;
    setProfile(emptyProfile);
    setInquiries([]);
    setFoundAccounts([]);
    setDemoPrefill(true);
    showNotice(t.demoNotice);
    setPath('/request');
  };

  const Home = () => (
    <>
      <div className="home-heading">
        <img
          className="home-brand-symbol"
          src="/assets/dhukri-symbol-light-transparent.png"
          alt={rtl ? 'شعار ذُخري' : 'Dhukri brand symbol'}
        />
        <PageHead eyebrow={t.eyebrow} title={t.headline} subtitle={t.homeSubtitle} />
      </div>
      <section className="hero-panel">
        <div className="hero-copy">
          <h2>{t.welcome}</h2>
        </div>
        <div className="hero-cta">
          <button className="button" onClick={startSearch} data-testid="button-start-inquiry">
            {t.start} {rtl ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
          </button>
          <button className="button secondary small" onClick={startDemo} data-testid="button-demo-noura">
            {t.demo}
          </button>
          <div className="hero-trust-strip" aria-label={rtl ? 'معلومات الثقة' : 'Trust information'}>
            <span className="hero-trust-item">
              <MapPin size={13} />
              {t.trustMade}
            </span>
            <span className="hero-trust-item">
              <LockKeyhole size={13} />
              {t.trustPasswords}
            </span>
            <span className="hero-trust-item">
              <Banknote size={13} />
              {t.trustMoney}
            </span>
          </div>
        </div>
      </section>
      <div className="steps">
        {t.steps.map((s, i) => (
          <div className="step-card" key={s}>
            <div className="step-no">0{i + 1}</div>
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
    const availableBanks = banks.filter((bank) => !inquiries.some((item) => item.bankId === bank.id));
    const toggle = (id: string) => {
      setSelectedBanks((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));
      setFormErrors((old) => ({ ...old, banks: undefined }));
    };
    const updateError = (field: 'name' | 'email', value: string) =>
      setFormErrors((old) => ({ ...old, [field]: value || undefined }));
    const renderBank = (bank: Bank) => {
      const isSelected = selectedBanks.includes(bank.id);
      const isPrepared = !availableBanks.some((item) => item.id === bank.id);
      return (
        <label
          className={`bank-option ${isSelected ? 'selected' : ''} ${isPrepared ? 'disabled' : ''}`}
          key={bank.id}
          data-testid={`option-bank-${bank.id}`}
        >
          <input
            type="checkbox"
            checked={isSelected}
            disabled={isPrepared}
            onChange={() => toggle(bank.id)}
            data-testid={`checkbox-bank-${bank.id}`}
          />
          <BankBadge bank={bank} />
          <div className="bank-meta">
            {rtl ? bank.ar : bank.en}
            {isPrepared && <small className="bank-already-prepared">{t.alreadyPrepared}</small>}
          </div>
          {isSelected && <Check size={16} color="#98743a" />}
        </label>
      );
    };

    const submit = async (e: FormEvent) => {
      e.preventDefault();
      const errors: typeof formErrors = {};
      if (!requestName.trim()) errors.name = t.nameRequired;
      if (requestEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requestEmail.trim())) errors.email = t.emailInvalid;
      const newBankIds = selectedBanks.filter((id) => availableBanks.some((bank) => bank.id === id));
      if (newBankIds.length === 0) errors.banks = t.bankRequired;
      setFormErrors(errors);
      if (Object.keys(errors).length > 0) return;

      const selectedLetterLanguage = requestLanguage ?? lang;
      const p: Profile = {
        name: requestName.trim(),
        email: requestEmail.trim(),
        openedBy: requestOpenedBy,
        yearFrom: requestYearFrom,
        yearTo: requestYearTo,
        letterLanguage: selectedLetterLanguage,
      };

      if (user && !isDemoMode) {
        setSavingRequest(true);
        try {
          await saveRequestProfile(user.id, p);
          const inserted = await upsertBankRequests(
            user.id,
            newBankIds.map((bankId) => bankById(bankId)),
          );
          setProfile(p);
          const refreshedExisting = inquiries.map((q) => ({
            ...q,
            letter: makeLetter(bankById(q.bankId), p),
            letterLanguage: selectedLetterLanguage,
          }));
          const freshFromDb: Inquiry[] = inserted
            .filter((row) => !inquiries.some((q) => q.bankId === row.bank_key))
            .map((row) => {
              const mapped = fromDbStatus(row.status);
              return {
                id: row.id,
                bankId: row.bank_key,
                letter: makeLetter(bankById(row.bank_key), p),
                letterLanguage: selectedLetterLanguage,
                sent: mapped.sent,
                sentAt: row.sent_at,
                reply: mapped.reply,
              };
            });
          setInquiries([...refreshedExisting, ...freshFromDb]);
          showNotice(t.saved);
          setPath('/banks');
        } catch {
          showNotice(t.saveError);
        } finally {
          setSavingRequest(false);
        }
        return;
      }

      setProfile(p);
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
          letter: makeLetter(bankById(q.bankId), p),
          letterLanguage: selectedLetterLanguage,
        })),
        ...fresh,
      ]);
      showNotice(t.saved);
      setPath('/banks');
    };

    return (
      <>
        <PageHead eyebrow={t.navRequest} title={t.requestTitle} subtitle={t.requestSubtitle} onBack={goBack} backLabel={t.back} rtl={rtl} />
        <form className="card form-card" onSubmit={submit} noValidate>
          <div className="card-head">
            <div>
              <h2 className="card-title">{t.details}</h2>
              <p className="card-note">{t.nameHelp}</p>
            </div>
            <LockKeyhole size={19} color="#a17e40" />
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
            <div className="field">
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
            <div className="field full">
              <label>{t.yearRangeLabel}</label>
              <div className="year-selects">
                <div className="field year-select-field">
                  <label htmlFor="year-from">{t.yearFromLabel}</label>
                  <select
                    id="year-from"
                    value={requestYearFrom}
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
                  <select id="year-to" value={requestYearTo} onChange={(e) => setRequestYearTo(e.target.value)}>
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
              <p className="card-note">{t.bankHelp}</p>
            </div>
          </div>
          <div className="bank-selection-tools">
            <p className="selection-count">
              {selectedBanks.length} {t.selected}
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
            <h3 className="bank-group-title">{t.localBanksLabel}</h3>
            <div className="bank-grid">{banks.slice(0, 10).map(renderBank)}</div>
            <details className="foreign-bank-group">
              <summary>{t.foreignBanksLabel}</summary>
              <div className="bank-grid">{banks.slice(10).map(renderBank)}</div>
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
            <button className="button" type="submit" disabled={savingRequest} data-testid="button-generate-letters">
              {savingRequest ? t.saving : t.generate} {!savingRequest && (rtl ? <ArrowLeft size={16} /> : <ArrowRight size={16} />)}
            </button>
          </div>
        </form>
      </>
    );
  };

  const BanksPage = () => {
    const sentCount = inquiries.filter((item) => item.sent).length;
    const repliedCount = inquiries.filter((item) => item.sent && item.reply !== 'pending').length;
    const replyOptions: Reply[] = ['found', 'none', 'more'];
    return (
      <>
        <PageHead eyebrow={t.navBanks} title={t.banksTitle} subtitle={t.banksSubtitle} onBack={goBack} backLabel={t.back} rtl={rtl} />
        {inquiries.length > 0 && (
          <section className="bank-summary card" aria-label={t.banksTitle}>
            <div className="bank-summary-top">
              <strong className="bank-summary-text">
                {sentCount} {t.of} {banks.length} {t.sentSummary} · {repliedCount} {t.repliedSummary}
              </strong>
              <button className="button secondary" onClick={downloadAllLetters} data-testid="button-download-all">
                <Download size={16} />
                {t.downloadAll}
              </button>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label={t.sentSummary}
              aria-valuemin={0}
              aria-valuemax={banks.length}
              aria-valuenow={sentCount}
            >
              <div className="progress-fill" style={{ width: `${(sentCount / banks.length) * 100}%` }} />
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
              <button className="button" onClick={startRequestFromEmpty} data-testid="button-banks-create">
                {t.requestTitle}
              </button>
            </div>
          </div>
        ) : (
          <div className="bank-request-list">
            {inquiries.map((q) => {
              const bank = bankById(q.bankId);
              const status = statusFor(q);
              const isOpen = openLetterId === q.id;
              const bankFoundAccounts = foundAccounts.filter((acc) => acc.bankRequestId === q.id);
              return (
                <article
                  className={`card bank-request-card print-target ${printingId === q.id ? 'is-printing' : ''}`}
                  key={q.id}
                  data-testid={`card-bank-inquiry-${q.id}`}
                >
                  <div className="bank-request-summary">
                    <BankBadge bank={bank} />
                    <div className="bank-meta">
                      <div className="bank-name">{rtl ? bank.ar : bank.en}</div>
                      {q.sent && q.sentAt && (
                        <div className="sent-date-note">
                          {t.sentOnLabel}: {formatDate(q.sentAt)}
                        </div>
                      )}
                    </div>
                    <span className={`status-pill ${status.kind}`}>{status.label}</span>
                  </div>
                  <div className="bank-actions">
                    <button
                      className="button secondary small"
                      onClick={() => setOpenLetterId(isOpen ? null : q.id)}
                      aria-expanded={isOpen}
                      data-testid={`button-view-letter-${q.id}`}
                    >
                      {isOpen ? t.hideLetter : t.viewLetter}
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
                  {isOpen && (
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
                </article>
              );
            })}
            <div className="notice info">
              <Info size={17} style={{ flexShrink: 0 }} />
              <div>
                <strong>{t.privacy}</strong>
                <p>
                  {t.privacyText} {t.letterHint}
                </p>
              </div>
            </div>
          </div>
        )}
      </>
    );
  };

  const Report = () => {
    const sentCount = inquiries.filter((q) => q.sent).length;
    const count = (r: Reply) => inquiries.filter((q) => q.reply === r).length;
    const stats = [
      ['total', inquiries.length],
      ['sentCount', sentCount],
      ['foundCount', count('found')],
      ['noAccountCount', count('none')],
      ['pendingCount', count('pending')],
    ] as const;
    if (sentCount === 0) {
      return (
        <>
          <PageHead eyebrow={t.navReport} title={t.reportTitle} subtitle={t.reportSubtitle} onBack={goBack} backLabel={t.back} rtl={rtl} />
          <div className="card">
            <div className="empty-state">
              <div className="empty-symbol">
                <FileText size={20} />
              </div>
              <strong>{t.noInquiries}</strong>
              <p>{t.noInquiryText}</p>
              <button className="button" onClick={startRequestFromEmpty} data-testid="button-report-create">
                {t.requestTitle}
              </button>
            </div>
          </div>
        </>
      );
    }
    return (
      <>
        <PageHead eyebrow={t.navReport} title={t.reportTitle} subtitle={t.reportSubtitle} onBack={goBack} backLabel={t.back} rtl={rtl} />
        <div className="content-grid">
          <section className="card">
            <h2 className="card-title">{t.inquiries}</h2>
            {stats.map(([key, value]) => (
              <div className="report-stat" key={key} data-testid={`stat-${key}`}>
                <div className="stat-value">{value}</div>
                <div className="stat-label">{t[key]}</div>
              </div>
            ))}
            <div className="found-list" data-testid="list-found-accounts">
              <h3 className="card-title">{t.foundListTitle}</h3>
              {inquiries.filter((q) => q.reply === 'found').length === 0 ? (
                <p className="card-note">{t.foundListEmpty}</p>
              ) : (
                inquiries
                  .filter((q) => q.reply === 'found')
                  .map((q) => {
                    const bank = bankById(q.bankId);
                    const bankAccounts = foundAccounts.filter((acc) => acc.bankRequestId === q.id);
                    return (
                      <div className="bank-row" key={q.id} data-testid={`row-found-account-${q.id}`}>
                        <BankBadge bank={bank} />
                        <div className="bank-meta">
                          <span className="bank-name">{rtl ? bank.ar : bank.en}</span>
                          {bankAccounts.length > 0 && (
                            <div className="report-found-accounts">
                              {bankAccounts.map((acc) => (
                                <span key={acc.id} className="report-found-account-pill">
                                  {acc.accountType || t.accountStatusOptions[acc.accountStatus]}
                                  {acc.balance !== '' ? ` · ${Number(acc.balance).toFixed(3)} ${t.currencyKd}` : ''}
                                  {acc.yearOpened ? ` · ${acc.yearOpened}` : ''}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <span className="status-pill found">{t.found}</span>
                      </div>
                    );
                  })
              )}
            </div>
          </section>
          <aside>
            <div className="card">
              <div className="empty-symbol">
                <Sparkles size={18} />
              </div>
              <h2 className="card-title">{t.nextTitle}</h2>
              <p className="card-note" style={{ lineHeight: 1.7 }}>
                {t.nextText}
              </p>
              <ol className="guidance-list">
                {t.nextSteps.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            </div>
            <div className="notice" style={{ marginTop: 15 }}>
              <ShieldCheck size={18} style={{ flexShrink: 0 }} />
              <div>
                <strong>{t.safety}</strong>
                <p>{t.safetyText}</p>
              </div>
            </div>
          </aside>
        </div>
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

        {user && (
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
    setIsDemoMode(false);
    isDemoModeRef.current = false;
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
        onLogout={() => void handleLogout()}
      >
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/login">
            {() => <LoginPage lang={lang} rtl={rtl} copy={t} onBack={goBack} onSuccess={handleAuthSuccess} />}
          </Route>
          <Route path="/request" component={Request} />
          <Route path="/banks" component={BanksPage} />
          <Route path="/report" component={Report} />
          <Route path="/how-it-works" component={HowItWorksPage} />
          <Route path="/privacy" component={PrivacyPage} />
          <Route component={LocalizedNotFound} />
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
