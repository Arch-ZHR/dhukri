import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, LockKeyhole } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { mapAuthError, type Lang } from '@/lib/dhukriData';
import { NumberedText } from '@/components/NumberedText';

type AuthCopy = {
  authEyebrow: string;
  authTitle: string;
  authSubtitle: string;
  authTabCreate: string;
  authTabLogin: string;
  authNameLabel: string;
  authNamePlaceholder: string;
  authEmailLabel: string;
  emailPlaceholder: string;
  authPasswordLabel: string;
  authPasswordPlaceholder: string;
  authCreateSubmit: string;
  authLoginSubmit: string;
  authLoading: string;
  authNameRequired: string;
  authEmailRequired: string;
  authPasswordRequired: string;
  authConfirmEmail: string;
  authNotConfigured: string;
  back: string;
};

type LoginPageProps = {
  lang: Lang;
  rtl: boolean;
  copy: AuthCopy;
  onBack: () => void;
  onSuccess: (mode: 'login' | 'signup') => void;
};

export function LoginPage({ lang, rtl, copy, onBack, onSuccess }: LoginPageProps) {
  const [tab, setTab] = useState<'create' | 'login'>('create');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<'name' | 'email' | 'password', string>>>({});
  const [formError, setFormError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const switchTab = (next: 'create' | 'login') => {
    setTab(next);
    setFieldErrors({});
    setFormError('');
    setInfoMessage('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setInfoMessage('');

    const errors: Partial<Record<'name' | 'email' | 'password', string>> = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (tab === 'create' && !trimmedName) {
      errors.name = copy.authNameRequired;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = copy.authEmailRequired;
    }
    if (password.length < 6) {
      errors.password = copy.authPasswordRequired;
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    if (!isSupabaseConfigured || !supabase) {
      setFormError(copy.authNotConfigured);
      return;
    }

    setSubmitting(true);
    try {
      if (tab === 'create') {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: { full_name: trimmedName },
          },
        });
        if (error) {
          setFormError(mapAuthError(error, lang));
          return;
        }
        if (data.session) {
          onSuccess('signup');
        } else {
          setInfoMessage(copy.authConfirmEmail);
          setPassword('');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setFormError(mapAuthError(error, lang));
          return;
        }
        onSuccess('login');
      }
    } catch {
      setFormError(mapAuthError(null, lang));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <p className="eyebrow">{copy.authEyebrow}</p>
        <div className="page-title-row" dir={rtl ? 'rtl' : 'ltr'}>
          <button
            type="button"
            className="page-back-button"
            onClick={onBack}
            aria-label={copy.back}
            data-testid="button-page-back"
          >
            {rtl ? <ArrowRight size={18} /> : <ArrowLeft size={18} />}
          </button>
          <h1 className="page-title">{copy.authTitle}</h1>
        </div>
        <p className="page-subtitle">{copy.authSubtitle}</p>
      </div>

      <div className="card auth-card">
        <div className="auth-tabs" role="tablist" aria-label={copy.authTitle}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'create'}
            className={`auth-tab ${tab === 'create' ? 'active' : ''}`}
            onClick={() => switchTab('create')}
            data-testid="tab-auth-create"
          >
            {copy.authTabCreate}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            className={`auth-tab ${tab === 'login' ? 'active' : ''}`}
            onClick={() => switchTab('login')}
            data-testid="tab-auth-login"
          >
            {copy.authTabLogin}
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          {tab === 'create' && (
            <div className="field">
              <label htmlFor="auth-name">{copy.authNameLabel} *</label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) setFieldErrors((old) => ({ ...old, name: undefined }));
                }}
                placeholder={copy.authNamePlaceholder}
                autoComplete="name"
                aria-required="true"
                aria-invalid={!!fieldErrors.name}
                aria-describedby={fieldErrors.name ? 'auth-name-error' : undefined}
                data-testid="input-auth-name"
              />
              {fieldErrors.name && (
                <p className="error-text" id="auth-name-error" role="alert">
                  <NumberedText text={fieldErrors.name} />
                </p>
              )}
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">{copy.authEmailLabel} *</label>
            <input
              id="auth-email"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((old) => ({ ...old, email: undefined }));
              }}
              placeholder={copy.emailPlaceholder}
              autoComplete="email"
              aria-required="true"
              aria-invalid={!!fieldErrors.email}
              aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
              data-testid="input-auth-email"
            />
            {fieldErrors.email && (
              <p className="error-text" id="auth-email-error" role="alert">
                <NumberedText text={fieldErrors.email} />
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="auth-password">{copy.authPasswordLabel} *</label>
            <input
              id="auth-password"
              type="password"
              dir="ltr"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((old) => ({ ...old, password: undefined }));
              }}
              placeholder="••••••"
              autoComplete={tab === 'create' ? 'new-password' : 'current-password'}
              aria-required="true"
              aria-invalid={!!fieldErrors.password}
              aria-describedby={fieldErrors.password ? 'auth-password-help auth-password-error' : 'auth-password-help'}
              data-testid="input-auth-password"
            />
            <p className="field-help" id="auth-password-help">
              <NumberedText text={copy.authPasswordPlaceholder} />
            </p>
            {fieldErrors.password && (
              <p className="error-text" id="auth-password-error" role="alert">
                <NumberedText text={fieldErrors.password} />
              </p>
            )}
          </div>

          {formError && (
            <div className="auth-inline-error" role="alert" data-testid="text-auth-error">
              <NumberedText text={formError} />
            </div>
          )}

          {infoMessage && (
            <div className="notice info" role="status" data-testid="text-auth-info">
              <LockKeyhole size={17} style={{ flexShrink: 0 }} />
              <div>
                <p>{infoMessage}</p>
              </div>
            </div>
          )}

          <div className="auth-submit-row">
            <button
              className="button auth-submit-button"
              type="submit"
              disabled={submitting}
              data-testid="button-auth-submit"
            >
              {submitting
                ? copy.authLoading
                : tab === 'create'
                  ? copy.authCreateSubmit
                  : copy.authLoginSubmit}
              {!submitting && (rtl ? <ArrowLeft size={16} /> : <ArrowRight size={16} />)}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
