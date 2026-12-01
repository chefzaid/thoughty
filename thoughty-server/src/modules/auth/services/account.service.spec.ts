import {
  UnauthorizedException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AccountService } from './account.service';
import { LEAVE_GROUPS_SQL } from '@/modules/messages/conversations.sql';
import {
  createAuthServiceMocks,
  createAuthServices,
  mockUser,
} from './auth-services.test-helpers';

// Mock bcrypt
jest.mock('bcryptjs', () => ({
  hash: jest.fn().mockResolvedValue('hashed_password'),
  compare: jest.fn(),
}));

describe('AccountService', () => {
  let service: AccountService;
  let userRepository: any;
  let refreshTokenRepository: any;
  let accessTokenRepository: any;
  let emailService: any;
  let settingRepository: ReturnType<typeof createAuthServiceMocks>['settingRepository'];

  beforeEach(async () => {
    const mocks = createAuthServiceMocks();
    ({ userRepository, refreshTokenRepository, accessTokenRepository, emailService, settingRepository } = mocks);
    ({ account: service } = await createAuthServices(mocks));
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  describe('getMe', () => {
    it('should return user data', async () => {
      userRepository.findOne.mockResolvedValue(mockUser);

      const result = await service.getMe(1);

      expect(result.id).toBe(1);
      expect(result.email).toBe('test@example.com');
      expect(result.emailVerified).toBe(false);
      expect(result.isAdmin).toBe(false);
    });

    it('says whether the account may open the moderation queue', async () => {
      userRepository.findOne.mockResolvedValue({ ...mockUser, isAdmin: true });
      expect(await service.getMe(1)).toMatchObject({ isAdmin: true });
    });

    it('says whether the account has a real address, and which one waits for its link', async () => {
      userRepository.findOne.mockResolvedValue(mockUser);
      expect(await service.getMe(1)).toMatchObject({ emailMissing: false });
      expect(await service.getMe(1)).not.toHaveProperty('pendingEmail');

      userRepository.findOne.mockResolvedValue({ ...mockUser, email: 'user-1@invalid', pendingEmail: 'writer@example.com' });
      expect(await service.getMe(1)).toMatchObject({
        email: 'user-1@invalid',
        emailMissing: true,
        pendingEmail: 'writer@example.com',
      });
    });

    it('should throw NotFoundException for non-existent user', async () => {
      userRepository.findOne.mockResolvedValue(null);

      await expect(service.getMe(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteAccount', () => {
    it('should delete local account with valid password', async () => {
      userRepository.findOne.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      userRepository.save.mockResolvedValue({ ...mockUser, deletedAt: new Date() });
      refreshTokenRepository.delete.mockResolvedValue({ affected: 1 });

      const result = await service.deleteAccount(1, 'password123');

      expect(result.success).toBe(true);
      expect(refreshTokenRepository.delete).toHaveBeenCalledWith({ userId: 1 });
      expect(refreshTokenRepository.query).toHaveBeenCalledWith('SELECT pg_notify($1, $2)', [
        'thoughty_realtime',
        expect.stringContaining('"type":"sessions","userId":1,'),
      ]);
      expect(accessTokenRepository.delete).toHaveBeenCalledWith({ userId: 1 });
      expect(userRepository.query).toHaveBeenCalledWith(LEAVE_GROUPS_SQL, [1]);
      // And every shared diary: what it wrote in others' goes to its own default diary, its memberships go
      expect(userRepository.manager.transaction).toHaveBeenCalledTimes(1);
      // The writing reminder stops on the writer's devices at once
      expect(userRepository.query).toHaveBeenCalledWith('DELETE FROM push_subscriptions WHERE user_id = $1', [1]);
      expect(emailService.sendAccountDeletionEmail).toHaveBeenCalledWith('test@example.com', undefined);
    });

    it('confirms the deletion in the account’s language', async () => {
      userRepository.findOne.mockResolvedValue({ ...mockUser, authProvider: 'google' });
      userRepository.save.mockResolvedValue({ ...mockUser, deletedAt: new Date() });
      settingRepository.findOne.mockResolvedValue({ value: 'fr' });

      await service.deleteAccount(1);

      expect(settingRepository.findOne).toHaveBeenCalledWith({ where: { userId: 1, key: 'language' }, select: { value: true } });
      expect(emailService.sendAccountDeletionEmail).toHaveBeenCalledWith('test@example.com', 'fr');
    });

    it('should throw NotFoundException for non-existent user', async () => {
      userRepository.findOne.mockResolvedValue(null);

      await expect(service.deleteAccount(999)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException for local account without password', async () => {
      userRepository.findOne.mockResolvedValue({ ...mockUser, authProvider: 'local' });
      (bcrypt.compare as jest.Mock).mockClear();

      await expect(service.deleteAccount(1)).rejects.toThrow(BadRequestException);
    });

    it('should throw UnauthorizedException for invalid password', async () => {
      userRepository.findOne.mockResolvedValue({ ...mockUser, authProvider: 'local' });
      (bcrypt.compare as jest.Mock).mockResolvedValueOnce(false);

      await expect(service.deleteAccount(1, 'wrongpassword')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should delete OAuth account without password', async () => {
      userRepository.findOne.mockResolvedValue({ ...mockUser, authProvider: 'google' });
      userRepository.save.mockResolvedValue({ ...mockUser, deletedAt: new Date() });
      refreshTokenRepository.delete.mockResolvedValue({ affected: 1 });

      const result = await service.deleteAccount(1);

      expect(result.success).toBe(true);
    });

    it('should handle email service failure gracefully', async () => {
      userRepository.findOne.mockResolvedValue({ ...mockUser, authProvider: 'google' });
      userRepository.save.mockResolvedValue({ ...mockUser, deletedAt: new Date() });
      refreshTokenRepository.delete.mockResolvedValue({ affected: 1 });
      emailService.sendAccountDeletionEmail.mockRejectedValue(new Error('SMTP error'));
      jest.spyOn(console, 'log').mockImplementation(() => undefined);

      const result = await service.deleteAccount(1);

      expect(result.success).toBe(true);
    });
  });
});
