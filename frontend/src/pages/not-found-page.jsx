import { ButtonLink, Card } from '../components/ui.jsx';
import { useI18n } from '../i18n/i18n-context.js';

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <section className="page-width py-16 sm:py-24">
      <Card className="mx-auto max-w-2xl text-center">
        <div aria-hidden="true" className="font-serif text-7xl text-plum sm:text-9xl">
          404
        </div>

        <p className="eyebrow mt-5">{t('Page not found')}</p>

        <h1 className="mt-4 font-serif text-4xl text-ink">{t('This path ends here.')}</h1>

        <p className="mx-auto mt-5 max-w-md leading-relaxed text-muted">
          {t('The page you are looking for may have moved. There is always another way back.')}
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink to="/">{t('Return home')}</ButtonLink>

          <ButtonLink to="/stories" variant="secondary">
            {t('Explore stories')}
          </ButtonLink>
        </div>
      </Card>
    </section>
  );
}
