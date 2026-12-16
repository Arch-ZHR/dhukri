import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { demoBanks } from '@/lib/demoData';
import type { Lang } from '@/lib/dhukriData';
import { NumberedText } from '@/components/NumberedText';

type FutureSimulationProps = {
  lang: Lang;
  rtl: boolean;
  onExitBack: () => void;
  onGoRequest: () => void;
  onGoHome: () => void;
};

const futureCopy = {
  ar: {
    back: 'رجوع',
    stepNames: ['هويتك', 'موافقتك', 'البحث', 'النتيجة', 'المطالبة'],
    stepLabel: (step: number, name: string) => `الخطوة ${step} من 5 · ${name}`,
    pill: 'ذُخري في المستقبل',
    s1Title: 'دوّر بكل البنوك بموافقة وحدة',
    s1Text:
      'لما يرتبط ذُخري مستقبلاً بإطار الخدمات المصرفية المفتوحة من بنك الكويت المركزي، بيسأل البنوك عنك بموافقتك. (ذُخري غير مرتبط حالياً)',
    s1Ticks: [
      'موافقتك أولاً، وتقدر تلغيها بأي وقت',
      'نقرأ فقط، ما نحرّك ولا فلس',
      'ما نطلب كلمات مرور البنوك',
    ],
    todayLabel: 'اليوم',
    todayText: 'خطاب لكل بنك، وتتابع الردود بنفسك',
    futureLabel: 'في المستقبل',
    futureText: 'موافقة وحدة، والنتيجة خلال ثواني',
    s1Btn: 'ابدأ المحاكاة',

    s2Title: 'تأكد من هويتك',
    s2Text: 'بعد الربط، بنتأكد من هويتك بطريقة رسمية. هذا رقم وهمي للتوضيح.',
    civilIdLabel: 'الرقم المدني',
    fictionalTag: 'وهمي',
    s2Note: 'ذُخري ما يحفظ رقمك المدني، ويستخدمه فقط لطلب الموافقة من البنوك.',
    s2Btn: 'تأكد',
    s2Loading: 'نتأكد...',

    s3Title: 'شنو بنشوف بموافقتك؟',
    willSeeTitle: 'بنشوف',
    willSeeItems: [
      'هل عندك حسابات باسمك، حتى لو فُتحت لك وأنت صغير',
      'حالة كل حساب ورصيده',
      'أرباح أسهم نقدية ما استلمتها',
    ],
    wontSeeTitle: 'ما بنشوف',
    wontSeeItems: ['كلمات المرور أو بيانات بطاقاتك', 'أي تحويل أو حركة على فلوسك'],
    s3Revoke: 'تقدر تلغي موافقتك بأي وقت (محاكاة)',
    s3Sources: 'المصادر في المحاكاة: 20 بنك وهمي + 1 سجل أسهم مركزي وهمي',
    s3Btn: 'أوافق وابدأ البحث',

    s4Title: 'ندور بالمصادر…',
    s4ProgressLabel: 'نبحث بالمصادر',
    s4ListCaption: 'بنوك وهمية',
    s4AskedPrefix: 'سألنا',
    s4Of: 'من',
    s4CounterSuffix: '',
    s4Waiting: 'بالانتظار',
    s4Checking: 'ندور…',
    s4Done: 'خلص ✓',
    registryName: 'سجل الأسهم المركزي',

    s5Title: 'النتيجة (محاكاة): حسابين + أرباح أسهم',
    totalLabel: 'المجموع التقريبي',
    totalAmount: '1,639.750 د.ك',
    fictionalNote: 'بيانات وهمية للتوضيح فقط',
    results: [
      {
        pill: 'حساب بنكي',
        pillKind: 'bank' as const,
        name: 'بنك الشراع',
        detail: 'حساب توفير فتحه ولي الأمر 2004 · خامل',
        amount: '1,240.500 د.ك',
      },
      {
        pill: 'حساب بنكي',
        pillKind: 'bank' as const,
        name: 'بنك اللؤلؤ',
        detail: 'حساب فُتح 2009 · خامل',
        amount: '312.000 د.ك',
      },
      {
        pill: 'أرباح أسهم',
        pillKind: 'dividend' as const,
        name: 'شركة الهيرات القابضة (وهمية)',
        detail: 'أرباح نقدية غير مستلمة · عبر سجل الأسهم',
        amount: '87.250 د.ك',
      },
    ],
    s5Btn: 'ابدأ المطالبة',

    s6Title: 'خطوات المطالبة (محاكاة)',
    s6Ready: 'جاهز للمطالبة',
    s6Steps: [
      'نرسل لك خطاب المطالبة الجاهز لكل جهة',
      'تزور البنك أو تكمل عبر تطبيقه مع إثبات الهوية',
      'لأرباح الأسهم: اشترك في خدمة التوزيعات الإلكترونية عن طريق بنكك',
    ],
    s6TryNow: 'جرّب النسخة الحالية (تعمل الآن)',
    s6Home: 'ارجع للرئيسية',
  },
  en: {
    back: 'Back',
    stepNames: ['Your identity', 'Your consent', 'Search', 'Result', 'Claim'],
    stepLabel: (step: number, name: string) => `Step ${step} of 5 · ${name}`,
    pill: 'Dhukri: the future',
    s1Title: 'Dhukri, coming next',
    s1Text:
      "Once connected to CBK's Open Banking framework, Dhukri would ask banks for you, with your consent. (Dhukri is not connected today.)",
    s1Ticks: [
      'Your consent first, and you can revoke it anytime',
      'Read-only — we never move a single fils',
      'We never ask for bank passwords',
    ],
    todayLabel: 'Today',
    todayText: 'One letter per bank, and you track replies yourself',
    futureLabel: 'In the future',
    futureText: 'One consent, and results in seconds',
    s1Btn: 'Start simulation',

    s2Title: 'Verify your identity',
    s2Text: "After connection, you'd verify through an official method. This is a fictional number.",
    civilIdLabel: 'Civil ID',
    fictionalTag: 'Fictional',
    s2Note: 'Dhukri never stores your Civil ID and uses it only to request consent from banks.',
    s2Btn: 'Verify',
    s2Loading: 'Verifying...',

    s3Title: 'What will we see with your consent?',
    willSeeTitle: 'We will see',
    willSeeItems: [
      'Whether you have accounts in your name, even ones opened as a child',
      'Each account’s status and balance',
      'Unclaimed cash stock dividends',
    ],
    wontSeeTitle: 'We will not see',
    wontSeeItems: ['Your passwords or card details', 'Any transfers or ability to move your money'],
    s3Revoke: 'You can revoke your consent at any time (simulation)',
    s3Sources: 'Sources in this simulation: 20 fictional banks + 1 fictional central share registry',
    s3Btn: 'I consent — start search',

    s4Title: 'Searching…',
    s4ProgressLabel: 'Searching sources',
    s4ListCaption: 'Fictional banks',
    s4AskedPrefix: '',
    s4Of: 'of',
    s4CounterSuffix: 'checked',
    s4Waiting: 'Waiting',
    s4Checking: 'Checking…',
    s4Done: 'Done ✓',
    registryName: 'Central Share Registry',

    s5Title: 'Simulated result: 2 accounts + dividends',
    totalLabel: 'Estimated total',
    totalAmount: 'KD 1,639.750',
    fictionalNote: 'Fictional data for illustration only',
    results: [
      {
        pill: 'Bank account',
        pillKind: 'bank' as const,
        name: 'Al-Shira Bank',
        detail: 'Savings account opened by parent 2004 · Dormant',
        amount: 'KD 1,240.500',
      },
      {
        pill: 'Bank account',
        pillKind: 'bank' as const,
        name: 'Pearl Bank',
        detail: 'Account opened 2009 · Dormant',
        amount: 'KD 312.000',
      },
      {
        pill: 'Stock dividends',
        pillKind: 'dividend' as const,
        name: 'Al-Hairat Holding Co. (fictional)',
        detail: 'Unclaimed cash dividends · via Share Registry',
        amount: 'KD 87.250',
      },
    ],
    s5Btn: 'Start claim',

    s6Title: 'Claim steps (simulation)',
    s6Ready: 'Ready to claim',
    s6Steps: [
      'We prepare a ready claim letter for each institution',
      'Visit the bank or complete via its app with your ID',
      'For stock dividends: enroll in electronic dividend distribution through your bank',
    ],
    s6TryNow: 'Try the current version (works now)',
    s6Home: 'Back to home',
  },
};

export function FutureSimulation({ lang, rtl, onExitBack, onGoHome }: FutureSimulationProps) {
  const c = futureCopy[lang];
  // Steps: 1 = Intro, 2 = Identity, 3 = Consent, 4 = Searching, 5 = Results, 6 = Claim
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [verifying, setVerifying] = useState(false);
  const [checkedCount, setCheckedCount] = useState(0);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const prevStepRef = useRef<number>(step);

  const sources = [
    ...demoBanks.map((b) => ({ id: b.id, label: rtl ? b.ar : b.en })),
    { id: 'central-registry', label: c.registryName },
  ];

  useLayoutEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      if (prevStepRef.current !== step) {
        prevStepRef.current = step;
        stepHeadingRef.current?.focus({ preventScroll: true });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [step]);

  useEffect(() => {
    if (step !== 4) return;
    const reducedMotion =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setCheckedCount(sources.length);
      const jump = window.setTimeout(() => setStep(5), 180);
      return () => window.clearTimeout(jump);
    }

    setCheckedCount(0);
    let current = 0;
    const intervalMs = 180; // 21 * 180ms ≈ 3.8s + short pause ≈ 4s
    const timer = window.setInterval(() => {
      current += 1;
      setCheckedCount(current);
      if (current >= sources.length) {
        window.clearInterval(timer);
        window.setTimeout(() => setStep(5), 350);
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [step, sources.length]);

  const handleBack = () => {
    if (step === 1) {
      onExitBack();
    } else if (step === 5) {
      setStep(3);
    } else {
      setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4 | 5) : 1));
    }
  };

  const handleVerify = () => {
    const reducedMotion =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setStep(3);
      return;
    }
    setVerifying(true);
    window.setTimeout(() => {
      setVerifying(false);
      setStep(3);
    }, 1000);
  };

  const indicatorStep = step > 1 ? step - 1 : 0;
  const indicatorName = indicatorStep > 0 ? c.stepNames[indicatorStep - 1] : '';
  const liveAnnouncement =
    step === 4
      ? checkedCount === 0 || checkedCount === 7 || checkedCount === 14 || checkedCount === sources.length
        ? rtl
          ? `${c.s4AskedPrefix} ${checkedCount} ${c.s4Of} ${sources.length}`
          : `${checkedCount} ${c.s4Of} ${sources.length} ${c.s4CounterSuffix}`
        : ''
      : step === 5
        ? `${c.s5Title} — ${c.totalAmount}`
        : '';

  return (
    <div className="future-container" data-testid={`future-step-${step}`}>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>
      <div className="future-top-bar" dir={rtl ? 'rtl' : 'ltr'}>
        <button
          type="button"
          className="page-back-button"
          onClick={handleBack}
          aria-label={c.back}
          data-testid="button-page-back"
        >
          {rtl ? <ArrowRight size={18} /> : <ArrowLeft size={18} />}
        </button>
        {indicatorStep > 0 && (
          <div className="future-step-indicator" aria-label={c.stepLabel(indicatorStep, indicatorName)}>
            <span className="future-step-text" dir={rtl ? 'rtl' : 'ltr'}>
              {rtl ? (
                <>
                  الخطوة <bdi dir="ltr">{indicatorStep}</bdi> من <bdi dir="ltr">5</bdi> · {indicatorName}
                </>
              ) : (
                <>
                  Step <bdi dir="ltr">{indicatorStep}</bdi> of <bdi dir="ltr">5</bdi> · {indicatorName}
                </>
              )}
            </span>
            <div className="future-step-dots" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((dot) => (
                <span
                  key={dot}
                  className={`future-dot ${dot === indicatorStep ? 'active' : dot < indicatorStep ? 'done' : ''}`}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {step === 1 && (
        <div className="future-screen">
          <div className="hero-pill future-pill">
            <span className="hero-pill-dot" aria-hidden="true" />
            <span>{c.pill}</span>
          </div>
          <h1 className="future-title" ref={stepHeadingRef} tabIndex={-1}>{c.s1Title}</h1>
          <p className="future-text">{c.s1Text}</p>

          <div className="card future-ticks-card">
            <ul className="future-list">
              {c.s1Ticks.map((item) => (
                <li key={item}>
                  <span className="future-icon-circle green" aria-hidden="true">
                    <Check size={14} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="future-compare-card">
            <div className="future-compare-item">
              <span className="future-compare-label">{c.todayLabel}</span>
              <p>{c.todayText}</p>
            </div>
            <div className="future-compare-divider" aria-hidden="true" />
            <div className="future-compare-item">
              <span className="future-compare-label">{c.futureLabel}</span>
              <p className="future-compare-bold">{c.futureText}</p>
            </div>
          </div>

          <div className="future-sticky-action">
            <button
              type="button"
              className="button hero-btn-primary future-cta"
              onClick={() => setStep(2)}
              data-testid="button-future-start"
            >
              {c.s1Btn} {rtl ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="future-screen">
          <h1 className="future-title" ref={stepHeadingRef} tabIndex={-1}>{c.s2Title}</h1>
          <p className="future-text">{c.s2Text}</p>

          <div className="card future-id-card">
            <div className="future-id-label-row">
              <label htmlFor="future-civil-id">{c.civilIdLabel}</label>
              <span className="future-beige-tag">{c.fictionalTag}</span>
            </div>
            <input
              id="future-civil-id"
              type="text"
              readOnly
              value="•••• •••• 0000"
              dir="ltr"
              className="future-readonly-input"
              aria-readonly="true"
              data-testid="input-future-civil-id"
            />
          </div>

          <div className="future-beige-note">{c.s2Note}</div>

          <div className="future-sticky-action">
            <button
              type="button"
              className="button hero-btn-primary future-cta"
              onClick={handleVerify}
              disabled={verifying}
              data-testid="button-future-verify"
            >
              {verifying ? c.s2Loading : c.s2Btn}
              {!verifying && (rtl ? <ArrowLeft size={18} /> : <ArrowRight size={18} />)}
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="future-screen">
          <h1 className="future-title" ref={stepHeadingRef} tabIndex={-1}>{c.s3Title}</h1>

          <div className="card future-consent-card">
            <h2 className="future-consent-heading green">{c.willSeeTitle}</h2>
            <ul className="future-list">
              {c.willSeeItems.map((item) => (
                <li key={item}>
                  <span className="future-icon-circle green" aria-hidden="true">
                    <Check size={14} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card future-consent-card">
            <h2 className="future-consent-heading red">{c.wontSeeTitle}</h2>
            <ul className="future-list">
              {c.wontSeeItems.map((item) => (
                <li key={item}>
                  <span className="future-icon-circle red" aria-hidden="true">
                    <X size={14} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="future-beige-note">
            <div><NumberedText text={c.s3Sources} /></div>
            <div className="future-revoke-note">{c.s3Revoke}</div>
          </div>

          <div className="future-sticky-action">
            <button
              type="button"
              className="button hero-btn-primary future-cta"
              onClick={() => setStep(4)}
              data-testid="button-future-consent"
            >
              {c.s3Btn} {rtl ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
            </button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="future-screen">
          <h1 className="future-title" ref={stepHeadingRef} tabIndex={-1}>{c.s4Title}</h1>

          <div className="bank-summary-navy future-search-summary">
            <strong className="bank-summary-heading">
              {c.s4AskedPrefix && `${c.s4AskedPrefix} `}
              <span dir="ltr">{checkedCount}</span> {c.s4Of} <span dir="ltr">{sources.length}</span>
              {c.s4CounterSuffix && ` ${c.s4CounterSuffix}`}
            </strong>
            <div
              className="progress-track navy-progress-track"
              role="progressbar"
              aria-label={c.s4ProgressLabel}
              aria-valuemin={0}
              aria-valuemax={sources.length}
              aria-valuenow={checkedCount}
            >
              <div className="progress-fill" style={{ width: `${(checkedCount / sources.length) * 100}%` }} />
            </div>
          </div>

          <p className="future-list-caption">{c.s4ListCaption}</p>
          <div className="future-search-list" data-testid="list-future-sources">
            {sources.map((src, idx) => {
              const state = idx < checkedCount ? 'done' : idx === checkedCount ? 'checking' : 'waiting';
              return (
                <div className="future-source-row" key={src.id}>
                  <span className="future-source-name">{src.label}</span>
                  <span className={`future-source-status ${state}`}>
                    {state === 'done' ? c.s4Done : state === 'checking' ? c.s4Checking : c.s4Waiting}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="future-screen">
          <h1 className="future-title" ref={stepHeadingRef} tabIndex={-1}><NumberedText text={c.s5Title} /></h1>

          <div className="future-total-card" data-testid="card-future-total">
            <span className="future-total-label">{c.totalLabel}</span>
            <strong className="future-total-amount" dir="ltr">
              {c.totalAmount}
            </strong>
            <span className="future-total-note">{c.fictionalNote}</span>
          </div>

          <div className="future-results-list">
            {c.results.map((item) => (
              <div className="card future-result-card" key={item.name}>
                <div className="future-result-top">
                  <span className={`future-result-pill ${item.pillKind}`}>{item.pill}</span>
                  <strong className="future-result-amount" dir="ltr">
                    {item.amount}
                  </strong>
                </div>
                <div className="future-result-name">{item.name}</div>
                <div className="future-result-detail"><NumberedText text={item.detail} /></div>
              </div>
            ))}
          </div>

          <div className="future-sticky-action">
            <button
              type="button"
              className="button hero-btn-primary future-cta"
              onClick={() => setStep(6)}
              data-testid="button-future-claim"
            >
              {c.s5Btn} {rtl ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
            </button>
          </div>
        </div>
      )}

      {step === 6 && (
        <div className="future-screen">
          <h1 className="future-title" ref={stepHeadingRef} tabIndex={-1}>{c.s6Title}</h1>

          <div className="future-success-card" data-testid="card-future-ready">
            <span className="future-success-check" aria-hidden="true">
              <Check size={22} />
            </span>
            <strong className="future-success-title">{c.s6Ready}</strong>
            <strong className="future-total-amount" dir="ltr">
              {c.totalAmount}
            </strong>
          </div>

          <div className="card">
            <ol className="future-claim-list">
              {c.s6Steps.map((item, idx) => (
                <li key={item}>
                  <span className="shares-guidance-number"><span dir="ltr">{idx + 1}</span></span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="future-end-actions">
            <button
              type="button"
              className="button hero-btn-primary"
              onClick={onGoHome}
              data-testid="button-future-try-now"
            >
              {c.s6TryNow} {rtl ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
            </button>
            <button
              type="button"
              className="future-home-link"
              onClick={onGoHome}
              data-testid="button-future-home"
            >
              {c.s6Home}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
