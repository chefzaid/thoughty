import { EntryAudienceController } from './entry-audience.controller';
import { ReaderListsController } from './reader-lists.controller';

describe('ReaderListsController and EntryAudienceController', () => {
  const user = { userId: 1 } as never;

  it('passes the current writer and the list to the service', async () => {
    const service = {
      list: jest.fn().mockResolvedValue({ lists: [] }),
      create: jest.fn().mockResolvedValue({ id: 3 }),
      update: jest.fn().mockResolvedValue({ id: 3 }),
      remove: jest.fn().mockResolvedValue({ success: true }),
    };
    const controller = new ReaderListsController(service as never);
    const dto = { name: 'Family', memberIds: [2] };

    await expect(controller.list(user)).resolves.toEqual({ lists: [] });
    await expect(controller.create(user, dto)).resolves.toEqual({ id: 3 });
    await expect(controller.update(user, 3, dto)).resolves.toEqual({ id: 3 });
    await expect(controller.remove(user, 3)).resolves.toEqual({ success: true });
    expect(service.create).toHaveBeenCalledWith(1, dto);
    expect(service.update).toHaveBeenCalledWith(1, 3, dto);
    expect(service.remove).toHaveBeenCalledWith(1, 3);
  });

  it('shows the writer who their entry is shared with', async () => {
    const service = { find: jest.fn().mockResolvedValue({ readers: [], lists: [], readerIds: [] }) };
    await expect(new EntryAudienceController(service as never).find(user, 5)).resolves.toEqual({
      readers: [],
      lists: [],
      readerIds: [],
    });
    expect(service.find).toHaveBeenCalledWith(1, 5);
  });
});
