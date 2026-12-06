import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeDashboard, LifeDashboardWidget } from '@/database/entities';
import {
  CreateLifeDashboardDto,
  CreateLifeWidgetDto,
  LIFE_DASHBOARD_LIMIT,
  LIFE_WIDGET_LIMIT,
  LifeDashboardListResponseDto,
  LifeDashboardResponseDto,
  LifeWidgetResponseDto,
  UpdateLifeDashboardDto,
  UpdateLifeWidgetDto,
} from './dto';
import { assertWidgetMetric, resolveWidgetFields, toLifeWidgetResponse, widgetFieldsOf, type LifeWidgetFields } from './life-dashboard-widgets';
import { LifeLogsService } from './life-logs.service';
import { LifeMetricsService } from './life-metrics.service';
import { applyOrder, lockList, nextPosition } from './life-writes';

/**
 * The writer's dashboards and their widgets (ADR 0029 › Area scores and dashboards). A dashboard is a name and its
 * widgets in order; each widget says what it shows (a metric's chart or latest value, the scores, the wheel of life, a
 * log's latest items, the goals, the habits, the journal's activity and moods), and what it shows is worked out in the
 * browser from the values and items the writer's pages read, as the scores are. A writer keeps `LIFE_DASHBOARD_LIMIT`
 * dashboards of `LIFE_WIDGET_LIMIT` widgets each; a widget goes with its metric or log.
 */
@Injectable()
export class LifeDashboardsService {
  constructor(
    @InjectRepository(LifeDashboard)
    private readonly dashboardRepository: Repository<LifeDashboard>,
    @InjectRepository(LifeDashboardWidget)
    private readonly widgetRepository: Repository<LifeDashboardWidget>,
    private readonly metrics: LifeMetricsService,
    private readonly logs: LifeLogsService,
  ) {}

  async list(userId: number): Promise<LifeDashboardListResponseDto> {
    const dashboards = await this.dashboardRepository.find({ where: { userId }, order: { position: 'ASC', id: 'ASC' } });
    const widgets = dashboards.length === 0
      ? []
      : await this.widgetRepository.find({ where: { dashboardId: In(dashboards.map((dashboard) => dashboard.id)) }, order: { position: 'ASC', id: 'ASC' } });
    return {
      dashboards: dashboards.map((dashboard) => toDashboardResponse(dashboard, widgets.filter((widget) => widget.dashboardId === dashboard.id))),
      limit: LIFE_DASHBOARD_LIMIT,
      widgetLimit: LIFE_WIDGET_LIMIT,
    };
  }

  /** Adds a dashboard, last in the order, with its first widgets, all checked before anything is written. */
  async create(userId: number, dto: CreateLifeDashboardDto): Promise<LifeDashboardResponseDto> {
    const widgets: LifeWidgetFields[] = [];
    for (const widget of dto.widgets ?? []) widgets.push(await this.checked(userId, widget, null));
    return this.dashboardRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_dashboards', userId);
      const repository = manager.getRepository(LifeDashboard);
      if (await repository.count({ where: { userId } }) >= LIFE_DASHBOARD_LIMIT) {
        throw apiError(BadRequestException, 'LIFE_DASHBOARD_LIMIT_REACHED', `Dashboard limit reached (${LIFE_DASHBOARD_LIMIT})`);
      }
      const dashboard = await repository.save(repository.create({ userId, name: dto.name, position: await nextPosition(manager, 'life_dashboards', 'user_id', userId) }));
      const widgetRepository = manager.getRepository(LifeDashboardWidget);
      const saved = await widgetRepository.save(widgets.map((fields, position) => widgetRepository.create({ dashboardId: dashboard.id, ...fields, position })));
      return toDashboardResponse(dashboard, saved);
    });
  }

  async rename(userId: number, id: number, dto: UpdateLifeDashboardDto): Promise<LifeDashboardResponseDto> {
    const dashboard = await this.findOwn(userId, id);
    dashboard.name = dto.name;
    const saved = await this.dashboardRepository.save(dashboard);
    return toDashboardResponse(saved, await this.widgetsOf(saved.id));
  }

  /** Deletes a dashboard with its widgets; what they showed stays as it is. */
  async delete(userId: number, id: number): Promise<{ success: boolean }> {
    const dashboard = await this.findOwn(userId, id);
    await this.dashboardRepository.delete({ id: dashboard.id });
    return { success: true };
  }

  /** Puts every dashboard of the writer's in the order of `ids` (`400 LIFE_ORDER_INVALID` unless each is there once). */
  async reorder(userId: number, ids: number[]): Promise<LifeDashboardListResponseDto> {
    await this.dashboardRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_dashboards', userId);
      const existing = await manager.getRepository(LifeDashboard).find({ where: { userId }, select: { id: true } });
      await applyOrder(manager, 'life_dashboards', existing.map((dashboard) => dashboard.id), ids);
    });
    return this.list(userId);
  }

  async addWidget(userId: number, dashboardId: number, dto: CreateLifeWidgetDto): Promise<LifeWidgetResponseDto> {
    const dashboard = await this.findOwn(userId, dashboardId);
    const fields = await this.checked(userId, dto, null);
    const widget = await this.widgetRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_dashboard_widgets', dashboard.id);
      const repository = manager.getRepository(LifeDashboardWidget);
      if (await repository.count({ where: { dashboardId: dashboard.id } }) >= LIFE_WIDGET_LIMIT) {
        throw apiError(BadRequestException, 'LIFE_WIDGET_LIMIT_REACHED', `Widget limit reached (${LIFE_WIDGET_LIMIT})`);
      }
      const position = await nextPosition(manager, 'life_dashboard_widgets', 'dashboard_id', dashboard.id);
      return repository.save(repository.create({ dashboardId: dashboard.id, ...fields, position }));
    });
    return toLifeWidgetResponse(widget);
  }

  /** Changes a widget, checked again as a whole; a new kind starts afresh. */
  async updateWidget(userId: number, id: number, dto: UpdateLifeWidgetDto): Promise<LifeWidgetResponseDto> {
    const widget = await this.findOwnWidget(userId, id);
    const fields = await this.checked(userId, dto, widgetFieldsOf(widget));
    return toLifeWidgetResponse(await this.widgetRepository.save(Object.assign(widget, fields)));
  }

  async deleteWidget(userId: number, id: number): Promise<{ success: boolean }> {
    const widget = await this.findOwnWidget(userId, id);
    await this.widgetRepository.delete({ id: widget.id });
    return { success: true };
  }

  /** Puts every widget of a dashboard in the order of `ids` (`400 LIFE_ORDER_INVALID` unless each is there once). */
  async reorderWidgets(userId: number, dashboardId: number, ids: number[]): Promise<LifeDashboardResponseDto> {
    const dashboard = await this.findOwn(userId, dashboardId);
    await this.widgetRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_dashboard_widgets', dashboard.id);
      const existing = await manager.getRepository(LifeDashboardWidget).find({ where: { dashboardId: dashboard.id }, select: { id: true } });
      await applyOrder(manager, 'life_dashboard_widgets', existing.map((widget) => widget.id), ids);
    });
    return toDashboardResponse(dashboard, await this.widgetsOf(dashboard.id));
  }

  /** One of the writer's dashboards (`404 LIFE_DASHBOARD_NOT_FOUND` otherwise). */
  private async findOwn(userId: number, id: number): Promise<LifeDashboard> {
    const dashboard = await this.dashboardRepository.findOne({ where: { id, userId } });
    if (!dashboard) throw apiError(NotFoundException, 'LIFE_DASHBOARD_NOT_FOUND');
    return dashboard;
  }

  /** A widget of one of the writer's dashboards (`404 LIFE_WIDGET_NOT_FOUND` otherwise). */
  private async findOwnWidget(userId: number, id: number): Promise<LifeDashboardWidget> {
    const widget = await this.widgetRepository
      .createQueryBuilder('widget')
      .innerJoin(LifeDashboard, 'dashboard', 'dashboard.id = widget.dashboard_id')
      .where('widget.id = :id AND dashboard.user_id = :userId', { id, userId })
      .getOne();
    if (!widget) throw apiError(NotFoundException, 'LIFE_WIDGET_NOT_FOUND');
    return widget;
  }

  private widgetsOf(dashboardId: number): Promise<LifeDashboardWidget[]> {
    return this.widgetRepository.find({ where: { dashboardId }, order: { position: 'ASC', id: 'ASC' } });
  }

  /** A widget's fields once checked: its metric or log is the writer's, and it can show it. */
  private async checked(userId: number, changes: CreateLifeWidgetDto | UpdateLifeWidgetDto, current: LifeWidgetFields | null): Promise<LifeWidgetFields> {
    const fields = resolveWidgetFields(changes, current);
    if (fields.metricId !== null) assertWidgetMetric(fields, await this.metrics.findOwn(userId, fields.metricId));
    if (fields.logId !== null) await this.logs.findOwn(userId, fields.logId);
    return fields;
  }
}

export function toDashboardResponse(dashboard: LifeDashboard, widgets: readonly LifeDashboardWidget[]): LifeDashboardResponseDto {
  return { id: dashboard.id, name: dashboard.name, position: dashboard.position, widgets: widgets.map(toLifeWidgetResponse) };
}
