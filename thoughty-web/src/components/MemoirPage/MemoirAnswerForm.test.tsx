import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import MemoirAnswerForm from './MemoirAnswerForm';
import { getTranslation } from '../../utils/translations';
import { withFeatureFlags } from '../../test/featureFlags';

const attachmentsService = { uploadAttachment: vi.fn(), transcribeAttachment: vi.fn() };
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => attachmentsService }));
const memoirService = { followUps: vi.fn() };
vi.mock('../../hooks/useMemoirService', () => ({ useMemoirService: () => memoirService }));
// Interview mode on the writer's own model is tested in MemoirFollowUps.test.tsx
vi.mock('../../hooks/useLocalAiService', () => ({ useLocalAiService: () => ({}) }));
const deviceTranscribe = vi.hoisted(() => vi.fn());
vi.mock('../../services/speech/deviceTranscriber', () => ({ deviceTranscriber: { transcribe: deviceTranscribe } }));

const t = (key: string, params?: Record<string, string | number>) =>
  params ? `${key} ${Object.values(params).join(' ')}` : key;

class FakeMediaRecorder {
  static isTypeSupported = vi.fn((type: string) => type === 'audio/webm;codecs=opus');
  static instances: FakeMediaRecorder[] = [];
  state: 'inactive' | 'recording' = 'inactive';
  mimeType = 'audio/webm;codecs=opus';
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;

  constructor(public stream: MediaStream, public options: MediaRecorderOptions) {
    FakeMediaRecorder.instances.push(this);
  }

  start() {
    this.state = 'recording';
  }

  stop() {
    this.state = 'inactive';
    this.ondataavailable?.({ data: new Blob(['voice'], { type: 'audio/webm' }) });
    this.onstop?.();
  }
}

const track = { stop: vi.fn() };
const getUserMedia = vi.fn();

function renderForm(diaryId?: number) {
  const onSubmit = vi.fn().mockResolvedValue(true);
  const onCancel = vi.fn();
  render(<MemoirAnswerForm questionId="childhood-home" questionText="What was home like?" onSubmit={onSubmit} onCancel={onCancel} diaryId={diaryId} t={t} />);
  return { onSubmit, onCancel };
}

function chooseFile(file: File) {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [file] } });
}

describe('MemoirAnswerForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    FakeMediaRecorder.instances = [];
    getUserMedia.mockResolvedValue({ getTracks: () => [track] });
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder);
    Object.defineProperty(globalThis.navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
    URL.createObjectURL = vi.fn(() => 'blob:recording');
    URL.revokeObjectURL = vi.fn();
    attachmentsService.uploadAttachment.mockResolvedValue({ id: 31 });
    attachmentsService.transcribeAttachment.mockResolvedValue({ transcript: 'We lived by the harbour.', transcribed_at: '', cached: false });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('records an answer, releases the microphone, and saves the recording with the answer', async () => {
    const { onSubmit } = renderForm();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'memoirRecord' }));
    });
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(FakeMediaRecorder.instances[0]!.options).toEqual({ mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 32000 });
    expect(screen.getByRole('button', { name: /memoirStopRecording/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'memoirSaveAnswer' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /memoirStopRecording/ }));
    expect(track.stop).toHaveBeenCalled();
    expect(screen.getByText('memoirRecordingReady 0:00')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'memoirSaveAnswer' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ questionId: 'childhood-home', text: '', attachmentIds: [31] }));
    const uploaded = attachmentsService.uploadAttachment.mock.calls[0]![0] as File;
    expect(uploaded.name).toBe('memoir-answer.webm');
    expect(uploaded.type).toBe('audio/webm');
  });

  it('says which eras the answer’s day falls in and saves the era the memory belongs to', async () => {
    const eras = [
      { id: 3, name: 'University', emoji: '🎓', color: null, note: null, areaId: null, state: null, rating: null, startDate: '2010-09-01', endDate: '2014-06-30', createdAt: '', updatedAt: '' },
      { id: 4, name: 'Paris', emoji: null, color: null, note: null, areaId: null, state: null, rating: null, startDate: '2015-01-01', endDate: null, createdAt: '', updatedAt: '' },
      { id: 5, name: 'Remote work', emoji: null, color: null, note: null, areaId: null, state: null, rating: null, startDate: '2026-01-01', endDate: null, createdAt: '', updatedAt: '' },
    ];
    const onSubmit = vi.fn().mockResolvedValue(true);
    const en = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);
    render(<MemoirAnswerForm questionId="childhood-home" questionText="Home?" onSubmit={onSubmit} onCancel={vi.fn()} eras={eras} answerDate="2026-10-27" language="en" t={en} />);

    expect(screen.getByText('This answer is dated today, during Paris and Remote work.')).toBeInTheDocument();
    const select = screen.getByRole('combobox', { name: 'Life era this memory belongs to' });
    expect(select).toHaveAccessibleDescription('The answer is also tagged with the era’s name, so the tag filter finds it.');
    fireEvent.change(select, { target: { value: '3' } });
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Lectures in Lyon.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save answer' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ questionId: 'childhood-home', text: 'Lectures in Lyon.', eraId: 3 }));
  });

  it('offers no era choice before the writer has eras, nor a date line outside every era', () => {
    renderForm();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();

    const eras = [{ id: 3, name: 'University', emoji: null, color: null, note: null, areaId: null, state: null, rating: null, startDate: '2010-09-01', endDate: '2014-06-30', createdAt: '', updatedAt: '' }];
    render(<MemoirAnswerForm questionId="love-first" questionText="Love?" onSubmit={vi.fn()} onCancel={vi.fn()} eras={eras} answerDate="2026-10-27" t={t} />);
    expect(screen.getByRole('combobox', { name: 'memoirEraLabel' })).toHaveValue('');
    expect(screen.queryByText(/memoirEraToday/)).not.toBeInTheDocument();
  });

  it('stops recording on its own at the length limit', async () => {
    vi.useFakeTimers();
    renderForm();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'memoirRecord' }));
    });
    act(() => {
      vi.advanceTimersByTime(15 * 60 * 1000);
    });

    expect(FakeMediaRecorder.instances[0]!.state).toBe('inactive');
    expect(screen.getByText('memoirRecordingReady 15:00')).toBeInTheDocument();
  });

  it('explains when the microphone is refused and still allows uploading a recording', async () => {
    getUserMedia.mockRejectedValue(new Error('denied'));
    renderForm();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'memoirRecord' }));
    });

    expect(screen.getByRole('alert')).toHaveTextContent('memoirMicrophoneError');
    expect(screen.queryByRole('button', { name: 'memoirRecord' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'memoirUploadRecording' })).toBeEnabled();
  });

  it('turns an uploaded recording into editable text, uploading it only once', async () => {
    const { onSubmit } = renderForm(6);
    fireEvent.change(screen.getByLabelText('memoirYourAnswer'), { target: { value: 'First thoughts.' } });
    chooseFile(new File(['voice'], 'story.m4a', { type: 'audio/mp4' }));
    expect(screen.getByText('memoirRecordingReady story.m4a')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'memoirTranscribe' }));
    await waitFor(() => expect(screen.getByLabelText('memoirYourAnswer')).toHaveValue('First thoughts.\n\nWe lived by the harbour.'));
    // The memoir diary goes with it, so the server refuses the recording when that diary has AI off
    expect(attachmentsService.transcribeAttachment).toHaveBeenCalledWith(31, 6, undefined);

    fireEvent.click(screen.getByRole('button', { name: 'memoirSaveAnswer' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({
      questionId: 'childhood-home',
      text: 'First thoughts.\n\nWe lived by the harbour.',
      attachmentIds: [31],
    }));
    expect(attachmentsService.uploadAttachment).toHaveBeenCalledTimes(1);
  });

  it('rejects recordings over 5 MB and lets the writer remove a recording', () => {
    renderForm();
    chooseFile(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'long.mp3', { type: 'audio/mpeg' }));
    expect(screen.getByRole('alert')).toHaveTextContent('memoirRecordingTooLarge');

    chooseFile(new File(['voice'], 'short.mp3', { type: 'audio/mpeg' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'memoirDiscardRecording' }));
    expect(screen.queryByText(/memoirRecordingReady/)).not.toBeInTheDocument();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:recording');
  });

  it('reports failed uploads and transcriptions without losing the recording', async () => {
    const { onSubmit } = renderForm();
    chooseFile(new File(['voice'], 'story.ogg', { type: 'audio/ogg' }));

    attachmentsService.uploadAttachment.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: 'memoirSaveAnswer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('memoirUploadError');
    expect(onSubmit).not.toHaveBeenCalled();

    attachmentsService.uploadAttachment.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: 'memoirTranscribe' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('memoirUploadError'));

    attachmentsService.transcribeAttachment.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: 'memoirTranscribe' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('memoirTranscribeError'));
    expect(screen.getByText(/memoirRecordingReady/)).toBeInTheDocument();
  });

  it('hides recording where the browser cannot record', () => {
    vi.stubGlobal('MediaRecorder', undefined);
    const { onCancel } = renderForm();

    expect(screen.queryByRole('button', { name: 'memoirRecord' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'cancel' }));
    expect(onCancel).toHaveBeenCalled();
  });
  it.each([
    ['en', 'No captions available'],
    ['fr', 'Aucun sous-titre disponible'],
  ] as const)('gives the recording an empty caption track in the profile language (%s)', (language, label) => {
    render(
      <MemoirAnswerForm
        questionId="childhood-home"
        questionText="What was home like?"
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
        t={(key, params) => getTranslation(language, key, params)}
      />,
    );

    chooseFile(new File(['voice'], 'story.m4a', { type: 'audio/mp4' }));

    const captions = document.querySelector('audio track');
    expect(captions).toHaveAttribute('srclang', language);
    expect(captions).toHaveAttribute('label', label);
  });

  it('puts a follow-up question at the end of the answer, with the caret below it', async () => {
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { callback(0); return 0; });
    memoirService.followUps.mockResolvedValue({ data: { questions: ['What song did she sing?'] }, error: null });
    const { onSubmit } = renderForm();
    const field = screen.getByLabelText('memoirYourAnswer') as HTMLTextAreaElement;
    fireEvent.change(field, { target: { value: 'My grandmother sang in the kitchen.  ' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'memoirFollowUpsAsk' }));
    });
    fireEvent.click(screen.getByRole('button', { name: 'memoirFollowUpsUseLabel What song did she sing?' }));

    const expected = 'My grandmother sang in the kitchen.\n\n**What song did she sing?**\n\n';
    expect(field).toHaveValue(expected);
    expect(field).toHaveFocus();
    expect(field.selectionStart).toBe(expected.length);
    fireEvent.click(screen.getByRole('button', { name: 'memoirSaveAnswer' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ questionId: 'childhood-home', text: expected.trim() }));
  });

  it('leaves interview mode out while AI is switched off', () => {
    render(<MemoirAnswerForm questionId="childhood-home" questionText="What was home like?" onSubmit={vi.fn()} onCancel={vi.fn()} t={t} />, {
      wrapper: withFeatureFlags({ ai: false }),
    });

    expect(screen.queryByRole('group', { name: 'memoirFollowUpsTitle' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'memoirSaveAnswer' })).toBeInTheDocument();
  });

  it('offers neither interview mode nor transcription when the memoir diary has AI off', () => {
    render(<MemoirAnswerForm questionId="childhood-home" questionText="What was home like?" onSubmit={vi.fn()} onCancel={vi.fn()} aiMode="off" t={t} />);
    chooseFile(new File(['voice'], 'story.m4a', { type: 'audio/mp4' }));

    expect(screen.getByText('memoirRecordingReady story.m4a')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'memoirTranscribe' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'memoirFollowUpsTitle' })).not.toBeInTheDocument();
  });

  it('transcribes a recording on this device as soon as it is chosen on the writer’s own model, uploading nothing for it', async () => {
    let finish: (result: unknown) => void = () => undefined;
    deviceTranscribe.mockImplementationOnce((_file: File, { onProgress }: { onProgress: (step: unknown) => void }) => {
      onProgress({ phase: 'downloading', loaded: 20_000_000, total: 80_000_000 });
      return new Promise((resolve) => {
        finish = resolve;
      });
    });
    render(<MemoirAnswerForm questionId="childhood-home" questionText="What was home like?" onSubmit={vi.fn()} onCancel={vi.fn()} aiMode="local" language="fr" t={t} />);
    const file = new File(['voice'], 'story.m4a', { type: 'audio/mp4' });
    chooseFile(file);

    expect(screen.getByRole('group', { name: 'memoirFollowUpsTitle' })).toBeInTheDocument();
    expect(await screen.findByText('deviceSpeechDownloading 20 80')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'deviceSpeechDownloadLabel' })).toHaveAttribute('value', '20000000');
    expect(deviceTranscribe).toHaveBeenCalledWith(file, expect.objectContaining({ language: 'fr' }));
    await act(async () => finish({ text: 'Nous jouions aux billes.', problem: null }));
    await waitFor(() => expect(screen.getByLabelText('memoirYourAnswer')).toHaveValue('Nous jouions aux billes.'));
    expect(screen.queryByText('deviceSpeechDownloading 20 80')).not.toBeInTheDocument();
    expect(deviceTranscribe).toHaveBeenCalledTimes(1);
    expect(attachmentsService.uploadAttachment).not.toHaveBeenCalled();
    expect(attachmentsService.transcribeAttachment).not.toHaveBeenCalled();
  });

  it('says why a recording gave no text on this device, and transcribes it again on request', async () => {
    deviceTranscribe
      .mockResolvedValueOnce({ text: null, problem: 'deviceSpeechUnsupported' })
      .mockResolvedValueOnce({ text: '', problem: null })
      .mockResolvedValueOnce({ text: 'We played marbles.', problem: null });
    render(<MemoirAnswerForm questionId="childhood-home" questionText="What was home like?" onSubmit={vi.fn()} onCancel={vi.fn()} aiMode="local" t={t} />);
    chooseFile(new File(['voice'], 'story.m4a', { type: 'audio/mp4' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('deviceSpeechUnsupported');
    fireEvent.click(screen.getByRole('button', { name: 'memoirTranscribe' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('deviceSpeechNoWords'));
    fireEvent.click(screen.getByRole('button', { name: 'memoirTranscribe' }));
    await waitFor(() => expect(screen.getByLabelText('memoirYourAnswer')).toHaveValue('We played marbles.'));
  });

  it('adds nothing from a recording discarded while it was being transcribed', async () => {
    let finish: (result: unknown) => void = () => undefined;
    deviceTranscribe.mockImplementationOnce(() => new Promise((resolve) => {
      finish = resolve;
    }));
    render(<MemoirAnswerForm questionId="childhood-home" questionText="What was home like?" onSubmit={vi.fn()} onCancel={vi.fn()} aiMode="local" t={t} />);
    chooseFile(new File(['voice'], 'story.m4a', { type: 'audio/mp4' }));
    await waitFor(() => expect(deviceTranscribe).toHaveBeenCalled());

    fireEvent.click(screen.getByRole('button', { name: 'memoirDiscardRecording' }));
    await act(async () => finish({ text: 'Too late', problem: null }));
    expect(screen.getByLabelText('memoirYourAnswer')).toHaveValue('');
  });
});
