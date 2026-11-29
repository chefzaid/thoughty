import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SelectedPeopleButton from './SelectedPeopleButton';
import { createAudienceServices, en, withQueryClient } from './Audience.test-helpers';

const services = vi.hoisted(() => ({ current: {} as ReturnType<typeof createAudienceServices> }));

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services.current,
}));

describe('SelectedPeopleButton', () => {
  beforeEach(() => {
    services.current = createAudienceServices();
  });

  it('chooses the people a form shares its entry with, and says when it is the visibility chosen', async () => {
    const user = userEvent.setup();
    const onChoose = vi.fn();
    const { rerender } = render(withQueryClient(
      <SelectedPeopleButton active={false} audience={null} onChoose={onChoose} theme="light" language="en" t={en} />,
    ));
    const button = screen.getByRole('button', { name: en('shareWithSelected') });
    expect(button).toHaveAttribute('aria-pressed', 'false');

    await user.click(button);
    await user.click(await screen.findByRole('checkbox', { name: 'maya' }));
    await user.click(screen.getByRole('button', { name: en('audienceSave') }));
    expect(onChoose).toHaveBeenCalledWith({ readerIds: [2], listIds: [] });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(withQueryClient(
      <SelectedPeopleButton active audience={{ readerIds: [2], listIds: [5] }} onChoose={onChoose} theme="dark" language="en" t={en} />,
    ));
    expect(screen.getByRole('button', { name: en('shareWithSelected') })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: en('shareWithSelected') }));
    expect(await screen.findByRole('checkbox', { name: 'maya' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Family/ })).toBeChecked();
  });

  it('reads a saved entry’s readers when the form chose none, and is off while sharing is', async () => {
    const user = userEvent.setup();
    const { rerender } = render(withQueryClient(
      <SelectedPeopleButton active audience={null} entryId={42} onChoose={vi.fn()} theme="light" language="en" t={en} />,
    ));
    await user.click(screen.getByRole('button', { name: en('shareWithSelected') }));
    expect(await screen.findByRole('checkbox', { name: 'omar' })).toBeChecked();
    expect(services.current.fetchEntryAudience).toHaveBeenCalledWith(42);

    rerender(withQueryClient(
      <SelectedPeopleButton active={false} audience={null} disabled disabledTitle="off" onChoose={vi.fn()} theme="light" language="en" t={en} />,
    ));
    expect(screen.getByRole('button', { name: en('shareWithSelected') })).toBeDisabled();
    expect(screen.getByRole('button', { name: en('shareWithSelected') })).toHaveAttribute('title', 'off');
  });
});
