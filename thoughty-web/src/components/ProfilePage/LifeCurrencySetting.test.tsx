import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { translations } from '../../utils/translations';
import LifeCurrencySetting from './LifeCurrencySetting';

const t = (key: string) => (translations.en as Record<string, string>)[key] ?? key;

describe('LifeCurrencySetting', () => {
  it('shows the writer’s currency, offers the common ones and passes on what is typed', () => {
    const handleChange = vi.fn();
    const { container } = render(<LifeCurrencySetting value="CHF" isDark handleChange={handleChange} t={t} />);

    const input = screen.getByRole('combobox', { name: 'Currency for amounts' });
    expect(input).toHaveValue('CHF');
    expect(input).toHaveAccessibleDescription(/New amount fields and the templates’ amounts start with it/);
    expect(input).toHaveAttribute('maxLength', '8');
    expect([...container.querySelectorAll('datalist option')].map((option) => option.getAttribute('value'))).toContain('£');
    fireEvent.change(input, { target: { value: '£' } });
    expect(handleChange).toHaveBeenCalledWith(expect.objectContaining({ target: expect.objectContaining({ name: 'lifeCurrency' }) }));
  });
});
