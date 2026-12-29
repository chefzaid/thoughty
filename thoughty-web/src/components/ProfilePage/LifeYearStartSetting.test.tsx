import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { getTranslation } from '../../utils/translations';
import LifeYearStartSetting from './LifeYearStartSetting';

const t = (key: string) => getTranslation('en', key);

describe('LifeYearStartSetting', () => {
  it('defaults to January and notifies handleChange when another first month is picked', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(<LifeYearStartSetting value={undefined} language="en" isDark={false} handleChange={handleChange} t={t} />);

    const select = screen.getByLabelText('First month of the year');
    expect(select).toHaveValue('1');
    await user.selectOptions(select, '4');
    expect(handleChange).toHaveBeenCalledWith(expect.objectContaining({
      target: expect.objectContaining({ name: 'lifeYearStartMonth' }),
    }));
  });
});
