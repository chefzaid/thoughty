import type { Page } from "@playwright/test";
import type { MockAppState } from "./mockApp.shared";
import { fulfillApiError, fulfillJson, type RouteContext } from "./mockApp.route-utils";
import { handleCloudSyncRoutes } from "./mockApp.routes.cloud-sync";
import { handleAiCredentialRoutes } from "./mockApp.routes.ai-credentials";
import { handleEntriesRoutes } from "./mockApp.routes.entries";
import { handleIoRoutes } from "./mockApp.routes.io";
import { handleIoArchiveRoutes } from "./mockApp.routes.io-archive";
import { handleBookRoutes } from "./mockApp.routes.books";
import { handleReferenceRoutes } from "./mockApp.routes.reference";
import { handleDiaryRoutes } from "./mockApp.routes.diaries";
import { handleEntryDiaryRoutes } from "./mockApp.routes.entry-diaries";
import { handleSharedDiaryRoutes } from "./mockApp.routes.shared-diaries";
import { handleSocialRoutes } from "./mockApp.routes.social";
import { handleMemoirRoutes } from "./mockApp.routes.memoir";
import { handleAppImportRoutes } from "./mockApp.routes.app-import";
import { handleReviewRoutes } from "./mockApp.routes.review";
import { handleRecycleBinRoutes } from "./mockApp.routes.recycle-bin";
import { handleSavedSearchRoutes } from "./mockApp.routes.saved-searches";
import { handleCalendarRoutes } from "./mockApp.routes.calendar";
import { handleOpenTaskRoutes } from "./mockApp.routes.open-tasks";
import { handleRandomEntryRoutes } from "./mockApp.routes.random-entry";
import { handleComfortReadsRoutes } from "./mockApp.routes.comfort-reads";
import { handleReaderRoutes } from "./mockApp.routes.reader";
import { handleEntryChatRoutes } from "./mockApp.routes.entry-chat";
import { handleLifeEraRoutes } from "./mockApp.routes.life-eras";
import { handleLifeRoutes } from "./mockApp.routes.life";
import { handleCalendarEventRoutes } from "./mockApp.routes.calendar-events";
import { handleOptInEmailRoutes } from "./mockApp.routes.opt-in-emails";
import { handleDiaryReminderRoutes } from "./mockApp.routes.diary-reminders";
import { handleWritersCalendarRoutes } from "./mockApp.routes.writers-calendar";
import { handlePeopleRoutes } from "./mockApp.routes.people";
import { handleTimeCapsuleRoutes } from "./mockApp.routes.time-capsules";
import { handleRereadReminderRoutes } from "./mockApp.routes.reread-reminders";
import { handleAttachmentRoutes } from "./mockApp.routes.attachments";
import { handleShareLinkRoutes } from "./mockApp.routes.share-links";
import { handleAccessTokenRoutes } from "./mockApp.routes.access-tokens";
import { handlePushDeviceRoutes } from "./mockApp.routes.push-devices";
import { handleComposerDraftRoutes } from "./mockApp.routes.composer-draft";
import { refuseInvalidJsonBody, refuseInvalidQueryParameters, refuseMislabelledUpload } from "./mockApp.routes.multipart";
import { checkWritersDaySent } from "./mockApp.writers-day";
import { handleFeatureFlagRoutes } from "./mockApp.feature-flags";
import { handleSignUpRoutes } from "./mockApp.sign-up";
import { handlePasswordResetRoutes } from "./mockApp.password-reset";
import { handleAccountEmailRoutes } from "./mockApp.account-email";
import { handleContentLockRoutes, readMockUnlock } from "./mockApp.content-lock";
import { handleAccountActivityRoutes } from "./mockApp.account-activity";
import { handleContactRoutes } from "./mockApp.contact";
import { handleAudienceRoutes } from "./mockApp.routes.audiences";
import { handleModerationRoutes } from "./mockApp.moderation";
import { handleAppStatusRoutes, refuseDuringMaintenance } from "./mockApp.app-settings";
import { handleSharedAiChatRoutes } from "./mockApp.routes.shared-ai-chats";

async function handleAuthRoutes({
  route,
  request,
  pathname,
  state,
}: RouteContext): Promise<boolean> {
  if (pathname === "/api/auth/sessions" && request.method() === "GET") {
    await fulfillJson(route, [
      {
        id: 1,
        current: true,
        createdAt: "2024-04-20T08:00:00.000Z",
        expiresAt: "2024-04-27T08:00:00.000Z",
      },
    ]);
    return true;
  }

  if (pathname === "/api/auth/two-factor/status") {
    await fulfillJson(route, {
      enabled: Boolean(state.user.twoFactorEnabled),
      available: state.user.authProvider === "local",
      emailVerified: Boolean(state.user.emailVerified),
    });
    return true;
  }

  if (pathname === "/api/auth/two-factor/setup") {
    state.twoFactorSetupCount += 1;
    state.twoFactorChallengeToken = `setup-challenge-${state.twoFactorSetupCount}`;
    await fulfillJson(route, {
      twoFactorRequired: true,
      challengeToken: state.twoFactorChallengeToken,
      expiresInSeconds: 600,
    });
    return true;
  }

  if (pathname === "/api/auth/two-factor/enable") {
    const payload = request.postDataJSON() as {
      challengeToken?: string;
      code?: string;
    };
    state.lastTwoFactorCode = payload.code ?? null;
    if (
      payload.challengeToken !== state.twoFactorChallengeToken ||
      payload.code !== "123456"
    ) {
      await fulfillApiError(route, 401, "AUTH_INVALID_2FA_CODE", "Invalid or expired verification code.");
      return true;
    }
    state.user.twoFactorEnabled = true;
    state.twoFactorChallengeToken = null;
    await fulfillJson(route, { success: true });
    return true;
  }

  if (pathname === "/api/auth/two-factor/disable") {
    state.user.twoFactorEnabled = false;
    await fulfillJson(route, { success: true });
    return true;
  }

  if (pathname === "/api/auth/two-factor/verify") {
    const payload = request.postDataJSON() as {
      challengeToken?: string;
      code?: string;
    };
    state.lastTwoFactorCode = payload.code ?? null;
    if (
      payload.challengeToken !== state.twoFactorChallengeToken ||
      payload.code !== "123456"
    ) {
      await fulfillApiError(route, 401, "AUTH_INVALID_2FA_CODE", "Invalid or expired verification code.");
      return true;
    }
    state.authenticated = true;
    state.twoFactorChallengeToken = null;
    await fulfillJson(route, {
      accessToken: state.accessToken,
      user: state.user,
    });
    return true;
  }

  if (pathname === "/api/auth/two-factor/resend") {
    state.twoFactorSetupCount += 1;
    state.twoFactorChallengeToken = `challenge-${state.twoFactorSetupCount}`;
    await fulfillJson(route, {
      twoFactorRequired: true,
      challengeToken: state.twoFactorChallengeToken,
      expiresInSeconds: 600,
    });
    return true;
  }

  if (pathname === "/api/auth/verify-email") {
    const payload = request.postDataJSON() as { token?: string };
    state.lastVerificationToken = payload.token ?? null;
    if (!payload.token || payload.token === "expired-token") {
      await fulfillApiError(route, 400, "AUTH_INVALID_VERIFICATION_TOKEN", "Invalid or expired verification token");
      return true;
    }

    state.user.emailVerified = true;
    await fulfillJson(route, {
      success: true,
      message: "Email verified successfully",
    });
    return true;
  }

  if (pathname === "/api/auth/resend-verification-email") {
    state.verificationResendCount += 1;
    await fulfillJson(route, {
      success: true,
      message: "Verification email sent",
    });
    return true;
  }

  if (pathname === "/api/auth/login") {
    state.lastLoginPayload = request.postDataJSON();
    if (state.user.twoFactorEnabled) {
      state.twoFactorChallengeToken = "login-challenge";
      await fulfillJson(route, {
        twoFactorRequired: true,
        challengeToken: state.twoFactorChallengeToken,
        expiresInSeconds: 600,
      });
      return true;
    }
    state.authenticated = true;

    await fulfillJson(route, {
      accessToken: state.accessToken,
      user: state.user,
    });
    return true;
  }

  // The refresh token is an httpOnly cookie in the real app; the mock tracks it as
  // `state.authenticated`, set by login, sign-up and 2FA and cleared by logout.
  if (pathname === "/api/auth/refresh") {
    if (!state.authenticated) {
      await fulfillApiError(route, 401, "AUTH_REFRESH_TOKEN_MISSING", "Refresh token is missing");
      return true;
    }
    await fulfillJson(route, { accessToken: state.accessToken });
    return true;
  }

  if (pathname === "/api/auth/logout") {
    state.authenticated = false;
    await fulfillJson(route, { success: true });
    return true;
  }

  if (pathname === "/api/auth/me") {
    if (!state.authenticated) {
      await fulfillApiError(route, 401, "UNAUTHORIZED", "Unauthorized");
      return true;
    }

    const { isNewUser: _isNewUser, ...user } = state.user;
    await fulfillJson(route, { ...user, isAdmin: state.moderation.isAdmin, createdAt: "2026-01-01T00:00:00.000Z" });
    return true;
  }

  return false;
}

async function handleConfigRoutes({
  route,
  request,
  pathname,
  state,
}: RouteContext): Promise<boolean> {
  if (pathname === "/api/config") {
    if (request.method() === "POST") {
      state.config = {
        ...state.config,
        ...(request.postDataJSON() as Record<string, unknown>),
      };
      await fulfillJson(route, { success: true });
      return true;
    }

    // The API stores and answers every preference as text
    await fulfillJson(
      route,
      Object.fromEntries(Object.entries(state.config).map(([key, value]) => [key, String(value)])),
    );
    return true;
  }

  return false;
}

async function handleFeatureRequestRoutes({
  route,
  request,
  pathname,
  state,
}: RouteContext): Promise<boolean> {
  if (pathname === "/api/feature-requests/votes") {
    await fulfillJson(route, { requestIds: state.featureRequestVotes });
    return true;
  }

  if (pathname === "/api/feature-requests") {
    if (request.method() === "POST") {
      const payload = request.postDataJSON() as {
        title: string;
        details: string;
      };
      state.lastFeatureRequestPayload = payload;
      const featureRequest = {
        id: Math.max(0, ...state.featureRequests.map((idea) => idea.id)) + 1,
        title: payload.title,
        details: payload.details,
        status: "open" as const,
        votes: 1,
        createdAt: "2026-07-23T19:30:00.000Z",
      };
      state.featureRequests.push(featureRequest);
      state.featureRequestVotes.push(featureRequest.id);
      await fulfillJson(route, featureRequest, { status: 201 });
      return true;
    }

    await fulfillJson(route, {
      requests: [...state.featureRequests].sort(
        (left, right) => right.votes - left.votes,
      ),
    });
    return true;
  }

  const voteMatch = /^\/api\/feature-requests\/(\d+)\/vote$/.exec(pathname);
  if (voteMatch && request.method() === "POST") {
    const requestId = Number(voteMatch[1]);
    const featureRequest = state.featureRequests.find(
      (idea) => idea.id === requestId,
    );
    if (!featureRequest) {
      await fulfillApiError(route, 404, "FEATURE_REQUEST_NOT_FOUND", "Feature request not found");
      return true;
    }
    if (!state.featureRequestVotes.includes(requestId)) {
      state.featureRequestVotes.push(requestId);
      featureRequest.votes += 1;
    }
    await fulfillJson(
      route,
      { requestId, votes: featureRequest.votes, voted: true },
      { status: 201 },
    );
    return true;
  }

  return false;
}

export async function registerMockAppRoutes(page: Page, state: MockAppState) {
  await page.route("http://localhost:5173/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const context: RouteContext = {
      route,
      request,
      url,
      pathname: url.pathname,
      searchParams: url.searchParams,
      state,
    };

    if (await refuseMislabelledUpload(context)) {
      return;
    }
    if (await refuseInvalidQueryParameters(context)) {
      return;
    }
    if (await refuseInvalidJsonBody(context)) {
      return;
    }
    checkWritersDaySent(context);
    readMockUnlock(context);
    if (await refuseDuringMaintenance(context) || await handleAppStatusRoutes(context)) {
      return;
    }
    if (await handleContentLockRoutes(context)) {
      return;
    }
    if (await handleSignUpRoutes(context) || await handlePasswordResetRoutes(context)) {
      return;
    }
    if (await handleAccountEmailRoutes(context) || await handleAccountActivityRoutes(context) || await handleAuthRoutes(context)) {
      return;
    }
    if (await handleFeatureFlagRoutes(context)) {
      return;
    }
    if (await handleWritersCalendarRoutes(context) || await handleConfigRoutes(context)) {
      return;
    }
    if (await handleAiCredentialRoutes(context)) {
      return;
    }
    if (await handleFeatureRequestRoutes(context) || await handleContactRoutes(context) || await handleModerationRoutes(context)) {
      return;
    }
    if (await handleSharedAiChatRoutes(context)) {
      return;
    }
    if (await handleSharedDiaryRoutes(context) || await handleEntryDiaryRoutes(context) || await handleDiaryRoutes(context)) {
      return true;
    }
    if (await handleReferenceRoutes(context)) {
      return;
    }
    if (await handleAppImportRoutes(context)) {
      return;
    }
    if (await handleReviewRoutes(context)) {
      return;
    }
    if (await handleRecycleBinRoutes(context)) {
      return;
    }
    if (await handleSavedSearchRoutes(context)) {
      return;
    }
    if (await handleCalendarEventRoutes(context)) {
      return;
    }
    if (await handleLifeEraRoutes(context)) {
      return;
    }
    if (await handleLifeRoutes(context)) {
      return;
    }
    if (await handleOptInEmailRoutes(context)) {
      return;
    }
    if (await handleDiaryReminderRoutes(context)) {
      return;
    }
    if (await handlePeopleRoutes(context)) {
      return;
    }
    if (await handleCalendarRoutes(context)) {
      return;
    }
    if (await handleOpenTaskRoutes(context)) {
      return;
    }
    if (await handleRandomEntryRoutes(context)) {
      return;
    }
    if (await handleComfortReadsRoutes(context)) {
      return;
    }
    if (await handleReaderRoutes(context)) {
      return;
    }
    if (await handleEntryChatRoutes(context)) {
      return;
    }
    if (await handleIoRoutes(context) || await handleIoArchiveRoutes(context)) {
      return;
    }
    if (await handleBookRoutes(context)) {
      return;
    }
    if (await handleCloudSyncRoutes(context)) {
      return;
    }
    if (await handleAudienceRoutes(context) || await handleSocialRoutes(context)) {
      return;
    }
    if (await handleMemoirRoutes(context)) {
      return;
    }
    if (await handleTimeCapsuleRoutes(context)) {
      return;
    }
    if (await handleRereadReminderRoutes(context)) {
      return;
    }
    if (await handleAttachmentRoutes(context)) {
      return;
    }
    if (await handleShareLinkRoutes(context) || await handleAccessTokenRoutes(context) || await handlePushDeviceRoutes(context)) {
      return;
    }
    if (await handleComposerDraftRoutes(context)) {
      return;
    }
    if (await handleEntriesRoutes(context)) {
      return;
    }

    await fulfillJson(route, { success: true });
  });
}
