import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeArea, LifeMetric, LifeSubArea } from '@/database/entities';
import {
  ApplyLifeTemplateDto,
  LIFE_AREA_LIMIT,
  LIFE_METRIC_LIMIT,
  LIFE_SUB_AREA_LIMIT,
  LifeTemplateAddedDto,
  LifeTemplateApplyResponseDto,
  LifeTemplateUndoResponseDto,
  NewLifeTemplateMetricDto,
} from './dto';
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
}

/** Names are matched as the database's unique indexes compare them: ignoring case. */
const nameKey = (name: string) => name.toLowerCase();

const limitReached = (code: 'LIFE_AREA_LIMIT_REACHED' | 'LIFE_SUB_AREA_LIMIT_REACHED' | 'LIFE_METRIC_LIMIT_REACHED', limit: number) =>
  apiError(BadRequestException, code, `The template would go past the limit (${limit})`);

/**
 * Setup templates (ADR 0029 › Templates): the catalogue of ready-made areas and metrics in the writer's language, and
 * applying a choice of them. Applying merges by name, inside one transaction: an area, sub-area or metric the writer
 * already has (whatever its case, archived ones included) is kept exactly as it is, only what is missing is created,
 * and the limits hold for the whole. What was created can be taken back while it is still empty.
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

  async apply(userId: number, dto: ApplyLifeTemplateDto): Promise<LifeTemplateApplyResponseDto> {
    const chosen = chooseLifeTemplateAreas(this.list(dto.language), dto.areas);
    const added = new Map<string, NewLifeTemplateMetricDto[]>();
    for (const choice of dto.areas) added.set(choice.key, [...(added.get(choice.key) ?? []), ...(choice.newMetrics ?? [])]);

    return this.areaRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_areas', userId);
      const areas = manager.getRepository(LifeArea);
      const existing = new Map((await areas.find({ where: { userId }, select: { id: true, name: true } })).map((area) => [nameKey(area.name), area.id]));
      const missing = chosen.filter((area) => !existing.has(nameKey(area.name)));
      if (existing.size + missing.length > LIFE_AREA_LIMIT) throw limitReached('LIFE_AREA_LIMIT_REACHED', LIFE_AREA_LIMIT);

      const result: LifeTemplateApplyResponseDto = { areaIds: [], subAreaIds: [], metricIds: [], keptAreas: 0, keptMetrics: 0 };
      let position = await nextPosition(manager, 'life_areas', 'user_id', userId);
      for (const area of chosen) {
        let areaId = existing.get(nameKey(area.name));
        if (areaId === undefined) {
          const created = await areas.save(areas.create({
            userId, name: area.name, icon: area.icon, color: area.color, description: area.description, position: position++, archivedAt: null,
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
        await this.fillArea(manager, areaId, drafts, result);
      }
      return result;
    });
  }

  /** Adds to one area the metrics it does not have yet by name, with the sub-areas they go in. */
  private async fillArea(manager: EntityManager, areaId: number, drafts: MetricDraft[], result: LifeTemplateApplyResponseDto): Promise<void> {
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
    if (subAreaIds.size + newSubAreas.length > LIFE_SUB_AREA_LIMIT) throw limitReached('LIFE_SUB_AREA_LIMIT_REACHED', LIFE_SUB_AREA_LIMIT);

    let subAreaPosition = await nextPosition(manager, 'life_sub_areas', 'area_id', areaId);
    for (const name of newSubAreas) {
      const created = await subAreas.save(subAreas.create({ areaId, name, position: subAreaPosition++ }));
      subAreaIds.set(nameKey(name), created.id);
      result.subAreaIds.push(created.id);
    }
    if (toCreate.length === 0) return;
    let position = await nextPosition(manager, 'life_metrics', 'area_id', areaId);
    const created = await metrics.save(toCreate.map((draft) => metrics.create({
      areaId,
      subAreaId: draft.subArea ? (subAreaIds.get(nameKey(draft.subArea)) ?? null) : null,
      name: draft.name,
      helpText: draft.helpText,
      frequency: draft.frequency,
      direction: draft.direction,
      ...storedDefinition(resolveDefinition(null, { ...draft, labels: draft.labels ?? [] })),
      position: position++,
      archivedAt: null,
    })));
    result.metricIds.push(...created.map((metric) => metric.id));
  }

  /**
   * Takes back what applying a template created, among the writer's own: its metrics still without values, then its
   * sub-areas and areas left with no metric. Anything that holds something recorded or added since stays.
   */
  async undo(userId: number, dto: LifeTemplateAddedDto): Promise<LifeTemplateUndoResponseDto> {
    return this.areaRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_areas', userId);
      const [{ kept }] = (await manager.query(
        `SELECT COUNT(*)::int AS kept FROM life_metrics m JOIN life_areas a ON a.id = m.area_id
          WHERE m.id = ANY($1::int[]) AND a.user_id = $2 AND EXISTS (SELECT 1 FROM life_metric_values v WHERE v.metric_id = m.id)`,
        [dto.metricIds, userId],
      )) as { kept: number }[];
      const [, removedMetrics] = (await manager.query(
        `DELETE FROM life_metrics m USING life_areas a
          WHERE m.id = ANY($1::int[]) AND a.id = m.area_id AND a.user_id = $2
            AND NOT EXISTS (SELECT 1 FROM life_metric_values v WHERE v.metric_id = m.id)`,
        [dto.metricIds, userId],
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
            AND NOT EXISTS (SELECT 1 FROM life_sub_areas s WHERE s.area_id = a.id)`,
        [dto.areaIds, userId],
      )) as [unknown[], number];
      return { removedAreas, removedSubAreas, removedMetrics, keptMetrics: kept };
    });
  }
}
