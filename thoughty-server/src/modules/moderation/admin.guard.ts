import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, type Repository } from 'typeorm';
import type { AuthenticatedUser } from '@/common';
import { apiError } from '@/common/errors';
import { User } from '@/database/entities';

/**
 * Lets through only a signed-in admin (`users.is_admin`, set from the command line alone), read from the database on
 * every request, so taking the flag away works at once, whatever access token is still in use. Anyone else is
 * refused with `403 ADMIN_ONLY`. Runs after the global JWT guard, so the caller is already known.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const userId = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>().user?.userId;
    const isAdmin =
      typeof userId === 'number' &&
      (await this.userRepository.exists({ where: { id: userId, isAdmin: true, deletedAt: IsNull() } }));
    if (!isAdmin) {
      throw apiError(ForbiddenException, 'ADMIN_ONLY');
    }
    return true;
  }
}
