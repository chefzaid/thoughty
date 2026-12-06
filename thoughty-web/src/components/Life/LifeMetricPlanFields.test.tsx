import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { getTranslation } from '../../utils/translations';
import LifeMetricForm from './LifeMetricForm';
import { metric, t } from './life.test-helpers';
import { lifePlanSummary } from './lifeMetricSummary';
import { metricDraft, metricFields } from './lifeMetricDraft';

function renderForm(edited?: Parameters<typeof LifeMetricForm>[0]['metric']) {
  const onSubmit = vi.fn().mockResolvedValue(null);
  render(<LifeMetricForm metric={edited} subAreas={[]} onSubmit={onSubmit} onCancel={vi.fn()} t={t} />);
  return onSubmit;
}

describe('a metric’s target, habit and planned days (slice 12)', () => {
  it('sets a rating’s target read with its direction, and refuses one that is not a number', async () => {
    const user = userEvent.setup();
    const onSubmit = renderForm();
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Happiness');
    const target = screen.getByRole('textbox', { name: 'Target' });
    expect(target).toHaveAccessibleDescription('Each period aims for at least this.');
    await user.type(target, 'four');
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Type the target as a number.');
    expect(target).toHaveAttribute('aria-invalid', 'true');
    await user.clear(target);
    await user.type(target, '4');
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ target: 4, habit: false, plannedDays: [] }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Better when' }), 'neutral');
    expect(screen.queryByRole('textbox', { name: 'Target' })).not.toBeInTheDocument();
  });

  it('makes a daily yes or no a habit planned on days of the week', async () => {
    const user = userEvent.setup();
    const onSubmit = renderForm();
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Stretched');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'boolean');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tracked' }), 'day');
    await user.click(screen.getByRole('checkbox', { name: /A habit/ }));
    const days = screen.getByRole('group', { name: 'Planned in your typical week on' });
    expect(days).toHaveAccessibleDescription('Yes is planned on these days.');
    await user.click(within(days).getByRole('checkbox', { name: 'Saturday' }));
    await user.click(within(days).getByRole('checkbox', { name: 'Monday' }));
    await user.click(within(days).getByRole('checkbox', { name: 'Wednesday' }));
    await user.click(within(days).getByRole('checkbox', { name: 'Wednesday' }));
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ type: 'boolean', target: null, habit: true, plannedDays: [1, 6] }));
  });

  it('plans a monthly count of days, and lets the plan go once the metric cannot take it', () => {
    const lifting = metric({ type: 'number', minValue: 0, maxValue: 31, labels: [], plannedDays: [1, 3, 5], target: 12 });
    const fields = metricFields(lifting, []);
    expect(fields).toMatchObject({ target: '12', habit: false, plannedDays: [1, 3, 5] });
    expect(metricDraft(fields)).toMatchObject({ draft: { target: 12, plannedDays: [1, 3, 5] } });
    expect(metricDraft({ ...fields, type: 'rating', scaleMin: '1', scaleMax: '5', target: '' })).toMatchObject({ draft: { target: null, plannedDays: [] } });
    expect(metricDraft({ ...fields, type: 'text', habit: true })).toMatchObject({ draft: { target: null, habit: false, plannedDays: [] } });
  });

  it('sums what a metric aims for in its list', () => {
    const lifting = metric({ type: 'number', direction: 'lower', target: 2.5, habit: false, plannedDays: [5, 1] });
    expect(lifePlanSummary(lifting, 'en', t)).toBe('Target: at most 2.5 · Planned on Mon, Fri');
    expect(lifePlanSummary(metric({ type: 'boolean', habit: true }), 'fr', (key, params) => getTranslation('fr', key, params))).toBe('Habitude');
    expect(lifePlanSummary(metric(), 'en', t)).toBeNull();
  });
});
