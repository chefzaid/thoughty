import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { lifeServiceMock, ok, refused, renderLife, t, templateCatalog } from './life.test-helpers';
import LifeReadyLogPicker from './LifeReadyLogPicker';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

const applied = (logIds: number[]) => ok({ areaIds: [], subAreaIds: [], metricIds: [], scaleIds: [], logIds, keptAreas: 0, keptMetrics: 0, keptLogs: logIds.length ? 0 : 1 });
let life: ReturnType<typeof lifeServiceMock> & { addReadyLog: ReturnType<typeof vi.fn> };

describe('LifeReadyLogPicker', () => {
  beforeEach(() => {
    life = Object.assign(lifeServiceMock(), { addReadyLog: vi.fn().mockResolvedValue(applied([7])) });
    life.templates.mockResolvedValue(ok(templateCatalog()));
    service.current = life;
  });

  it('adds the ready-made log chosen, with its fields, and says when the area has one of that name', async () => {
    const user = userEvent.setup();
    const onAdded = vi.fn();
    renderLife(<LifeReadyLogPicker areaId={3} language="en" onAdded={onAdded} t={t} />);

    const select = await screen.findByLabelText('Or start from a ready-made log');
    expect(screen.getByText('Its fields: Client. Add or change them after.')).toBeInTheDocument();
    await user.selectOptions(select, '🎬 Films');
    expect(screen.getByText('Its fields: Director, Rating. Add or change them after.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add this log' }));
    expect(life.addReadyLog).toHaveBeenCalledWith(3, 'films', 'en');
    expect(onAdded).toHaveBeenLastCalledWith({ logId: 7, name: 'Films' });

    life.addReadyLog.mockResolvedValue(applied([]));
    await user.click(screen.getByRole('button', { name: 'Add this log' }));
    expect(onAdded).toHaveBeenLastCalledWith({ kept: 'Films' });
    life.addReadyLog.mockResolvedValue(refused('LIFE_LOG_LIMIT_REACHED'));
    await user.click(screen.getByRole('button', { name: 'Add this log' }));
    expect(onAdded).toHaveBeenLastCalledWith({ error: 'LIFE_LOG_LIMIT_REACHED' });
  });
});
