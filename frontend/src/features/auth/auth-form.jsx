import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from './auth-context.js';

export function AuthForm({ mode = 'login', onSuccess, fixedEmail }) {
  const auth = useAuth();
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
          {failure}
        </div>
      )}
      {registering && (
        <div>
          <label className="field-label" htmlFor="displayName">
            Display name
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
              {errors.displayName}
            </p>
          )}
        </div>
      )}
      <div>
        <label className="field-label" htmlFor="email">
          Email address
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
            {errors.email}
          </p>
        )}
      </div>
      <div>
        <label className="field-label" htmlFor="password">
          Password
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
            aria-describedby={errors.password ? 'password-help password-error' : 'password-help'}
            disabled={pending}
          />
          <button
            className="password-toggle"
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
        <p id="password-help" className="mt-2 text-xs text-muted">
          8–72 UTF-8 bytes. Your password is never trimmed.
        </p>
        {errors.password && (
          <p id="password-error" className="field-error">
            {errors.password}
          </p>
        )}
      </div>
      <button className="button button-primary w-full" disabled={pending} type="submit">
        {pending
          ? registering
            ? 'Creating your account…'
            : 'Signing in…'
          : registering
            ? 'Create account'
            : 'Sign in'}
      </button>
      {!fixedEmail && (
        <p className="text-sm text-muted">
          {registering ? 'Already have an account? ' : 'New to StoryFork? '}
          <Link
            className="text-plum underline underline-offset-4"
            to={(registering ? '/login' : '/register') + location.search}
          >
            {registering ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
      )}
    </form>
  );
}
