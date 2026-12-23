import { useId } from 'react';
import { useI18n } from '../i18n/i18n-context.js';

const fieldClass =
  'w-full rounded-xl border border-control bg-surface px-4 py-3 text-ink outline-none transition focus:border-plum focus:ring-2 focus:ring-plum/20 disabled:cursor-not-allowed disabled:opacity-60';

// Labels, hints, and errors pass through the translator, so a form can hand over its
// original English text. Text that is already translated is returned unchanged.
function Field({ id, label, hint, error, required, children }) {
  const { t } = useI18n();

  return (
    <div className="min-w-0 space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {t(label)}
        {required && (
          <span className="ml-1 text-danger" aria-hidden="true">
            *
          </span>
        )}
      </label>

      {children}

      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {t(hint)}
        </p>
      )}

      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm font-medium text-danger">
          {t(error)}
        </p>
      )}
    </div>
  );
}

function describedBy(id, hint, error) {
  return (
    [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') ||
    undefined
  );
}

export function TextField({ id, label, hint, error, required = false, className = '', ...props }) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <Field id={fieldId} label={label} hint={hint} error={error} required={required}>
      <input
        {...props}
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(fieldId, hint, error)}
        className={`${fieldClass} ${error ? 'border-danger' : ''} ${className}`}
      />
    </Field>
  );
}

export function TextAreaField({
  id,
  label,
  hint,
  error,
  required = false,
  rows = 5,
  maxLength,
  value,
  className = '',
  ...props
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <Field id={fieldId} label={label} hint={hint} error={error} required={required}>
      <textarea
        {...props}
        id={fieldId}
        rows={rows}
        value={value}
        maxLength={maxLength}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(fieldId, hint, error)}
        className={`${fieldClass} resize-y ${error ? 'border-danger' : ''} ${className}`}
      />

      {maxLength && (
        <p className="text-right text-xs text-muted">
          {String(value ?? '').length} / {maxLength}
        </p>
      )}
    </Field>
  );
}

export function SelectField({
  id,
  label,
  hint,
  error,
  options = [],
  placeholder,
  required = false,
  className = '',
  ...props
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <Field id={fieldId} label={label} hint={hint} error={error} required={required}>
      <select
        {...props}
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(fieldId, hint, error)}
        className={`${fieldClass} ${error ? 'border-danger' : ''} ${className}`}
      >
        {placeholder && <option value="">{placeholder}</option>}

        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function CheckboxField({ id, label, description, ...props }) {
  const { t } = useI18n();
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <label htmlFor={fieldId} className="flex cursor-pointer items-start gap-3">
        <input
          {...props}
          id={fieldId}
          type="checkbox"
          aria-describedby={description ? `${fieldId}-description` : undefined}
          className="mt-1 h-4 w-4 shrink-0 accent-plum"
        />

        <span className="min-w-0">
          <span className="block font-medium text-ink">{t(label)}</span>

          {description && (
            <span id={`${fieldId}-description`} className="mt-1 block text-sm text-muted">
              {t(description)}
            </span>
          )}
        </span>
      </label>
    </div>
  );
}
