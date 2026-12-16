import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { Lang, OpenedBy, SharesHint } from '@/lib/dhukriData';
import { NumberedText } from '@/components/NumberedText';

export type DanahQ1 = 'father' | 'mother' | 'grandparent' | 'myself' | 'unsure';
export type DanahQ2 = 'before_2000' | '2000_2009' | '2010_2019' | 'unsure';
export type DanahQ3 = 'specific_bank' | 'shares' | 'both' | 'unsure';

export type DanahFormFill = {
  openedBy: OpenedBy | '';
  yearFrom: string;
  yearTo: string;
  sharesHint: SharesHint | '';
};

type DanahHelperProps = {
  lang: Lang;
  rtl: boolean;
  onFillForm: (values: DanahFormFill) => void;
};

type ChipOption<T extends string> = {
  value: T;
  label: string;
};

const danahCopy = {
  ar: {
    cardTitle: 'ما تتذكر متى أو مين فتح لك حساب؟',
    cardText: 'دانة تسألك 3 أسئلة سريعة وتعبي النموذج عنك.',
    cardButton: 'ساعديني أتذكر',
    name: 'دانة',
    subtitle: 'تساعدك تتذكر',
    tag: 'مساعد ذكي',
    close: 'إغلاق',
    stepLabel: (step: number) => `سؤال ${step} من 3`,
    q1: 'مين ممكن فتح لك حساب بصغرك؟',
    q1Options: [
      { value: 'father', label: 'الأب' },
      { value: 'mother', label: 'الأم' },
      { value: 'grandparent', label: 'الجد أو الجدة' },
      { value: 'myself', label: 'أنا بنفسي' },
      { value: 'unsure', label: 'ما أدري' },
    ] as ChipOption<DanahQ1>[],
    q2: 'تقريباً بأي سنوات؟',
    q2Options: [
      { value: 'before_2000', label: 'قبل 2000' },
      { value: '2000_2009', label: '2000–2009' },
      { value: '2010_2019', label: '2010–2019' },
      { value: 'unsure', label: 'ما أدري' },
    ] as ChipOption<DanahQ2>[],
    q3: 'أهلك يتعاملون مع بنك معين، أو ورثت أسهم؟',
    q3Options: [
      { value: 'specific_bank', label: 'نعم، بنك معين' },
      { value: 'shares', label: 'ممكن أسهم' },
      { value: 'both', label: 'الاثنين' },
      { value: 'unsure', label: 'ما أدري' },
    ] as ChipOption<DanahQ3>[],
    thinking: 'دانة تفكر…',
    summaryTitle: 'هذا اللي فهمته',
    summaryQ1: 'مين فتح الحساب',
    summaryQ2: 'السنوات التقريبية',
    summaryQ3: 'بنك العائلة أو الأسهم',
    suggestionTitle: 'اقتراح دانة',
    fillButton: 'عبّي النموذج بهذي المعلومات',
    editButton: 'عدّل إجاباتي',
    disclaimer: 'دانة مساعد ذكي وممكن يخطئ. ما نحفظ محادثتك، وتأكد دائماً من البنك.',
  },
  en: {
    cardTitle: "Can't remember when or who opened an account?",
    cardText: 'Danah asks 3 quick questions and fills the form for you.',
    cardButton: 'Help me remember',
    name: 'Danah',
    subtitle: 'Helps you remember',
    tag: 'AI assistant',
    close: 'Close',
    stepLabel: (step: number) => `Question ${step} of 3`,
    q1: 'Who might have opened an account for you as a child?',
    q1Options: [
      { value: 'father', label: 'Father' },
      { value: 'mother', label: 'Mother' },
      { value: 'grandparent', label: 'Grandparent' },
      { value: 'myself', label: 'Myself' },
      { value: 'unsure', label: 'Not sure' },
    ] as ChipOption<DanahQ1>[],
    q2: 'Roughly which years?',
    q2Options: [
      { value: 'before_2000', label: 'Before 2000' },
      { value: '2000_2009', label: '2000–2009' },
      { value: '2010_2019', label: '2010–2019' },
      { value: 'unsure', label: 'Not sure' },
    ] as ChipOption<DanahQ2>[],
    q3: 'Does your family use a specific bank, or could you have inherited shares?',
    q3Options: [
      { value: 'specific_bank', label: 'Yes, a specific bank' },
      { value: 'shares', label: 'Possibly shares' },
      { value: 'both', label: 'Both' },
      { value: 'unsure', label: 'Not sure' },
    ] as ChipOption<DanahQ3>[],
    thinking: 'Danah is thinking…',
    summaryTitle: "Here's what I understood",
    summaryQ1: 'Who opened it',
    summaryQ2: 'Approximate years',
    summaryQ3: 'Family bank or shares',
    suggestionTitle: "Danah's suggestion",
    fillButton: 'Fill the form with this info',
    editButton: 'Edit my answers',
    disclaimer: 'Danah is an AI assistant and can make mistakes. We never save your chat — always confirm with the bank.',
  },
};

function buildPreparedSuggestion(q3: DanahQ3, lang: Lang): string {
  if (lang === 'en') {
    if (q3 === 'both') {
      return "Start with your family's usual bank and send letters to all banks in Kuwait, and also reach out to the Kuwait Clearing Company about any possible shares. Always confirm directly with each bank.";
    }
    if (q3 === 'specific_bank') {
      return "Start with your family's usual bank first, and still send letters to all banks in Kuwait so nothing is missed. Always confirm directly with each bank.";
    }
    if (q3 === 'shares') {
      return 'Send letters to all banks in Kuwait, and also contact the Kuwait Clearing Company to check for any shares or unclaimed dividends. Always confirm directly with each bank.';
    }
    return 'Your best first step is to send letters to all banks in Kuwait so you cover every possibility cleanly. Always confirm directly with each bank.';
  }

  if (q3 === 'both') {
    return 'ابدأ بالبنك اللي يتعاملون معه أهلك، وأرسل خطابات لكل بنوك الكويت، وتواصل مع الشركة الكويتية للمقاصة بخصوص أي أسهم محتملة. وتأكد دائماً من البنك مباشرة.';
  }
  if (q3 === 'specific_bank') {
    return 'ابدأ بالبنك اللي يتعاملون معه أهلك أولاً، ومع ذلك أنصحك ترسل خطابات لكل بنوك الكويت عشان ما يطوفك شي. وتأكد دائماً من البنك مباشرة.';
  }
  if (q3 === 'shares') {
    return 'أنصحك ترسل خطابات لكل بنوك الكويت، وبنفس الوقت تتواصل مع الشركة الكويتية للمقاصة تسأل عن أي أسهم أو أرباح. وتأكد دائماً من البنك مباشرة.';
  }
  return 'أفضل خطوة إنك ترسل خطابات لكل بنوك الكويت عشان تغطي كل الاحتمالات براحة بال. وتأكد دائماً من البنك مباشرة.';
}

function mapAnswersToForm(q1: DanahQ1, q2: DanahQ2, q3: DanahQ3): DanahFormFill {
  const openedByMap: Record<DanahQ1, OpenedBy> = {
    father: 'father',
    mother: 'mother',
    grandparent: 'relative',
    myself: 'myself',
    unsure: 'unsure',
  };

  let yearFrom = '';
  let yearTo = '';
  if (q2 === 'before_2000') {
    yearFrom = '1980';
    yearTo = '1999';
  } else if (q2 === '2000_2009') {
    yearFrom = '2000';
    yearTo = '2009';
  } else if (q2 === '2010_2019') {
    yearFrom = '2010';
    yearTo = '2019';
  }

  let sharesHint: SharesHint | '' = '';
  if (q3 === 'shares' || q3 === 'both') {
    sharesHint = 'yes';
  } else if (q3 === 'unsure') {
    sharesHint = 'unsure';
  }

  return {
    openedBy: openedByMap[q1],
    yearFrom,
    yearTo,
    sharesHint,
  };
}

function BdiYearRanges({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\d{4}[–—-]\d{4})/g).map((part, index) =>
        /^\d{4}[–—-]\d{4}$/.test(part) ? (
          <bdi dir="ltr" key={`${part}-${index}`}>{part}</bdi>
        ) : (
          <NumberedText text={part} key={`${part}-${index}`} />
        ),
      )}
    </>
  );
}

function PearlIcon({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" className="danah-pearl-svg">
      <circle cx="20" cy="20" r="19" fill="#172747" stroke="#C9A35B" strokeWidth="1.5" />
      <path d="M5 24C10 24 12.5 21.5 14.5 20.5M25.5 19.5C27.5 18.5 30 16 35 16" stroke="#C9A35B" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="20" cy="20" r="8.2" fill="#F5EBDD" stroke="#C9A35B" strokeWidth="2.2" />
      <circle cx="17.3" cy="17.3" r="2.2" fill="#FFFFFF" />
    </svg>
  );
}

export function DanahHelper({ lang, rtl, onFillForm }: DanahHelperProps) {
  const c = danahCopy[lang];
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3 | 'thinking' | 'result'>(1);
  const [q1, setQ1] = useState<DanahQ1 | null>(null);
  const [q2, setQ2] = useState<DanahQ2 | null>(null);
  const [q3, setQ3] = useState<DanahQ3 | null>(null);
  const [suggestion, setSuggestion] = useState('');

  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const bodyScrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const openDialog = () => {
    setOpen(true);
  };

  const closeDialog = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStep(1);
    setQ1(null);
    setQ2(null);
    setQ3(null);
    setSuggestion('');
    setOpen(false);
    window.setTimeout(() => {
      triggerRef.current?.focus();
    }, 0);
  };

  const resetToEdit = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStep(1);
  };

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDialog();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !dialogRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open && bodyScrollRef.current) {
      bodyScrollRef.current.scrollTop = bodyScrollRef.current.scrollHeight;
    }
  }, [open, step, q1, q2, q3]);

  const handleSelectQ1 = (value: DanahQ1) => {
    setQ1(value);
    setStep(2);
  };

  const handleSelectQ2 = (value: DanahQ2) => {
    setQ2(value);
    setStep(3);
  };

  const handleSelectQ3 = async (value: DanahQ3) => {
    setQ3(value);
    setStep('thinking');

    const chosenQ1 = q1 ?? 'unsure';
    const chosenQ2 = q2 ?? 'unsure';
    const fallback = buildPreparedSuggestion(value, lang);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);

    try {
      const apiUrl = `${import.meta.env.BASE_URL}api/danah`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q1: chosenQ1, q2: chosenQ2, q3: value, lang }),
        signal: controller.signal,
      });
      if (controller.signal.aborted || abortRef.current !== controller) return;

      if (!response.ok) {
        setSuggestion(fallback);
        setStep('result');
        return;
      }

      const data = (await response.json()) as { suggestion?: unknown };
      const text = typeof data?.suggestion === 'string' ? data.suggestion.trim() : '';
      setSuggestion(text || fallback);
      setStep('result');
    } catch {
      if (controller.signal.aborted && abortRef.current !== controller) return;
      setSuggestion(fallback);
      setStep('result');
    } finally {
      window.clearTimeout(timeoutId);
    }
  };

  const handleFill = () => {
    if (!q1 || !q2 || !q3) return;
    const mapped = mapAnswersToForm(q1, q2, q3);
    abortRef.current?.abort();
    abortRef.current = null;
    setStep(1);
    setQ1(null);
    setQ2(null);
    setQ3(null);
    setSuggestion('');
    setOpen(false);
    onFillForm(mapped);
  };

  const labelForQ1 = (val: DanahQ1 | null) => c.q1Options.find((o) => o.value === val)?.label ?? '';
  const labelForQ2 = (val: DanahQ2 | null) => c.q2Options.find((o) => o.value === val)?.label ?? '';
  const labelForQ3 = (val: DanahQ3 | null) => c.q3Options.find((o) => o.value === val)?.label ?? '';

  return (
    <>
      <section className="danah-entry-card" aria-label={c.name} data-testid="card-danah-entry">
        <div className="danah-entry-main">
          <div className="danah-entry-icon">
            <PearlIcon size={40} />
          </div>
          <div className="danah-entry-copy">
            <h2 className="danah-entry-title">{c.cardTitle}</h2>
            <p className="danah-entry-text">
              <NumberedText text={c.cardText} />
            </p>
          </div>
        </div>
        <button
          ref={triggerRef}
          type="button"
          className="button danah-entry-btn"
          onClick={openDialog}
          data-testid="button-open-danah"
        >
          {c.cardButton}
        </button>
      </section>

      {open && (
        <div
          className="danah-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDialog();
          }}
        >
          <div
            ref={dialogRef}
            className="danah-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="danah-dialog-title"
            dir={rtl ? 'rtl' : 'ltr'}
            lang={lang}
            data-testid="dialog-danah"
          >
              <div className="danah-grab-handle" aria-hidden="true" />
            <header className="danah-dialog-header">
              <div className="danah-identity">
                <PearlIcon size={38} />
                <div className="danah-identity-text">
                  <div className="danah-name-row">
                    <h2 id="danah-dialog-title" className="danah-name">
                      {c.name}
                    </h2>
                    <span className="danah-ai-tag">{c.tag}</span>
                  </div>
                  <p className="danah-subtitle">{c.subtitle}</p>
                </div>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="danah-close-btn"
                onClick={closeDialog}
                aria-label={c.close}
                data-testid="button-close-danah"
              >
                <X size={19} aria-hidden="true" />
              </button>
            </header>

            {typeof step === 'number' && (
              <div
                className="danah-progress-bar"
                data-testid="text-danah-step"
                role="progressbar"
                aria-valuemin={1}
                aria-valuemax={3}
                aria-valuenow={step}
                aria-label={c.stepLabel(step)}
              >
                <span className="danah-progress-label" aria-hidden="true">
                  <NumberedText text={c.stepLabel(step)} />
                </span>
                <span className="danah-progress-segments" aria-hidden="true">
                  {[1, 2, 3].map((segment) => (
                    <span
                      key={segment}
                      className={`danah-progress-segment ${segment <= step ? 'complete' : ''}`}
                    />
                  ))}
                </span>
              </div>
            )}

            <div className="danah-dialog-body" ref={bodyScrollRef}>
              <div className="danah-chat">
                {/* Q1 */}
                <div className="danah-bubble danah-bubble-bot">{c.q1}</div>
                {step === 1 && (
                  <div className="danah-chips" role="group" aria-label={c.q1}>
                    {c.q1Options.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`danah-chip ${q1 === opt.value ? 'selected' : ''}`}
                        aria-pressed={q1 === opt.value}
                        onClick={() => handleSelectQ1(opt.value)}
                        data-testid={`chip-danah-q1-${opt.value}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
                {step !== 1 && q1 && <div className="danah-bubble danah-bubble-user">{labelForQ1(q1)}</div>}

                {/* Q2 */}
                {(step === 2 || step === 3 || step === 'thinking' || step === 'result') && (
                  <>
                    <div className="danah-bubble danah-bubble-bot">{c.q2}</div>
                    {step === 2 && (
                      <div className="danah-chips" role="group" aria-label={c.q2}>
                        {c.q2Options.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            className={`danah-chip ${q2 === opt.value ? 'selected' : ''}`}
                            aria-pressed={q2 === opt.value}
                            onClick={() => handleSelectQ2(opt.value)}
                            data-testid={`chip-danah-q2-${opt.value}`}
                          >
                            <BdiYearRanges text={opt.label} />
                          </button>
                        ))}
                      </div>
                    )}
                    {step !== 2 && q2 && (
                      <div className="danah-bubble danah-bubble-user">
                        <BdiYearRanges text={labelForQ2(q2)} />
                      </div>
                    )}
                  </>
                )}

                {/* Q3 */}
                {(step === 3 || step === 'thinking' || step === 'result') && (
                  <>
                    <div className="danah-bubble danah-bubble-bot">{c.q3}</div>
                    {step === 3 && (
                      <div className="danah-chips" role="group" aria-label={c.q3}>
                        {c.q3Options.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            className={`danah-chip ${q3 === opt.value ? 'selected' : ''}`}
                            aria-pressed={q3 === opt.value}
                            onClick={() => void handleSelectQ3(opt.value)}
                            data-testid={`chip-danah-q3-${opt.value}`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                    {step !== 3 && q3 && <div className="danah-bubble danah-bubble-user">{labelForQ3(q3)}</div>}
                  </>
                )}

                {/* Thinking */}
                {step === 'thinking' && (
                  <div className="danah-thinking" role="status" aria-live="polite" data-testid="status-danah-thinking">
                    <span>{c.thinking}</span>
                    <span className="danah-dots" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                  </div>
                )}

                {/* Result */}
                {step === 'result' && (
                  <div className="danah-result" data-testid="card-danah-result">
                    <div className="danah-summary-card">
                      <h3 className="danah-summary-title">{c.summaryTitle}</h3>
                      <dl className="danah-summary-list">
                        <div>
                          <dt>{c.summaryQ1}</dt>
                          <dd>{labelForQ1(q1)}</dd>
                        </div>
                        <div>
                          <dt>{c.summaryQ2}</dt>
                          <dd>
                            <BdiYearRanges text={labelForQ2(q2)} />
                          </dd>
                        </div>
                        <div>
                          <dt>{c.summaryQ3}</dt>
                          <dd>{labelForQ3(q3)}</dd>
                        </div>
                      </dl>
                    </div>

                    <div className="danah-suggestion-card" data-testid="card-danah-suggestion">
                      <span className="danah-suggestion-label">{c.suggestionTitle}</span>
                      <p className="danah-suggestion-text"><BdiYearRanges text={suggestion} /></p>
                    </div>

                    <div className="danah-result-actions">
                      <button
                        type="button"
                        className="button hero-btn-primary"
                        onClick={handleFill}
                        data-testid="button-danah-fill"
                      >
                        {c.fillButton}
                      </button>
                      <button
                        type="button"
                        className="button outline"
                        onClick={resetToEdit}
                        data-testid="button-danah-edit"
                      >
                        {c.editButton}
                      </button>
                    </div>

                    <p className="danah-disclaimer">{c.disclaimer}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
