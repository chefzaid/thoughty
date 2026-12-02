import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@/database/entities';
import type { FeedParticipationStateDto } from './dto';

/**
 * Share in the public feed (ADR 0028): on for every account until the writer turns it off. Off, none of their entries
 * is public: turning it off makes their public entries private (in the archive and the recycle bin too, so restoring
 * one never makes it public again), and the default of new entries and of their diaries private. Entries shared with
 * selected people keep their readers. Turning it back on makes nothing public again.
 */
@Injectable()
export class FeedParticipationService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async get(userId: number): Promise<FeedParticipationStateDto> {
    const user = await this.userRepository.findOne({ where: { id: userId }, select: { id: true, publicFeed: true } });
    return { enabled: user?.publicFeed !== false, madePrivate: 0 };
  }

  set(userId: number, enabled: boolean): Promise<FeedParticipationStateDto> {
    return this.userRepository.manager.transaction(async (manager) => {
      await manager.update(User, { id: userId }, { publicFeed: enabled });
      if (enabled) return { enabled, madePrivate: 0 };
      const [, madePrivate] = (await manager.query(
        `UPDATE entries SET visibility = 'private' WHERE user_id = $1 AND visibility = 'public'`,
        [userId],
      )) as [unknown, number];
      await manager.query(`UPDATE diaries SET visibility = 'private' WHERE user_id = $1 AND visibility = 'public'`, [
        userId,
      ]);
      await manager.query(
        `UPDATE settings SET value = 'private' WHERE user_id = $1 AND key = 'defaultVisibility' AND value = 'public'`,
        [userId],
      );
      return { enabled, madePrivate: Number(madePrivate ?? 0) };
    });
  }
}
