import { invalidPropertiesLikeApi } from '@/common/validation/dto-validation.test-helpers';
import { PushSubscriptionDto } from './push-subscription.dto';

const subscription = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/c1KrmpTuRm0:APA91bG',
  keys: { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' },
};

describe('PushSubscriptionDto', () => {
  it('takes a browser’s subscription', async () => {
    await expect(invalidPropertiesLikeApi(PushSubscriptionDto, subscription)).resolves.toEqual([]);
  });

  it.each([
    ['a plain http endpoint', { endpoint: 'http://fcm.googleapis.com/fcm/send/abc' }, 'endpoint'],
    ['an endpoint that is no address', { endpoint: 'push me' }, 'endpoint'],
    ['an overlong endpoint', { endpoint: `https://fcm.googleapis.com/${'a'.repeat(2048)}` }, 'endpoint'],
    ['no keys', { keys: undefined }, 'keys'],
    ['a key that is not base64url', { keys: { ...subscription.keys, p256dh: 'abc+/=' } }, 'keys.p256dh'],
    ['an overlong secret', { keys: { ...subscription.keys, auth: 'a'.repeat(65) } }, 'keys.auth'],
    ['an expiry the API does not keep', { expirationTime: null }, 'expirationTime'],
  ])('refuses %s', async (_case, changes, property) => {
    await expect(invalidPropertiesLikeApi(PushSubscriptionDto, { ...subscription, ...changes })).resolves.toEqual([property]);
  });
});
