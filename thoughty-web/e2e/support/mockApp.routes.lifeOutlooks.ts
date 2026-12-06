import type { components } from '../../src/generated/openapi';
import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';

type Schemas = components['schemas'];
export type MockLifeOutlook = Schemas['LifeOutlookResponseDto'];

const LIFE_OUTLOOK_LIMIT = 2000;
const HOPE_MAX = 10;
const INTENTION_MAX_LENGTH = 2000;

/**
 * `/api/life/outlooks` as the API answers it (ADR 0029 › The year's outlook and intentions): each year's hope and
 * intentions, per area and for the life as a whole, by year and the life as a whole first; a PUT writes one, or takes
 * it away when it holds neither.
 */
export async function handleLifeOutlookRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  const life = state.life;
  if (pathname === '/api/life/outlooks' && request.method() === 'GET') {
    const outlooks = [...life.outlooks].sort((left, right) => left.year - right.year || (left.areaId ?? 0) - (right.areaId ?? 0));
    await fulfillJson(route, { outlooks, limit: LIFE_OUTLOOK_LIMIT });
    return true;
  }
  const match = /^\/api\/life\/outlooks\/(\d+)$/.exec(pathname);
  if (!match || request.method() !== 'PUT') return false;
  const year = Number(match[1]);
  if (year < 1900 || year > 2100) {
    await fulfillApiError(route, 400, 'LIFE_PERIOD_INVALID', 'Invalid period');
    return true;
  }
  const body = request.postDataJSON() as { areaId?: number | null; hope?: number | null; intention?: string | null };
  const areaId = body.areaId ?? null;
  const hope = body.hope ?? null;
  const intention = body.intention?.trim() ? body.intention.trim() : null;
  if ((hope !== null && (!Number.isInteger(hope) || hope < 0 || hope > HOPE_MAX)) || (intention?.length ?? 0) > INTENTION_MAX_LENGTH) {
    await fulfillApiError(route, 400, 'VALIDATION_FAILED', ['hope must not be greater than 10']);
    return true;
  }
  if (areaId !== null && !life.areas.some((area) => area.id === areaId)) {
    await fulfillApiError(route, 404, 'LIFE_AREA_NOT_FOUND', 'Life area not found');
    return true;
  }
  const kept = life.outlooks.find((outlook) => outlook.year === year && outlook.areaId === areaId);
  if (hope === null && intention === null) {
    life.outlooks = life.outlooks.filter((outlook) => outlook !== kept);
    await fulfillJson(route, { outlook: null });
    return true;
  }
  if (!kept && life.outlooks.length >= LIFE_OUTLOOK_LIMIT) {
    await fulfillApiError(route, 400, 'LIFE_OUTLOOK_LIMIT_REACHED', `Year outlook limit reached (${LIFE_OUTLOOK_LIMIT})`);
    return true;
  }
  const outlook: MockLifeOutlook = {
    id: kept?.id ?? Math.max(0, ...life.outlooks.map((each) => each.id)) + 1, year, areaId, hope, intention, updatedAt: new Date().toISOString(),
  };
  life.outlooks = [...life.outlooks.filter((each) => each !== kept), outlook];
  await fulfillJson(route, { outlook });
  return true;
}
