import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeDiary } from '../../test/diaryFixture';
import { getTranslation } from '../../utils/translations';
import DiaryManager from './DiaryManager';

vi.mock('../SharedDiaries/DiaryMembersPanel', () => ({
  default: ({ diary }: { diary: { name: string } }) => <section>{`writers of ${diary.name}`}</section>,
}));
vi.mock('../SharedDiaries/SharedDiariesSection', () => ({ default: () => <section>shared with you</section> }));

const en = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);
const props = {
  diaries: [makeDiary({ id: 1, name: 'Journal', isDefault: true }), makeDiary({ id: 2, name: 'Family', coWriterCount: 1 })],
  onCreateDiary: vi.fn(),
  onUpdateDiary: vi.fn(),
  onDeleteDiary: vi.fn(),
  onSetDefault: vi.fn(),
  onReorderDiaries: vi.fn(),
  onBack: vi.fn(),
  theme: 'light' as const,
  t: en,
};

describe('DiaryManager with shared diaries', () => {
  it('marks a shared diary, opens and closes its writers, and lists the diaries of others', () => {
    render(<DiaryManager {...props} sharing />);

    const family = screen.getByText('Family').closest('li') as HTMLElement;
    expect(within(family).getByRole('img', { name: 'Shared diary' })).toBeInTheDocument();
    const share = within(family).getByRole('button', { name: 'Family: Share' });
    expect(share).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(share);
    expect(share).toHaveAttribute('aria-expanded', 'true');
    expect(family).toHaveClass('sharing');
    expect(within(family).getByText('writers of Family')).toBeInTheDocument();
    fireEvent.click(share);
    expect(within(family).queryByText('writers of Family')).toBeNull();
    expect(screen.getByText('shared with you')).toBeInTheDocument();
  });

  it('offers no sharing while shared diaries are off', () => {
    render(<DiaryManager {...props} />);

    expect(screen.queryByRole('button', { name: 'Family: Share' })).toBeNull();
    expect(screen.queryByRole('img', { name: 'Shared diary' })).toBeNull();
    expect(screen.queryByText('shared with you')).toBeNull();
  });
});
