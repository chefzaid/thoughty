import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { apiError } from '@/common/errors';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'node:crypto';
import { sha256Hex } from '@/common/utils/hash.util';
import { Setting, User } from '@/database/entities';
import {
  TwoFactorChallengeResponseDto,
  TwoFactorCodeDto,
  TwoFactorStatusResponseDto,
} from '../dto';
import { EmailService } from './email.service';
import { findAccountLanguage } from './account-language';
import type { TwoFactorCodePurpose } from './account-notice-emails';
import { getTwoFactorSecret } from '../auth-secrets';
import { AccountActivityService } from '../account-activity/account-activity.service';

/** `content-pin` confirms changing, removing or resetting the PIN of locked diaries and entries. */
type TwoFactorPurpose = TwoFactorCodePurpose;

const CHALLENGE_TTL_MS = 10 * 60 * 1000;
const CHALLENGE_TTL_SECONDS = CHALLENGE_TTL_MS / 1000;
const MAX_CHALLENGE_ATTEMPTS = 5;
const MAX_TRACKED_CHALLENGES = 10_000;

@Injectable()
export class TwoFactorService {
  private readonly challengeSecret: string;
  private readonly failedAttempts = new Map<string, number>();

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Setting)
    private readonly settingRepository: Repository<Setting>,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
    private readonly activity: AccountActivityService,
  ) {
    this.challengeSecret = getTwoFactorSecret(this.configService);
  }

  private tokenHash(token: string): string {
    return sha256Hex(token);
  }

  private codeHash(code: string): string {
    return crypto.createHmac('sha256', this.challengeSecret).update(code).digest('hex');
  }

  private codesMatch(providedCode: string, expectedHash: string): boolean {
    const providedHash = Buffer.from(this.codeHash(providedCode), 'hex');
    const expected = Buffer.from(expectedHash, 'hex');
    return (
      providedHash.length === expected.length && crypto.timingSafeEqual(providedHash, expected)
    );
  }

  private assertEligible(user: User, purpose: TwoFactorPurpose): void {
    // A PIN change is confirmed by email for any account: one without a password has nothing else to give
    if (purpose !== 'content-pin' && (user.authProvider !== 'local' || !user.passwordHash)) {
      throw apiError(BadRequestException, 'AUTH_2FA_PASSWORD_ACCOUNTS_ONLY');
    }
    if (!user.emailVerified) {
      throw apiError(BadRequestException, 'AUTH_2FA_EMAIL_NOT_VERIFIED');
    }
    if (purpose === 'enable' && user.twoFactorEnabled) {
      throw apiError(BadRequestException, 'AUTH_2FA_ALREADY_ENABLED');
    }
    if (purpose === 'login' && !user.twoFactorEnabled) {
      throw apiError(BadRequestException, 'AUTH_2FA_NOT_ENABLED');
    }
    if (!this.emailService.isConfigured()) {
      throw apiError(ServiceUnavailableException, 'EMAIL_DELIVERY_NOT_CONFIGURED');
    }
  }

  async startChallenge(
    user: User,
    purpose: TwoFactorPurpose,
  ): Promise<TwoFactorChallengeResponseDto> {
    this.assertEligible(user, purpose);
    const challengeToken = crypto.randomBytes(32).toString('hex');
    const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
    user.twoFactorChallengeTokenHash = this.tokenHash(challengeToken);
    user.twoFactorChallengeCodeHash = this.codeHash(code);
    user.twoFactorChallengePurpose = purpose;
    user.twoFactorChallengeExpires = new Date(Date.now() + CHALLENGE_TTL_MS);
    await this.userRepository.save(user);

    try {
      const language = await findAccountLanguage(this.settingRepository, user.id);
      await this.emailService.sendTwoFactorCodeEmail(user.email, code, CHALLENGE_TTL_SECONDS / 60, purpose, language);
    } catch {
      await this.clearChallenge(user.id, user.twoFactorChallengeTokenHash);
      throw apiError(ServiceUnavailableException, 'AUTH_2FA_CODE_NOT_SENT');
    }

    return {
      twoFactorRequired: true,
      challengeToken,
      expiresInSeconds: CHALLENGE_TTL_SECONDS,
    };
  }

  async startSetup(userId: number): Promise<TwoFactorChallengeResponseDto> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw apiError(UnauthorizedException, 'USER_NOT_FOUND');
    }
    return this.startChallenge(user, 'enable');
  }

  async resend(challengeToken: string): Promise<TwoFactorChallengeResponseDto> {
    const user = await this.findChallenge(challengeToken);
    return this.startChallenge(user, user.twoFactorChallengePurpose as TwoFactorPurpose);
  }

  private async findChallenge(
    challengeToken: string,
    purpose?: TwoFactorPurpose,
    userId?: number,
  ): Promise<User> {
    const user = await this.userRepository.findOne({
      where: {
        twoFactorChallengeTokenHash: this.tokenHash(challengeToken),
        twoFactorChallengeExpires: MoreThan(new Date()),
        ...(purpose ? { twoFactorChallengePurpose: purpose } : {}),
        ...(userId ? { id: userId } : {}),
      },
    });
    if (!user?.twoFactorChallengeCodeHash || !user.twoFactorChallengePurpose) {
      throw apiError(UnauthorizedException, 'AUTH_2FA_INVALID_CHALLENGE');
    }
    return user;
  }

  private async clearChallenge(userId: number, tokenHash: string): Promise<boolean> {
    const result = await this.userRepository.update(
      { id: userId, twoFactorChallengeTokenHash: tokenHash },
      {
        twoFactorChallengeTokenHash: null,
        twoFactorChallengeCodeHash: null,
        twoFactorChallengePurpose: null,
        twoFactorChallengeExpires: null,
      },
    );
    return result.affected === 1;
  }

  private clearChallengeFields(user: User): void {
    user.twoFactorChallengeTokenHash = null;
    user.twoFactorChallengeCodeHash = null;
    user.twoFactorChallengePurpose = null;
    user.twoFactorChallengeExpires = null;
  }

  private async consumeChallenge(
    dto: TwoFactorCodeDto,
    purpose: TwoFactorPurpose,
    userId?: number,
  ): Promise<User> {
    const user = await this.findChallenge(dto.challengeToken, purpose, userId);
    const challengeHash = this.tokenHash(dto.challengeToken);
    if (!this.codesMatch(dto.code, user.twoFactorChallengeCodeHash!)) {
      // A wrong code at sign-in means someone holds the password: it is in the account activity
      if (purpose === 'login') await this.activity.record(user.id, 'sign_in_refused');
      const attempts = (this.failedAttempts.get(challengeHash) ?? 0) + 1;
      if (attempts >= MAX_CHALLENGE_ATTEMPTS) {
        this.failedAttempts.delete(challengeHash);
        await this.clearChallenge(user.id, challengeHash);
        this.clearChallengeFields(user);
      } else {
        if (this.failedAttempts.size >= MAX_TRACKED_CHALLENGES) {
          const oldest = this.failedAttempts.keys().next().value as string | undefined;
          if (oldest) this.failedAttempts.delete(oldest);
        }
        this.failedAttempts.set(challengeHash, attempts);
      }
      throw apiError(UnauthorizedException, 'AUTH_INVALID_2FA_CODE');
    }
    this.failedAttempts.delete(challengeHash);
    if (!(await this.clearChallenge(user.id, challengeHash))) {
      throw apiError(UnauthorizedException, 'AUTH_2FA_CHALLENGE_USED');
    }
    this.clearChallengeFields(user);
    return user;
  }

  /** Emails a code that confirms a change to the writer's PIN (the PIN lock of diaries and entries). */
  async startContentPinChallenge(user: User): Promise<TwoFactorChallengeResponseDto> {
    return this.startChallenge(user, 'content-pin');
  }

  /** Uses up the writer's PIN-change challenge, or refuses a wrong, expired or used code. */
  async consumeContentPinChallenge(userId: number, dto: TwoFactorCodeDto): Promise<void> {
    await this.consumeChallenge(dto, 'content-pin', userId);
  }

  async consumeLogin(dto: TwoFactorCodeDto): Promise<User> {
    const user = await this.consumeChallenge(dto, 'login');
    if (!user.twoFactorEnabled || user.deletedAt) {
      throw apiError(UnauthorizedException, 'AUTH_2FA_UNAVAILABLE');
    }
    return user;
  }

  async enable(userId: number, dto: TwoFactorCodeDto): Promise<{ success: boolean }> {
    const user = await this.consumeChallenge(dto, 'enable', userId);
    user.twoFactorEnabled = true;
    await this.userRepository.save(user);
    await this.activity.record(userId, 'two_factor_enabled');
    return { success: true };
  }

  async disable(userId: number, password: string): Promise<{ success: boolean }> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user?.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      throw apiError(UnauthorizedException, 'AUTH_INVALID_PASSWORD');
    }
    user.twoFactorEnabled = false;
    user.twoFactorChallengeTokenHash = null;
    user.twoFactorChallengeCodeHash = null;
    user.twoFactorChallengePurpose = null;
    user.twoFactorChallengeExpires = null;
    await this.userRepository.save(user);
    await this.activity.record(userId, 'two_factor_disabled');
    return { success: true };
  }

  async status(userId: number): Promise<TwoFactorStatusResponseDto> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw apiError(UnauthorizedException, 'USER_NOT_FOUND');
    }
    return {
      enabled: user.twoFactorEnabled,
      available: this.emailService.isConfigured() && user.authProvider === 'local',
      emailVerified: user.emailVerified,
    };
  }
}
