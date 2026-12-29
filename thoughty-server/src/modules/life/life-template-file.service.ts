import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeArea, LifeScale, LifeSubArea } from '@/database/entities';
import type { LifeTemplateApplyResponseDto, LifeTemplateFileDto } from './dto';
import { LifeLogsService } from './life-logs.service';
import { LifeMetricsService } from './life-metrics.service';
import { buildLogTemplateFile, buildTemplateFile, templateFileAreas } from './life-template-file';
import { LifeTemplatesService } from './life-templates.service';

/**
 * Template files (ADR 0029 › Setup templates): one of the writer's areas, or every tracked one, written as a template
 * by name without any value or item; and a file applied as a built-in template is (`LifeTemplatesService.applyAreas`).
 */
@Injectable()
export class LifeTemplateFileService {
  constructor(
    @InjectRepository(LifeArea)
    private readonly areaRepository: Repository<LifeArea>,
    @InjectRepository(LifeSubArea)
    private readonly subAreaRepository: Repository<LifeSubArea>,
    @InjectRepository(LifeScale)
    private readonly scaleRepository: Repository<LifeScale>,
    private readonly metrics: LifeMetricsService,
    private readonly logs: LifeLogsService,
    private readonly templates: LifeTemplatesService,
  ) {}

  /** One log on its own (`404 LIFE_LOG_NOT_FOUND`), one area (`404 LIFE_AREA_NOT_FOUND`), or every tracked area. */
  async exportFile(userId: number, areaId?: number, logId?: number): Promise<LifeTemplateFileDto> {
    const allAreas = await this.areaRepository.find({ where: { userId }, order: { position: 'ASC', id: 'ASC' } });
    if (logId !== undefined) {
      const allLogs = await this.logs.listAll(userId);
      const log = allLogs.find((each) => each.id === logId);
      if (!log) throw apiError(NotFoundException, 'LIFE_LOG_NOT_FOUND');
      const area = allAreas.find((each) => each.id === log.areaId);
      if (!area) throw apiError(NotFoundException, 'LIFE_AREA_NOT_FOUND');
      return buildLogTemplateFile({ id: area.id, name: area.name, icon: area.icon, color: area.color, description: area.description }, log);
    }
    const areas = areaId === undefined ? allAreas.filter((area) => area.archivedAt === null) : allAreas.filter((area) => area.id === areaId);
    if (areaId !== undefined && areas.length === 0) throw apiError(NotFoundException, 'LIFE_AREA_NOT_FOUND');
    const ids = areas.map((area) => area.id);
    const subAreas = ids.length > 0 ? await this.subAreaRepository.find({ where: { areaId: In(ids) }, order: { position: 'ASC', id: 'ASC' } }) : [];
    const scales = await this.scaleRepository.find({ where: { userId }, select: { id: true, name: true } });
    return buildTemplateFile({
      areas: areas.map(({ id, name, icon, color, description }) => ({ id, name, icon, color, description })),
      allAreas: allAreas.map(({ id, name }) => ({ id, name })),
      subAreas: subAreas.map(({ id, areaId: subAreaOf, name }) => ({ id, areaId: subAreaOf, name })),
      metrics: await this.metrics.listAll(userId),
      logs: await this.logs.listAll(userId),
      scales,
    });
  }

  /** Applies a file's areas, merging by name; what it created is taken back with `undo` while still empty. */
  importFile(userId: number, file: LifeTemplateFileDto): Promise<LifeTemplateApplyResponseDto> {
    return this.templates.applyAreas(userId, templateFileAreas(file));
  }
}
