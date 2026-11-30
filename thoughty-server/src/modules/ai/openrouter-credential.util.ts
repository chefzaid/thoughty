import { ForbiddenException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import type { AiCredentialSource } from '@/database/entities';
import type { ConfigService } from '@/modules/config';
import { AI_ACCESS_DISABLED_SETTING, OPENROUTER_API_KEY_SETTING } from '@/modules/config/config.service';

export interface ResolvedOpenRouterCredential {
  apiKey: string;
  source: AiCredentialSource;
}

/**
 * The key an AI call for the writer goes out with: their own, else the deployment's; null when there is neither.
 * Every call to the AI provider for a writer gets its key here, so this is where an admin turning AI off for the
 * writer (Admin › AI access) takes effect, for every AI route and for auto-tagging on save alike: `403
 * AI_ACCESS_DISABLED`, whichever key they would have used. Read on each call, so turning it off or on works at once.
 */
export async function resolveOpenRouterCredential(
  configService: Pick<ConfigService, 'getDecryptedConfig'>,
  userId: number,
): Promise<ResolvedOpenRouterCredential | null> {
  if (await isAiAccessDisabled(configService, userId)) {
    throw apiError(ForbiddenException, 'AI_ACCESS_DISABLED');
  }
  const personalKey = await configService.getDecryptedConfig(userId, OPENROUTER_API_KEY_SETTING);
  if (personalKey?.startsWith('sk-or-v1-')) {
    return { apiKey: personalKey, source: 'personal' };
  }

  const serverKey = process.env.OPENROUTER_API_KEY?.trim() ?? '';
  return serverKey ? { apiKey: serverKey, source: 'server' } : null;
}

/** Whether an admin turned AI off for the writer. */
export async function isAiAccessDisabled(
  configService: Pick<ConfigService, 'getDecryptedConfig'>,
  userId: number,
): Promise<boolean> {
  return Boolean(await configService.getDecryptedConfig(userId, AI_ACCESS_DISABLED_SETTING));
}
