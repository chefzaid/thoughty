import { Test, TestingModule } from '@nestjs/testing';
import type { Response } from 'express';
import { RATE_LIMITS } from '@/common';
import { TwoFactorController } from './two-factor.controller';
import { AuthService } from './services/auth.service';
import { TwoFactorService } from './services/two-factor.service';

const COOKIE = 'thoughty_refresh_token';

const mockResponse = () =>
  ({ cookie: jest.fn(), clearCookie: jest.fn() }) as unknown as Response & {
    cookie: jest.Mock;
    clearCookie: jest.Mock;
  };

const getThrottleMetadata = (handler: Function) => ({
  limit: Reflect.getMetadata('THROTTLER:LIMITdefault', handler),
  ttl: Reflect.getMetadata('THROTTLER:TTLdefault', handler),
});

describe('TwoFactorController', () => {
  let controller: TwoFactorController;
  let authService: { verifyTwoFactorLogin: jest.Mock };
  let twoFactorService: Record<'resend' | 'status' | 'startSetup' | 'enable' | 'disable', jest.Mock>;
  const mockUser = { userId: 1, email: 'test@example.com' };
  const challenge = {
    twoFactorRequired: true,
    challengeToken: 'challenge-token',
    expiresInSeconds: 600,
  };

  beforeEach(async () => {
    authService = { verifyTwoFactorLogin: jest.fn() };
    twoFactorService = {
      resend: jest.fn(),
      status: jest.fn(),
      startSetup: jest.fn(),
      enable: jest.fn(),
      disable: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TwoFactorController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: TwoFactorService, useValue: twoFactorService },
      ],
    }).compile();

    controller = module.get<TwoFactorController>(TwoFactorController);
  });

  it.each([
    ['verifyTwoFactor', RATE_LIMITS.authAttempt],
    ['resendTwoFactor', RATE_LIMITS.authAttempt],
    ['setupTwoFactor', RATE_LIMITS.accountSecurity],
    ['enableTwoFactor', RATE_LIMITS.accountSecurity],
    ['disableTwoFactor', RATE_LIMITS.accountSecurity],
  ] as const)('applies the calibrated %s throttle', (methodName, expected) => {
    expect(getThrottleMetadata(TwoFactorController.prototype[methodName])).toEqual(expected);
  });

  it('verifies a login challenge through authService', async () => {
    const dto = { challengeToken: 'challenge-token', code: '123456' };
    authService.verifyTwoFactorLogin.mockResolvedValue({
      accessToken: 'token',
      refreshToken: 'refresh',
      user: { id: 1 },
    });
    const res = mockResponse();

    await expect(controller.verifyTwoFactor(dto, res)).resolves.toEqual({
      accessToken: 'token',
      user: { id: 1 },
    });
    expect(authService.verifyTwoFactorLogin).toHaveBeenCalledWith(dto);
    expect(res.cookie).toHaveBeenCalledWith(COOKIE, 'refresh', expect.any(Object));
  });

  it('resends a public challenge', async () => {
    twoFactorService.resend.mockResolvedValue(challenge);

    await expect(controller.resendTwoFactor({ challengeToken: 'challenge-token' })).resolves.toBe(
      challenge,
    );
    expect(twoFactorService.resend).toHaveBeenCalledWith('challenge-token');
  });

  it('returns status for the authenticated user', async () => {
    const status = { enabled: false, available: true, emailVerified: true };
    twoFactorService.status.mockResolvedValue(status);

    await expect(controller.twoFactorStatus(mockUser as any)).resolves.toBe(status);
    expect(twoFactorService.status).toHaveBeenCalledWith(1);
  });

  it('starts and confirms setup for the authenticated user', async () => {
    const dto = { challengeToken: 'challenge-token', code: '123456' };
    twoFactorService.startSetup.mockResolvedValue(challenge);
    twoFactorService.enable.mockResolvedValue({ success: true });

    await expect(controller.setupTwoFactor(mockUser as any)).resolves.toBe(challenge);
    await expect(controller.enableTwoFactor(mockUser as any, dto)).resolves.toEqual({
      success: true,
    });
    expect(twoFactorService.startSetup).toHaveBeenCalledWith(1);
    expect(twoFactorService.enable).toHaveBeenCalledWith(1, dto);
  });

  it('disables two-factor authentication with password confirmation', async () => {
    twoFactorService.disable.mockResolvedValue({ success: true });

    await expect(
      controller.disableTwoFactor(mockUser as any, { password: 'Password123!' }),
    ).resolves.toEqual({ success: true });
    expect(twoFactorService.disable).toHaveBeenCalledWith(1, 'Password123!');
  });
});
