import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Setting, User } from '@/database/entities';
import { EmailService } from './email.service';
import { TwoFactorService } from './two-factor.service';
import { accountActivityProvider, createAccountActivityMock } from '../account-activity/account-activity.test-helpers';

jest.mock('bcryptjs', () => ({ compare: jest.fn() }));

describe('TwoFactorService', () => {
  let service: TwoFactorService;
  let userRepository: any;
  let emailService: any;
  let settingRepository: { findOne: jest.Mock };
  let activity: ReturnType<typeof createAccountActivityMock>;

  const createUser = (overrides: Partial<User> = {}) =>
    ({
      id: 7,
      email: 'verified@example.com',
      username: 'verified',
      passwordHash: 'password-hash',
      authProvider: 'local',
      emailVerified: true,
      twoFactorEnabled: false,
      deletedAt: null,
      twoFactorChallengeTokenHash: null,
      twoFactorChallengeCodeHash: null,
      twoFactorChallengePurpose: null,
      twoFactorChallengeExpires: null,
      ...overrides,
    }) as User;

  beforeEach(async () => {
    userRepository = {
      findOne: jest.fn(),
      save: jest.fn((user) => Promise.resolve(user)),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    emailService = {
      isConfigured: jest.fn().mockReturnValue(true),
      sendTwoFactorCodeEmail: jest.fn().mockResolvedValue(undefined),
    };

    settingRepository = { findOne: jest.fn().mockResolvedValue(null) };
    activity = createAccountActivityMock();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TwoFactorService,
        accountActivityProvider(activity),
        { provide: getRepositoryToken(User), useValue: userRepository },
        { provide: getRepositoryToken(Setting), useValue: settingRepository },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, fallback?: string) =>
              key === 'TWO_FACTOR_SECRET' ? 'two-factor-test-secret' : fallback,
            ),
          },
        },
        { provide: EmailService, useValue: emailService },
      ],
    }).compile();

    service = module.get(TwoFactorService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  async function issueChallenge(user: User, purpose: 'login' | 'enable') {
    const result = await service.startChallenge(user, purpose);
    const code = emailService.sendTwoFactorCodeEmail.mock.calls[0][1] as string;
    return { result, code };
  }

  it('stores hashed setup credentials and emails a six-digit code', async () => {
    const user = createUser();

    const { result, code } = await issueChallenge(user, 'enable');

    expect(result).toEqual({
      twoFactorRequired: true,
      challengeToken: expect.stringMatching(/^[a-f0-9]{64}$/),
      expiresInSeconds: 600,
    });
    expect(code).toMatch(/^\d{6}$/);
    expect(user.twoFactorChallengeTokenHash).not.toContain(result.challengeToken);
    expect(user.twoFactorChallengeCodeHash).not.toContain(code);
    expect(user.twoFactorChallengePurpose).toBe('enable');
    expect(user.twoFactorChallengeExpires!.getTime()).toBeGreaterThan(Date.now());
    expect(emailService.sendTwoFactorCodeEmail).toHaveBeenCalledWith(user.email, code, 10, 'enable', undefined);
  });

  it.each(['login', 'enable'] as const)('emails the %s code in the account’s language', async (purpose) => {
    settingRepository.findOne.mockResolvedValue({ value: 'fr' });
    const user = createUser({ twoFactorEnabled: purpose === 'login' });

    const { code } = await issueChallenge(user, purpose);

    expect(settingRepository.findOne).toHaveBeenCalledWith({ where: { userId: 7, key: 'language' }, select: { value: true } });
    expect(emailService.sendTwoFactorCodeEmail).toHaveBeenCalledWith(user.email, code, 10, purpose, 'fr');
  });

  it.each([
    [{ emailVerified: false }, 'Verify your email'],
    [{ authProvider: 'google', passwordHash: null }, 'password accounts only'],
  ])('rejects ineligible setup accounts', async (overrides, message) => {
    await expect(
      service.startChallenge(createUser(overrides as Partial<User>), 'enable'),
    ).rejects.toThrow(message);
    expect(userRepository.save).not.toHaveBeenCalled();
  });

  it('rejects setup when email delivery is unavailable', async () => {
    emailService.isConfigured.mockReturnValue(false);

    await expect(service.startChallenge(createUser(), 'enable')).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('clears a stored challenge when sending the email fails', async () => {
    emailService.sendTwoFactorCodeEmail.mockRejectedValue(new Error('SMTP unavailable'));

    await expect(service.startChallenge(createUser(), 'enable')).rejects.toThrow(
      'Unable to send the verification code.',
    );
    expect(userRepository.update).toHaveBeenCalledWith(
      expect.objectContaining({ id: 7 }),
      expect.objectContaining({ twoFactorChallengeTokenHash: null }),
    );
  });

  it('consumes a valid login challenge exactly once', async () => {
    const user = createUser({ twoFactorEnabled: true });
    const { result, code } = await issueChallenge(user, 'login');
    const tokenHash = user.twoFactorChallengeTokenHash;
    userRepository.findOne.mockResolvedValue(user);

    await expect(
      service.consumeLogin({ challengeToken: result.challengeToken, code }),
    ).resolves.toBe(user);
    expect(userRepository.update).toHaveBeenCalledWith(
      { id: user.id, twoFactorChallengeTokenHash: tokenHash },
      expect.objectContaining({ twoFactorChallengeCodeHash: null }),
    );

    await expect(
      service.consumeLogin({ challengeToken: result.challengeToken, code }),
    ).rejects.toThrow('Invalid or expired two-factor challenge.');
  });

  it('rejects a challenge won by a concurrent consumer', async () => {
    const user = createUser({ twoFactorEnabled: true });
    const { result, code } = await issueChallenge(user, 'login');
    userRepository.findOne.mockResolvedValue(user);
    userRepository.update.mockResolvedValue({ affected: 0 });

    await expect(
      service.consumeLogin({ challengeToken: result.challengeToken, code }),
    ).rejects.toThrow('already been used');
  });

  it('rejects an incorrect or expired login code', async () => {
    const user = createUser({ twoFactorEnabled: true });
    const { result } = await issueChallenge(user, 'login');
    userRepository.findOne.mockResolvedValueOnce(user);

    await expectApiError(service.consumeLogin({ challengeToken: result.challengeToken, code: '000000' }), UnauthorizedException, 'AUTH_INVALID_2FA_CODE');
    expect(userRepository.update).not.toHaveBeenCalled();
    expect(activity.record).toHaveBeenCalledWith(user.id, 'sign_in_refused');

    userRepository.findOne.mockResolvedValueOnce(null);
    await expect(
      service.consumeLogin({ challengeToken: result.challengeToken, code: '000000' }),
    ).rejects.toThrow('Invalid or expired two-factor challenge.');
  });

  it('invalidates the challenge after 5 wrong verification attempts', async () => {
    const user = createUser({ twoFactorEnabled: true });
    const { result, code } = await issueChallenge(user, 'login');
    const wrongCode = code === '000000' ? '111111' : '000000';
    userRepository.findOne.mockResolvedValue(user);

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      await expectApiError(
        service.consumeLogin({ challengeToken: result.challengeToken, code: wrongCode }),
        UnauthorizedException,
        'AUTH_INVALID_2FA_CODE',
      );
      expect(userRepository.update).not.toHaveBeenCalled();
    }

    await expectApiError(
      service.consumeLogin({ challengeToken: result.challengeToken, code: wrongCode }),
      UnauthorizedException,
      'AUTH_INVALID_2FA_CODE',
    );
    expect(userRepository.update).toHaveBeenCalledTimes(1);
    expect(user.twoFactorChallengeTokenHash).toBeNull();
  });

  it('enables two-factor only for the owner of the setup challenge', async () => {
    const user = createUser();
    const { result, code } = await issueChallenge(user, 'enable');
    userRepository.findOne.mockImplementation(({ where }: any) =>
      Promise.resolve(where.id === user.id ? user : null),
    );

    await expect(
      service.enable(user.id + 1, { challengeToken: result.challengeToken, code }),
    ).rejects.toThrow(UnauthorizedException);
    await expect(
      service.enable(user.id, { challengeToken: result.challengeToken, code }),
    ).resolves.toEqual({ success: true });
    expect(activity.record).toHaveBeenCalledWith(user.id, 'two_factor_enabled');
    expect(user.twoFactorEnabled).toBe(true);
    expect(user.twoFactorChallengeTokenHash).toBeNull();
    expect(user.twoFactorChallengeCodeHash).toBeNull();
    expect(userRepository.save).toHaveBeenLastCalledWith(
      expect.objectContaining({ twoFactorEnabled: true, twoFactorChallengeTokenHash: null }),
    );
    await expect(
      service.enable(user.id, { challengeToken: result.challengeToken, code }),
    ).rejects.toThrow('Invalid or expired two-factor challenge.');
  });

  it('confirms a PIN change by email for any verified account, a passwordless one included', async () => {
    const user = createUser({ authProvider: 'google', passwordHash: null });
    const result = await service.startContentPinChallenge(user);
    const code = emailService.sendTwoFactorCodeEmail.mock.calls[0][1] as string;
    expect(user.twoFactorChallengePurpose).toBe('content-pin');
    userRepository.findOne.mockImplementation(({ where }: any) =>
      Promise.resolve(where.id === user.id && where.twoFactorChallengePurpose === 'content-pin' ? user : null),
    );

    await expect(service.consumeContentPinChallenge(user.id + 1, { challengeToken: result.challengeToken, code })).rejects.toThrow(UnauthorizedException);
    await expectApiError(service.consumeContentPinChallenge(user.id, { challengeToken: result.challengeToken, code: code === '000000' ? '111111' : '000000' }), UnauthorizedException, 'AUTH_INVALID_2FA_CODE');
    // Only a wrong code at sign-in is a refused sign-in
    expect(activity.record).not.toHaveBeenCalled();
    await expect(service.consumeContentPinChallenge(user.id, { challengeToken: result.challengeToken, code })).resolves.toBeUndefined();
    await expect(service.startContentPinChallenge(createUser({ emailVerified: false }))).rejects.toThrow('Verify your email');
  });

  it('requires the current password to disable two-factor authentication', async () => {
    const user = createUser({ twoFactorEnabled: true });
    userRepository.findOne.mockResolvedValue(user);
    (bcrypt.compare as jest.Mock).mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    await expectApiError(service.disable(user.id, 'wrong'), UnauthorizedException, 'AUTH_INVALID_PASSWORD');
    expect(activity.record).not.toHaveBeenCalled();
    await expect(service.disable(user.id, 'correct')).resolves.toEqual({ success: true });
    expect(activity.record).toHaveBeenCalledWith(user.id, 'two_factor_disabled');
    expect(user.twoFactorEnabled).toBe(false);
    expect(user.twoFactorChallengeCodeHash).toBeNull();
  });

  it('reports status and eligibility for the authenticated account', async () => {
    userRepository.findOne.mockResolvedValue(createUser({ twoFactorEnabled: true }));

    await expect(service.status(7)).resolves.toEqual({
      enabled: true,
      available: true,
      emailVerified: true,
    });
  });
});
