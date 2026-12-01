import { hashEndpoint, isKnownPushService, pushServiceOrigin } from './push-endpoint';

describe('isKnownPushService', () => {
  it.each([
    'https://fcm.googleapis.com/fcm/send/c1KrmpTuRm0:APA91bG',
    'https://updates.push.services.mozilla.com/wpush/v2/gAAAAABk',
    'https://wns2-par02p.notify.windows.com/w/?token=BQYAAAB',
    'https://web.push.apple.com/QGd8xRZ5',
  ])('takes %s', (endpoint) => {
    expect(isKnownPushService(endpoint)).toBe(true);
  });

  it.each([
    ['plain http', 'http://fcm.googleapis.com/fcm/send/abc'],
    ['another host', 'https://example.com/fcm/send/abc'],
    ['a look-alike host', 'https://fcm.googleapis.com.example.com/send'],
    ['a look-alike domain', 'https://evilnotify.windows.com/w'],
    ['the bare domain', 'https://push.apple.com/abc'],
    ['an internal address', 'https://169.254.169.254/latest'],
    ['another port', 'https://fcm.googleapis.com:8443/fcm/send/abc'],
    ['credentials', 'https://user:pass@fcm.googleapis.com/fcm/send/abc'],
    ['no address at all', 'not a url'],
  ])('refuses %s', (_case, endpoint) => {
    expect(isKnownPushService(endpoint)).toBe(false);
  });
});

describe('pushServiceOrigin and hashEndpoint', () => {
  it('keeps only the push service of an endpoint, and hashes the whole endpoint', () => {
    expect(pushServiceOrigin('https://fcm.googleapis.com/fcm/send/abc')).toBe('https://fcm.googleapis.com');
    expect(hashEndpoint('https://fcm.googleapis.com/fcm/send/abc')).toMatch(/^[0-9a-f]{64}$/);
    expect(hashEndpoint('https://fcm.googleapis.com/fcm/send/abc')).not.toBe(hashEndpoint('https://fcm.googleapis.com/fcm/send/abd'));
  });
});
