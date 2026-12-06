import { describeContract } from './contract-suite';

interface Calendar {
  timeZone: string | null;
  weekStart: string | null;
  deviceTimeZone: string | null;
  deviceWeekStart: string | null;
  effectiveTimeZone: string;
  effectiveWeekStart: string;
}

/** The writer's time zone and week start over HTTP (ADR 0030): chosen, reported by the device, and followed by Life tracking and reminders. */
describeContract('writers-calendar', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);

  it('follows the device until the writer chooses, and moves weekly values and reminders with what is in use', async () => {
    const { alice, bob } = context;
    expect((await call('GET /api/config/calendar', { as: alice, status: 200 })).body).toMatchObject({
      timeZone: null, weekStart: null, effectiveTimeZone: 'Europe/Paris', effectiveWeekStart: 'monday',
    });

    const area = (await call('POST /api/life/areas', { as: alice, json: { name: 'Calendar' }, status: 201 })).body as { id: number };
    const weekly = (await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area.id }, json: { name: 'Runs', type: 'number', frequency: 'week' }, status: 201 })).body as { id: number };
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: weekly.id, period: '2026-03-02' }, json: { value: 3 }, status: 200 });
    await call('PUT /api/life/check-in/reminder', { as: alice, json: { enabled: false, push: false, deliveryHour: 19 }, status: 200 });

    const reported = (await call('PUT /api/config/calendar/device', { as: alice, json: { timeZone: 'America/New_York', weekStart: 'sunday' }, status: 200 })).body as Calendar;
    expect(reported).toMatchObject({ deviceTimeZone: 'America/New_York', deviceWeekStart: 'sunday', effectiveTimeZone: 'America/New_York', effectiveWeekStart: 'sunday' });
    const values = (await call('GET /api/life/areas/{id}/values', { as: alice, params: { id: area.id }, status: 200 })).body as { values: { period: string; value: number }[] };
    expect(values.values).toEqual([expect.objectContaining({ period: '2026-03-01', value: 3 })]);
    expect((await call('GET /api/life/check-in/reminder', { as: alice, status: 200 })).body).toMatchObject({ timeZone: 'America/New_York' });
    // A page still showing Monday weeks saves into the same week
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: weekly.id, period: '2026-03-02' }, json: { value: 4 }, status: 200 });
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: weekly.id, period: '2026-03-04' }, json: { value: 4 }, status: 400, code: 'LIFE_PERIOD_INVALID' });

    const chosen = (await call('PUT /api/config/calendar', { as: alice, json: { timeZone: 'Asia/Tokyo', weekStart: 'monday' }, status: 200 })).body as Calendar;
    expect(chosen).toMatchObject({ timeZone: 'Asia/Tokyo', weekStart: 'monday', effectiveTimeZone: 'Asia/Tokyo', effectiveWeekStart: 'monday' });
    const back = (await call('GET /api/life/areas/{id}/values', { as: alice, params: { id: area.id }, status: 200 })).body as { values: { period: string; value: number }[] };
    expect(back.values).toEqual([expect.objectContaining({ period: '2026-03-02', value: 4 })]);
    expect((await call('GET /api/on-this-day-email', { as: alice, status: 200 })).body).toMatchObject({ timeZone: 'Asia/Tokyo' });

    await call('PUT /api/config/calendar', { as: alice, json: { timeZone: 'Mars/Olympus', weekStart: 'friday' }, status: 400, code: 'VALIDATION_FAILED' });
    await call('PUT /api/config/calendar/device', { as: alice, json: { timeZone: 'UTC', weekStart: 'monday', extra: true }, status: 400, code: 'VALIDATION_FAILED' });
    // Each writer has their own
    expect((await call('GET /api/config/calendar', { as: bob, status: 200 })).body).toMatchObject({ timeZone: null, effectiveTimeZone: 'Europe/Paris' });
    await call('GET /api/config/calendar', { status: 401, code: 'UNAUTHORIZED' });

    const download = JSON.parse((await call('GET /api/config/download-data', { as: alice, status: 200, contentType: /^application\/json/ })).text) as { user: Calendar };
    expect(download.user).toMatchObject({ timeZone: 'Asia/Tokyo', weekStart: 'monday', deviceTimeZone: 'America/New_York', deviceWeekStart: 'sunday' });
  });
});
