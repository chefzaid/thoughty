import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import LifeMetricForm from './LifeMetricForm';
import { metric, t } from './life.test-helpers';

function renderForm(edited?: Parameters<typeof LifeMetricForm>[0]['metric']) {
  const onSubmit = vi.fn().mockResolvedValue(null);
  render(<LifeMetricForm metric={edited} subAreas={[]} onSubmit={onSubmit} onCancel={vi.fn()} t={t} />);
  return onSubmit;
}

describe('LifeMetricForm types', () => {
  it('offers every type and frequency, and asks only what each type needs', async () => {
    const user = userEvent.setup();
    renderForm();
    const type = screen.getByRole('combobox', { name: 'Type' });

    expect(within(type).getAllByRole('option').map((option) => option.textContent)).toEqual(
      ['Rating', 'Number', 'Duration', 'Yes or no', 'Choice', 'How often', 'Trend', 'Text', 'Counter of entries', 'Journal mood', 'Calculated (formula)', 'From a log'],
    );
    expect(within(screen.getByRole('combobox', { name: 'Tracked' })).getAllByRole('option').map((option) => option.textContent)).toEqual(
      ['Daily', 'Weekly', 'Monthly', 'Quarterly', 'Yearly'],
    );
    await user.selectOptions(type, 'trend');
    expect(screen.getByText(/-- much worse, - worse, = the same/)).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Lowest score' })).not.toBeInTheDocument();
    await user.selectOptions(type, 'text');
    expect(screen.queryByRole('combobox', { name: 'Better when' })).not.toBeInTheDocument();
    expect(screen.getByText('Each period holds a few words, up to 500 characters.')).toBeInTheDocument();
  });

  it('saves a duration in the unit of time chosen, with a range from zero up', async () => {
    const user = userEvent.setup();
    const onSubmit = renderForm();
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Sleep');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'duration');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tracked' }), 'day');
    expect(screen.getByRole('combobox', { name: 'Counted in' })).toHaveValue('hours');
    await user.type(screen.getByRole('textbox', { name: 'Lowest allowed (optional)' }), '-1');
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Use numbers, with the lowest not above the highest.');
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(screen.getByRole('textbox', { name: 'Lowest allowed (optional)' }));
    await user.type(screen.getByRole('textbox', { name: 'Highest allowed (optional)' }), '24');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Counted in' }), 'minutes');
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ type: 'duration', frequency: 'day', unit: 'minutes', minValue: null, maxValue: 24, labels: [] }));
  });

  it('edits a choice’s options, keeping each saved option’s key and giving new ones the next', async () => {
    const user = userEvent.setup();
    const program = metric({ name: 'Program', type: 'choice', direction: 'neutral', minValue: null, maxValue: null, labels: [{ value: 1, label: 'Push' }, { value: 4, label: 'Pull' }, { value: 2, label: 'Legs' }] });
    const onSubmit = renderForm(program);

    expect(screen.queryByRole('combobox', { name: 'Better when' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove option 1' }));
    await user.clear(screen.getByRole('textbox', { name: 'Option 1' }));
    await user.type(screen.getByRole('textbox', { name: 'Option 1' }), 'Pull day');
    await user.click(screen.getByRole('button', { name: 'Add an option' }));
    await user.type(screen.getByRole('textbox', { name: 'Option 3' }), 'Cardio');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      type: 'choice', direction: 'neutral', unit: null, labels: [{ value: 4, label: 'Pull day' }, { value: 2, label: 'Legs' }, { value: 5, label: 'Cardio' }],
    }));
  });

  it('asks for two options at least, each its own', async () => {
    const user = userEvent.setup();
    const onSubmit = renderForm();
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Mode');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'choice');
    expect(screen.queryByRole('button', { name: 'Remove option 1' })).not.toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Option 1' }), 'Solo');
    await user.type(screen.getByRole('textbox', { name: 'Option 2' }), 'solo');
    await user.click(screen.getByRole('button', { name: 'Add metric' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Give 2 to 20 options, each with its own name.');
    expect(screen.getByRole('textbox', { name: 'Option 1' })).toHaveFocus();
    expect(screen.getByRole('textbox', { name: 'Option 1' })).toHaveAttribute('aria-invalid', 'true');
    await user.clear(screen.getByRole('textbox', { name: 'Option 2' }));
    await user.type(screen.getByRole('textbox', { name: 'Option 2' }), 'Friends');
    await user.click(screen.getByRole('button', { name: 'Add metric' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ labels: [{ value: 1, label: 'Solo' }, { value: 2, label: 'Friends' }] }));
  });

  it('keeps the unit of time of a duration with values', () => {
    renderForm(metric({ name: 'Sleep', type: 'duration', unit: 'days', minValue: null, maxValue: null, labels: [], valueCount: 3 }));
    expect(screen.getByRole('combobox', { name: 'Counted in' })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'Counted in' })).toHaveValue('days');
  });
});
