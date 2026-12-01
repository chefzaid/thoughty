import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { apiError } from '@/common/errors';
import { notifySessionsEnded } from '@/common/realtime/realtime-events';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { PersonalAccessToken, RefreshToken, Setting, User } from '@/database/entities';
import { UserResponseDto } from '../dto';
import { EmailService } from './email.service';
import { findAccountLanguage } from './account-language';
import { accountEmailFields } from './account-email';
import { LEAVE_GROUPS_SQL } from '@/modules/messages/conversations.sql';
import { leaveSharedDiariesOfDeletedAccount } from '@/modules/shared-diaries/shared-diary-departure';

/** The signed-in user's own account: reading its profile and deleting it. */
@Injectable()
export class AccountService {
  private readonly logger = new Logger(AccountService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    @InjectRepository(PersonalAccessToken)
    private readonly accessTokenRepository: Repository<PersonalAccessToken>,
    @InjectRepository(Setting)
    private readonly settingRepository: Repository<Setting>,
    private readonly emailService: EmailService,
  ) {}

  async getMe(userId: number): Promise<UserResponseDto> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw apiError(NotFoundException, 'USER_NOT_FOUND');
    }

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      avatarUrl: user.avatarUrl || undefined,
      authProvider: user.authProvider,
      emailVerified: user.emailVerified,
      ...accountEmailFields(user),
      twoFactorEnabled: Boolean(user.twoFactorEnabled),
      isAdmin: user.isAdmin === true,
      createdAt: user.createdAt,
    };
  }

  async deleteAccount(
    userId: number,
    password?: string,
  ): Promise<{ success: boolean; message: string }> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw apiError(NotFoundException, 'USER_NOT_FOUND');
    }

    // For local accounts, verify password
    if (user.authProvider === 'local') {
      if (!password) {
        throw apiError(BadRequestException, 'AUTH_PASSWORD_REQUIRED');
      }

      const validPassword = await bcrypt.compare(password, user.passwordHash || '');
      if (!validPassword) {
        throw apiError(UnauthorizedException, 'AUTH_INVALID_PASSWORD');
      }
    }

    // Soft delete
    user.deletedAt = new Date();
    user.deletionReason = 'User requested deletion';
    await this.userRepository.save(user);
    // The account leaves its group conversations at once; its one-to-one conversations hide with it
    await this.userRepository.query(LEAVE_GROUPS_SQL, [userId]);
    // And its shared diaries: their co-writers get their entries back, and what it wrote in others' goes with it
    await this.userRepository.manager.transaction((manager) => leaveSharedDiariesOfDeletedAccount(manager, userId));

    // Invalidate all refresh tokens and personal access tokens, and stop the reminders on the writer's devices
    await this.refreshTokenRepository.delete({ userId });
    await this.accessTokenRepository.delete({ userId });
    await this.userRepository.query('DELETE FROM push_subscriptions WHERE user_id = $1', [userId]);
    await notifySessionsEnded(this.refreshTokenRepository, userId);

    // The confirmation, in the account's language (its settings are erased with it later)
    try {
      await this.emailService.sendAccountDeletionEmail(
        user.email,
        await findAccountLanguage(this.settingRepository, userId),
      );
    } catch (error) {
      this.logger.warn('Account deletion email not sent', {
        errorName: error instanceof Error ? error.name : 'UnknownError',
        errorMessage: error instanceof Error ? error.message : 'Unknown email provider error',
        userId,
      });
    }

    return { success: true, message: 'Account has been deleted' };
  }
}
