import { focusFirstError } from '../../components/focus-first-error.js';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from './auth-context.js';
import { useI18n } from '../../i18n/i18n-context.js';

export function AuthForm({ mode = 'login', onSuccess, fixedEmail }) {
  const auth = useAuth();
  const { t } = useI18n();
  const location = useLocation();
  const registering = mode === 'register';
  const [values, setValues] = useState({ displayName: '', email: fixedEmail || '', password: '' });
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const busy = useRef(false);
  const summary = useRef(null);
  useEffect(() => {
    if (failure) summary.current?.focus();
  }, [failure, errors]);
  function change(event) {
    setValues((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  }
  async function submit(event) {
    event.preventDefault();
    if (busy.current) return;
    const nextErrors = {};
    if (
      registering &&
      ([...values.displayName.trim()].length < 3 || [...values.displayName.trim()].length > 40)
    )
      nextErrors.displayName = 'Use 3 to 40 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()) || values.email.trim().length > 254)
      nextErrors.email = 'Enter a valid email address.';
    const size = new TextEncoder().encode(values.password).length;
    if (size < 8 || size > 72) nextErrors.password = 'Use 8 to 72 UTF-8 bytes; spaces are kept.';
    setErrors(nextErrors);
    focusFirstError(event.currentTarget);
    setFailure('');
    if (Object.keys(nextErrors).length) {
      setFailure('Please check the highlighted fields.');
      return;
    }
    busy.current = true;
    setPending(true);
    try {
      const input = {
        email: values.email,
        password: values.password,
        ...(registering ? { displayName: values.displayName } : {}),
      };
      const user = await (registering ? auth.register(input) : auth.login(input));
      setValues((previous) => ({ ...previous, password: '' }));
      onSuccess?.(user);
    } catch (error) {
      setErrors(
        Object.fromEntries(
          (error.details || [])
            .filter((detail) => ['displayName', 'email', 'password'].includes(detail.field))
            .map((detail) => [detail.field, detail.message]),
        ),
      );
      setFailure(
        error.code === 'RATE_LIMITED'
          ? 'Too many attempts. Please wait before trying again.'
          : error.message || 'Unable to sign in. Please try again.',
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return (
    <form onSubmit={submit} noValidate className="mt-7 space-y-5" aria-busy={pending}>
      {failure && (
        <div ref={summary} tabIndex={-1} className="form-alert" role="alert">
          {t(failure)}
        </div>
      )}
      {registering && (
        <div>
          <label className="field-label" htmlFor="displayName">
            {t('Display name')}
          </label>
          <input
            className="form-input"
            id="displayName"
            name="displayName"
            autoComplete="nickname"
            value={values.displayName}
            onChange={change}
            required
            aria-invalid={Boolean(errors.displayName)}
            aria-describedby={errors.displayName ? 'displayName-error' : undefined}
            disabled={pending}
          />
          {errors.displayName && (
            <p id="displayName-error" className="field-error">
              {t(errors.displayName)}
            </p>
          )}
        </div>
      )}
      <div>
        <label className="field-label" htmlFor="email">
          {t('Email address')}
        </label>
        <input
          className="form-input"
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          value={values.email}
          onChange={change}
          required
          readOnly={Boolean(fixedEmail)}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'email-error' : undefined}
          disabled={pending}
        />
        {errors.email && (
          <p id="email-error" className="field-error">
            {t(errors.email)}
          </p>
        )}
      </div>
      <div>
        <label className="field-label" htmlFor="password">
          {t('Password')}
        </label>
        <div className="password-field">
          <input
            className="form-input"
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={registering ? 'new-password' : 'current-password'}
            value={values.password}
            onChange={change}
            required
            aria-invalid={Boolean(errors.password)}
            aria-describedby={
              [registering && 'password-help', errors.password && 'password-error']
                .filter(Boolean)
                .join(' ') || undefined
            }
            disabled={pending}
          />
          <button
            className="password-toggle"
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? t('Hide password') : t('Show password')}
            aria-pressed={showPassword}
          >
            {showPassword ? t('Hide') : t('Show')}
          </button>
        </div>
        {registering && (
          <p id="password-help" className="mt-2 text-xs text-muted">
            {t('At least 8 characters. Spaces count too.')}
          </p>
        )}
        {errors.password && (
          <p id="password-error" className="field-error">
            {t(errors.password)}
          </p>
        )}
      </div>
      <button className="button button-primary w-full" disabled={pending} type="submit">
        {pending
          ? registering
            ? t('Creating your account…')
            : t('Signing in…')
          : registering
            ? t('Create account')
            : t('Sign in')}
      </button>
      {!fixedEmail && (
        <p className="text-sm text-muted">
          {registering ? t('Already have an account?') : t('New to StoryFork?')}{' '}
          <Link
            className="text-plum underline underline-offset-4"
            to={(registering ? '/login' : '/register') + location.search}
          >
            {registering ? t('Sign in') : t('Create an account')}
          </Link>
        </p>
      )}
    </form>
  );
}
