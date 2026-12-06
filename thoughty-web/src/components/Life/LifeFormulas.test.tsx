import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LifeValue } from '../../services/api';
import LifeAreaPage from './LifeAreaPage';
import LifeMetricForm from './LifeMetricForm';
import LifeMetricList from './LifeMetricList';
import { metricDraft, metricFields } from './lifeMetricDraft';
import { chooseMetric, EMPTY_LIFE_SETUP } from './lifeSetupSelection';
import { detailOf, lifeServiceMock, metric, ok, renderLife, t, templateCatalog, valuesOf } from './life.test-helpers';
import { lifeCellKey } from './lifeValues';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

const income = metric({ id: 1, name: 'Income', type: 'number', minValue: 0, maxValue: null, labels: [], unit: '€' });
const savings = metric({ id: 2, name: 'Savings', type: 'number', minValue: null, maxValue: null, labels: [], unit: '€' });
const rate = metric({ id: 3, name: 'Savings rate', type: 'formula', minValue: null, maxValue: null, labels: [], unit: '%', checkIn: false, formula: 'ratio({2}, {1}) * 100' });
const value = (metricId: number, period: string, amount: number): LifeValue => ({ metricId, period, value: amount, text: null, notApplicable: false, counted: false });
const values = [value(1, '2026-03', 2000), value(2, '2026-03', 300), value(1, '2026-04', 3000), value(2, '2026-04', 200)];
const valueMap = new Map(values.map((each) => [lifeCellKey(each.metricId, each.period), each]));
let life: ReturnType<typeof lifeServiceMock>;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-06-15T12:00:00'));
  life = lifeServiceMock();
  service.current = life;
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('the formula editor', () => {
  function renderForm(edited?: typeof rate) {
    const onSubmit = vi.fn().mockResolvedValue(null);
    renderLife(<LifeMetricForm metric={edited} subAreas={[]} metrics={[income, savings, rate]} values={valueMap} language="en" onSubmit={onSubmit} onCancel={vi.fn()} t={t} />);
    return onSubmit;
  }

  it('suggests the area’s metrics after a bracket and the functions a word starts, from the keyboard, and previews the result', async () => {
    const user = userEvent.setup();
    const onSubmit = renderForm();
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Rate');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'formula');
    expect(screen.getByText('A calculated metric works its values out from the others: the check-in does not ask for it.')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Unit' }), '%');
    const formula = screen.getByRole('combobox', { name: 'Formula' });

    await user.type(formula, 'rat');
    expect(screen.getByRole('listbox', { name: 'Metrics and functions' })).toBeVisible();
    expect(screen.getByRole('option', { name: /ratio\( \)/ })).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{Enter}');
    expect(formula).toHaveValue('ratio(');
    await user.type(formula, '[[');
    expect(within(screen.getByRole('listbox')).getAllByRole('option').map((option) => option.textContent)).toEqual(['Income', 'Savings', 'Savings rate']);
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}{Enter}');
    expect(formula).toHaveValue('ratio([Savings]');
    await user.type(formula, ', [[inc');
    await user.keyboard('{Tab}');
    await user.type(formula, ') * 100');
    expect(formula).toHaveValue('ratio([Savings], [Income]) * 100');
    expect(formula).toHaveAttribute('aria-expanded', 'false');

    expect(screen.getByText('With your values so far:')).toBeInTheDocument();
    expect(screen.getByText('April 2026: 6.67 %')).toBeInTheDocument();
    expect(screen.getByText('March 2026: 15 %')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Rate', type: 'formula', unit: '%', formula: 'ratio({2}, {1}) * 100', checkIn: false, minValue: null, maxValue: null,
    })));
  });

  it('says what is wrong as the formula is typed, and on sending one left empty', async () => {
    const user = userEvent.setup();
    const onSubmit = renderForm();
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Odd');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'formula');
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    const formula = screen.getByRole('combobox', { name: 'Formula' });
    expect(formula).toHaveFocus();
    expect(formula).toHaveAttribute('aria-invalid', 'true');
    expect(formula).toHaveAccessibleDescription(/Write the formula\./);

    await user.type(formula, '[[Pay] + 1');
    await user.keyboard('{Escape}');
    expect(screen.getByText('No metric is named “Pay”: name another area’s after its area, like [Finances › Savings]. (character 1)')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.queryByText('With your values so far:')).not.toBeInTheDocument();
  });

  it('shows a formula being edited by names, and says when nothing gives it a value yet', async () => {
    renderLife(<LifeMetricForm metric={rate} subAreas={[]} metrics={[income, savings, rate]} values={new Map()} language="en" onSubmit={vi.fn()} onCancel={vi.fn()} t={t} />);
    expect(screen.getByRole('combobox', { name: 'Formula' })).toHaveValue('ratio([Savings], [Income]) * 100');
    expect(screen.getByText('No value yet: the metrics it reads have none in its periods.')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Formula' })).toHaveTextContent('ratio(part, whole)');
  });

  it('drafts a formula only once it reads, with the area’s metrics', () => {
    const fields = { ...metricFields(undefined, []), name: 'Rate', type: 'formula' as const, formula: '[Savings] / [Income]' };
    expect(metricDraft(fields, [], [], { metrics: [income, savings], self: null })).toEqual({ draft: expect.objectContaining({ formula: '{2} / {1}', unit: null }) });
    expect(metricDraft(fields)).toEqual({ problem: { field: 'formula', key: 'lifeFormulaUnknownMetric', params: { name: 'Savings', at: 1 } } });
    expect(metricDraft({ ...fields, formula: '' })).toEqual({ problem: { field: 'formula', key: 'lifeFormulaEmpty', params: { at: 0 } } });
    expect(metricFields(rate, [], [income, savings])).toMatchObject({ formula: 'ratio([Savings], [Income]) * 100', unit: '%' });
  });
});

describe('formulas in an area', () => {
  it('shows a formula’s values worked out from the others, read-only, and its formula by names', async () => {
    life.area.mockResolvedValue(ok(detailOf([income, savings, rate])));
    life.values.mockResolvedValue(valuesOf(values));
    renderLife(<LifeAreaPage areaId={1} language="en" t={t} />, '/life/1');

    const table = await screen.findByRole('table', { name: 'Savings rate (%)' });
    expect(within(table).getByText('Savings rate, March 2026: 15, calculated.')).toBeInTheDocument();
    expect(within(table).getByText('Savings rate, May 2026: no value, calculated from other metrics.')).toBeInTheDocument();
    expect(within(table).queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByText('Calculated: ratio([Savings], [Income]) * 100')).toBeInTheDocument();
    expect(screen.getByText('= ratio([Savings], [Income]) * 100')).toBeInTheDocument();
  });

  it('lets a formula be edited but not redefined', () => {
    renderLife(
      <LifeMetricList metrics={[income, savings, rate]} subAreas={[]} scales={[]} eras={[]} limit={100} language="en"
        onCreate={vi.fn()} onUpdate={vi.fn()} onReorder={vi.fn()} onDelete={vi.fn()} onSucceed={vi.fn()} onReport={vi.fn()} theme="dark" t={t} />,
    );
    expect(screen.getByRole('button', { name: 'Edit Savings rate' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Redefine Savings rate/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Redefine Income/ })).toBeInTheDocument();
  });
});

describe('a template’s formulas in the setup', () => {
  it('chooses the metrics a formula reads with it, and leaves the formula out with one of them', () => {
    const catalog = templateCatalog();
    const work = catalog.areas[1]!;
    const withFormula = {
      ...work,
      metrics: [...work.metrics, { ...work.metrics[0]!, key: 'stress-change', name: 'Stress change', type: 'formula' as const, formula: 'change([Stress])', inputs: [work.metrics[0]!.key] }],
    };
    const chosen = chooseMetric(EMPTY_LIFE_SETUP, withFormula, 'stress-change', true);
    expect(chosen.metrics[work.key]).toEqual([work.metrics[0]!.key, 'stress-change']);
    expect(chooseMetric(chosen, withFormula, work.metrics[0]!.key, false).metrics[work.key]).toEqual([]);
    expect(chooseMetric(chosen, withFormula, 'stress-change', false).metrics[work.key]).toEqual([work.metrics[0]!.key]);
  });
});
