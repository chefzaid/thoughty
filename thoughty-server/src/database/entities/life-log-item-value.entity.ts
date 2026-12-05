import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { LifeLogField } from './life-log-field.entity';
import { LifeLogItem } from './life-log-item.entity';

/**
 * One field's value for one log item (ADR 0029 › Logs), in the typed columns of a metric's values plus a day: exactly
 * one is set. A field the item leaves empty has no row.
 */
@Entity('life_log_item_values')
@Unique('uq_life_log_item_values_item_field', ['itemId', 'fieldId'])
@Index('idx_life_log_item_values_field', ['fieldId'])
export class LifeLogItemValue {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'item_id', type: 'integer' })
  itemId: number;

  @Column({ name: 'field_id', type: 'integer' })
  fieldId: number;

  /** A rating, a number, a duration, yes (1) or no (0), how often, a trend or an amount, read as text by `pg`. */
  @Column({ name: 'number_value', type: 'numeric', precision: 20, scale: 6, nullable: true })
  numberValue: string | null;

  /** A choice's option, by its key in the field's `labels`. */
  @Column({ name: 'choice_value', type: 'integer', nullable: true })
  choiceValue: number | null;

  /** A text's words or a link. */
  @Column({ name: 'text_value', type: 'varchar', length: 500, nullable: true })
  textValue: string | null;

  /** `YYYY-MM-DD`, a date field's day. */
  @Column({ name: 'date_value', type: 'date', nullable: true })
  dateValue: string | null;

  @ManyToOne(() => LifeLogItem, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'item_id' })
  item: LifeLogItem;

  @ManyToOne(() => LifeLogField, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'field_id' })
  field: LifeLogField;
}
