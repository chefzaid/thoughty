import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import { NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { AttachmentsService } from './attachments.service';

/** The files of another member's entry in a shared diary (ADR 0026). */
describe('AttachmentsService with shared diaries', () => {
  const picture = {
    storedFilename: 'kite.png', posterFilename: null, posterSize: null, originalFilename: 'kite.png', mimetype: 'image/png', size: 3,
    entry: { id: 30, userId: 2, sealedUntil: null, isLocked: false, diaryLocked: false },
  };
  let qb: Record<string, jest.Mock>;
  let attachments: { findOne: jest.Mock; createQueryBuilder: jest.Mock };

  beforeEach(() => {
    qb = {};
    for (const method of ['withDeleted', 'innerJoinAndSelect', 'where', 'andWhere']) qb[method] = jest.fn(() => qb);
    qb.getOne = jest.fn().mockResolvedValue(picture);
    attachments = { findOne: jest.fn().mockResolvedValue(null), createQueryBuilder: jest.fn(() => qb) };
  });

  it('serves a picture of another member’s entry to the diary’s members', async () => {
    const service = new AttachmentsService(attachments as never, {} as never, appSettingsWith(), featureFlagsWith());

    await expect(service.findOwnedFile(1, 'kite.png')).resolves.toMatchObject({ key: 'kite.png', contentType: 'image/png' });
    expect(qb.where).toHaveBeenCalledWith('(a.stored_filename = :key OR a.poster_filename = :key)', { key: 'kite.png' });
    expect(qb.andWhere).toHaveBeenCalledWith('e.user_id <> :userId');
    expect(qb.andWhere).toHaveBeenCalledWith(expect.stringContaining("sdm.status = 'active'"), { userId: 1 });
  });

  it('serves none while shared diaries are off, or without the flags', async () => {
    for (const service of [
      new AttachmentsService(attachments as never, {} as never, appSettingsWith(), featureFlagsWith({ sharedDiaries: false })),
      new AttachmentsService(attachments as never, {} as never, appSettingsWith()),
    ]) {
      await expectApiError(service.findOwnedFile(1, 'kite.png'), NotFoundException, 'ATTACHMENT_FILE_NOT_FOUND');
    }
    expect(attachments.createQueryBuilder).not.toHaveBeenCalled();
  });
});
