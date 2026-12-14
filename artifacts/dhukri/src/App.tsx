import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ArrowLeft, ArrowRight, Check, Clipboard, FileText, Info, LockKeyhole, Printer, ShieldCheck, Sparkles } from 'lucide-react';

type Lang = 'ar' | 'en';
type Reply = 'pending' | 'found' | 'none' | 'more';
type Bank = { id: string; en: string; ar: string; initial: string; color: string; tint: string };
type Inquiry = { id: string; bankId: string; letter: string; sent: boolean; reply: Reply };
type Profile = { name: string; email: string };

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

const copy = {
  ar: {
    navHome:'الرئيسية', navRequest:'طلب جديد', navBanks:'البنوك والردود', navReport:'الملخص',
    lang:'English', eyebrow:'مساحة خاصة للاستفسارات المصرفية', headline:'وين راحت حساباتي؟', homeSubtitle:'اكتب بياناتك مرة وحدة، ونجهز لك طلب لكل بنك في الكويت', moneyMessage:'ما ننقل أي فلوس، ونجهز لك الطلبات وأنت ترسلها للبنوك عبر قنواتها الرسمية', welcome:'طلب واحد جاهز لكل بنك، وتتبع الردود بضغطة',
    start:'ابدأ البحث', demo:'جرّب كـ نورة (تجربة)', demoNotice:'هذه تجربة باسم نورة؛ لم يُرسل أي طلب إلى أي بنك.',
    steps:['اكتب بياناتك مرة وحدة','أرسل الطلبات الجاهزة وتابع الردود','شوف تقريرك وطالب بفلوسك'], stepText:['نستخدم الاسم والبريد الإلكتروني الاختياري فقط.','خطاب منفصل لكل بنك، مع خانة هوية فارغة للتعبئة اليدوية.','تابع رد كل بنك، ثم اتبع إجراءاته للمطالبة بأي أموال مستحقة.'],
    inquiries:'طلباتك', noInquiries:'ما بديت للحين.', noInquiryText:'اكتب بياناتك مرة وحدة ونجهز طلب لكل بنك.', newRequest:'إنشاء طلب', viewAll:'عرض الكل',
    privacy:'خصوصيتك أولاً', privacyText:'لا نطلب رقم البطاقة المدنية أو رقم حساب أو كلمة مرور أو رقم سري. بياناتك تبقى مؤقتاً في هذه الجلسة، وتُمسح عند تحديث الصفحة أو إغلاقها.',
    profile:'ملفك', profileEmpty:'لم تضف اسمك بعد', localOnly:'محفوظ مؤقتاً في هذه الجلسة',
    requestTitle:'جهّز استفسارك', requestSubtitle:'أدخل الحد الأدنى من المعلومات، ثم اختر بنكاً أو أكثر لإعداد خطاب مستقل لكل بنك.',
    details:'بياناتك الأساسية', nameLabel:'الاسم الكامل', namePlaceholder:'كما تود أن يظهر في الخطاب', emailLabel:'البريد الإلكتروني (اختياري)', emailPlaceholder:'name@example.com', nameHelp:'لا تدخل أي رقم هوية أو بيانات حساب أو كلمة مرور.', bankTitle:'اختر البنوك', bankHelp:'القائمة تضم البنوك المحلية وفروع البنوك الأجنبية المدرجة لدى بنك الكويت المركزي. كل البنوك محددة مبدئياً؛ يمكنك إزالة ما لا تريد مراسلته. لا تُرسل ذُخري أي شيء نيابةً عنك.', selected:'بنوك مختارة', generate:'إنشاء الخطابات', saveProfile:'احفظ وتابع', validation:'يرجى إدخال الاسم واختيار بنك واحد على الأقل.', saved:'تم إعداد خطاباتك. أرسل كل خطاب بنفسك عبر القنوات الرسمية للبنك.',
    banksTitle:'البنوك والردود', banksSubtitle:'تابع كل استفسار على حدة. حالة الإرسال والرد تُحدّث يدوياً من قبلك.',
    noBanks:'لا توجد خطابات للمتابعة', noBanksText:'أضف البنوك التي تريد الاستفسار منها، وسنجهّز خطاباً منفصلاً لكل بنك.', letter:'الخطاب الجاهز', copy:'نسخ الخطاب', copied:'تم نسخ الخطاب', print:'طباعة', markSent:'سجّلت أنني أرسلته', sent:'تم تسجيل الإرسال', notSent:'لم يُسجّل الإرسال', replyLabel:'الرد من البنك', pending:'بانتظار الرد', found:'تم العثور على حساب محتمل', none:'لا يوجد حساب', more:'مطلوب معلومات إضافية', updated:'تم تحديث الحالة', letterHint:'أكمل خانة الرقم المدني بخط اليد قبل الإرسال. تحقق من متطلبات البنك وقناته الرسمية.',
    reportTitle:'ملخص استفساراتك', reportSubtitle:'ملخص خاص لما أدخلته أنت. النتيجة لا تؤكد وجود أموال أو حقاً في المطالبة.',
    total:'إجمالي الاستفسارات', sentCount:'تم إرسالها', foundCount:'ردود تشير إلى حساب', noAccountCount:'ردود بعدم وجود حساب', pendingCount:'بانتظار الرد', moreCount:'تحتاج معلومات إضافية', foundListTitle:'البنوك التي أفادت باحتمال وجود حساب', foundListEmpty:'لا توجد ردود تشير إلى حساب حتى الآن.',
    nextTitle:'إذا أخبرك البنك بوجود حساب', nextText:'تواصل مباشرةً مع البنك عبر موقعه أو فرعه الرسمي لمعرفة المستندات والإجراءات الحالية. لا ترسل وثائق حساسة عبر روابط غير موثوقة.',
    nextSteps:['اتصل بالبنك باستخدام قناة رسمية تجدها بنفسك.','اسأل عن إثبات الهوية والمستندات المطلوبة وطريقة التحقق من صفتك.','لا تدفع رسوماً لوسيط ولا تشارك كلمة مرور أو رمز تحقق.'],
    safety:'تنبيه مهم', safetyText:'ذُخري أداة تنظيم مجانية فقط. لا تضمن العثور على حساب أو استرداد أموال، ولا تمثل بنكاً أو جهة حكومية. لا توجد مدفوعات أو خدمة إرسال آلي.',
    footer:'ذُخري | أداة مجانية لتنظيم الاستفسارات المصرفية العائلية.', footerNote:'لا تشارك أرقام الهوية أو الحسابات أو كلمات المرور هنا. الإرسال والمتابعة عبر القنوات الرسمية للبنك.',
    letterSubject:'الموضوع: استفسار عن حساب مصرفي قديم محتمل', letterGreeting:'السادة / فريق خدمة العملاء المحترمين،', letterBody:'أرجو التكرم بمساعدتي في التحقق مما إذا كان لديكم حساب مصرفي قديم مسجل باسمي، أو حساب سبق أن فُتح باسمي.', letterIdentity:'الرقم المدني: ____________________________________ (يُستكمل بخط اليد)', letterRequest:'يرجى إرشادي إلى إجراءات التحقق والمستندات المطلوبة عبر قنواتكم الرسمية. لا أرسل أي بيانات أو مستندات حساسة عبر هذا الخطاب ما لم تطلبها الجهة المختصة بطريقة آمنة.', letterThanks:'وتفضلوا بقبول فائق الاحترام،', letterName:'الاسم:', letterContact:'البريد الإلكتروني (اختياري):', letterDate:'التاريخ:', letterArabicTitle:'نموذج خطاب استفسار', letterEngTitle:'Inquiry letter template', letterEnglishHead:'ENGLISH', letterArabicHead:'العربية', back:'رجوع', reportCta:'عرض الملخص', notFoundTitle:'الصفحة غير موجودة', notFoundText:'لم نتمكن من العثور على هذه الصفحة.',
  },
  en: {
    navHome:'Home', navRequest:'New inquiry', navBanks:'Banks & replies', navReport:'Summary',
    lang:'العربية', eyebrow:'A private space for bank inquiries', headline:'What happened to my accounts?', homeSubtitle:'Enter your details once, and we prepare a request for every bank in Kuwait', moneyMessage:"We never move money. We prepare the requests, and you send them through each bank's official channels", welcome:'One ready request for every bank, and track every reply with one tap',
    start:'Start my search', demo:'Try as Noura (demo)', demoNotice:'This is a sample form for Noura; no request has been sent to any bank.',
    steps:['Enter your details once','Send the ready requests and track the replies','See your report and claim your money'], stepText:['We use only your name and optional email.','A separate request for every bank, with the ID field left blank for handwriting.','Track every reply, then follow the bank’s steps to claim any eligible money.'],
    inquiries:'Your requests', noInquiries:'You haven’t started yet.', noInquiryText:'Enter your details once and we’ll prepare a request for every bank.', newRequest:'Create a request', viewAll:'View all',
    privacy:'Your privacy comes first', privacyText:'We never ask for a Civil ID, account number, password, or PIN. Your information stays temporarily in this session and is cleared if you refresh or close the page.',
    profile:'Your profile', profileEmpty:'Your name is not added yet', localOnly:'Held temporarily in this session',
    requestTitle:'Prepare an inquiry', requestSubtitle:'Enter only what is needed, then choose one or more banks to prepare a separate letter for each.',
    details:'Your basic details', nameLabel:'Full name', namePlaceholder:'As you want it to appear on the letter', emailLabel:'Email (optional)', emailPlaceholder:'name@example.com', nameHelp:'Do not enter an ID number, account details, or password.', bankTitle:'Choose banks', bankHelp:'This list covers local banks and foreign bank branches listed by the Central Bank of Kuwait. All banks are selected by default; uncheck any you do not want to contact. Dhukri will not send anything for you.', selected:'banks selected', generate:'Prepare letters', saveProfile:'Save and continue', validation:'Please enter your name and select at least one bank.', saved:'Your letters are ready. Send each one yourself through the bank’s official channels.',
    banksTitle:'Banks & replies', banksSubtitle:'Track each inquiry separately. You update send and reply status yourself.',
    noBanks:'No letters to track', noBanksText:'Choose the banks you would like to ask, and we’ll prepare a separate letter for each.', letter:'Prepared letter', copy:'Copy letter', copied:'Letter copied', print:'Print', markSent:'Mark as sent', sent:'Send recorded', notSent:'Not marked sent', replyLabel:'Reply from bank', pending:'Waiting for reply', found:'Possible account found', none:'No account found', more:'More information needed', updated:'Status updated', letterHint:'Fill the Civil ID blank by hand before sending. Check the bank’s requirements and official channel.',
    reportTitle:'Your inquiry summary', reportSubtitle:'A private summary of what you recorded. It does not confirm money exists or that you can claim it.',
    total:'Total inquiries', sentCount:'Marked sent', foundCount:'Replies indicating an account', noAccountCount:'Replies with no account', pendingCount:'Waiting for a reply', moreCount:'More information needed', foundListTitle:'Banks that reported a possible account', foundListEmpty:'No replies indicating a possible account yet.',
    nextTitle:'If a bank says an account may exist', nextText:'Contact the bank directly using its official website or branch to learn current documents and procedures. Never send sensitive documents through untrusted links.',
    nextSteps:['Contact the bank through an official channel you find independently.','Ask about identity verification, required documents, and how to prove your entitlement.','Do not pay an intermediary or share a password or verification code.'],
    safety:'Please note', safetyText:'Dhukri is a free organizing tool only. It cannot guarantee an account or recovery of money, and is not a bank or government service. No payment or automatic sending is involved.',
    footer:'Dhukri | A free tool to organize family bank inquiries.', footerNote:'Do not share ID numbers, account numbers, or passwords here. Send and follow up through official bank channels.',
    letterSubject:'Subject: Inquiry about a possible old bank account', letterGreeting:'Dear Customer Service Team,', letterBody:'I would be grateful if you could help me check whether an old bank account may be registered in my name, or an account I may have opened in the past.', letterIdentity:'Civil ID: ____________________________________ (to be completed by hand)', letterRequest:'Please guide me to your official verification procedure and required documents. I will not send sensitive details or documents with this letter unless requested securely by the appropriate team.', letterThanks:'Sincerely,', letterName:'Name:', letterContact:'Email (optional):', letterDate:'Date:', letterArabicTitle:'نموذج خطاب استفسار', letterEngTitle:'Inquiry letter template', letterEnglishHead:'ENGLISH', letterArabicHead:'العربية', back:'Back', reportCta:'View summary', notFoundTitle:'Page not found', notFoundText:'We could not find that page.',
  }
};

function Logo({ lang }: { lang: Lang }) {
  return <Link href="/" className="brand" data-testid="link-brand-home" aria-label={lang === 'ar' ? 'الصفحة الرئيسية لذُخري' : 'Dhukri home'}>
    <svg className="brand-mark" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 2 46 24 24 46 2 24Z" fill="#c9a35b"/>
      <path d="M24 7 41 24 24 41 7 24Z" fill="#0f1b33"/>
      <path d="M24 11 37 24 24 37 11 24Z" fill="none" stroke="#d9bd83" strokeWidth="1.3"/>
      <path d="M5 5 10 10 5 15 0 10Z" fill="#c9a35b"/><path d="m43 5 5 5-5 5-5-5Z" fill="#c9a35b"/>
      <path d="m5 33 5 5-5 5-5-5Z" fill="#c9a35b"/><path d="m43 33 5 5-5 5-5-5Z" fill="#c9a35b"/>
      <circle cx="24" cy="21" r="3.2" fill="#c9a35b"/><path d="M22.2 23.3h3.6l1.2 8h-6z" fill="#c9a35b"/>
    </svg>
    <span><span className="brand-ar">ذُخري</span><span className="brand-en">DHUKRI</span></span>
  </Link>;
}

function Sadu() {
  return <div className="sadu" aria-hidden="true"><svg width="100%" height="10" preserveAspectRatio="none" viewBox="0 0 160 10">
    <defs><pattern id="sadu-pattern" width="32" height="10" patternUnits="userSpaceOnUse"><path d="M0 5h4L8 1l4 4h4l4 4 4-4h4l4-4 4 4" fill="none" stroke="#e0c17d" strokeWidth=".75"/></pattern></defs>
    <rect width="100%" height="10" fill="url(#sadu-pattern)"/>
  </svg></div>;
}

function Shell({ lang, setLang, children }: { lang:Lang; setLang:(v:Lang)=>void; children:ReactNode }) {
  const t=copy[lang], [path] = useLocation();
  const nav=[['/',t.navHome],['/request',t.navRequest],['/banks',t.navBanks],['/report',t.navReport]];
  return <div className="app-shell" dir={lang==='ar'?'rtl':'ltr'} lang={lang}>
    <header className="site-header"><div className="header-inner">
      <div className="header-top"><Logo lang={lang}/><div className="header-tools"><button className="lang-switch" onClick={()=>setLang(lang==='ar'?'en':'ar')} data-testid="button-language">{t.lang}</button></div></div>
      <nav className="nav" aria-label={lang==='ar'?'التنقل الرئيسي':'Main navigation'}>{nav.map(([href,label])=><Link key={href} href={href} className={`nav-link ${path===href?'active':''}`} data-testid={`link-nav-${href.slice(1)||'home'}`}>{label}</Link>)}</nav>
    </div><Sadu/></header>
    <main className="main">{children}</main>
    <Sadu/><footer className="site-footer"><div className="footer-inner"><div><span className="footer-brand">ذُخري · DHUKRI</span><div style={{marginTop:5}}>{t.footer}</div></div><div className="footer-disclaimer">{t.footerNote}</div></div></footer>
  </div>;
}

function PageHead({ eyebrow, title, subtitle }: { eyebrow:string; title:string; subtitle:string }) {
  return <div className="page-head"><p className="eyebrow">{eyebrow}</p><h1 className="page-title">{title}</h1><p className="page-subtitle">{subtitle}</p></div>;
}

function BankBadge({ bank }: { bank:Bank }) { return <div className="bank-badge" style={{background:bank.tint,color:bank.color}} aria-hidden="true">{bank.initial}</div>; }

function Workspace() {
  const [lang,setLangState]=useState<Lang>(()=>{try{return localStorage.getItem('dhukri-language')==='en'?'en':'ar';}catch{return 'ar';}});
  const setLang=(v:Lang)=>{setLangState(v);try{localStorage.setItem('dhukri-language',v);}catch{/* language preference is optional */}};
  const [profile,setProfile]=useState<Profile>({name:'',email:''});
  const [inquiries,setInquiries]=useState<Inquiry[]>([]);
  const [requestName,setRequestName]=useState('');
  const [requestEmail,setRequestEmail]=useState('');
  const [selectedBanks,setSelectedBanks]=useState<string[]>([]);
  const [requestError,setRequestError]=useState('');
  const [demoPrefill,setDemoPrefill]=useState(false);
  const [notice,setNotice]=useState('');
  const [printingId,setPrintingId]=useState<string|null>(null);
  const [path,setPath]=useLocation();
  const t=copy[lang], rtl=lang==='ar';
  useEffect(()=>{if(path==='/request'){setRequestName(demoPrefill?(rtl?'نورة':'Noura'):profile.name);setRequestEmail(demoPrefill?'':profile.email);setSelectedBanks(banks.filter(bank=>!inquiries.some(inquiry=>inquiry.bankId===bank.id)).map(bank=>bank.id));setRequestError('');setDemoPrefill(false);}},[path]);
  useEffect(()=>{if(!notice)return;const id=window.setTimeout(()=>setNotice(''),2600);return()=>window.clearTimeout(id);},[notice]);
  const bankById=(id:string)=>banks.find(b=>b.id===id)!;
  const statusLabel=(state:Reply)=>({pending:t.pending,found:t.found,none:t.none,more:t.more}[state]);
  const makeLetter=(bank:Bank,p:Profile)=>{
    const person=p.name || '____________________________';
    const contact=p.email || '____________________________';
    return `${bank.ar} · ${bank.en}\n\nالعربية\nالموضوع: استفسار عن حساب مصرفي قديم محتمل\nالسادة / فريق خدمة العملاء المحترمين،\nأرجو التكرم بمساعدتي في التحقق مما إذا كان لديكم حساب مصرفي قديم مسجل باسمي، أو حساب قد أكون قد فتحته في السابق.\nالرقم المدني: ____________________________________ (يُستكمل بخط اليد)\nيرجى إرشادي إلى إجراءات التحقق والمستندات المطلوبة عبر قنواتكم الرسمية. لا أرسل أي بيانات أو مستندات حساسة ما لم تطلبها الجهة المختصة بطريقة آمنة.\nوتفضلوا بقبول فائق الاحترام،\nالاسم: ${person}\nالبريد الإلكتروني (اختياري): ${contact}\nالتاريخ: ____________________\n\n----------------------------------------\n\nENGLISH\nSubject: Inquiry about a possible old bank account\nDear Customer Service Team,\nI would be grateful if you could help me check whether an old bank account may be registered in my name, or an account I may have opened in the past.\nCivil ID: ____________________________________ (to be completed by hand)\nPlease guide me to your official verification procedure and required documents. I will not send sensitive details or documents unless requested securely by the appropriate team.\nSincerely,\nName: ${person}\nEmail (optional): ${contact}\nDate: ____________________`;
  };
  const updateInquiry=(id:string,patch:Partial<Inquiry>)=>setInquiries(old=>old.map(item=>item.id===id?{...item,...patch}:item));
  const copyLetter=async(text:string)=>{try{await navigator.clipboard.writeText(text);setNotice(t.copied);}catch{setNotice(rtl?'تعذر النسخ. حدد الخطاب وانسخه يدوياً.':'Copy unavailable. Select and copy the letter manually.');}};
  const printLetter=(id:string)=>{setPrintingId(id);window.setTimeout(()=>{window.print();setPrintingId(null);},120);};
  const startRequest=()=>{setDemoPrefill(false);setPath('/request');};
  const startDemo=()=>{setDemoPrefill(true);setNotice(t.demoNotice);setPath('/request');};
  const Home=()=> <><PageHead eyebrow={t.eyebrow} title={t.headline} subtitle={`${t.homeSubtitle}. ${t.moneyMessage}.`}/>
    <section className="hero-panel"><div className="hero-copy"><h2>{t.welcome}</h2></div><div className="hero-cta" style={{display:'flex',flexDirection:'column',alignItems:'flex-start',gap:8}}><button className="button" onClick={startRequest} data-testid="button-start-inquiry">{t.start} {rtl?<ArrowLeft size={16}/>:<ArrowRight size={16}/>}</button><button className="button secondary small" onClick={startDemo} data-testid="button-demo-noura">{t.demo}</button></div></section>
    <div className="steps">{t.steps.map((s,i)=><div className="step-card" key={s}><div className="step-no">0{i+1}</div><div><strong>{s}</strong><p>{t.stepText[i]}</p></div></div>)}</div>
    <div className="content-grid"><section className="card"><div className="card-head"><div><h2 className="card-title">{t.inquiries}</h2><p className="card-note">{inquiries.length?`${inquiries.length} · ${t.navBanks}`:t.noInquiryText}</p></div>{inquiries.length>0&&<Link href="/banks" className="text-link" data-testid="link-view-all">{t.viewAll}</Link>}</div>
      {!inquiries.length?<div className="empty-state"><div className="empty-symbol"><FileText size={20}/></div><strong>{t.noInquiries}</strong><p>{t.noInquiryText}</p><button className="button small" onClick={startRequest} data-testid="button-empty-create">{t.newRequest}</button></div>:
      <div className="bank-list">{inquiries.slice(0,4).map(q=>{const b=bankById(q.bankId);return <div className="bank-row" key={q.id} data-testid={`row-inquiry-${q.id}`}><BankBadge bank={b}/><div className="bank-meta"><div className="bank-name">{rtl?b.ar:b.en}</div><div className="bank-name-ar">{q.sent?t.sent:t.notSent}</div></div><span className={`status-pill ${q.reply}`} data-testid={`status-reply-${q.id}`}>{statusLabel(q.reply)}</span></div>;})}</div>}
    </section><aside><div className="notice"><ShieldCheck size={18} style={{flexShrink:0}}/><div><strong>{t.privacy}</strong><p>{t.privacyText}</p></div></div>
       <div className="profile-strip" data-testid="profile-summary"><div className="profile-initial">{profile.name?profile.name.trim().charAt(0).toUpperCase():'—'}</div><div><strong data-testid="text-profile-name">{profile.name||t.profileEmpty}</strong><span>{profile.email||t.localOnly}</span></div></div>
    </aside></div></>;

  const Request=()=> {
    const toggle=(id:string)=>setSelectedBanks(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
    const submit=(e:FormEvent)=>{e.preventDefault();if(!requestName.trim()||selectedBanks.length===0){setRequestError(t.validation);return;}
       const p={name:requestName.trim(),email:requestEmail.trim()};setProfile(p);
       setInquiries(old=>{const existing=new Set(old.map(x=>x.bankId));const fresh=selectedBanks.filter(id=>!existing.has(id)).map(bankId=>({id:`inq-${bankId}-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,bankId,letter:makeLetter(bankById(bankId),p),sent:false,reply:'pending' as Reply}));return [...old,...fresh];});
      setNotice(t.saved);setPath('/banks');
    };
    return <><PageHead eyebrow={t.navRequest} title={t.requestTitle} subtitle={t.requestSubtitle}/><form className="card form-card" onSubmit={submit}>
      <div className="card-head"><div><h2 className="card-title">{t.details}</h2><p className="card-note">{t.nameHelp}</p></div><LockKeyhole size={19} color="#a17e40"/></div>
       <div className="form-grid"><div className="field full"><label htmlFor="profile-name">{t.nameLabel} *</label><input id="profile-name" value={requestName} onChange={e=>setRequestName(e.target.value)} placeholder={t.namePlaceholder} autoComplete="name" data-testid="input-profile-name"/><span className="field-help">{t.nameHelp}</span></div>
       <div className="field"><label htmlFor="profile-email">{t.emailLabel}</label><input id="profile-email" type="email" value={requestEmail} onChange={e=>setRequestEmail(e.target.value)} placeholder={t.emailPlaceholder} autoComplete="email" data-testid="input-profile-email"/></div>
       </div>
      <div style={{height:1,background:'#edf0f2',margin:'23px 0'}}/>
      <div className="card-head"><div><h2 className="card-title">{t.bankTitle}</h2><p className="card-note">{t.bankHelp}</p></div></div>
       <p className="selection-count">{selectedBanks.length} {t.selected}</p>
       <div className="bank-grid">{banks.map(bank=><label className={`bank-option ${selectedBanks.includes(bank.id)?'selected':''}`} key={bank.id} data-testid={`option-bank-${bank.id}`}>
         <input type="checkbox" checked={selectedBanks.includes(bank.id)} onChange={()=>toggle(bank.id)} data-testid={`checkbox-bank-${bank.id}`}/>
         <BankBadge bank={bank}/><div className="bank-meta">{rtl?bank.ar:bank.en}</div>{selectedBanks.includes(bank.id)&&<Check size={16} color="#98743a"/>}
      </label>)}</div>
       {requestError&&<p className="error-text" role="alert" data-testid="text-validation-error">{requestError}</p>}
      <div className="notice info" style={{marginTop:20}}><Info size={17} style={{flexShrink:0}}/><div><strong>{t.privacy}</strong><p>{t.privacyText}</p></div></div>
      <div className="form-actions"><Link href="/" className="button outline" data-testid="link-back-home">{t.back}</Link><button className="button" type="submit" data-testid="button-generate-letters">{t.generate} {rtl?<ArrowLeft size={16}/>:<ArrowRight size={16}/>}</button></div>
    </form></>;
  };

  const BanksPage=()=> <><PageHead eyebrow={t.navBanks} title={t.banksTitle} subtitle={t.banksSubtitle}/>
    {inquiries.length===0?<div className="card"><div className="empty-state"><div className="empty-symbol"><FileText size={20}/></div><strong>{t.noBanks}</strong><p>{t.noBanksText}</p><button className="button" onClick={startRequest} data-testid="button-banks-create">{t.newRequest}</button></div></div>:
    <>{inquiries.map(q=>{const b=bankById(q.bankId);return <article className={`card inquiry-card print-target ${printingId===q.id?'is-printing':''}`} key={q.id} data-testid={`card-bank-inquiry-${q.id}`}>
      <div className="inquiry-top"><BankBadge bank={b}/><div className="bank-meta"><div className="bank-name">{rtl?b.ar:b.en}</div><div className="bank-name-ar">{q.sent?t.sent:t.notSent}</div></div><span className={`status-pill ${q.reply}`}>{statusLabel(q.reply)}</span></div>
      <div style={{marginTop:17}}><div className="card-head" style={{marginBottom:10}}><div><h3 className="card-title" style={{fontSize:13}}>{t.letter}</h3><p className="card-note">{t.letterHint}</p></div></div>
        <div className="letter-paper" dir="auto" data-testid={`text-letter-${q.id}`}>{q.letter}</div>
        <div className="letter-toolbar"><button className="button secondary small" onClick={()=>copyLetter(q.letter)} data-testid={`button-copy-letter-${q.id}`}><Clipboard size={14}/>{t.copy}</button><button className="button secondary small" onClick={()=>printLetter(q.id)} data-testid={`button-print-letter-${q.id}`}><Printer size={14}/>{t.print}</button>
          {!q.sent&&<button className="button small" onClick={()=>{updateInquiry(q.id,{sent:true});setNotice(t.sent);}} data-testid={`button-mark-sent-${q.id}`}><Check size={14}/>{t.markSent}</button>}
        </div>
      </div>
      <div className="inquiry-actions"><label htmlFor={`reply-${q.id}`} style={{fontSize:11,fontWeight:700,color:'#637086',alignSelf:'center'}}>{t.replyLabel}</label>
        <select id={`reply-${q.id}`} className="reply-select" value={q.reply} onChange={e=>{updateInquiry(q.id,{reply:e.target.value as Reply});setNotice(t.updated);}} data-testid={`select-reply-${q.id}`}>
          <option value="pending">{t.pending}</option><option value="found">{t.found}</option><option value="none">{t.none}</option><option value="more">{t.more}</option>
        </select>
      </div>
    </article>;})}
    <div className="notice info"><Info size={17} style={{flexShrink:0}}/><div><strong>{t.privacy}</strong><p>{t.privacyText} {t.letterHint}</p></div></div></>}
  </>;

  const Report=()=>{
    const count=(r:Reply)=>inquiries.filter(q=>q.reply===r).length;
    const stats=[['total',inquiries.length],['sentCount',inquiries.filter(q=>q.sent).length],['foundCount',count('found')],['noAccountCount',count('none')],['pendingCount',count('pending')]] as const;
    return <><PageHead eyebrow={t.navReport} title={t.reportTitle} subtitle={t.reportSubtitle}/>
      <div className="content-grid"><section className="card"><h2 className="card-title">{t.inquiries}</h2>
        {stats.map(([key,value])=><div className="report-stat" key={key} data-testid={`stat-${key}`}><div className="stat-value">{value}</div><div className="stat-label">{t[key]}</div></div>)}
        <div className="found-list" data-testid="list-found-accounts">
          <h3 className="card-title">{t.foundListTitle}</h3>
          {inquiries.filter(q=>q.reply==='found').length===0
            ? <p className="card-note">{t.foundListEmpty}</p>
            : inquiries.filter(q=>q.reply==='found').map(q=>{const bank=bankById(q.bankId);return <div className="bank-row" key={q.id} data-testid={`row-found-account-${q.id}`}><BankBadge bank={bank}/><span className="bank-name">{rtl?bank.ar:bank.en}</span><span className="status-pill found">{t.found}</span></div>;})}
        </div>
        {inquiries.length===0&&<div className="empty-state" style={{marginTop:16}}><strong>{t.noInquiries}</strong><p>{t.noInquiryText}</p><button className="button small" onClick={startRequest} data-testid="button-report-create">{t.newRequest}</button></div>}
      </section><aside><div className="card"><div className="empty-symbol"><Sparkles size={18}/></div><h2 className="card-title">{t.nextTitle}</h2><p className="card-note" style={{lineHeight:1.7}}>{t.nextText}</p><ol className="guidance-list">{t.nextSteps.map(item=><li key={item}>{item}</li>)}</ol></div>
        <div className="notice" style={{marginTop:15}}><ShieldCheck size={18} style={{flexShrink:0}}/><div><strong>{t.safety}</strong><p>{t.safetyText}</p></div></div>
      </aside></div>
    </>;
  };
  const LocalizedNotFound=()=> <div className="card empty-state"><div className="empty-symbol"><Info size={20}/></div><strong>{t.notFoundTitle}</strong><p>{t.notFoundText}</p><Link className="button small" href="/" data-testid="link-not-found-home">{t.navHome}</Link></div>;
  return <><ErrorBoundary resetKey={path}><Shell lang={lang} setLang={setLang}><Switch>
      <Route path="/" component={Home}/><Route path="/request" component={Request}/><Route path="/banks" component={BanksPage}/><Route path="/report" component={Report}/><Route component={LocalizedNotFound}/>
    </Switch></Shell></ErrorBoundary>{notice&&<div className="toast-message" role="status" data-testid="status-toast">{notice}</div>}</>;
}

function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/,'')}>
    <Workspace/><Toaster/>
  </WouterRouter></TooltipProvider></QueryClientProvider>;
}

export default App;
