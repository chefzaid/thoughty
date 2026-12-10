import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeArea, LifeLog, LifeLogField, LifeMetric, LifeScale, LifeSubArea, Setting } from '@/database/entities';
import {
  AddLifeReadyLogDto,
  ApplyLifeTemplateDto,
  LIFE_AREA_LIMIT,
  LIFE_LOG_LIMIT,
  LIFE_METRIC_LIMIT,
  LIFE_SCALE_LIMIT,
  LIFE_SUB_AREA_LIMIT,
  LifeTemplateAddedDto,
  LifeTemplateApplyResponseDto,
  LifeTemplateUndoResponseDto,
  NewLifeTemplateMetricDto,
} from './dto';
import { lifeFormulaFromNames } from './life-formula';
import { inCurrency, lifeCurrencyOf } from './life-template-currency';
import { resolveLifeFormula, saveLifeFormulaInputs } from './life-formulas';
import { SUMMED_FIELD_TYPES } from './life-log-feeds';
import { resolveFieldDefinition } from './life-log-fields';
import { storedFieldDefinition } from './life-logs.service';
import { resolveDefinition } from './life-metric-definition';
import { storedDefinition } from './life-metrics.service';
import {
  chooseLifeTemplateAreas,
  localizeLifeTemplates,
  type LifeTemplateArea,
  type LifeTemplateLanguage,
  type LocalizedLifeTemplateCatalog,
} from './life-template-catalog';
import { lockList, nextPosition } from './life-writes';

/** A metric to add to an area: from the catalogue, or named by the writer. */
interface MetricDraft {
  name: string;
  subArea: string | null;
  helpText: string | null;
  type: LifeTemplateArea['metrics'][number]['type'];
  frequency: LifeTemplateArea['metrics'][number]['frequency'];
  direction: LifeTemplateArea['metrics'][number]['direction'];
  minValue?: number | null;
  maxValue?: number | null;
  unit?: string | null;
  labels?: { value: number; label: string }[];
  /** A rating's shared scale, by name. */
  scale?: string | null;
  /** A formula's formula, with the metrics it reads by name in brackets. */
  formula?: string | null;
  /** A log metric's log, by the names of its area, the log and the field summed. */
  log?: LifeTemplateArea['metrics'][number]['log'];
  /** The days of the week its typical week plans it on (slice 12). */
  plannedDays?: number[];
}

/** A template's log metric, created once every chosen area has its logs, where its place in its area was kept. */
interface PendingLogMetric {
  areaId: number;
  subAreaId: number | null;
  position: number;
  draft: MetricDraft;
}

/** The writer's scale presets by name, and how presets are found or added for a template's ratings. */
interface ScalePresets {
  byName: Map<string, LifeScale>;
  count: number;
}

/**
 * Whether a metric `m` an undo would take back holds something since: a value, or a formula of the writer's reading it
 * that the undo does not take back too (`$1`, the metrics taken back).
 */
const HOLDS_OR_READ_SQL = `EXISTS (SELECT 1 FROM life_metric_values v WHERE v.metric_id = m.id)
  OR EXISTS (SELECT 1 FROM life_metric_inputs i WHERE i.input_metric_id = m.id AND NOT i.metric_id = ANY($1::int[]))`;

/** Whether a log `l` an undo would take back holds something since: an item, or a metric it feeds (any left is kept). */
const HOLDS_OR_FEEDS_SQL = `EXISTS (SELECT 1 FROM life_log_items i WHERE i.log_id = l.id)
  OR EXISTS (SELECT 1 FROM life_metrics m WHERE m.log_id = l.id)`;

/** Names are matched as the database's unique indexes compare them: ignoring case. */
const nameKey = (name: string) => name.toLowerCase();

const limitReached = (code: 'LIFE_AREA_LIMIT_REACHED' | 'LIFE_SUB_AREA_LIMIT_REACHED' | 'LIFE_METRIC_LIMIT_REACHED' | 'LIFE_LOG_LIMIT_REACHED', limit: number) =>
  apiError(BadRequestException, code, `The template would go past the limit (${limit})`);

/**
 * Setup templates (ADR 0029 › Templates): the catalogue of ready-made areas and metrics in the writer's language, and
 * applying a choice of them. Applying merges by name, inside one transaction: an area, sub-area or metric the writer
 * already has (whatever its case, archived ones included) is kept exactly as it is, only what is missing is created,
 * and the limits hold for the whole. A rating with a shared scale follows the writer's scale preset of that name and
 * range, added if they have none (while there is room under the limit; past it, the rating keeps the words as its own).
 * What was created can be taken back while it is still empty.
 */
@Injectable()
export class LifeTemplatesService {
  private readonly catalogs = new Map<LifeTemplateLanguage, LocalizedLifeTemplateCatalog>();

  constructor(
    @InjectRepository(LifeArea)
    private readonly areaRepository: Repository<LifeArea>,
  ) {}

  list(language: LifeTemplateLanguage = 'en'): LocalizedLifeTemplateCatalog {
    let catalog = this.catalogs.get(language);
    if (!catalog) {
      catalog = localizeLifeTemplates(language);
      this.catalogs.set(language, catalog);
    }
    return catalog;
  }

  /** The catalogue in `language`, its amounts in the writer's currency when they chose one. */
  async listFor(userId: number, language: LifeTemplateLanguage = 'en'): Promise<LocalizedLifeTemplateCatalog> {
    return inCurrency(this.list(language), language, await lifeCurrencyOf(this.areaRepository.manager.getRepository(Setting), userId));
  }

  async apply(userId: number, dto: ApplyLifeTemplateDto): Promise<LifeTemplateApplyResponseDto> {
    const chosen = chooseLifeTemplateAreas(await this.listFor(userId, dto.language), dto.areas);
    const added = new Map<string, NewLifeTemplateMetricDto[]>();
    for (const choice of dto.areas) added.set(choice.key, [...(added.get(choice.key) ?? []), ...(choice.newMetrics ?? [])]);
    return this.applyAreas(userId, chosen, added);
  }

  /**
   * Adds a ready-made log of the catalogue to one of the writer's areas (`404 LIFE_AREA_NOT_FOUND`), named and with its
   * fields in `language`; an unknown key is refused (`400 LIFE_TEMPLATE_UNKNOWN`). Merged by name as applying a template
   * is: a log of that name already in the area is kept as it is. What was created is taken back with `undo`.
   */
  async addReadyLog(userId: number, dto: AddLifeReadyLogDto): Promise<LifeTemplateApplyResponseDto> {
    const log = (await this.listFor(userId, dto.language)).readyLogs.find((each) => each.key === dto.key);
    if (!log) throw apiError(BadRequestException, 'LIFE_TEMPLATE_UNKNOWN', 'No ready-made log of this key');
    return this.areaRepository.manager.transaction(async (manager) => {
      const area = await manager.getRepository(LifeArea).findOne({ where: { id: dto.areaId, userId }, select: { id: true } });
      if (!area) throw apiError(NotFoundException, 'LIFE_AREA_NOT_FOUND');
      const result: LifeTemplateApplyResponseDto = { areaIds: [], subAreaIds: [], metricIds: [], scaleIds: [], logIds: [], keptAreas: 0, keptMetrics: 0, keptLogs: 0 };
      await addLogs(manager, area.id, [log], result);
      return result;
    });
  }

  /**
   * Applies areas in the catalogue's shape (a built-in template's, or a template file's), with the writer's own metrics
   * to add to some of them by area key, as one transaction.
   */
  applyAreas(userId: number, chosen: readonly LifeTemplateArea[], added: ReadonlyMap<string, NewLifeTemplateMetricDto[]> = new Map()): Promise<LifeTemplateApplyResponseDto> {
    return this.areaRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_areas', userId);
      const areas = manager.getRepository(LifeArea);
      const existing = new Map((await areas.find({ where: { userId }, select: { id: true, name: true } })).map((area) => [nameKey(area.name), area.id]));
      const missing = chosen.filter((area) => !existing.has(nameKey(area.name)));
      if (existing.size + missing.length > LIFE_AREA_LIMIT) throw limitReached('LIFE_AREA_LIMIT_REACHED', LIFE_AREA_LIMIT);

      const result: LifeTemplateApplyResponseDto = { areaIds: [], subAreaIds: [], metricIds: [], scaleIds: [], logIds: [], keptAreas: 0, keptMetrics: 0, keptLogs: 0 };
      await lockList(manager, 'life_scales', userId);
      const scales = await manager.getRepository(LifeScale).find({ where: { userId } });
      const presets: ScalePresets = { byName: new Map(scales.map((scale) => [nameKey(scale.name), scale])), count: scales.length };
      let position = await nextPosition(manager, 'life_areas', 'user_id', userId);
      const pendingLogMetrics: PendingLogMetric[] = [];
      for (const area of chosen) {
        let areaId = existing.get(nameKey(area.name));
        if (areaId === undefined) {
          const created = await areas.save(areas.create({
            // A template file may leave the icon, the colour or the description out
            userId, name: area.name, icon: area.icon || null, color: area.color || null, description: area.description || null, position: position++, archivedAt: null,
          }));
          areaId = created.id;
          result.areaIds.push(areaId);
        } else {
          result.keptAreas += 1;
        }
        const drafts: MetricDraft[] = [
          ...area.metrics.map((metric) => ({ ...metric, subArea: area.subAreas.find((subArea) => subArea.key === metric.subArea)?.name ?? null })),
          ...(added.get(area.key) ?? []).map((metric) => ({ ...metric, subArea: null, helpText: null, direction: 'higher' as const })),
        ];
        await this.fillArea(manager, { userId, areaId, presets, pendingLogMetrics, subAreaOrder: area.subAreas.map((subArea) => subArea.name) }, drafts, result);
        await addLogs(manager, areaId, area.logs, result);
      }
      for (const pending of pendingLogMetrics) result.metricIds.push((await addLogMetric(manager, userId, pending)).id);
      return result;
    });
  }

  /** Adds to one area the metrics it does not have yet by name, with the sub-areas they go in, in the area's order of them. */
  private async fillArea(
    manager: EntityManager,
    { userId, areaId, presets, pendingLogMetrics, subAreaOrder }: { userId: number; areaId: number; presets: ScalePresets; pendingLogMetrics: PendingLogMetric[]; subAreaOrder: readonly string[] },
    drafts: MetricDraft[],
    result: LifeTemplateApplyResponseDto,
  ): Promise<void> {
    await lockList(manager, 'life_sub_areas', areaId);
    await lockList(manager, 'life_metrics', areaId);
    const subAreas = manager.getRepository(LifeSubArea);
    const metrics = manager.getRepository(LifeMetric);
    const subAreaIds = new Map((await subAreas.find({ where: { areaId }, select: { id: true, name: true } })).map((subArea) => [nameKey(subArea.name), subArea.id]));
    const taken = new Set((await metrics.find({ where: { areaId }, select: { id: true, name: true } })).map((metric) => nameKey(metric.name)));
    const metricCount = taken.size;

    const toCreate = drafts.filter((draft) => {
      if (taken.has(nameKey(draft.name))) {
        result.keptMetrics += 1;
        return false;
      }
      taken.add(nameKey(draft.name));
      return true;
    });
    if (metricCount + toCreate.length > LIFE_METRIC_LIMIT) throw limitReached('LIFE_METRIC_LIMIT_REACHED', LIFE_METRIC_LIMIT);
    const newSubAreas = [...new Set(toCreate.flatMap((draft) => (draft.subArea ? [draft.subArea] : [])))].filter((name) => !subAreaIds.has(nameKey(name)));
    // As the template lists them, not as their first metrics come (a file lists the log-fed metrics last)
    const listed = (name: string) => {
      const at = subAreaOrder.findIndex((each) => nameKey(each) === nameKey(name));
      return at === -1 ? subAreaOrder.length : at;
    };
    newSubAreas.sort((left, right) => listed(left) - listed(right));
    if (subAreaIds.size + newSubAreas.length > LIFE_SUB_AREA_LIMIT) throw limitReached('LIFE_SUB_AREA_LIMIT_REACHED', LIFE_SUB_AREA_LIMIT);

    let subAreaPosition = await nextPosition(manager, 'life_sub_areas', 'area_id', areaId);
    for (const name of newSubAreas) {
      const created = await subAreas.save(subAreas.create({ areaId, name, position: subAreaPosition++ }));
      subAreaIds.set(nameKey(name), created.id);
      result.subAreaIds.push(created.id);
    }
    if (toCreate.length === 0) return;
    let position = await nextPosition(manager, 'life_metrics', 'area_id', areaId);
    const rows: Partial<LifeMetric>[] = [];
    const formulas = toCreate.filter((draft) => draft.type === 'formula');
    const subAreaOf = (draft: MetricDraft) => (draft.subArea ? (subAreaIds.get(nameKey(draft.subArea)) ?? null) : null);
    for (const draft of toCreate.filter((each) => each.type === 'log')) {
      pendingLogMetrics.push({ areaId, subAreaId: subAreaOf(draft), position: position++, draft });
    }
    for (const draft of toCreate.filter((each) => each.type !== 'formula' && each.type !== 'log')) {
      const definition = resolveDefinition(null, { ...draft, labels: draft.labels ?? [] });
      const preset = draft.scale ? await this.presetFor(manager, userId, presets, draft.scale, definition, result) : null;
      rows.push({
        areaId,
        subAreaId: draft.subArea ? (subAreaIds.get(nameKey(draft.subArea)) ?? null) : null,
        name: draft.name,
        helpText: draft.helpText,
        frequency: draft.frequency,
        direction: draft.direction,
        ...storedDefinition(preset ? resolveDefinition(definition, { labels: preset.labels }) : definition),
        scaleId: preset?.id ?? null,
        plannedDays: draft.plannedDays ?? [],
        position: position++,
        archivedAt: null,
      });
    }
    const created = await metrics.save(rows.map((row) => metrics.create(row)));
    result.metricIds.push(...created.map((metric) => metric.id));
    for (const draft of formulas) {
      const metric = await this.addFormula(manager, { userId, areaId }, draft, { subAreaId: subAreaOf(draft), position: position++ });
      result.metricIds.push(metric.id);
    }
  }

  /**
   * Adds a template's formula metric once the metrics it reads are in the area (ADR 0031): each name it reads is the
   * area's metric of that name, a tracked one first, checked as any formula is.
   */
  private async addFormula(
    manager: EntityManager,
    { userId, areaId }: { userId: number; areaId: number },
    draft: MetricDraft,
    place: { subAreaId: number | null; position: number },
  ): Promise<LifeMetric> {
    const metrics = manager.getRepository(LifeMetric);
    const named = await metrics.find({ where: { areaId }, select: { id: true, name: true, archivedAt: true }, order: { archivedAt: { direction: 'DESC', nulls: 'FIRST' } } });
    const stored = lifeFormulaFromNames(draft.formula ?? '', (name) => named.find((metric) => nameKey(metric.name) === nameKey(name))?.id);
    const formula = await resolveLifeFormula(manager, { userId, metricId: null, type: 'formula', frequency: draft.frequency }, stored, null);
    const metric = await metrics.save(metrics.create({
      areaId,
      subAreaId: place.subAreaId,
      name: draft.name,
      helpText: draft.helpText,
      frequency: draft.frequency,
      direction: draft.direction,
      ...storedDefinition(resolveDefinition(null, { type: 'formula', unit: draft.unit ?? null })),
      formula: formula.formula,
      checkIn: false,
      position: place.position,
      archivedAt: null,
    }));
    await saveLifeFormulaInputs(manager, metric.id, formula.inputIds);
    return metric;
  }

  /**
   * The writer's scale preset a template's rating follows: theirs of the same name when its range is the rating's (its
   * words then win), else a new one with the template's words, while there is room under the limit; none otherwise.
   */
  private async presetFor(
    manager: EntityManager,
    userId: number,
    presets: ScalePresets,
    name: string,
    definition: { minValue: number | null; maxValue: number | null; labels: { value: number; label: string }[] },
    result: LifeTemplateApplyResponseDto,
  ): Promise<LifeScale | null> {
    const existing = presets.byName.get(nameKey(name));
    if (existing) return existing.minValue === definition.minValue && existing.maxValue === definition.maxValue ? existing : null;
    if (presets.count >= LIFE_SCALE_LIMIT || definition.minValue === null || definition.maxValue === null) return null;
    const repository = manager.getRepository(LifeScale);
    const created = await repository.save(repository.create({ userId, name, minValue: definition.minValue, maxValue: definition.maxValue, labels: definition.labels }));
    presets.byName.set(nameKey(name), created);
    presets.count += 1;
    result.scaleIds.push(created.id);
    return created;
  }

  /**
   * Takes back what applying a template created, among the writer's own: its metrics still without values and its logs
   * still without items, then its sub-areas and areas left with no metric or log, and its scale presets no metric uses.
   * Anything that holds something recorded or added since stays.
   */
  async undo(userId: number, dto: LifeTemplateAddedDto): Promise<LifeTemplateUndoResponseDto> {
    return this.areaRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_areas', userId);
      const [{ kept }] = (await manager.query(
        `SELECT COUNT(*)::int AS kept FROM life_metrics m JOIN life_areas a ON a.id = m.area_id
          WHERE m.id = ANY($1::int[]) AND a.user_id = $2 AND (${HOLDS_OR_READ_SQL})`,
        [dto.metricIds, userId],
      )) as { kept: number }[];
      const [, removedMetrics] = (await manager.query(
        `DELETE FROM life_metrics m USING life_areas a
          WHERE m.id = ANY($1::int[]) AND a.id = m.area_id AND a.user_id = $2 AND NOT (${HOLDS_OR_READ_SQL})`,
        [dto.metricIds, userId],
      )) as [unknown[], number];
      const [{ keptLogs }] = (await manager.query(
        `SELECT COUNT(*)::int AS "keptLogs" FROM life_logs l JOIN life_areas a ON a.id = l.area_id
          WHERE l.id = ANY($1::int[]) AND a.user_id = $2 AND (${HOLDS_OR_FEEDS_SQL})`,
        [dto.logIds, userId],
      )) as { keptLogs: number }[];
      const [, removedLogs] = (await manager.query(
        `DELETE FROM life_logs l USING life_areas a
          WHERE l.id = ANY($1::int[]) AND a.id = l.area_id AND a.user_id = $2 AND NOT (${HOLDS_OR_FEEDS_SQL})`,
        [dto.logIds, userId],
      )) as [unknown[], number];
      const [, removedSubAreas] = (await manager.query(
        `DELETE FROM life_sub_areas s USING life_areas a
          WHERE s.id = ANY($1::int[]) AND a.id = s.area_id AND a.user_id = $2
            AND NOT EXISTS (SELECT 1 FROM life_metrics m WHERE m.sub_area_id = s.id)`,
        [dto.subAreaIds, userId],
      )) as [unknown[], number];
      const [, removedAreas] = (await manager.query(
        `DELETE FROM life_areas a
          WHERE a.id = ANY($1::int[]) AND a.user_id = $2
            AND NOT EXISTS (SELECT 1 FROM life_metrics m WHERE m.area_id = a.id)
            AND NOT EXISTS (SELECT 1 FROM life_sub_areas s WHERE s.area_id = a.id)
            AND NOT EXISTS (SELECT 1 FROM life_logs l WHERE l.area_id = a.id)`,
        [dto.areaIds, userId],
      )) as [unknown[], number];
      const [, removedScales] = (await manager.query(
        `DELETE FROM life_scales s
          WHERE s.id = ANY($1::int[]) AND s.user_id = $2
            AND NOT EXISTS (SELECT 1 FROM life_metrics m WHERE m.scale_id = s.id)`,
        [dto.scaleIds, userId],
      )) as [unknown[], number];
      return { removedAreas, removedSubAreas, removedMetrics, removedScales, removedLogs, keptMetrics: kept, keptLogs };
    });
  }
}

/**
 * Adds to one area the template's logs it does not have yet by name, each with its fields; a log the writer has is kept
 * as it is. The area's log limit holds for the whole (`400 LIFE_LOG_LIMIT_REACHED`).
 */
async function addLogs(manager: EntityManager, areaId: number, logs: LifeTemplateArea['logs'], result: LifeTemplateApplyResponseDto): Promise<void> {
  if (logs.length === 0) return;
  await lockList(manager, 'life_logs', areaId);
  const repository = manager.getRepository(LifeLog);
  const existing = await repository.find({ where: { areaId }, select: { id: true, name: true } });
  const taken = new Set(existing.map((log) => nameKey(log.name)));
  const missing = logs.filter((log) => !taken.has(nameKey(log.name)));
  result.keptLogs += logs.length - missing.length;
  if (existing.length + missing.length > LIFE_LOG_LIMIT) throw limitReached('LIFE_LOG_LIMIT_REACHED', LIFE_LOG_LIMIT);
  let position = await nextPosition(manager, 'life_logs', 'area_id', areaId);
  const fields = manager.getRepository(LifeLogField);
  // Saved together, in order: each log, then every field of them
  const created = await repository.save(missing.map((log) => repository.create({ areaId, name: log.name, icon: log.icon || null, position: position++, archivedAt: null })));
  await fields.save(missing.flatMap((log, at) => log.fields.map((field, index) => fields.create({
    logId: created[at]!.id, name: field.name, position: index, ...storedFieldDefinition(resolveFieldDefinition(null, field)),
  }))));
  result.logIds.push(...created.map((log) => log.id));
}

/**
 * Adds a template's log metric once every chosen area has its logs: it reads the writer's log of the template's names
 * (its area's, the log's and the field's, ignoring case), wherever it came from. Without that log (its area was not
 * chosen, or the writer renamed it) it is a number of the same unit, typed in, which the writer can feed from a log later.
 */
async function addLogMetric(manager: EntityManager, userId: number, { areaId, subAreaId, position, draft }: PendingLogMetric): Promise<LifeMetric> {
  const source = draft.log;
  const [found] = source
    ? (await manager.query(
      `SELECT l.id AS "logId", f.id AS "fieldId", f.type AS "fieldType"
         FROM life_logs l JOIN life_areas a ON a.id = l.area_id
         LEFT JOIN life_log_fields f ON f.log_id = l.id AND lower(f.name) = lower($4)
        WHERE a.user_id = $1 AND lower(a.name) = lower($2) AND lower(l.name) = lower($3)
        ORDER BY l.archived_at NULLS FIRST, l.id LIMIT 1`,
      [userId, source.area, source.log, source.field ?? ''],
    )) as { logId: number; fieldId: number | null; fieldType: string | null }[]
    : [];
  const summed = found && (source?.field === null || (found.fieldId !== null && SUMMED_FIELD_TYPES.includes(found.fieldType ?? '')));
  const metrics = manager.getRepository(LifeMetric);
  return metrics.save(metrics.create({
    areaId,
    subAreaId,
    name: draft.name,
    helpText: summed ? draft.helpText : null,
    frequency: draft.frequency,
    direction: draft.direction,
    ...storedDefinition(resolveDefinition(null, { type: summed ? 'log' : 'number', unit: draft.unit ?? null })),
    logId: summed ? found.logId : null,
    logFieldId: summed && source?.field !== null ? found.fieldId : null,
    checkIn: !summed,
    position,
    archivedAt: null,
  }));
}
