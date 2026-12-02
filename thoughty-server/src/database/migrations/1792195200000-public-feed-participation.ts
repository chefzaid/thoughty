import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Share in the public feed (ADR 0028): `users.public_feed`, on for every account, new and existing, since none
 * could leave the feed before. A writer who turns it off has no public entries (their public entries became
 * private when they did) and never appears in the feed, the leaderboard or karma. Going back drops the column:
 * the entries made private then stay private.
 */
export class PublicFeedParticipation1792195200000 implements MigrationInterface {
  name = 'PublicFeedParticipation1792195200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE users ADD COLUMN public_feed BOOLEAN NOT NULL DEFAULT true');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE users DROP COLUMN IF EXISTS public_feed');
  }
}
