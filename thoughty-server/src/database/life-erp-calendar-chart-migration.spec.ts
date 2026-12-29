import type { QueryRunner } from 'typeorm';
import { LifeErpCalendarChart1794441600000 } from './migrations/1794441600000-life-erp-calendar-chart';

describe('LifeErpCalendarChart1794441600000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('allows calendar chart mode on dashboard widgets', async () => {
    await new LifeErpCalendarChart1794441600000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('DROP CONSTRAINT chk_life_dashboard_widgets_chart_kind');
    expect(sql()).toContain("CHECK (chart IN ('line', 'bar', 'heatmap', 'stacked', 'pie', 'calendar'))");
  });

  it('resets calendar widgets to heatmap and restores the previous check constraint on down', async () => {
    await new LifeErpCalendarChart1794441600000().down(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain("UPDATE life_dashboard_widgets SET chart = 'heatmap' WHERE chart = 'calendar'");
    expect(sql()).toContain("CHECK (chart IN ('line', 'bar', 'heatmap', 'stacked', 'pie'))");
  });
});
