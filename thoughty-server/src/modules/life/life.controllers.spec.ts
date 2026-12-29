import { LifeAreasController } from './life-areas.controller';
import { LifeDashboardsController } from './life-dashboards.controller';
import { LifeEventsController } from './life-events.controller';
import { LifeGoalsController } from './life-goals.controller';
import { LifeLinksController } from './life-links.controller';
import { LifeLogsController } from './life-logs.controller';
import { LifeMetricsController } from './life-metrics.controller';
import { LifeScalesController } from './life-scales.controller';
import { LifeTemplatesController } from './life-templates.controller';

const user = { userId: 7 } as never;

describe('Life ERP controllers', () => {
  it('passes the writer and the request to the areas and sub-areas', async () => {
    const areas = {
      list: jest.fn().mockResolvedValue('list'),
      create: jest.fn().mockResolvedValue('created'),
      reorder: jest.fn().mockResolvedValue('ordered'),
      update: jest.fn().mockResolvedValue('updated'),
      delete: jest.fn().mockResolvedValue('deleted'),
      createSubArea: jest.fn().mockResolvedValue('sub-created'),
      updateSubArea: jest.fn().mockResolvedValue('sub-updated'),
      deleteSubArea: jest.fn().mockResolvedValue('sub-deleted'),
    };
    const metrics = { describeArea: jest.fn().mockResolvedValue('detail') };
    const controller = new LifeAreasController(areas as never, metrics as never);

    await expect(controller.list(user)).resolves.toBe('list');
    await expect(controller.create(user, { name: 'Health' })).resolves.toBe('created');
    await expect(controller.reorder(user, { ids: [2, 1] })).resolves.toBe('ordered');
    await expect(controller.describe(user, 3)).resolves.toBe('detail');
    await expect(controller.update(user, 3, { archived: true })).resolves.toBe('updated');
    await expect(controller.delete(user, 3)).resolves.toBe('deleted');
    await expect(controller.createSubArea(user, 3, { name: 'Sleep' })).resolves.toBe('sub-created');
    await expect(controller.updateSubArea(user, 1, { name: 'Rest' })).resolves.toBe('sub-updated');
    await expect(controller.deleteSubArea(user, 1)).resolves.toBe('sub-deleted');
    expect(areas.reorder).toHaveBeenCalledWith(7, [2, 1]);
    expect(metrics.describeArea).toHaveBeenCalledWith(7, 3);
    expect(areas.updateSubArea).toHaveBeenCalledWith(7, 1, { name: 'Rest' });
  });

  it('passes the writer and the request to the metrics and values', async () => {
    const metrics = {
      create: jest.fn().mockResolvedValue('created'),
      reorder: jest.fn().mockResolvedValue('ordered'),
      update: jest.fn().mockResolvedValue('updated'),
      delete: jest.fn().mockResolvedValue('deleted'),
      succeed: jest.fn().mockResolvedValue('succeeded'),
      listAll: jest.fn().mockResolvedValue(['metric']),
    };
    const logs = { listAll: jest.fn().mockResolvedValue(['log']) };
    const values = {
      list: jest.fn().mockResolvedValue('values'),
      set: jest.fn().mockResolvedValue('set'),
      clear: jest.fn().mockResolvedValue('cleared'),
    };
    const batch = { setMany: jest.fn().mockResolvedValue('batch') };
    const controller = new LifeMetricsController(metrics as never, values as never, logs as never, batch as never);

    await expect(controller.inputs(user)).resolves.toEqual({ metrics: ['metric'], logs: ['log'] });
    expect(metrics.listAll).toHaveBeenCalledWith(7);
    expect(logs.listAll).toHaveBeenCalledWith(7);

    await expect(controller.create(user, 3, { name: 'Mood', type: 'rating', frequency: 'month' })).resolves.toBe('created');
    await expect(controller.reorder(user, 3, { ids: [12] })).resolves.toBe('ordered');
    await expect(controller.listValues(user, 3)).resolves.toBe('values');
    await expect(controller.update(user, 12, { name: 'Joy' })).resolves.toBe('updated');
    await expect(controller.delete(user, 12)).resolves.toBe('deleted');
    await expect(controller.succeed(user, 12, { name: 'Joy', type: 'rating', frequency: 'week', startsOn: '2026-03-02' })).resolves.toBe('succeeded');
    expect(metrics.succeed).toHaveBeenCalledWith(7, 12, { name: 'Joy', type: 'rating', frequency: 'week', startsOn: '2026-03-02' });
    await expect(controller.setValue(user, 12, '2026-03', { value: 4 })).resolves.toBe('set');
    await expect(controller.clearValue(user, 12, '2026-03')).resolves.toBe('cleared');
    expect(metrics.reorder).toHaveBeenCalledWith(7, 3, [12]);
    expect(values.set).toHaveBeenCalledWith(7, 12, '2026-03', { value: 4 });
    expect(values.clear).toHaveBeenCalledWith(7, 12, '2026-03');
    await expect(controller.setValues(user, { cells: [{ metricId: 12, period: '2026-03', value: 4 }] })).resolves.toBe('batch');
    expect(batch.setMany).toHaveBeenCalledWith(7, { cells: [{ metricId: 12, period: '2026-03', value: 4 }] });
  });

  it('passes the writer and the request to the templates', async () => {
    const templates = { listFor: jest.fn().mockResolvedValue('catalogue'), apply: jest.fn().mockResolvedValue('applied'), undo: jest.fn().mockResolvedValue('undone'), addReadyLog: jest.fn().mockResolvedValue('added') };
    const files = { exportFile: jest.fn().mockResolvedValue('file'), importFile: jest.fn().mockResolvedValue('imported') };
    const controller = new LifeTemplatesController(templates as never, files as never);
    const added = { areaIds: [3], subAreaIds: [], metricIds: [12], scaleIds: [], logIds: [] };
    const file = { format: 'thoughty-life-template' as const, version: 1 as const, areas: [] };

    await expect(controller.list(user, { language: 'fr' })).resolves.toBe('catalogue');
    await expect(controller.apply(user, { language: 'en', areas: [{ key: 'life', metrics: ['happiness'] }] })).resolves.toBe('applied');
    await expect(controller.undo(user, added)).resolves.toBe('undone');
    expect(templates.listFor).toHaveBeenCalledWith(7, 'fr');
    expect(templates.apply).toHaveBeenCalledWith(7, { language: 'en', areas: [{ key: 'life', metrics: ['happiness'] }] });
    expect(templates.undo).toHaveBeenCalledWith(7, added);
    await expect(controller.exportFile(user, { areaId: 3 })).resolves.toBe('file');
    await expect(controller.exportFile(user, { logId: 9 })).resolves.toBe('file');
    await expect(controller.importFile(user, file)).resolves.toBe('imported');
    expect(files.exportFile).toHaveBeenNthCalledWith(1, 7, 3, undefined);
    expect(files.exportFile).toHaveBeenNthCalledWith(2, 7, undefined, 9);
    expect(files.importFile).toHaveBeenCalledWith(7, file);
    await expect(controller.addReadyLog(user, { areaId: 3, key: 'films', language: 'fr' })).resolves.toBe('added');
    expect(templates.addReadyLog).toHaveBeenCalledWith(7, { areaId: 3, key: 'films', language: 'fr' });
  });

  it('passes the writer and the request to the scale presets', async () => {
    const scales = {
      list: jest.fn().mockResolvedValue('list'),
      create: jest.fn().mockResolvedValue('created'),
      update: jest.fn().mockResolvedValue('updated'),
      delete: jest.fn().mockResolvedValue('deleted'),
    };
    const controller = new LifeScalesController(scales as never);
    const scale = { name: 'Quality', minValue: 1, maxValue: 5, labels: [] };

    await expect(controller.list(user)).resolves.toBe('list');
    await expect(controller.create(user, scale)).resolves.toBe('created');
    await expect(controller.update(user, 2, { name: 'Mood' })).resolves.toBe('updated');
    await expect(controller.delete(user, 2)).resolves.toBe('deleted');
    expect(scales.create).toHaveBeenCalledWith(7, scale);
    expect(scales.update).toHaveBeenCalledWith(7, 2, { name: 'Mood' });
    expect(scales.delete).toHaveBeenCalledWith(7, 2);
  });

  it('passes the writer and the request to the logs, their fields and items', async () => {
    const answer = (name: string) => jest.fn().mockResolvedValue(name);
    const logs = {
      list: answer('list'), create: answer('created'), update: answer('updated'), delete: answer('deleted'),
      createField: answer('field-created'), updateField: answer('field-updated'), deleteField: answer('field-deleted'),
    };
    const items = { list: answer('items'), create: answer('item-created'), update: answer('item-updated'), delete: answer('item-deleted') };
    const controller = new LifeLogsController(logs as never, items as never);

    await expect(controller.list(user, 3)).resolves.toBe('list');
    await expect(controller.create(user, 3, { name: 'Trips' })).resolves.toBe('created');
    await expect(controller.update(user, 4, { archived: true })).resolves.toBe('updated');
    await expect(controller.delete(user, 4)).resolves.toBe('deleted');
    await expect(controller.createField(user, 4, { name: 'Country', type: 'text' })).resolves.toBe('field-created');
    await expect(controller.updateField(user, 31, { name: 'Land' })).resolves.toBe('field-updated');
    await expect(controller.deleteField(user, 31)).resolves.toBe('field-deleted');
    await expect(controller.listItems(user, 4)).resolves.toBe('items');
    await expect(controller.createItem(user, 4, { title: 'Lisbon' })).resolves.toBe('item-created');
    await expect(controller.updateItem(user, 120, { status: 'done' })).resolves.toBe('item-updated');
    await expect(controller.deleteItem(user, 120)).resolves.toBe('item-deleted');
    expect(logs.create).toHaveBeenCalledWith(7, 3, { name: 'Trips' });
    expect(logs.updateField).toHaveBeenCalledWith(7, 31, { name: 'Land' });
    expect(items.create).toHaveBeenCalledWith(7, 4, { title: 'Lisbon' });
    expect(items.update).toHaveBeenCalledWith(7, 120, { status: 'done' });
  });

  it('passes the writer and the request to the notes on values, an area’s entries and the check-in', async () => {
    const answer = (name: string) => jest.fn().mockResolvedValue(name);
    const links = { list: answer('links'), link: answer('linked'), linkArea: answer('area linked'), linkItem: answer('item linked'), unlink: answer('unlinked') };
    const areaEntries = { list: answer('entries') };
    const checkIn = { describe: answer('check-in') };
    const reflections = { create: answer('reflection'), delete: answer('reflection removed') };
    const controller = new LifeLinksController(links as never, areaEntries as never, checkIn as never, reflections as never);

    await expect(controller.listLinks(user)).resolves.toBe('links');
    await expect(controller.link(user, 12, { period: '2026-03', entryId: 120 })).resolves.toBe('linked');
    await expect(controller.linkArea(user, 3, { frequency: 'month', period: '2026-03', entryId: 120 })).resolves.toBe('area linked');
    expect(links.linkArea).toHaveBeenCalledWith(7, 3, { frequency: 'month', period: '2026-03', entryId: 120 });
    await expect(controller.unlink(user, 31)).resolves.toBe('unlinked');
    await expect(controller.listAreaEntries(user, 3, { limit: 20 })).resolves.toBe('entries');
    await expect(controller.describeCheckIn(user, { today: '2026-12-05' })).resolves.toBe('check-in');
    expect(links.link).toHaveBeenCalledWith(7, 12, { period: '2026-03', entryId: 120 });
    expect(areaEntries.list).toHaveBeenCalledWith(7, 3, 20);
    expect(checkIn.describe).toHaveBeenCalledWith(7, '2026-12-05');
    await expect(controller.linkItem(user, 120, { entryId: 9 })).resolves.toBe('item linked');
    await expect(controller.createReflection(user, { day: '2026-12-06', entryId: 9 })).resolves.toBe('reflection');
    await expect(controller.deleteReflection(user, 4)).resolves.toBe('reflection removed');
    expect(links.linkItem).toHaveBeenCalledWith(7, 120, 9);
    expect(reflections.create).toHaveBeenCalledWith(7, { day: '2026-12-06', entryId: 9 });
    expect(reflections.delete).toHaveBeenCalledWith(7, 4);
  });

  it('passes the writer and the request to the goals', async () => {
    const answer = (name: string) => jest.fn().mockResolvedValue(name);
    const goals = { list: answer('goals'), create: answer('created'), update: answer('updated'), delete: answer('deleted') };
    const controller = new LifeGoalsController(goals as never);
    const goal = { metricId: 12, measure: 'average', comparison: 'at_least', target: 4, span: 'year' } as const;

    await expect(controller.list(user)).resolves.toBe('goals');
    await expect(controller.create(user, goal)).resolves.toBe('created');
    await expect(controller.update(user, 4, { target: 3 })).resolves.toBe('updated');
    await expect(controller.delete(user, 4)).resolves.toBe('deleted');
    expect(goals.create).toHaveBeenCalledWith(7, goal);
    expect(goals.update).toHaveBeenCalledWith(7, 4, { target: 3 });
    expect(goals.delete).toHaveBeenCalledWith(7, 4);
  });

  it('passes the writer and the request to the dashboards and their widgets', async () => {
    const names = ['list', 'create', 'reorder', 'rename', 'delete', 'addWidget', 'reorderWidgets', 'updateWidget', 'deleteWidget'] as const;
    const dashboards = Object.fromEntries(names.map((name) => [name, jest.fn().mockResolvedValue(name)])) as Record<(typeof names)[number], jest.Mock>;
    const controller = new LifeDashboardsController(dashboards as never);

    await expect(controller.list(user)).resolves.toBe('list');
    await expect(controller.create(user, { name: 'Overview' })).resolves.toBe('create');
    await expect(controller.reorder(user, { ids: [3, 2] })).resolves.toBe('reorder');
    await expect(controller.rename(user, 2, { name: 'Life' })).resolves.toBe('rename');
    await expect(controller.delete(user, 2)).resolves.toBe('delete');
    await expect(controller.addWidget(user, 2, { kind: 'goals' })).resolves.toBe('addWidget');
    await expect(controller.reorderWidgets(user, 2, { ids: [6, 5] })).resolves.toBe('reorderWidgets');
    await expect(controller.updateWidget(user, 5, { chart: 'bar' })).resolves.toBe('updateWidget');
    await expect(controller.deleteWidget(user, 5)).resolves.toBe('deleteWidget');
    expect(dashboards.create).toHaveBeenCalledWith(7, { name: 'Overview' });
    expect(dashboards.reorder).toHaveBeenCalledWith(7, [3, 2]);
    expect(dashboards.rename).toHaveBeenCalledWith(7, 2, { name: 'Life' });
    expect(dashboards.addWidget).toHaveBeenCalledWith(7, 2, { kind: 'goals' });
    expect(dashboards.reorderWidgets).toHaveBeenCalledWith(7, 2, [6, 5]);
    expect(dashboards.updateWidget).toHaveBeenCalledWith(7, 5, { chart: 'bar' });
    expect(dashboards.deleteWidget).toHaveBeenCalledWith(7, 5);
  });

  it('passes the writer and the entry to the life events', async () => {
    const events = { list: jest.fn().mockResolvedValue('list'), set: jest.fn().mockResolvedValue('set'), unset: jest.fn().mockResolvedValue('unset') };
    const controller = new LifeEventsController(events as never);

    await expect(controller.list(user)).resolves.toBe('list');
    await expect(controller.set(user, 120, { impact: 2, areaId: 4 })).resolves.toBe('set');
    await expect(controller.unset(user, 120)).resolves.toBe('unset');
    expect(events.list).toHaveBeenCalledWith(7);
    expect(events.set).toHaveBeenCalledWith(7, 120, { impact: 2, areaId: 4 });
    expect(events.unset).toHaveBeenCalledWith(7, 120);
  });
});
