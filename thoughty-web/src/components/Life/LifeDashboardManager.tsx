import { useId, useRef, useState, type FormEvent } from 'react';

import type { LifeDashboard } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { moveItem } from './lifeOrder';
import LifeReorderHandle from './LifeReorder';
import { useDragOrder } from './useDragOrder';

const NAME_MAX_LENGTH = 50;

interface LifeDashboardNameFormProps {
  readonly dashboard?: LifeDashboard;
  /** Saves the name; resolves to an error message to show, or null once saved. */
  readonly onSubmit: (name: string) => Promise<string | null>;
  readonly onCancel: () => void;
  readonly t: TranslationFunction;
}

/** Names a new dashboard, or renames one. */
export function LifeDashboardNameForm({ dashboard, onSubmit, onCancel, t }: LifeDashboardNameFormProps) {
  const id = useId();
  const [name, setName] = useState(dashboard?.name ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t('lifeDashboardNameRequired'));
      inputRef.current?.focus();
      return;
    }
    setSaving(true);
    const problem = await onSubmit(trimmed);
    setSaving(false);
    setError(problem ?? '');
  };
  return (
    <form className="life-form" onSubmit={(event) => void submit(event)} noValidate>
      <fieldset disabled={saving}>
        <legend className="life-form-title">{dashboard ? t('lifeDashboardRenameTitle', { name: dashboard.name }) : t('lifeDashboardAddTitle')}</legend>
        <label className="life-field life-field--wide" htmlFor={`${id}-name`}>
          <span>{t('lifeDashboardName')}</span>
          <input
            ref={inputRef}
            id={`${id}-name`}
            type="text"
            className="life-input"
            value={name}
            maxLength={NAME_MAX_LENGTH}
            placeholder={t('lifeDashboardNamePlaceholder')}
            required
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        {error && <p id={`${id}-error`} className="life-error" role="alert">{error}</p>}
        <div className="life-form-actions">
          <button type="submit" className="life-button life-button--primary">{dashboard ? t('save') : t('lifeDashboardAdd')}</button>
          <button type="button" className="life-button" onClick={onCancel}>{t('cancel')}</button>
        </div>
      </fieldset>
    </form>
  );
}

interface LifeDashboardOrderProps {
  readonly dashboards: readonly LifeDashboard[];
  /** Saves a new order of every dashboard. */
  readonly onReorder: (ids: number[]) => void;
  readonly t: TranslationFunction;
}

/**
 * The dashboards in their order, while they are being arranged: dragged, or moved with the arrow keys on their handle
 * (described once on the page by `LifeReorderHelp`).
 */
export function LifeDashboardOrder({ dashboards, onReorder, t }: LifeDashboardOrderProps) {
  const move = (from: number, to: number) => onReorder(moveItem(dashboards.map((dashboard) => dashboard.id), from, to));
  const drag = useDragOrder(move);
  if (dashboards.length < 2) return null;
  return (
    <div className="life-dashboard-order">
      <h2 className="life-group-title">{t('lifeDashboardsOrder')}</h2>
      <ol className="life-list">
        {dashboards.map((dashboard, index) => (
          <li key={dashboard.id} className="life-card life-dashboard-order-item" {...drag(index)}>
            <LifeReorderHandle name={dashboard.name} index={index} count={dashboards.length} onMove={move} t={t} />
            <span>{dashboard.name}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
