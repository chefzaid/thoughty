import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AiTaskModel } from '../../services/api';
import { getTranslation } from '../../utils/translations';
import AdminAiModelsPage from './AdminAiModelsPage';

const services = { listModels: vi.fn(), setModel: vi.fn(), clearModel: vi.fn() };

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services,
}));

const task = (overrides: Partial<AiTaskModel> = {}): AiTaskModel => ({
  task: 'chat',
  model: 'openai/gpt-4o-mini',
  source: 'environment',
  environmentModel: 'openai/gpt-4o-mini',
  environmentVariable: 'OPENROUTER_TAG_MODEL',
  writerChoice: true,
  override: null,
  ...overrides,
});
const overridden = task({
  model: 'anthropic/claude-3.5-haiku',
  source: 'override',
  override: { model: 'anthropic/claude-3.5-haiku', updatedAt: '2026-11-30T09:00:00.000Z', updatedBy: 'owner' },
});

function renderPage(language: 'en' | 'fr' = 'en', theme: 'light' | 'dark' = 'dark') {
  return render(<AdminAiModelsPage theme={theme} language={language} t={(key, params) => getTranslation(language, key, params)} />);
}

describe('AdminAiModelsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    services.listModels.mockResolvedValue({
      data: {
        tasks: [task(), task({ task: 'embedding', model: 'openai/text-embedding-3-small', source: 'default', environmentVariable: null, writerChoice: false })],
        cacheSeconds: 30,
      },
      error: null,
    });
    services.setModel.mockResolvedValue({ data: overridden, error: null });
    services.clearModel.mockResolvedValue({ data: task(), error: null });
  });

  it('shows each task with the model in effect and where it comes from', async () => {
    renderPage();

    const chat = await screen.findByRole('listitem', { name: 'Chat' });
    expect(within(chat).getByText('From OPENROUTER_TAG_MODEL')).toBeInTheDocument();
    expect(within(chat).getByText('openai/gpt-4o-mini')).toBeInTheDocument();
    expect(within(chat).getByText(/A writer’s own model for this task/)).toBeInTheDocument();
    expect(within(chat).queryByRole('button', { name: 'Clear override' })).not.toBeInTheDocument();
    const embedding = screen.getByRole('listitem', { name: 'Search by meaning' });
    expect(within(embedding).getByText('Built-in default')).toBeInTheDocument();
    expect(within(embedding).getByText('Writers cannot choose their own model for this task.')).toBeInTheDocument();
    expect(screen.getByText(/within 30 seconds/)).toBeInTheDocument();
  });

  it('checks the id’s form, saves an override and clears it', async () => {
    renderPage();
    const chat = await screen.findByRole('listitem', { name: 'Chat' });
    const field = within(chat).getByRole('textbox', { name: 'Model id for Chat' });

    fireEvent.change(field, { target: { value: 'gpt-4o' } });
    fireEvent.click(within(chat).getByRole('button', { name: 'Save' }));
    expect(within(chat).getByRole('alert')).toHaveTextContent('Enter an OpenRouter model id');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(services.setModel).not.toHaveBeenCalled();

    fireEvent.change(field, { target: { value: ' anthropic/claude-3.5-haiku ' } });
    expect(within(chat).queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.click(within(chat).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(services.setModel).toHaveBeenCalledWith('chat', 'anthropic/claude-3.5-haiku'));
    expect(await screen.findByRole('status')).toHaveTextContent('Chat now uses anthropic/claude-3.5-haiku.');
    expect(within(chat).getByText('Admin override')).toBeInTheDocument();
    expect(within(chat).getByText(/Set by owner on/)).toHaveTextContent('Without the override: openai/gpt-4o-mini');
    expect(field).toHaveValue('');

    fireEvent.click(within(chat).getByRole('button', { name: 'Clear override' }));
    await waitFor(() => expect(services.clearModel).toHaveBeenCalledWith('chat'));
    expect(await screen.findByText('Chat is back on openai/gpt-4o-mini.')).toBeInTheDocument();
  });

  it('says what the API refused, and an override whose admin is gone', async () => {
    services.listModels.mockResolvedValueOnce({
      data: { tasks: [{ ...overridden, override: { ...overridden.override!, updatedBy: null } }], cacheSeconds: 30 },
      error: null,
    });
    services.clearModel.mockResolvedValue({ data: null, error: 'apiError_ADMIN_AI_MODEL_NOT_OVERRIDDEN' });
    renderPage('fr', 'light');
    const chat = await screen.findByRole('listitem', { name: 'Discussion' });
    expect(within(chat).getByText(/^Choisi le/)).toBeInTheDocument();

    fireEvent.click(within(chat).getByRole('button', { name: 'Effacer le choix' }));
    expect(await within(chat).findByRole('alert')).toHaveTextContent('Cette tâche n’a pas de remplacement à effacer');
  });

  it('offers to try again when the tasks cannot be loaded, and falls back to a generic message', async () => {
    services.listModels.mockResolvedValueOnce({ data: null, error: 'apiError_ADMIN_ONLY' });
    services.setModel.mockResolvedValue({ data: null, error: null });
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Only an admin can do this.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    const chat = await screen.findByRole('listitem', { name: 'Chat' });
    fireEvent.change(within(chat).getByRole('textbox'), { target: { value: 'a/b' } });
    fireEvent.click(within(chat).getByRole('button', { name: 'Save' }));
    expect(await within(chat).findByRole('alert')).toHaveTextContent('The model could not be saved.');
  });
});
