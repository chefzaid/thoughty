import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { LifeLog, LifeLogItem } from '../../services/api';
import { t } from './life.test-helpers';
import LifeLogRecordsView from './LifeLogRecordsView';

const lifts = {
  id: 4, areaId: 1, name: 'Lifts', icon: '🏋️', position: 0, archived: false, itemCount: 3,
  fields: [
    { id: 1, logId: 4, name: 'Exercise', type: 'text', minValue: null, maxValue: null, unit: null, labels: [], position: 0 },
    { id: 2, logId: 4, name: 'Reps', type: 'number', minValue: 0, maxValue: null, unit: null, labels: [], position: 1 },
    { id: 3, logId: 4, name: 'Load', type: 'number', minValue: 0, maxValue: null, unit: 'kg', labels: [], position: 2 },
  ],
} as LifeLog;
const set = (id: number, occurredOn: string, exercise: string, reps: number, kg: number) => ({
  id, logId: 4, title: exercise, status: 'done', occurredOn, endedOn: null, repeatEvery: null, repeatUntil: null, createdAt: '', updatedAt: '',
  values: [{ fieldId: 1, value: null, text: exercise, date: null }, { fieldId: 2, value: reps, text: null, date: null }, { fieldId: 3, value: kg, text: null, date: null }],
}) as LifeLogItem;
const items = [set(3, '2026-03-01', 'Squat', 5, 100), set(2, '2026-02-01', 'Squat', 3, 105), set(1, '2026-01-01', 'Squat', 8, 90)];

describe('LifeLogRecordsView', () => {
  it('shows the best and latest load of each exercise, and another field or the whole log when chosen', async () => {
    const user = userEvent.setup();
    render(<LifeLogRecordsView log={lifts} items={items} language="en" t={t} />);

    const table = screen.getByRole('table', { name: 'Records of Load for each Exercise' });
    const squat = within(table).getByRole('row', { name: /Squat/ });
    expect(squat).toHaveTextContent('105 kg · February 1, 2026');
    expect(squat).toHaveTextContent('100 kg · March 1, 2026');
    expect(squat).toHaveTextContent('+10 kg');
    expect(squat).toHaveTextContent('98.33 kg');
    expect(within(squat).getByText('Squat')).toHaveClass('privacy-text');

    await user.selectOptions(screen.getByLabelText('Best of'), 'Reps');
    expect(within(screen.getByRole('table', { name: 'Records of Reps for each Exercise' })).getByRole('row', { name: /Squat/ })).toHaveTextContent('-3');
    await user.selectOptions(screen.getByLabelText('For each'), 'The whole log');
    expect(screen.getByRole('table', { name: 'Records of Reps' })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Best of'), 'Volume (Reps × Load)');
    const volume = screen.getByRole('table', { name: 'Records of Volume (Reps × Load)' });
    expect(within(volume).getAllByRole('row')[1]).toHaveTextContent('720 kg · January 1, 2026');
  });

  it('asks for a number field, and says when no item has one yet', () => {
    const { unmount } = render(<LifeLogRecordsView log={{ ...lifts, fields: [lifts.fields[0]!] }} items={items} language="en" t={t} />);
    expect(screen.getByText('Add a number, an amount or a rating field to see the log\'s records.')).toBeInTheDocument();
    unmount();
    render(<LifeLogRecordsView log={lifts} items={[]} language="en" t={t} />);
    expect(screen.getByText('No item has a day and a Load yet.')).toBeInTheDocument();
  });
});
