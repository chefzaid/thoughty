import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { getTranslation } from '../../utils/translations';
import PublicEntriesSection from './PublicEntriesSection';

vi.mock('./FollowApprovalSetting', () => ({
  default: ({ language }: { language: string }) => <div data-testid="follow-approval">{language}</div>,
}));
vi.mock('./MessageRequestsSetting', () => ({ default: () => <div data-testid="message-requests" /> }));
vi.mock('./PublicFeedSetting', () => ({
  default: ({ language }: { language: string }) => <div data-testid="public-feed">{language}</div>,
}));
vi.mock('../Audience/ReaderListsSetting', () => ({
  default: ({ language }: { language: string }) => <div data-testid="reader-lists">{language}</div>,
}));

describe('PublicEntriesSection', () => {
  it('offers who may comment on public entries, everyone until chosen', () => {
    const handleChange = vi.fn();
    const t = (key: string) => getTranslation('fr', key);
    render(<PublicEntriesSection defaultCommentPolicy={undefined} handleChange={handleChange} isDark={false} language="fr" t={t} />);

    expect(screen.getByRole('heading', { name: 'Entrées publiques' })).toBeInTheDocument();
    const select = screen.getByRole('combobox', { name: 'Qui peut commenter' });
    expect(select).toHaveValue('everyone');
    expect(select).toHaveAccessibleDescription(/Chaque entrée suit ce choix/);
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Tout le monde',
      'Vos abonnés',
      'Personne (fermés)',
    ]);

    fireEvent.change(select, { target: { value: 'followers' } });
    expect(handleChange).toHaveBeenCalledWith(expect.objectContaining({ target: expect.objectContaining({ name: 'defaultCommentPolicy' }) }));
    // Share in the public feed comes first, then Followers by approval beside it, in the writer's language
    expect(screen.getByTestId('public-feed')).toHaveTextContent('fr');
    expect(screen.getByTestId('follow-approval')).toHaveTextContent('fr');
    expect(screen.getByTestId('message-requests')).toBeInTheDocument();
    // And the lists of followers entries can be shared with
    expect(screen.getByTestId('reader-lists')).toHaveTextContent('fr');
  });

  it('shows the saved choice', () => {
    render(<PublicEntriesSection defaultCommentPolicy="closed" handleChange={vi.fn()} isDark language="en" t={(key) => key} />);
    expect(screen.getByRole('combobox', { name: 'defaultCommentPolicy' })).toHaveValue('closed');
  });
});
