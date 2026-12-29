import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LifeOverviewPage from './LifeOverviewPage';
import { area, lifeServiceMock, ok, refused, renderLife, t } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

const health = area();
const work = area({ id: 2, name: 'Work', icon: null, color: null, description: null, position: 1, metricCount: 1 });
const old = area({ id: 3, name: 'School', archived: true, position: 2, metricCount: 0 });
let life: ReturnType<typeof lifeServiceMock>;

describe('LifeOverviewPage', () => {
  beforeEach(() => {
    life = lifeServiceMock();
    service.current = life;
    life.areas.mockResolvedValue(ok({ areas: [health, work, old], limit: 50 }));
    life.createArea.mockImplementation(async (draft) => ok(area({ id: 9, ...draft })));
    life.updateArea.mockImplementation(async (id, changes) => ok(area({ id, ...changes })));
    life.reorderAreas.mockImplementation(async () => ok({ areas: [], limit: 50 }));
    life.deleteArea.mockResolvedValue(ok({ success: true }));
  });

  afterEach(() => vi.clearAllMocks());

  it('lists the areas in their order, each opening its page, and the archived ones apart', async () => {
    renderLife(<LifeOverviewPage t={t} />);

    const list = await screen.findByRole('region', { name: 'Areas' });
    const links = within(list).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([['Health', '/life/1'], ['Work', '/life/2']]);
    expect(within(list).getByText('Body and mind')).toHaveClass('privacy-text');
    expect(within(list).getByText('2 metrics')).toBeInTheDocument();
    expect(within(list).getByText('1 metric')).toBeInTheDocument();
    const archived = screen.getByRole('region', { name: 'Archived areas' });
    expect(within(archived).getByRole('link', { name: 'School' })).toBeInTheDocument();
    expect(within(archived).queryByRole('button', { name: 'Edit School' })).not.toBeInTheDocument();
  });

  it('adds an area, asking for a name first', async () => {
    const user = userEvent.setup();
    renderLife(<LifeOverviewPage t={t} />);

    await user.click(await screen.findByRole('button', { name: 'Add an area' }));
    await user.click(screen.getByRole('button', { name: 'Add area' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Give the area a name.');
    expect(screen.getByLabelText('Name')).toHaveFocus();

    await user.type(screen.getByLabelText('Name'), '  Friends ');
    await user.type(screen.getByLabelText('Emoji'), '🫂');
    await user.click(screen.getByRole('checkbox', { name: 'Accent colour' }));
    await user.type(screen.getByLabelText('Description'), 'People I love');
    await user.click(screen.getByRole('checkbox', { name: 'Sensitive area' }));
    await user.click(screen.getByRole('button', { name: 'Add area' }));

    expect(life.createArea).toHaveBeenCalledWith({ name: 'Friends', icon: '🫂', color: '#2A9D8F', description: 'People I love', startsOn: null, endsOn: null, eraId: null, scoreWeight: 1, sensitive: true });
    expect(await screen.findByText('Friends added.')).toHaveAttribute('role', 'status');
    expect(screen.queryByRole('button', { name: 'Add area' })).not.toBeInTheDocument();
  });

  it('shows why the API refused an area, and keeps the form', async () => {
    const user = userEvent.setup();
    life.createArea.mockResolvedValue(refused('apiError_LIFE_AREA_NAME_TAKEN'));
    renderLife(<LifeOverviewPage t={t} />);

    await user.click(await screen.findByRole('button', { name: 'Add an area' }));
    await user.type(screen.getByLabelText('Name'), 'health');
    await user.click(screen.getByRole('button', { name: 'Add area' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('You already have an area with this name.');
    expect(screen.getByLabelText('Name')).toHaveValue('health');
  });

  it('edits, archives, restores and deletes an area', async () => {
    const user = userEvent.setup();
    renderLife(<LifeOverviewPage theme="light" t={t} />);

    await user.click(await screen.findByRole('button', { name: 'Edit Work' }));
    const name = screen.getByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'Career');
    await user.selectOptions(screen.getByLabelText('Weight in the life score'), '3');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(life.updateArea).toHaveBeenCalledWith(2, { name: 'Career', icon: null, color: null, description: null, startsOn: null, endsOn: null, eraId: null, scoreWeight: 3, sensitive: false });

    await user.click(screen.getByRole('button', { name: 'Archive Health' }));
    expect(life.updateArea).toHaveBeenLastCalledWith(1, { archived: true });
    await user.click(screen.getByRole('button', { name: 'Restore School' }));
    expect(life.updateArea).toHaveBeenLastCalledWith(3, { archived: false });

    await user.click(screen.getByRole('button', { name: 'Delete School' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Delete School?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(life.deleteArea).toHaveBeenCalledWith(3);
    await waitFor(() => expect(screen.getByText('School deleted.')).toBeInTheDocument());
  });

  it('moves an area with the arrow keys or by dragging, keeping archived ones in place', async () => {
    renderLife(<LifeOverviewPage t={t} />);

    const handle = await screen.findByRole('button', { name: 'Move Health' });
    expect(handle).toHaveAccessibleDescription('Use the up and down arrow keys to move it in the list.');
    fireEvent.keyDown(handle, { key: 'ArrowUp' });
    expect(life.reorderAreas).not.toHaveBeenCalled();
    fireEvent.keyDown(handle, { key: 'ArrowDown' });
    expect(life.reorderAreas).toHaveBeenCalledWith([2, 1, 3]);
    await waitFor(() => expect(screen.getByText('Health moved to position 2 of 2.')).toBeInTheDocument());

    const items = within(screen.getByRole('region', { name: 'Areas' })).getAllByRole('listitem');
    const dataTransfer = { setData: vi.fn(), effectAllowed: '' };
    fireEvent.dragStart(items[1]!, { dataTransfer });
    fireEvent.dragOver(items[0]!, { dataTransfer });
    fireEvent.drop(items[0]!, { dataTransfer });
    expect(life.reorderAreas).toHaveBeenLastCalledWith([2, 1, 3]);
    fireEvent.drop(items[0]!, { dataTransfer });
    expect(life.reorderAreas).toHaveBeenCalledTimes(2);
  });

  it('says when every area is archived, when the limit is reached and when they cannot be read', async () => {
    life.areas.mockResolvedValueOnce(ok({ areas: [old], limit: 50 }));
    const { unmount } = renderLife(<LifeOverviewPage t={t} />);
    expect(await screen.findByText(/No areas yet/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add from a template' })).toHaveAttribute('href', '/life/setup');
    unmount();

    life.areas.mockResolvedValueOnce(ok({ areas: [health, work], limit: 2 }));
    const full = renderLife(<LifeOverviewPage t={t} />);
    expect(await screen.findByText('You have 2 areas, the most you can have.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add an area' })).not.toBeInTheDocument();
    full.unmount();

    life.areas.mockResolvedValueOnce(refused('lifeLoadFailed')).mockResolvedValueOnce(ok({ areas: [health], limit: 50 }));
    renderLife(<LifeOverviewPage t={t} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: 'Health' })).toBeInTheDocument();
  });

  it('reports a refused move', async () => {
    life.reorderAreas.mockResolvedValue(refused('apiError_LIFE_ORDER_INVALID'));
    renderLife(<LifeOverviewPage t={t} />);
    fireEvent.keyDown(await screen.findByRole('button', { name: 'Move Work' }), { key: 'ArrowUp' });
    expect(await screen.findByRole('alert')).toHaveTextContent('The list changed elsewhere.');
  });
});
