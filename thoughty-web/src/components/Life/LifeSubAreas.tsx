import { useId, useState, type FormEvent } from 'react';

import ConfirmModal from '../ConfirmModal/ConfirmModal';
import type { LifeSubArea } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { LifeOutcome } from './useLife';

const NAME_MAX_LENGTH = 50;

interface LifeSubAreasProps {
  readonly subAreas: readonly LifeSubArea[];
  readonly limit: number;
  readonly onCreate: (name: string) => LifeOutcome;
  readonly onRename: (id: number, name: string) => LifeOutcome;
  readonly onDelete: (id: number) => LifeOutcome;
  /** Says what was done, or why not, to the page's status and error lines. */
  readonly onReport: (outcome: string | null, done: string) => void;
  readonly theme: 'light' | 'dark';
  readonly t: TranslationFunction;
}

interface NameFormProps {
  readonly initial: string;
  readonly label: string;
  readonly submitLabel: string;
  readonly onSubmit: (name: string) => Promise<boolean>;
  readonly onCancel?: () => void;
  readonly t: TranslationFunction;
}

/** A sub-area's name, added or renamed in place. */
function NameForm({ initial, label, submitLabel, onSubmit, onCancel, t }: NameFormProps) {
  const [name, setName] = useState(initial);
  const [missing, setMissing] = useState(false);
  const id = useId();
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    setMissing(!trimmed);
    if (trimmed && await onSubmit(trimmed) && !onCancel) setName('');
  };
  return (
    <form className="life-inline-form" onSubmit={(event) => void submit(event)} noValidate>
      <label htmlFor={`${id}-name`} className="sr-only">{label}</label>
      <input
        id={`${id}-name`}
        className="life-input"
        value={name}
        maxLength={NAME_MAX_LENGTH}
        placeholder={label}
        onChange={(event) => setName(event.target.value)}
        aria-invalid={missing ? true : undefined}
        aria-describedby={missing ? `${id}-error` : undefined}
      />
      <button type="submit" className="life-button">{submitLabel}</button>
      {onCancel && <button type="button" className="life-button" onClick={onCancel}>{t('cancel')}</button>}
      {missing && <p id={`${id}-error`} className="life-error">{t('lifeSubAreaNameRequired')}</p>}
    </form>
  );
}

/** An area's sub-areas, which group its metrics: added, renamed and deleted (their metrics stay, ungrouped). */
function LifeSubAreas({ subAreas, limit, onCreate, onRename, onDelete, onReport, theme, t }: LifeSubAreasProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<LifeSubArea | null>(null);

  const run = async (request: LifeOutcome, done: string): Promise<boolean> => {
    const outcome = await request;
    onReport(outcome, done);
    return outcome === null;
  };

  return (
    <section className="life-section" aria-labelledby="life-sub-areas-title">
      <h2 id="life-sub-areas-title" className="life-section-title">{t('lifeSubAreas')}</h2>
      <p className="life-muted">{t('lifeSubAreasHelp')}</p>
      {subAreas.length > 0 && (
        <ul className="life-chips">
          {subAreas.map((subArea) => (
            <li key={subArea.id} className="life-chip">
              {editingId === subArea.id ? (
                <NameForm
                  initial={subArea.name}
                  label={t('lifeSubAreaName')}
                  submitLabel={t('save')}
                  onSubmit={async (name) => {
                    const saved = await run(onRename(subArea.id, name), t('lifeSubAreaSaved', { name }));
                    if (saved) setEditingId(null);
                    return saved;
                  }}
                  onCancel={() => setEditingId(null)}
                  t={t}
                />
              ) : (
                <>
                  <span>{subArea.name}</span>
                  <button type="button" className="life-icon-button" onClick={() => setEditingId(subArea.id)} aria-label={t('lifeRenameNamed', { name: subArea.name })} title={t('lifeRename')}>
                    <span className="codicon codicon-edit" aria-hidden="true" />
                  </button>
                  <button type="button" className="life-icon-button life-danger" onClick={() => setPendingDelete(subArea)} aria-label={t('lifeDeleteNamed', { name: subArea.name })} title={t('lifeDelete')}>
                    <span className="codicon codicon-trash" aria-hidden="true" />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {subAreas.length < limit
        ? <NameForm initial="" label={t('lifeSubAreaName')} submitLabel={t('lifeSubAreaAdd')} onSubmit={(name) => run(onCreate(name), t('lifeSubAreaAdded', { name }))} t={t} />
        : <p className="life-muted">{t('lifeSubAreaLimit', { limit })}</p>}
      <ConfirmModal
        isOpen={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          const subArea = pendingDelete;
          setPendingDelete(null);
          if (subArea) void run(onDelete(subArea.id), t('lifeSubAreaDeleted', { name: subArea.name }));
        }}
        title={t('lifeSubAreaDeleteTitle', { name: pendingDelete?.name ?? '' })}
        message={t('lifeSubAreaDeleteMessage')}
        theme={theme}
        t={t}
      />
    </section>
  );
}

export default LifeSubAreas;
