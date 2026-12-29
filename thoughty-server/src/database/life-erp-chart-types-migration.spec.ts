import type { QueryRunner } from 'typeorm';
import { LifeErpChartTypes1794268800000 } from './migrations/1794268800000-life-erp-chart-types';

describe('LifeErpChartTypes1794268800000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('allows stacked and pie chart modes on dashboard widgets', async () => {
    await new LifeErpChartTypes1794268800000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('DROP CONSTRAINT chk_life_dashboard_widgets_chart_kind');
    expect(sql()).toContain("CHECK (chart IN ('line', 'bar', 'heatmap', 'stacked', 'pie'))");
  });

  it('resets stacked/pie widgets to bar and restores the previous check constraint on down', async () => {
    await new LifeErpChartTypes1794268800000().down(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain("UPDATE life_dashboard_widgets SET chart = 'bar' WHERE chart IN ('stacked', 'pie')");
    expect(sql()).toContain("CHECK (chart IN ('line', 'bar', 'heatmap'))");
  });
});
