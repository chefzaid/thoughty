import { usePeopleList } from '../People/usePeople';
import type { TranslationFunction } from '../../types';
import { COUNTER_LIMITS, type MetricFields } from './lifeMetricDraft';

/** What a field needs to be marked invalid, when it is the one to fix. */
type InvalidProps = { 'aria-invalid'?: true; 'aria-describedby'?: string };

interface LifeCounterFieldsProps {
  readonly id: string;
  readonly fields: MetricFields;
  readonly set: <K extends keyof MetricFields>(key: K, value: MetricFields[K]) => void;
  readonly invalid: InvalidProps;
  /** Keeps the first field, to focus it when the counter counts nothing. */
  readonly register: (element: HTMLInputElement | null) => void;
  readonly t: TranslationFunction;
}

/**
 * What a counter counts (ADR 0029 › Counters): the entries carrying one of its tags, mentioning one of the writer's
 * people, or someone in one of their groups. Each period the writer wrote in is counted from the entries; a period
 * without any entry takes a count typed in the grid.
 */
function LifeCounterFields({ id, fields, set, invalid, register, t }: LifeCounterFieldsProps) {
  const { list, people: everyone } = usePeopleList();
  const chosen = new Set(fields.counterPersonIds);
  const groups = [...new Set(everyone.flatMap((person) => person.groups))].sort((left, right) => left.localeCompare(right));

  const toggle = (personId: number, on: boolean) =>
    set('counterPersonIds', on ? [...fields.counterPersonIds, personId] : fields.counterPersonIds.filter((each) => each !== personId));

  return (
    <fieldset className="life-labels life-counter-fields" aria-describedby={`${id}-counter-help`}>
      <legend>{t('lifeCounterCounts')}</legend>
      <p id={`${id}-counter-help`} className="life-muted">{t('lifeCounterHelp')}</p>
      <div className="life-form-grid">
        <label className="life-field" htmlFor={`${id}-counter-tags`}>
          <span>{t('lifeCounterTags')}</span>
          <input
            ref={register}
            id={`${id}-counter-tags`}
            className="life-input"
            value={fields.counterTags}
            placeholder={t('lifeCounterTagsPlaceholder')}
            onChange={(event) => set('counterTags', event.target.value)}
            {...invalid}
          />
        </label>
        <label className="life-field" htmlFor={`${id}-counter-groups`}>
          <span>{t('lifeCounterGroups')}</span>
          <input
            id={`${id}-counter-groups`}
            className="life-input"
            value={fields.counterGroups}
            list={groups.length > 0 ? `${id}-counter-group-list` : undefined}
            placeholder={t('lifeCounterGroupsPlaceholder')}
            onChange={(event) => set('counterGroups', event.target.value)}
            {...invalid}
          />
          {groups.length > 0 && (
            <datalist id={`${id}-counter-group-list`}>
              {groups.map((group) => <option key={group} value={group} />)}
            </datalist>
          )}
        </label>
      </div>
      <p className="life-muted">{t('lifeCounterLimits', { tags: COUNTER_LIMITS.tags, groups: COUNTER_LIMITS.groups, people: COUNTER_LIMITS.people })}</p>
      <fieldset className="life-counter-people">
        <legend>{t('lifeCounterPeople')}</legend>
        {list.isError && <p className="life-error" role="alert">{t('peopleLoadFailed')}</p>}
        {list.data && everyone.length === 0 && <p className="life-muted">{t('lifeCounterNoPeople')}</p>}
        {everyone.length > 0 && (
          <ul className="life-counter-people-list">
            {everyone.map((person) => (
              <li key={person.id}>
                <label className="life-check">
                  <input
                    type="checkbox"
                    checked={chosen.has(person.id)}
                    disabled={!chosen.has(person.id) && chosen.size >= COUNTER_LIMITS.people}
                    onChange={(event) => toggle(person.id, event.target.checked)}
                  />
                  <span>{person.name}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>
    </fieldset>
  );
}

export default LifeCounterFields;
