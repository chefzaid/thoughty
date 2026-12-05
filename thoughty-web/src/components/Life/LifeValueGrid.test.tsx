import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { metric } from './life.test-helpers';
import LifeValueGrid, { type GridCell, type GridRow } from './LifeValueGrid';

const happiness = metric();
const cellOf = (period: string, readOnly = false): GridCell => ({ metric: happiness, period, label: `Happiness, ${period}`, saved: readOnly ? '7' : '', readOnly, readOut: readOnly ? `Happiness, ${period}: 7` : undefined });
const columns = [{ key: '1', label: 'Jan' }, { key: '2', label: 'Feb' }];

describe('LifeValueGrid', () => {
  it('passes Tab to the first cell typed in when the first ones are only shown', () => {
    const rows: GridRow[] = [
      { key: '2024', header: '2024', cells: [cellOf('2024-01', true), cellOf('2024-02', true)] },
      { key: '2025', header: '2025', cells: [cellOf('2025-01', true), cellOf('2025-02')] },
    ];
    render(<LifeValueGrid caption="Happiness" cornerLabel="Year" columns={columns} rows={rows} onSave={vi.fn()} />);

    expect(screen.getByRole('textbox', { name: 'Happiness, 2025-02' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByText('Happiness, 2024-01: 7')).toBeInTheDocument();
  });

  it('keeps Tab on the first cell when it is typed in, and colours a cell by its heat', () => {
    const rows: GridRow[] = [{ key: '2025', header: '2025', cells: [{ ...cellOf('2025-01'), saved: '5', heat: { tone: 'good', level: 4 } }, cellOf('2025-02')] }];
    render(<LifeValueGrid caption="Happiness" cornerLabel="Year" columns={columns} rows={rows} onSave={vi.fn()} />);

    const first = screen.getByRole('textbox', { name: 'Happiness, 2025-01' });
    expect(first).toHaveAttribute('tabindex', '0');
    expect(first.closest('td')).toHaveClass('life-heat', 'life-heat--good-4');
    expect(screen.getByRole('textbox', { name: 'Happiness, 2025-02' }).closest('td')).not.toHaveAttribute('class');
  });
});
