import type { LifeLog, LifeLogItem } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { LifeWords } from './lifeCells';
import { fieldValueText, isWebLink, itemDaysText, LIFE_LOG_STATUS_KEYS, valueOf } from './lifeLogs';

interface LifeLogItemsViewProps {
  readonly log: LifeLog;
  /** The items to show, already filtered, grouped under their titles (one group with no title when not grouped). */
  readonly groups: readonly { key: string; title: string | null; items: readonly LifeLogItem[] }[];
  readonly words: LifeWords;
  readonly language: string;
  /** Null for an archived log, whose items stay as they are. */
  readonly onEdit: ((item: LifeLogItem) => void) | null;
  readonly onDelete: ((item: LifeLogItem) => void) | null;
  readonly t: TranslationFunction;
}

/** A field's value in a cell or on a card: a link opens in a new tab, anything else is text, both under the privacy blur. */
export function LifeLogValue({ text }: Readonly<{ text: string }>) {
  if (isWebLink(text)) {
    return <a className="life-log-link privacy-text" href={text} target="_blank" rel="noopener noreferrer">{new URL(text).hostname}</a>;
  }
  return <span className="privacy-text">{text}</span>;
}

/** The buttons to change or delete an item, named after it. */
export function LifeLogItemActions({ item, onEdit, onDelete, t }: Readonly<{ item: LifeLogItem; onEdit: LifeLogItemsViewProps['onEdit']; onDelete: LifeLogItemsViewProps['onDelete']; t: TranslationFunction }>) {
  if (!onEdit || !onDelete) return null;
  return (
    <div className="life-card-actions">
      <button type="button" className="life-icon-button" onClick={() => onEdit(item)} aria-label={t('lifeEditNamed', { name: item.title })} title={t('lifeEdit')}>
        <span className="codicon codicon-edit" aria-hidden="true" />
      </button>
      <button type="button" className="life-icon-button life-danger" onClick={() => onDelete(item)} aria-label={t('lifeDeleteNamed', { name: item.title })} title={t('lifeDelete')}>
        <span className="codicon codicon-trash" aria-hidden="true" />
      </button>
    </div>
  );
}

/** A log's items as a table: a row per item, a column for its days, its status and each field. */
function LifeLogTable({ log, groups, words, language, onEdit, onDelete, t }: LifeLogItemsViewProps) {
  return (
    <>
      {groups.map((group) => (
        <div key={group.key} className="life-grid-block">
          {group.title && <h4 className="life-group-title">{group.title}</h4>}
          <div className="life-grid-scroll" tabIndex={0} role="group" aria-label={group.title ? t('lifeLogTableOfGroup', { log: log.name, group: group.title }) : t('lifeLogTableOf', { log: log.name })}>
            <table className="life-grid life-log-table">
              <thead>
                <tr>
                  <th scope="col">{t('lifeLogItemTitle')}</th>
                  <th scope="col">{t('lifeLogItemDays')}</th>
                  <th scope="col">{t('lifeLogItemStatus')}</th>
                  {log.fields.map((field) => <th key={field.id} scope="col">{field.name}</th>)}
                  {onEdit && <th scope="col"><span className="sr-only">{t('lifeLogItemActions')}</span></th>}
                </tr>
              </thead>
              <tbody>
                {group.items.map((item) => (
                  <tr key={item.id}>
                    <th scope="row"><span className="privacy-text">{item.title}</span></th>
                    <td className="life-log-days">{itemDaysText(item, language)}</td>
                    <td><span className={`life-log-status life-log-status--${item.status}`}>{t(LIFE_LOG_STATUS_KEYS[item.status])}</span></td>
                    {log.fields.map((field) => <td key={field.id} className={['money', 'number', 'rating', 'date'].includes(field.type) ? 'life-log-days' : undefined}><LifeLogValue text={fieldValueText(field, valueOf(item, field.id), words, language)} /></td>)}
                    {onEdit && <td><LifeLogItemActions item={item} onEdit={onEdit} onDelete={onDelete} t={t} /></td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </>
  );
}

export type { LifeLogItemsViewProps };
export default LifeLogTable;
