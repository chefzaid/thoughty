import type { LifeLog, LifeLogItem } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { LifeWords } from './lifeCells';
import { fieldValueText, isWebLink, itemDaysText, LIFE_LOG_REPEAT_KEYS, LIFE_LOG_STATUS_KEYS, valueOf } from './lifeLogs';

interface LifeLogItemsViewProps {
  readonly log: LifeLog;
  /** The items to show, already filtered, grouped under their titles (one group with no title when not grouped). */
  readonly groups: readonly { key: string; title: string | null; items: readonly LifeLogItem[] }[];
  readonly words: LifeWords;
  readonly language: string;
  /** Null for an archived log, whose items stay as they are. */
  readonly onEdit: ((item: LifeLogItem) => void) | null;
  readonly onDelete: ((item: LifeLogItem) => void) | null;
  /** Opens the entries written about an item. */
  readonly onNotes: (item: LifeLogItem) => void;
  /** How many entries are written about each item, by id. */
  readonly noteCounts: ReadonlyMap<number, number>;
  readonly t: TranslationFunction;
}

/** A field's value in a cell or on a card: a link opens in a new tab, anything else is text, both under the privacy blur. */
/** An item's tags, each as the journal writes it (`#travel`); nothing for an item without one. */
export function LifeLogTagList({ tags }: { readonly tags: readonly string[] }) {
  if (tags.length === 0) return null;
  return (
    <span className="life-log-tags">
      {tags.map((tag) => <span key={tag} className="life-log-tag privacy-text">#{tag}</span>)}
    </span>
  );
}

/** How often a repeating item comes back, beside its days; nothing for an item that does not. */
export function LifeLogRepeatNote({ item, t }: { readonly item: LifeLogItem; readonly t: TranslationFunction }) {
  if (!item.repeatEvery) return null;
  return (
    <span className="life-log-repeat">
      <span className="codicon codicon-sync" aria-hidden="true" /> {t(LIFE_LOG_REPEAT_KEYS[item.repeatEvery])}
    </span>
  );
}

export function LifeLogValue({ text }: Readonly<{ text: string }>) {
  if (isWebLink(text)) {
    return <a className="life-log-link privacy-text" href={text} target="_blank" rel="noopener noreferrer">{new URL(text).hostname}</a>;
  }
  return <span className="privacy-text">{text}</span>;
}

type ItemActionsProps = Pick<LifeLogItemsViewProps, 'onEdit' | 'onDelete' | 'onNotes' | 'noteCounts' | 't'> & { item: LifeLogItem };

/** The buttons to open the entries about an item (with how many there are), and to change or delete it, named after it. */
export function LifeLogItemActions({ item, onEdit, onDelete, onNotes, noteCounts, t }: Readonly<ItemActionsProps>) {
  const count = noteCounts.get(item.id) ?? 0;
  return (
    <div className="life-card-actions">
      <button type="button" className="life-icon-button life-item-notes-button" onClick={() => onNotes(item)} aria-label={t('lifeItemNotesLabel', { title: item.title, count })} title={t('lifeItemNotesTitle')}>
        <span className="codicon codicon-note" aria-hidden="true" />{count > 0 && <span aria-hidden="true">{count}</span>}
      </button>
      {onEdit && onDelete && (
        <>
          <button type="button" className="life-icon-button" onClick={() => onEdit(item)} aria-label={t('lifeEditNamed', { name: item.title })} title={t('lifeEdit')}>
            <span className="codicon codicon-edit" aria-hidden="true" />
          </button>
          <button type="button" className="life-icon-button life-danger" onClick={() => onDelete(item)} aria-label={t('lifeDeleteNamed', { name: item.title })} title={t('lifeDelete')}>
            <span className="codicon codicon-trash" aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}

/** A log's items as a table: a row per item, a column for its days, its status and each field. */
function LifeLogTable({ log, groups, words, language, onEdit, onDelete, onNotes, noteCounts, t }: LifeLogItemsViewProps) {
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
                  <th scope="col"><span className="sr-only">{t('lifeLogItemActions')}</span></th>
                </tr>
              </thead>
              <tbody>
                {group.items.map((item) => (
                  <tr key={item.id}>
                    <th scope="row"><span className="privacy-text">{item.title}</span><LifeLogTagList tags={item.tags} /></th>
                    <td className="life-log-days">{itemDaysText(item, language)}<LifeLogRepeatNote item={item} t={t} /></td>
                    <td><span className={`life-log-status life-log-status--${item.status}`}>{t(LIFE_LOG_STATUS_KEYS[item.status])}</span></td>
                    {log.fields.map((field) => <td key={field.id} className={['money', 'number', 'rating', 'date'].includes(field.type) ? 'life-log-days' : undefined}><LifeLogValue text={fieldValueText(field, valueOf(item, field.id), words, language)} /></td>)}
                    <td><LifeLogItemActions item={item} onEdit={onEdit} onDelete={onDelete} onNotes={onNotes} noteCounts={noteCounts} t={t} /></td>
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
