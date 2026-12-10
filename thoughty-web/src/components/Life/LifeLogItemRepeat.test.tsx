import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { LifeLog, LifeLogItem } from '../../services/api';
import { renderLife, t } from './life.test-helpers';
import LifeLogItemForm from './LifeLogItemForm';
import { LifeLogRepeatNote } from './LifeLogTable';

const service = vi.hoisted(() => ({ fetchTagUsage: vi.fn() }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service }));

const subscriptions: LifeLog = { id: 4, areaId: 1, name: 'Subscriptions', icon: '💳', position: 0, archived: false, itemCount: 0, fields: [] };
const music: LifeLogItem = { id: 7, logId: 4, title: 'Music', status: 'done', occurredOn: '2026-01-05', endedOn: null, repeatEvery: 'month', repeatUntil: '2026-12-31', tags: [], values: [], createdAt: '', updatedAt: '' };

describe('repeating log items', () => {
  it('asks for the day before a repeat, an end after it, and sends both', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(null);
    service.fetchTagUsage.mockResolvedValue([{ tag: 'music', count: 2, sharedCount: 0, lifeItemCount: 0 }, { tag: 'theirs', count: 0, sharedCount: 3, lifeItemCount: 0 }]);
    renderLife(<LifeLogItemForm log={subscriptions} language="en" onSubmit={onSubmit} onCancel={vi.fn()} t={t} />);
    const form = screen.getByRole('group', { name: 'Add to Subscriptions' });

    await user.type(within(form).getByLabelText('Title'), 'Music');
    expect(within(form).queryByLabelText('Until (optional)')).not.toBeInTheDocument();
    await user.selectOptions(within(form).getByLabelText('Repeats'), 'Every month');
    await user.click(within(form).getByRole('button', { name: 'Add the item' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('A repeating item needs the day it happened.');
    await user.type(within(form).getByLabelText('Day it happened or began'), '2026-01-05');
    await user.type(within(form).getByLabelText('Until (optional)'), '2025-12-31');
    await user.click(within(form).getByRole('button', { name: 'Add the item' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('The last day comes on or after the day it happened.');
    expect(within(form).getByLabelText('Until (optional)')).toHaveAttribute('aria-invalid', 'true');
    await user.clear(within(form).getByLabelText('Until (optional)'));
    // The journal's own tags are suggested, not those only co-writers use
    await user.type(within(form).getByRole('combobox', { name: 'Add a tag' }), 'mu');
    await user.click(await screen.findByRole('option', { name: /music/ }));
    expect(screen.queryByRole('option', { name: /theirs/ })).not.toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Add the item' }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ title: 'Music', occurredOn: '2026-01-05', repeatEvery: 'month', repeatUntil: null, tags: ['music'] }));
  });

  it('shows an item’s repeat in its form and beside it, and turning it off drops its end', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(null);
    service.fetchTagUsage.mockResolvedValue([]);
    renderLife(<LifeLogItemForm log={subscriptions} item={{ ...music, tags: ['bills'] }} language="en" onSubmit={onSubmit} onCancel={vi.fn()} t={t} />);
    expect(screen.getByLabelText('Repeats')).toHaveValue('month');
    expect(screen.getByLabelText('Until (optional)')).toHaveValue('2026-12-31');
    await user.selectOptions(screen.getByLabelText('Repeats'), 'Never');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ repeatEvery: null, repeatUntil: null, tags: ['bills'] }));

    const { container } = render(<p><LifeLogRepeatNote item={music} t={t} /><LifeLogRepeatNote item={{ ...music, repeatEvery: null }} t={t} /></p>);
    expect(container).toHaveTextContent(/^Every month$/);
  });
});
