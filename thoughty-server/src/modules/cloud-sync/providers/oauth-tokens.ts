import type { Logger } from '@nestjs/common';
import { cloudFetch as fetch } from './cloud-operation';
import type { CloudTokens } from './cloud-provider.interface';
import { providerFailure } from './provider-failure';

interface OAuthClientOptions {
  readonly providerName: string;
  readonly tokenUrl: string;
  readonly clientId: string;
  readonly clientSecret: string;
  /** Fallback TTL in seconds when the provider omits `expires_in`. */
  readonly defaultExpiresInSeconds?: number;
}

export interface OAuthCodeExchangeOptions extends OAuthClientOptions {
  readonly code: string;
  readonly redirectUri: string;
}

export interface OAuthTokenRefreshOptions extends OAuthClientOptions {
  readonly refreshToken: string;
  /** Keep a rotated `refresh_token` returned by the provider instead of always reusing the existing one. */
  readonly keepReturnedRefreshToken?: boolean;
}

interface OAuthTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
}

function computeExpiresAt(expiresIn: number | undefined, defaultSeconds: number | undefined): number {
  const seconds = defaultSeconds !== undefined ? expiresIn || defaultSeconds : (expiresIn as number);
  return Date.now() + seconds * 1000;
}

async function postOAuthTokenRequest(
  logger: Logger,
  providerName: string,
  tokenUrl: string,
  params: Record<string, string>,
  operation: 'token exchange' | 'token refresh',
  failureKind: 'code_exchange' | 'token_refresh',
): Promise<OAuthTokenResponse> {
  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params),
  });

  if (!response.ok) {
    throw await providerFailure(logger, providerName, operation, response, failureKind);
  }

  return (await response.json()) as OAuthTokenResponse;
}

export async function exchangeOAuthCode(
  logger: Logger,
  options: OAuthCodeExchangeOptions,
): Promise<CloudTokens> {
  const data = await postOAuthTokenRequest(
    logger,
    options.providerName,
    options.tokenUrl,
    {
      code: options.code,
      client_id: options.clientId,
      client_secret: options.clientSecret,
      redirect_uri: options.redirectUri,
      grant_type: 'authorization_code',
    },
    'token exchange',
    'code_exchange',
  );

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token as string,
    expiresAt: computeExpiresAt(data.expires_in, options.defaultExpiresInSeconds),
  };
}

export async function refreshOAuthToken(
  logger: Logger,
  options: OAuthTokenRefreshOptions,
): Promise<CloudTokens> {
  const data = await postOAuthTokenRequest(
    logger,
    options.providerName,
    options.tokenUrl,
    {
      refresh_token: options.refreshToken,
      client_id: options.clientId,
      client_secret: options.clientSecret,
      grant_type: 'refresh_token',
    },
    'token refresh',
    'token_refresh',
  );

  return {
    accessToken: data.access_token,
    refreshToken: options.keepReturnedRefreshToken ? data.refresh_token || options.refreshToken : options.refreshToken,
    expiresAt: computeExpiresAt(data.expires_in, options.defaultExpiresInSeconds),
  };
}
