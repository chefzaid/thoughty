import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { nodeBlobClass } from '../../test/nodeBlob';
import { area, lifeServiceMock, ok, refused, renderLife, t } from './life.test-helpers';
import LifeTemplateFiles from './LifeTemplateFiles';

const service = vi.hoisted(() => ({ current: null as unknown }));
const downloadBlob = vi.hoisted(() => vi.fn());
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service.current }));
vi.mock('../../utils/downloadFile', () => ({ downloadBlob }));

const file = { format: 'thoughty-life-template', version: 1, areas: [{ name: 'Work', icon: '💼', color: null, description: null, subAreas: [], metrics: [], logs: [] }] };
const added = { areaIds: [3], subAreaIds: [], metricIds: [], scaleIds: [], logIds: [], keptAreas: 0, keptMetrics: 0, keptLogs: 0 };
let life: ReturnType<typeof lifeServiceMock> & { templateFile: ReturnType<typeof vi.fn>; importTemplateFile: ReturnType<typeof vi.fn> };
let NodeBlob: typeof Blob;

/** A file as the file chooser gives it, readable as text. */
const chosen = (name: string, content: string) => Object.assign(new NodeBlob([content], { type: 'application/json' }), { name });

describe('LifeTemplateFiles', () => {
  beforeAll(async () => {
    NodeBlob = await nodeBlobClass();
  });

  beforeEach(() => {
    life = Object.assign(lifeServiceMock(), { templateFile: vi.fn().mockResolvedValue(ok(file)), importTemplateFile: vi.fn().mockResolvedValue(ok(added)) });
    service.current = life;
    downloadBlob.mockReset();
  });

  it('downloads an area, a single log on its own, or every tracked area as a template file', async () => {
    const user = userEvent.setup();
    life.inputs.mockResolvedValue(ok({
      metrics: [],
      logs: [{ id: 9, areaId: 2, name: 'Trips', icon: '🧳', position: 0, archived: false, itemCount: 0, fields: [] }],
    }));
    renderLife(<LifeTemplateFiles areas={[area({ id: 1, name: 'Health' }), area({ id: 2, name: 'Work', icon: '💼' })]} onImported={vi.fn()} t={t} />);

    await user.click(screen.getByRole('button', { name: 'Download the template file' }));
    expect(life.templateFile).toHaveBeenCalledWith(null);
    expect(downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'thoughty-template-life-tracking.json');
    expect(await screen.findByText('The template file is downloaded.')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Save as a file'), '💼 Work');
    await user.click(screen.getByRole('button', { name: 'Download the template file' }));
    expect(life.templateFile).toHaveBeenLastCalledWith(2);
    expect(downloadBlob).toHaveBeenLastCalledWith(expect.any(Blob), 'thoughty-template-work.json');

    await user.selectOptions(screen.getByLabelText('Save as a file'), 'Work › 🧳 Trips');
    await user.click(screen.getByRole('button', { name: 'Download the template file' }));
    expect(life.templateFile).toHaveBeenLastCalledWith(null, 9);
    expect(downloadBlob).toHaveBeenLastCalledWith(expect.any(Blob), 'thoughty-template-trips.json');
  });

  it('adds a template file it is given and goes on with what it added, refusing what is not one', async () => {
    const onImported = vi.fn();
    renderLife(<LifeTemplateFiles areas={[]} onImported={onImported} t={t} />);
    const input = screen.getByLabelText('Add from a template file');

    fireEvent.change(input, { target: { files: [chosen('notes.json', '{"hello": 1}')] } });
    expect(await screen.findByRole('alert')).toHaveTextContent('This is not a Thoughty template file.');
    fireEvent.change(input, { target: { files: [chosen('broken.json', '{')] } });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('This is not a Thoughty template file.'));
    expect(life.importTemplateFile).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { files: [chosen('work.json', JSON.stringify(file))] } });
    await waitFor(() => expect(onImported).toHaveBeenCalledWith(added));
    expect(life.importTemplateFile).toHaveBeenCalledWith(file);

    life.importTemplateFile.mockResolvedValue(refused('lifeTemplateFileImportFailed'));
    fireEvent.change(input, { target: { files: [chosen('work.json', JSON.stringify(file))] } });
    expect(await screen.findByRole('alert')).toHaveTextContent('The template file could not be added.');
  });
});
