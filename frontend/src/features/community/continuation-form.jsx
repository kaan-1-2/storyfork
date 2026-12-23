import { useState } from 'react';

import { Alert, Button } from '../../components/ui.jsx';
import { CheckboxField, TextAreaField, TextField } from '../../components/forms.jsx';
import { PART_LIMITS, validatePart } from './part-rules.js';
import { useI18n } from '../../i18n/i18n-context.js';

// Shared by "write a continuation" and "edit my continuation". The parent owns the
// values so typed text survives failed requests, retries, and lock conflicts.
export function ContinuationForm({
  values,
  onChange,
  onSubmit,
  onCancel,
  pending,
  error,
  depth,
  submitLabel,
  heading,
  context,
}) {
  const { t } = useI18n();
  const [touched, setTouched] = useState(false);
  const [preview, setPreview] = useState(false);
  const errors = touched ? validatePart(values) : {};
  const mustEnd = depth >= PART_LIMITS.maxDepth;
  const remaining = Math.max(0, PART_LIMITS.maxDepth - depth);

  function update(field, value) {
    onChange({ ...values, [field]: value });
  }

  function submit(event) {
    event.preventDefault();
    setTouched(true);

    if (Object.keys(validatePart(values)).length === 0) onSubmit();
  }

  return (
    <form onSubmit={submit} noValidate className="fade-up space-y-5" aria-label={heading}>
      <div>
        <h3 className="font-serif text-2xl text-ink">{heading}</h3>
        {context && <p className="mt-2 text-sm text-muted">{context}</p>}
        <p className="mt-2 text-sm text-muted">
          {mustEnd
            ? t(
                'This is the deepest point a path can reach, so your continuation must be an ending.',
              )
            : remaining === 1
              ? t('This path can grow 1 more step after yours.')
              : t('This path can grow {count} more steps after yours.', { count: remaining })}
        </p>
      </div>

      {error && <Alert variant="error">{t(error)}</Alert>}

      <TextField
        label={t('Your choice')}
        hint={t('Readers at this point will see this line as one of their choices.')}
        value={values.title}
        maxLength={PART_LIMITS.titleMax}
        onChange={(event) => update('title', event.target.value)}
        error={errors.title}
        required
        placeholder={t('e.g. Follow the stranger into the fog')}
      />

      <TextAreaField
        label={t('What happens next')}
        hint={t(
          'Plain text. Finish your part with a moment that invites the next reader to continue.',
        )}
        rows={9}
        value={values.body}
        maxLength={PART_LIMITS.bodyMax}
        onChange={(event) => update('body', event.target.value)}
        error={errors.body}
        required
      />

      <CheckboxField
        label={t('This continuation is an ending')}
        description={t(
          'Nobody can continue after an ending. Leave it open to let the next reader decide.',
        )}
        checked={mustEnd || values.isEnding}
        disabled={mustEnd}
        onChange={(event) => update('isEnding', event.target.checked)}
      />

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? t('Saving...') : submitLabel}
        </Button>
        <Button variant="secondary" onClick={() => setPreview((value) => !value)}>
          {preview ? t('Hide preview') : t('Preview')}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={pending}>
            {t('Cancel')}
          </Button>
        )}
      </div>

      {preview && (
        <div className="rounded-2xl border border-dashed border-plum/40 bg-lilac/60 p-5">
          <p className="eyebrow">{t('Preview')}</p>
          <p className="mt-2 font-semibold text-plum">{values.title.trim() || t('Your choice')}</p>
          <p className="story-prose mt-3 whitespace-pre-wrap break-words">
            {values.body.trim() || t('Your continuation will appear here.')}
          </p>
        </div>
      )}
    </form>
  );
}
