import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { getTranslation } from '../../utils/translations';
import HelpCentrePage from './HelpCentrePage';

const load = vi.hoisted(() => vi.fn());
vi.mock('../../help/content', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../help/content')>(),
  loadHelpContent: load,
}));

describe('HelpCentrePage when the articles cannot be loaded', () => {
  it('says so and loads them again on Try again', async () => {
    const actual = await vi.importActual<typeof import('../../help/content')>('../../help/content');
    // Loaded once ahead, so the retry finds the articles' module ready even on a busy machine
    await actual.loadHelpContent('en');
    load.mockRejectedValueOnce(new Error('offline')).mockImplementation(actual.loadHelpContent);
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/help']}>
        <HelpCentrePage t={(key, params) => getTranslation('en', key, params)} language="en" onOpenJournal={vi.fn()} />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('The help center could not be loaded.');
    await waitFor(() => expect(document.title).toBe('Help center · Thoughty'));
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'How can we help?' })).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
  });
});
