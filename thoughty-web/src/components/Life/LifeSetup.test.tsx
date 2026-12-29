import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FeatureFlagsContext } from '../FeatureFlags/featureFlags';
import LifeOverviewPage from './LifeOverviewPage';
import LifeSetupPage from './LifeSetupPage';
import { area, lifeServiceMock, ok, refused, renderLife, t, templateCatalog } from './life.test-helpers';

const service = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));

let life: ReturnType<typeof lifeServiceMock>;
const applied = { areaIds: [1], subAreaIds: [4], metricIds: [6, 7, 8], scaleIds: [], logIds: [], keptAreas: 0, keptMetrics: 0, keptLogs: 0 };

const renderPages = (path: string) => renderLife(
  <Routes>
    <Route path="/life" element={<LifeOverviewPage t={t} />} />
    <Route path="/life/setup" element={<LifeSetupPage t={t} />} />
  </Routes>,
  path,
);

describe('Life tracking setup', () => {
  beforeEach(() => {
    life = lifeServiceMock();
    service.current = life;
    life.areas.mockResolvedValue(ok({ areas: [], limit: 50 }));
    life.templates.mockResolvedValue(ok(templateCatalog()));
    life.applyTemplate.mockResolvedValue(ok(applied));
    life.undoTemplate.mockResolvedValue(ok({ removedAreas: 1, removedSubAreas: 1, removedMetrics: 3, removedScales: 0, removedLogs: 0, keptMetrics: 0, keptLogs: 0 }));
  });

  afterEach(() => vi.clearAllMocks());

  it('walks a writer with nothing set up from a template to its metrics, theirs added, then applies and undoes it', async () => {
    const user = userEvent.setup();
    renderLife(<LifeOverviewPage t={t} />);

    expect(await screen.findByRole('heading', { level: 2, name: 'Choose where to start' })).toBeInTheDocument();
    expect(life.templates).toHaveBeenCalledWith('en');
    await user.click(screen.getByRole('button', { name: 'Next: choose the metrics' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a template, or choose the areas yourself.');

    await user.click(screen.getByRole('radio', { name: /Life basics/ }));
    await user.click(screen.getByRole('button', { name: 'Next: choose the metrics' }));
    const title = screen.getByRole('heading', { level: 2, name: 'Choose the metrics' });
    expect(title).toHaveFocus();
    const lifeArea = screen.getByRole('group', { name: /Life/ });
    expect(within(lifeArea).getByRole('checkbox', { name: /Happiness/ })).toBeChecked();
    const general = within(lifeArea).getByRole('checkbox', { name: /General/ });
    expect(general).not.toBeChecked();
    expect(general.closest('label')).toHaveTextContent('Outlook · Rating 1–5 · Yearly · Higher is better');
    await user.click(general);

    const add = within(lifeArea).getByRole('button', { name: 'Add your own metric to Life' });
    await user.click(add);
    expect(within(lifeArea).getByRole('alert')).toHaveTextContent('Give your metric a name.');
    await user.type(within(lifeArea).getByLabelText('Your own metric'), 'happiness{Enter}');
    expect(within(lifeArea).getByRole('alert')).toHaveTextContent('This area already has a metric with this name.');
    await user.clear(within(lifeArea).getByLabelText('Your own metric'));
    await user.type(within(lifeArea).getByLabelText('Your own metric'), 'Gratitude');
    await user.selectOptions(within(lifeArea).getByLabelText('Type'), 'number');
    await user.selectOptions(within(lifeArea).getByLabelText('Tracked'), 'year');
    await user.click(add);
    const own = within(lifeArea).getByRole('checkbox', { name: /Gratitude/ });
    expect(own.closest('label')).toHaveTextContent('Gratitude your ownNumber · Yearly · Higher is better');
    expect(screen.getByText('Chosen: 1 area, 3 metrics.')).toBeInTheDocument();
    await user.type(within(lifeArea).getByLabelText('Your own metric'), 'Calm{Enter}');
    await user.click(within(lifeArea).getByRole('checkbox', { name: /Calm/ }));
    expect(within(lifeArea).queryByRole('checkbox', { name: /Calm/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Start tracking' }));
    expect(life.applyTemplate).toHaveBeenCalledWith({
      language: 'en',
      areas: [{ key: 'life', metrics: ['happiness', 'outlook-general'], newMetrics: [{ name: 'Gratitude', type: 'number', frequency: 'year' }] }],
    });
    expect(await screen.findByText('Added: 1 area, 3 metrics.')).toBeInTheDocument();
    expect(screen.queryByText(/Already yours/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(life.undoTemplate).toHaveBeenCalledWith(applied);
    expect(await screen.findByText('The template was taken back.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByText('The template was taken back.')).not.toBeInTheDocument();
  });

  it('lets the writer pick the areas, go back with the choice kept, and leave an area empty', async () => {
    const user = userEvent.setup();
    renderLife(<LifeOverviewPage t={t} />);

    await user.click(await screen.findByRole('radio', { name: /Choose the areas myself/ }));
    await user.click(screen.getByRole('button', { name: 'Next: choose the metrics' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Choose at least one area.');
    await user.click(screen.getByRole('checkbox', { name: /Work/ }));
    await user.click(screen.getByRole('button', { name: 'Next: choose the metrics' }));
    const work = screen.getByRole('group', { name: /Work/ });
    expect(within(work).getByRole('checkbox', { name: /Pay/ }).closest('label')).toHaveTextContent('Number · € · 0– · Monthly');
    await user.click(within(work).getByRole('checkbox', { name: /Stress/ }));
    await user.click(within(work).getByRole('checkbox', { name: /Pay/ }));
    // Its log is chosen with it, and can be left out too
    const projects = within(work).getByRole('checkbox', { name: /Projects/ });
    expect(projects).toBeChecked();
    expect(projects.closest('label')).toHaveTextContent('Projects logClient');
    expect(screen.getByText('Chosen: 1 area, 0 metrics. And 1 log.')).toBeInTheDocument();
    await user.click(projects);
    expect(within(work).getByText('No metric chosen: the area is added empty.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Choose where to start' })).toHaveFocus();
    expect(screen.getByRole('checkbox', { name: /Work/ })).toBeChecked();
    await user.click(screen.getByRole('checkbox', { name: /Work/ }));
    await user.click(screen.getByRole('radio', { name: /The full example/ }));
    expect(screen.queryByRole('checkbox', { name: /Work/ })).not.toBeInTheDocument();
  });

  it('says when the templates cannot be read or applied', async () => {
    const user = userEvent.setup();
    life.templates.mockResolvedValueOnce(refused('lifeLoadFailed'));
    life.applyTemplate.mockResolvedValueOnce(refused('apiError_LIFE_AREA_LIMIT_REACHED'));
    renderLife(<LifeOverviewPage t={t} />);

    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    await user.click(await screen.findByRole('radio', { name: /The full example/ }));
    await user.click(screen.getByRole('button', { name: 'Next: choose the metrics' }));
    await user.click(screen.getByRole('button', { name: 'Start tracking' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('You have reached the most areas you can have.');
    expect(screen.getByRole('button', { name: 'Start tracking' })).toBeEnabled();
  });

  it('adds a template from /life/setup to a writer’s areas, saying which are merged, then reports it on the overview', async () => {
    const user = userEvent.setup();
    life.areas.mockResolvedValue(ok({ areas: [area({ name: 'WORK' })], limit: 50 }));
    life.applyTemplate.mockResolvedValue(ok({ ...applied, keptAreas: 1, keptMetrics: 2 }));
    renderPages('/life/setup');

    expect(await screen.findByRole('heading', { level: 1, name: 'Add from a template' })).toBeInTheDocument();
    await user.click(await screen.findByRole('radio', { name: /Choose the areas myself/ }));
    expect(screen.getByRole('checkbox', { name: /Work/ }).closest('label')).toHaveTextContent('You have this area: only its missing metrics are added.');
    await user.click(screen.getByRole('radio', { name: /The full example/ }));
    await user.click(screen.getByRole('button', { name: 'Next: choose the metrics' }));
    expect(within(screen.getByRole('group', { name: /Work/ })).getByText(/You have this area/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start tracking' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Life tracking' })).toBeInTheDocument();
    expect(screen.getByText('Added: 1 area, 3 metrics.')).toBeInTheDocument();
    expect(screen.getByText('Already yours and kept as they were: 1 area, 2 metrics.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add from a template' })).toHaveAttribute('href', '/life/setup');
  });

  it('goes back to the overview from /life/setup, and says when the areas cannot be read', async () => {
    const user = userEvent.setup();
    life.areas.mockResolvedValueOnce(refused('lifeLoadFailed')).mockResolvedValue(ok({ areas: [area()], limit: 50 }));
    renderPages('/life/setup');

    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Life tracking' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Add from a template' }));
    await user.click(await screen.findByRole('button', { name: 'All areas' }));
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Life tracking' })).toBeInTheDocument());
  });

  it('keeps metrics with values when undoing, says when it cannot, and offers no undo when nothing was created', async () => {
    const user = userEvent.setup();
    life.undoTemplate.mockResolvedValueOnce(refused('lifeSetupUndoFailed')).mockResolvedValueOnce(ok({ removedAreas: 0, removedSubAreas: 0, removedMetrics: 1, removedScales: 0, removedLogs: 0, keptMetrics: 2, keptLogs: 0 }));
    renderLife(<LifeOverviewPage t={t} />);
    await user.click(await screen.findByRole('radio', { name: /Life basics/ }));
    await user.click(screen.getByRole('button', { name: 'Next: choose the metrics' }));
    await user.click(screen.getByRole('button', { name: 'Start tracking' }));

    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This could not be undone. Try again.');
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('The template was taken back. 2 metrics with values recorded since were kept.')).toBeInTheDocument();
  });

  it('offers no undo when a template only met what the writer had', async () => {
    life.areas.mockResolvedValue(ok({ areas: [area({ name: 'Life' })], limit: 50 }));
    life.applyTemplate.mockResolvedValue(ok({ areaIds: [], subAreaIds: [], metricIds: [], scaleIds: [], logIds: [], keptAreas: 1, keptMetrics: 1, keptLogs: 0 }));
    const user = userEvent.setup();
    renderPages('/life/setup');
    await user.click(await screen.findByRole('radio', { name: /Life basics/ }));
    await user.click(screen.getByRole('button', { name: 'Next: choose the metrics' }));
    await user.click(screen.getByRole('button', { name: 'Start tracking' }));
    expect(await screen.findByText('Added: 0 areas, 0 metrics.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });

  it('suggests areas and metrics from a short description with AI, lets the writer review them, and hides the helper when AI is off', async () => {
    const user = userEvent.setup();
    life.suggestLifeSetup.mockResolvedValueOnce({
      data: [{
        key: 'life',
        metrics: ['happiness'],
        logs: [],
        newMetrics: [{ name: 'Gratitude', type: 'rating', frequency: 'day' }],
      }],
      refusal: null,
    });
    renderLife(<LifeOverviewPage t={t} />);

    const description = await screen.findByLabelText('Or describe your life and goals (AI)');
    await user.type(description, 'short');
    await user.click(screen.getByRole('button', { name: 'Suggest areas & metrics' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Write a few more words about your life or goals');
    expect(life.suggestLifeSetup).not.toHaveBeenCalled();

    await user.clear(description);
    await user.type(description, 'Focus on daily happiness and gratitude.');
    await user.click(screen.getByRole('button', { name: 'Suggest areas & metrics' }));

    expect(life.suggestLifeSetup).toHaveBeenCalledWith('Focus on daily happiness and gratitude.', 'en');
    expect(await screen.findByRole('heading', { level: 2, name: 'Choose the metrics' })).toBeInTheDocument();
    const lifeArea = screen.getByRole('group', { name: /Life/ });
    expect(within(lifeArea).getByRole('checkbox', { name: /Happiness/ })).toBeChecked();
    expect(within(lifeArea).getByRole('checkbox', { name: /Gratitude/ })).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Start tracking' }));
    expect(life.applyTemplate).toHaveBeenCalledWith({
      language: 'en',
      areas: [{
        key: 'life',
        metrics: ['happiness'],
        newMetrics: [{ name: 'Gratitude', type: 'rating', frequency: 'day' }],
      }],
    });

    // Hidden when AI feature flag is off
    renderLife(
      <FeatureFlagsContext.Provider value={{ ai: false }}>
        <LifeOverviewPage t={t} />
      </FeatureFlagsContext.Provider>,
    );
    await screen.findAllByRole('heading', { level: 2, name: 'Choose where to start' });
    expect(screen.queryAllByLabelText('Or describe your life and goals (AI)')).toHaveLength(0);
  });
});
