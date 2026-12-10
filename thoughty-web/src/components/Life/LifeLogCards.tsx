import { fieldValueText, itemDaysText, LIFE_LOG_STATUS_KEYS, valueOf } from './lifeLogs';
import { LifeLogItemActions, LifeLogRepeatNote, LifeLogTagList, LifeLogValue, type LifeLogItemsViewProps } from './LifeLogTable';

/** A log's items as cards: the title, the days and status, then each field it fills with its name. */
function LifeLogCards({ log, groups, words, language, onEdit, onDelete, onNotes, noteCounts, t }: LifeLogItemsViewProps) {
  return (
    <>
      {groups.map((group) => (
        <div key={group.key} className="life-grid-block">
          {group.title && <h4 className="life-group-title">{group.title}</h4>}
          <ul className="life-log-cards">
            {group.items.map((item) => (
              <li key={item.id} className="life-log-card">
                <div className="life-log-card-head">
                  <p className="life-metric-name privacy-text">{item.title}</p>
                  <LifeLogItemActions item={item} onEdit={onEdit} onDelete={onDelete} onNotes={onNotes} noteCounts={noteCounts} t={t} />
                </div>
                <p className="life-muted">
                  <span className={`life-log-status life-log-status--${item.status}`}>{t(LIFE_LOG_STATUS_KEYS[item.status])}</span>
                  {item.occurredOn && <> · {itemDaysText(item, language)}</>}
                  <LifeLogRepeatNote item={item} t={t} />
                </p>
                <LifeLogTagList tags={item.tags} />
                <dl className="life-log-card-fields">
                  {log.fields.flatMap((field) => {
                    const text = fieldValueText(field, valueOf(item, field.id), words, language);
                    return text ? [<div key={field.id}><dt>{field.name}</dt><dd><LifeLogValue text={text} /></dd></div>] : [];
                  })}
                </dl>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

export default LifeLogCards;
