import { BadRequestException } from '@nestjs/common';
import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { AttachmentsService } from './attachments.service';

const MIB = 1024 * 1024;
const file = (mimetype: string, size: number) =>
  ({ originalname: 'f', mimetype, size, buffer: Buffer.alloc(1) }) as Express.Multer.File;

describe('AttachmentsService upload limits', () => {
  it('holds a new file to the limits in effect (Admin › Limits)', async () => {
    const service = new AttachmentsService({} as never, {} as never, appSettingsWith({ limits: { uploadFileMb: 1, uploadVideoMb: 8 } }));

    await expect(service.assertUploadable(file('image/png', MIB))).resolves.toEqual(expect.objectContaining({ size: MIB }));
    await expectApiError(service.assertUploadable(file('image/png', MIB + 1)), BadRequestException, 'ATTACHMENT_TOO_LARGE');
    await expect(service.assertUploadable(file('video/mp4', 8 * MIB))).resolves.toBeDefined();
    await expectApiError(service.assertUploadable(file('video/mp4', 8 * MIB + 1)), BadRequestException, 'ATTACHMENT_TOO_LARGE');
  });

  it('takes a larger file once an admin raised the limit', async () => {
    const service = new AttachmentsService({} as never, {} as never, appSettingsWith({ limits: { uploadFileMb: 10 } }));
    await expect(service.assertUploadable(file('application/pdf', 9 * MIB))).resolves.toBeDefined();
  });

  it('still refuses no file or a type outside the list', async () => {
    const service = new AttachmentsService({} as never, {} as never, appSettingsWith());
    await expectApiError(service.assertUploadable(undefined), BadRequestException, 'ATTACHMENT_FILE_MISSING');
    await expectApiError(service.assertUploadable(file('application/x-msdownload', 1)), BadRequestException, 'ATTACHMENT_TYPE_NOT_ALLOWED');
  });
});
