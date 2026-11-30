import { BadGatewayException, BadRequestException, Injectable } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { assertEntryAiAllowed } from '@/common/diary-ai';
import { ConfigService } from '@/modules/config';
import { AiUsageService } from '@/modules/ai/ai-usage.service';
import { AiDiaryGateService } from '@/modules/ai/ai-diary-gate.service';
import { AiModelDefaultsService } from '@/modules/ai/ai-model-defaults.service';
import { resolveOpenRouterCredential } from '@/modules/ai/openrouter-credential.util';
import { AttachmentsService } from './attachments.service';
import type { AudioTranscriptionResponseDto } from './dto';

const MAX_AUDIO_SIZE = 5 * 1024 * 1024;

const AUDIO_FORMATS: Readonly<Record<string, string>> = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/wave': 'wav',
  'audio/x-wav': 'wav',
  'audio/webm': 'webm',
};

/** Whether an attachment of this type is a recording a transcript can be made of. */
export function isTranscribableAudio(mimetype: string): boolean {
  return Object.hasOwn(AUDIO_FORMATS, mimetype);
}

interface OpenRouterTranscriptionResponse {
  text?: unknown;
  usage?: unknown;
}

@Injectable()
export class AudioTranscriptionService {
  constructor(
    private readonly attachmentsService: AttachmentsService,
    private readonly configService: ConfigService,
    private readonly usageService: AiUsageService,
    private readonly diaryGate: AiDiaryGateService,
    private readonly modelDefaults: AiModelDefaultsService,
  ) {}

  /**
   * The recording's text, sent to the provider once and kept. The attachment's entry, or `diaryId` for a
   * recording no entry holds yet (a memoir answer being written), keeps it from the provider when its diary has
   * AI off, or asks each time and `consent` is not given; a recording with neither is transcribed as before.
   */
  async transcribe(
    userId: number,
    attachmentId: number,
    diaryId?: number,
    consent?: boolean,
  ): Promise<AudioTranscriptionResponseDto> {
    const attachment = await this.attachmentsService.getOwnedAttachment(userId, attachmentId);
    const format = AUDIO_FORMATS[attachment.mimetype];
    if (!format) {
      throw apiError(BadRequestException, 'ATTACHMENT_NOT_AUDIO');
    }

    if (attachment.transcript && attachment.transcribedAt) {
      return {
        transcript: attachment.transcript,
        transcribed_at: attachment.transcribedAt,
        cached: true,
      };
    }

    if (attachment.entry) {
      assertEntryAiAllowed(attachment.entry, consent);
    }
    await this.diaryGate.assertTextAiAllowed(userId, diaryId, consent);
    const credential = await resolveOpenRouterCredential(this.configService, userId);
    if (!credential) {
      throw apiError(BadRequestException, 'AI_KEY_NOT_CONFIGURED');
    }

    const model = await this.modelDefaults.modelFor('transcription');
    const audio = await this.attachmentsService.getFileBuffer(
      attachment.storedFilename,
      MAX_AUDIO_SIZE,
    );
    const response = await fetch('https://openrouter.ai/api/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${credential.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        input_audio: { data: audio.toString('base64'), format },
      }),
      signal: AbortSignal.timeout(60_000),
    }).catch(() => {
      throw apiError(BadGatewayException, 'TRANSCRIPTION_FAILED', 'Audio transcription provider is unavailable');
    });

    if (!response.ok) {
      throw apiError(BadGatewayException, 'TRANSCRIPTION_FAILED');
    }

    const payload = (await response.json().catch(() => {
      throw apiError(BadGatewayException, 'TRANSCRIPTION_FAILED', 'Audio transcription returned an invalid response');
    })) as OpenRouterTranscriptionResponse;
    const transcript = typeof payload.text === 'string' ? payload.text.trim() : '';
    if (!transcript) {
      throw apiError(BadGatewayException, 'TRANSCRIPTION_FAILED', 'Audio transcription returned no text');
    }

    await this.usageService.recordResponse({ userId, source: credential.source, task: 'transcription' }, model, payload);

    attachment.transcript = transcript;
    attachment.transcribedAt = new Date();
    await this.attachmentsService.save(attachment);

    return {
      transcript,
      transcribed_at: attachment.transcribedAt,
      cached: false,
    };
  }
}
