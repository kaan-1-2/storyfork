import { useEffect, useMemo, useRef, useState } from 'react';

import { useI18n } from '../../i18n/i18n-context.js';
import { layoutFateMap, mapSummary, unopenedDoors } from './fate-map-layout.js';

const DOORS_SHOWN = 4;

// The story as a night sky: the reader's path shines, places from earlier journeys glow
// faintly, and everything that was never found is only a question mark.
export function FateMap({ map }) {
  const { t, tc } = useI18n();
  const sky = useMemo(() => layoutFateMap(map), [map]);
  const doors = useMemo(() => unopenedDoors(map), [map]);
  const summary = useMemo(() => mapSummary(map), [map]);
  const [selected, setSelected] = useState(null);

  // On a phone the sky is wider than the screen, so it opens at the reader's place.
  const skyRef = useRef(null);
  useEffect(() => {
    const here = sky.nodes.find((node) => node.id === map.currentChapterId);
    const box = skyRef.current;
    if (here) box.scrollLeft = (here.x / sky.width) * box.scrollWidth - box.clientWidth / 2;
  }, [map.currentChapterId, sky]);

  const current = sky.nodes.find((node) => node.id === (selected ?? map.currentChapterId));

  return (
    <section className="fate-map" aria-label={t('Fate map')}>
      <p className="fate-summary">
        {t('You have found {found} of {total} places and {endings} of {allEndings} endings.', {
          found: summary.found,
          total: summary.total,
          endings: summary.endingsFound,
          allEndings: summary.endings,
        })}
      </p>

      <div
        ref={skyRef}
        className="fate-sky"
        tabIndex={0}
        role="group"
        aria-label={t('Paths of this story')}
      >
        <svg viewBox={`0 0 ${sky.width} ${sky.height}`} aria-hidden="true">
          {sky.edges.map((edge) => (
            <path
              key={edge.id}
              className={`fate-line ${edge.taken ? 'is-taken' : edge.known ? 'is-known' : ''}`}
              style={{ animationDelay: `${edge.start.depth * 90}ms` }}
              pathLength="1"
              d={`M${edge.start.x} ${edge.start.y}Q${(edge.start.x + edge.end.x) / 2} ${edge.start.y} ${edge.end.x} ${edge.end.y}`}
            />
          ))}
          {sky.nodes.map((node) => (
            <g
              key={node.id}
              transform={`translate(${node.x} ${node.y})`}
              className={`fate-star ${node.visited ? 'is-visited' : node.known ? 'is-known' : 'is-secret'} ${node.isEnding ? 'is-ending' : ''} ${node.id === map.currentChapterId ? 'is-here' : ''}`}
              onPointerEnter={() => node.known && setSelected(node.id)}
              onClick={() => node.known && setSelected(node.id)}
            >
              <circle className="fate-hit" r="16" />
              {node.isEnding ? (
                <path d="M0 -10L3 -3L10 0L3 3L0 10L-3 3L-10 0L-3 -3Z" />
              ) : (
                <circle r="5" />
              )}
              {!node.known && <text y="4">?</text>}
            </g>
          ))}
        </svg>
      </div>

      <p className="fate-name" aria-hidden="true">
        {current?.title ? tc(current.title) : ''}
      </p>

      {doors.length > 0 && (
        <div className="fate-doors">
          <p className="eyebrow">{t('Doors you did not open')}</p>
          <ul>
            {doors.slice(0, DOORS_SHOWN).map((door) => (
              <li key={door.id}>
                <span className="fate-door">{tc(door.label)}</span>
                <span className="fate-place">{tc(door.chapter)}</span>
              </li>
            ))}
          </ul>
          {doors.length > DOORS_SHOWN && (
            <p className="fate-more">
              {t('and {count} more', { count: doors.length - DOORS_SHOWN })}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
