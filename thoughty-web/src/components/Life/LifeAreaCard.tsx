import { Link } from 'react-router-dom';
import type { CSSProperties, ReactNode } from 'react';

import type { LifeArea } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { getLifeAreaPath } from '../../types/navigation';
import type { Language } from '../../utils/translations';
import { pluralPhrase } from '../../utils/pluralPhrase';
import { datesText } from './lifeDates';

interface LifeAreaCardProps {
  readonly area: LifeArea;
  readonly language: Language;
  /** The handle that moves it, for an area in the list being ordered. */
  readonly handle?: ReactNode;
  readonly onEdit?: () => void;
  readonly onArchive: (archived: boolean) => void;
  readonly onDelete: () => void;
  readonly t: TranslationFunction;
}

/** One area of the overview: its name opening its page, its description, metrics and dates, and what can be done to it. */
function LifeAreaCard({ area, language, handle, onEdit, onArchive, onDelete, t }: LifeAreaCardProps) {
  const accent = area.color ? ({ '--life-accent': area.color } as CSSProperties) : undefined;
  const dates = datesText(area, language, t);
  return (
    <div className="life-card" style={accent}>
      {handle}
      <span className="life-card-icon" aria-hidden="true">{area.icon || '🧭'}</span>
      <div className="life-card-text">
        <Link className="life-card-name" to={getLifeAreaPath(area.id)}>{area.name}</Link>
        {area.description && <p className="life-card-description privacy-text">{area.description}</p>}
        <p className="life-muted">
          {pluralPhrase(t, 'lifeMetricCount', area.metricCount, language)}
          {area.sensitive ? ` · ${t('lifeAreaSensitiveBadge')}` : ''}
        </p>
        {dates && <p className="life-muted">{dates}</p>}
      </div>
      <div className="life-card-actions">
        {onEdit && (
          <button type="button" className="life-icon-button" onClick={onEdit} aria-label={t('lifeEditNamed', { name: area.name })} title={t('lifeEdit')}>
            <span className="codicon codicon-edit" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className="life-icon-button"
          onClick={() => onArchive(!area.archived)}
          aria-label={t(area.archived ? 'lifeRestoreNamed' : 'lifeArchiveNamed', { name: area.name })}
          title={t(area.archived ? 'lifeRestore' : 'lifeArchive')}
        >
          <span className={`codicon codicon-${area.archived ? 'discard' : 'archive'}`} aria-hidden="true" />
        </button>
        <button type="button" className="life-icon-button life-danger" onClick={onDelete} aria-label={t('lifeDeleteNamed', { name: area.name })} title={t('lifeDelete')}>
          <span className="codicon codicon-trash" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default LifeAreaCard;
