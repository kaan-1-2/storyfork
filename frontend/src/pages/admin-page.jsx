import { useRef } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';

import { Alert, PageHeader } from '../components/ui.jsx';
import { OpeningsPanel } from '../features/admin/openings-panel.jsx';
import { ModerationPanel } from '../features/admin/moderation-panel.jsx';
import { useI18n } from '../i18n/i18n-context.js';

const TABS = [
  { id: 'openings', label: 'Openings' },
  { id: 'moderation', label: 'Moderation' },
];

export function AdminPage() {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const tabRefs = useRef({});

  const tab = searchParams.get('tab') === 'moderation' ? 'moderation' : 'openings';

  // The opening editor sends a short confirmation back here after saving or deleting.
  const notice = typeof location.state?.notice === 'string' ? location.state.notice : '';

  function selectTab(id) {
    if (id === tab) return;

    setSearchParams(id === 'openings' ? new URLSearchParams() : new URLSearchParams({ tab: id }));
  }

  // Arrow keys, Home, and End move between tabs, following the ARIA tabs pattern.
  function handleTabKeyDown(event) {
    const index = TABS.findIndex((item) => item.id === tab);

    const targets = {
      ArrowRight: TABS[(index + 1) % TABS.length],
      ArrowLeft: TABS[(index - 1 + TABS.length) % TABS.length],
      Home: TABS[0],
      End: TABS[TABS.length - 1],
    };

    const target = targets[event.key];

    if (!target) return;

    event.preventDefault();
    selectTab(target.id);
    tabRefs.current[target.id]?.focus();
  }

  return (
    <div className="page-width py-10 sm:py-16">
      <PageHeader
        eyebrow={t('Administration')}
        title={t('Admin')}
        description={t('Manage official community openings and moderate published content.')}
      />

      {notice && (
        <div className="mb-6">
          <Alert variant="success">{t(notice)}</Alert>
        </div>
      )}

      <div
        role="tablist"
        aria-label={t('Admin sections')}
        className="mb-8 flex gap-2 border-b border-line"
        onKeyDown={handleTabKeyDown}
      >
        {TABS.map((item) => {
          const selected = item.id === tab;

          return (
            <button
              key={item.id}
              ref={(node) => {
                tabRefs.current[item.id] = node;
              }}
              type="button"
              role="tab"
              id={`admin-tab-${item.id}`}
              aria-selected={selected}
              aria-controls={`admin-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectTab(item.id)}
              className={`-mb-px min-h-11 border-b-2 px-4 py-2 font-semibold transition-colors ${
                selected ? 'border-plum text-plum' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              {t(item.label)}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={`admin-panel-${tab}`} aria-labelledby={`admin-tab-${tab}`}>
        {tab === 'openings' ? <OpeningsPanel /> : <ModerationPanel />}
      </div>
    </div>
  );
}
