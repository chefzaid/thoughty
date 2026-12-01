import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { EntryComment } from '../../services/api';
import { getTranslation } from '../../utils/translations';
import CommentItem from './CommentItem';

vi.mock('../../utils/timeZone', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../utils/timeZone')>(),
  browserTimeZone: () => 'Europe/Paris',
}));

// Written at 00:30 on 20 July in Paris, 22:30 on 19 July on the UTC clock
const comment: EntryComment = {
  id: 4,
  content: 'Lovely walk',
  createdAt: '2026-07-19T22:30:00.000Z',
  author: { id: 2, username: 'Maya', avatarUrl: null },
  canDelete: false,
  likeCount: 0,
  liked: false,
  hidden: false,
  pinned: false,
};

describe('CommentItem', () => {
  it.each([
    ['en', 'July 20, 2026'],
    ['fr', '20 juillet 2026'],
  ] as const)('dates a comment written at 00:30 in Paris on the reader’s own day, in %s', (language, written) => {
    const t = (key: string, params?: Record<string, string | number>) => getTranslation(language, key, params);
    render(
      <ul>
        <CommentItem entryId={8} comment={comment} currentUserId={1} canModerate={false} feedService={{} as never} onDelete={vi.fn()} onChange={vi.fn()} t={t} />
      </ul>,
    );

    expect(screen.getByText(written)).toHaveAttribute('dateTime', '2026-07-20');
    expect(screen.queryByText(/2026-07-19/)).not.toBeInTheDocument();
  });
});
