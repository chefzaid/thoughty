import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

type Schemas = components['schemas'];
export type LifeArea = Schemas['LifeAreaResponseDto'];
export type LifeAreaList = Schemas['LifeAreaListResponseDto'];
export type LifeAreaDraft = Schemas['CreateLifeAreaDto'];
export type LifeAreaChanges = Schemas['UpdateLifeAreaDto'];
export type LifeSubArea = Schemas['LifeSubAreaResponseDto'];
/**
 * A metric; a month's or a year's roll-up of a daily or weekly one is shown as one in the grids and scores
 * (`rollupOf`, worked out in the browser, never sent by the API).
 */
export type LifeMetric = Schemas['LifeMetricResponseDto'] & { readonly rollupOf?: { readonly metricId: number; readonly rollup: NonNullable<Schemas['LifeMetricResponseDto']['rollup']> } };
/** Every metric and log of the writer's, which formulas and log metrics read across areas. */
export type LifeInputs = Schemas['LifeInputsResponseDto'];
export type LifeMetricDraft = Schemas['CreateLifeMetricDto'];
export type LifeMetricChanges = Schemas['UpdateLifeMetricDto'];
export type LifeMetricLabel = Schemas['LifeMetricLabelDto'];
export type LifeAreaDetail = Schemas['LifeAreaDetailResponseDto'];
/** A period's value; a formula's are worked out in the browser (`calculated`, ADR 0031), never sent by the API. */
export type LifeValue = Schemas['LifeValueResponseDto'] & { readonly calculated?: boolean };
export type LifeValueList = Schemas['LifeValueListResponseDto'];
/** A period's value as sent: a number (a choice's option key), a text metric's words, or not applicable. No data is `clearValue`. */
export type LifeValueInput = Schemas['SetLifeValueDto'];
/** A period of a metric sent with others: a value, a text, not applicable, or none of them for no data. */
export type LifeValueCellInput = Schemas['LifeValueCellDto'];
/** What a batch recorded (each period with what it held before and holds now) and refused (with the API's code). */
export type LifeValuesBatch = Schemas['LifeValuesResponseDto'];
export type LifeValueChange = Schemas['LifeValueChangeDto'];
export type LifeValueRefusal = Schemas['LifeValueRefusalDto'];
export type LifeTemplateCatalog = Schemas['LifeTemplateListResponseDto'];
export type LifeTemplate = Schemas['LifeTemplateDto'];
export type LifeTemplateArea = Schemas['LifeTemplateAreaDto'];
export type LifeTemplateMetric = Schemas['LifeTemplateMetricDto'];
/** The areas and metrics of the catalogue to add, with the writer's own metrics, in the language they are written in. */
export type LifeTemplateApplication = Schemas['ApplyLifeTemplateDto'];
export type LifeTemplateNewMetric = Schemas['NewLifeTemplateMetricDto'];
export type LifeTemplateApplied = Schemas['LifeTemplateApplyResponseDto'];
export type LifeTemplateAdded = Schemas['LifeTemplateAddedDto'];
export type LifeTemplateUndone = Schemas['LifeTemplateUndoResponseDto'];
export type LifeTemplateFile = Schemas['LifeTemplateFileDto'];
export type LifeScale = Schemas['LifeScaleResponseDto'];
export type LifeScaleList = Schemas['LifeScaleListResponseDto'];
export type LifeScaleDraft = Schemas['CreateLifeScaleDto'];
/** A metric redefined as a new one: the new definition and the day it starts. */
export type LifeMetricSuccessorDraft = Schemas['SucceedLifeMetricDto'];
export type LifeMetricSuccession = Schemas['LifeMetricSuccessionResponseDto'];
type Success = Schemas['SuccessResponseDto'];

/** A request's JSON body, with its header. */
const json = (body: unknown) => ({ headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/**
 * Life tracking (`/api/life`, ADR 0029): the writer's areas, their sub-areas and metrics, and the values recorded for
 * each period (`YYYY-MM-DD` for a day or a week's Monday, `YYYY-MM` for a month, `YYYY-Qn` for a quarter, `YYYY` for a
 * year). Errors are translation keys, or the API's coded reason.
 */
export const createLifeService = (authFetch: AuthFetchFunction) => {
  return {
    areas(): Promise<ServiceResult<LifeAreaList>> {
      return requestJson(authFetch('/api/life/areas'), 'lifeLoadFailed');
    },
    createArea(draft: LifeAreaDraft): Promise<ServiceResult<LifeArea>> {
      return requestJson(authFetch('/api/life/areas', { method: 'POST', ...json(draft) }), 'lifeSaveFailed');
    },
    /** Every area's id, archived ones included, in their new order. */
    reorderAreas(ids: number[]): Promise<ServiceResult<LifeAreaList>> {
      return requestJson(authFetch('/api/life/areas/order', { method: 'PUT', ...json({ ids }) }), 'lifeReorderFailed');
    },
    area(id: number): Promise<ServiceResult<LifeAreaDetail>> {
      return requestJson(authFetch(`/api/life/areas/${id}`), 'lifeLoadFailed');
    },
    updateArea(id: number, changes: LifeAreaChanges): Promise<ServiceResult<LifeArea>> {
      return requestJson(authFetch(`/api/life/areas/${id}`, { method: 'PATCH', ...json(changes) }), 'lifeSaveFailed');
    },
    deleteArea(id: number): Promise<ServiceResult<Success>> {
      return requestJson(authFetch(`/api/life/areas/${id}`, { method: 'DELETE' }), 'lifeDeleteFailed');
    },
    createSubArea(areaId: number, name: string): Promise<ServiceResult<LifeSubArea>> {
      return requestJson(authFetch(`/api/life/areas/${areaId}/sub-areas`, { method: 'POST', ...json({ name }) }), 'lifeSaveFailed');
    },
    updateSubArea(id: number, name: string): Promise<ServiceResult<LifeSubArea>> {
      return requestJson(authFetch(`/api/life/sub-areas/${id}`, { method: 'PATCH', ...json({ name }) }), 'lifeSaveFailed');
    },
    deleteSubArea(id: number): Promise<ServiceResult<Success>> {
      return requestJson(authFetch(`/api/life/sub-areas/${id}`, { method: 'DELETE' }), 'lifeDeleteFailed');
    },
    createMetric(areaId: number, draft: LifeMetricDraft): Promise<ServiceResult<LifeMetric>> {
      return requestJson(authFetch(`/api/life/areas/${areaId}/metrics`, { method: 'POST', ...json(draft) }), 'lifeSaveFailed');
    },
    /** Every metric's id of the area, archived ones included, in their new order. */
    reorderMetrics(areaId: number, ids: number[]): Promise<ServiceResult<LifeAreaDetail>> {
      return requestJson(authFetch(`/api/life/areas/${areaId}/metrics/order`, { method: 'PUT', ...json({ ids }) }), 'lifeReorderFailed');
    },
    updateMetric(id: number, changes: LifeMetricChanges): Promise<ServiceResult<LifeMetric>> {
      return requestJson(authFetch(`/api/life/metrics/${id}`, { method: 'PATCH', ...json(changes) }), 'lifeSaveFailed');
    },
    /** Redefines a metric as a new one that succeeds it; the old one is archived with its values. */
    succeedMetric(id: number, draft: LifeMetricSuccessorDraft): Promise<ServiceResult<LifeMetricSuccession>> {
      return requestJson(authFetch(`/api/life/metrics/${id}/successor`, { method: 'POST', ...json(draft) }), 'lifeSaveFailed');
    },
    /** The writer's scale presets, by name. */
    scales(): Promise<ServiceResult<LifeScaleList>> {
      return requestJson(authFetch('/api/life/scales'), 'lifeLoadFailed');
    },
    createScale(draft: LifeScaleDraft): Promise<ServiceResult<LifeScale>> {
      return requestJson(authFetch('/api/life/scales', { method: 'POST', ...json(draft) }), 'lifeSaveFailed');
    },
    /** Changes a preset, and the ratings that follow it with it. */
    updateScale(id: number, changes: Partial<LifeScaleDraft>): Promise<ServiceResult<LifeScale>> {
      return requestJson(authFetch(`/api/life/scales/${id}`, { method: 'PATCH', ...json(changes) }), 'lifeSaveFailed');
    },
    deleteScale(id: number): Promise<ServiceResult<Success>> {
      return requestJson(authFetch(`/api/life/scales/${id}`, { method: 'DELETE' }), 'lifeDeleteFailed');
    },
    deleteMetric(id: number): Promise<ServiceResult<Success>> {
      return requestJson(authFetch(`/api/life/metrics/${id}`, { method: 'DELETE' }), 'lifeDeleteFailed');
    },
    /** Every metric and log of every area, which a formula or a log metric can read. */
    inputs(): Promise<ServiceResult<LifeInputs>> {
      return requestJson(authFetch('/api/life/inputs'), 'lifeLoadFailed');
    },
    /** The area's values, with those of other areas' metrics its formulas read. */
    values(areaId: number): Promise<ServiceResult<LifeValueList>> {
      return requestJson(authFetch(`/api/life/areas/${areaId}/values`), 'lifeLoadFailed');
    },
    setValue(metricId: number, period: string, value: LifeValueInput): Promise<ServiceResult<LifeValue>> {
      return requestJson(authFetch(`/api/life/metrics/${metricId}/values/${encodeURIComponent(period)}`, { method: 'PUT', ...json(value) }), 'lifeValueSaveFailed');
    },
    /** Records up to 200 periods of the writer's metrics at once; each refused one is listed, the others recorded. */
    setValues(cells: LifeValueCellInput[]): Promise<ServiceResult<LifeValuesBatch>> {
      return requestJson(authFetch('/api/life/values', { method: 'PUT', ...json({ cells }) }), 'lifeValueSaveFailed');
    },
    /** The setup templates, written in `language`. */
    templates(language: string): Promise<ServiceResult<LifeTemplateCatalog>> {
      return requestJson(authFetch(`/api/life/templates?${new URLSearchParams({ language })}`), 'lifeLoadFailed');
    },
    /** Adds a ready-made log of the catalogue to an area, named and with its fields in `language`; one of that name is kept. */
    addReadyLog(areaId: number, key: string, language: string): Promise<ServiceResult<LifeTemplateApplied>> {
      return requestJson(authFetch('/api/life/templates/ready-log', { method: 'POST', ...json({ areaId, key, language }) }), 'lifeSaveFailed');
    },
    /** One area's setup, or every tracked one's, as a template file: by name, without values or items. */
    templateFile(areaId: number | null): Promise<ServiceResult<LifeTemplateFile>> {
      const query: Record<string, string> = areaId === null ? {} : { areaId: String(areaId) };
      return requestJson(authFetch(`/api/life/templates/file?${new URLSearchParams(query)}`), 'lifeTemplateFileFailed');
    },
    /** Adds a template file's areas, metrics and logs, merged by name, as applying a template does. */
    importTemplateFile(file: LifeTemplateFile): Promise<ServiceResult<LifeTemplateApplied>> {
      return requestJson(authFetch('/api/life/templates/file', { method: 'POST', ...json(file) }), 'lifeTemplateFileImportFailed');
    },
    /** Adds the chosen areas and metrics, merging by name with what the writer has. */
    applyTemplate(application: LifeTemplateApplication): Promise<ServiceResult<LifeTemplateApplied>> {
      return requestJson(authFetch('/api/life/templates/apply', { method: 'POST', ...json(application) }), 'lifeSetupFailed');
    },
    /** Takes back what applying created, keeping anything that holds values or metrics since. */
    undoTemplate(added: LifeTemplateAdded): Promise<ServiceResult<LifeTemplateUndone>> {
      const { areaIds, subAreaIds, metricIds, scaleIds, logIds } = added;
      return requestJson(authFetch('/api/life/templates/undo', { method: 'POST', ...json({ areaIds, subAreaIds, metricIds, scaleIds, logIds }) }), 'lifeSetupUndoFailed');
    },
    /** Leaves the period without data. */
    clearValue(metricId: number, period: string): Promise<ServiceResult<Success>> {
      return requestJson(authFetch(`/api/life/metrics/${metricId}/values/${encodeURIComponent(period)}`, { method: 'DELETE' }), 'lifeValueSaveFailed');
    },
  };
};

export type LifeService = ReturnType<typeof createLifeService>;
