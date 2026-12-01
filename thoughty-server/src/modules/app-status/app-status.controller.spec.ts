import { AppStatusController } from './app-status.controller';

describe('AppStatusController', () => {
  it('reads and dismisses as the writer signed in', async () => {
    const service = { status: jest.fn(), dismiss: jest.fn() };
    const controller = new AppStatusController(service as never);

    await controller.status({ userId: 3 } as never);
    await controller.dismiss({ userId: 3 } as never, { id: 'a1' });

    expect(service.status).toHaveBeenCalledWith(3);
    expect(service.dismiss).toHaveBeenCalledWith(3, 'a1');
  });
});
