import { JwtService } from '@nestjs/jwt';
import type { IncomingMessage } from 'node:http';
import { RealtimeAuthService } from './realtime-auth.service';
import { RealtimeRejection } from './realtime-handshake';
import { REALTIME_REVOCATION_MEMORY_MS } from './realtime.constants';

const jwt = new JwtService({ secret: 'auth-spec-secret', signOptions: { expiresIn: '15m' } });
const upgrade = (token: string | null, origin = 'http://localhost:5173') =>
  ({
    headers: {
      origin,
      'sec-websocket-protocol': token ? `thoughty.v1, thoughty.auth.${token}` : 'thoughty.v1',
    },
  }) as unknown as IncomingMessage;
const rejectionOf = (work: () => unknown) => {
  try {
    work();
  } catch (error) {
    return error instanceof RealtimeRejection ? { status: error.status, code: error.code } : error;
  }
  return null;
};

describe('RealtimeAuthService', () => {
  const dataSource = { query: jest.fn() };
  let service: RealtimeAuthService;
  const previousOrigins = process.env.CORS_ORIGIN;

  beforeEach(() => {
    dataSource.query.mockReset();
    process.env.CORS_ORIGIN = 'https://thoughty.example.com';
    service = new RealtimeAuthService(jwt, dataSource as never);
  });

  afterAll(() => {
    if (previousOrigins === undefined) delete process.env.CORS_ORIGIN;
    else process.env.CORS_ORIGIN = previousOrigins;
  });

  it("accepts only the web app's origins", () => {
    expect(
      rejectionOf(() => service.checkOrigin(upgrade(null, 'https://thoughty.example.com'))),
    ).toBeNull();
    expect(rejectionOf(() => service.checkOrigin(upgrade(null, 'http://localhost:5173')))).toEqual({
      status: 403,
      code: 'FORBIDDEN',
    });
    expect(rejectionOf(() => service.checkOrigin({ headers: {} } as IncomingMessage))).toEqual({
      status: 403,
      code: 'FORBIDDEN',
    });
  });

  it('takes the access token the REST routes take, until it expires', () => {
    const token = jwt.sign({ userId: 4, email: 'a@example.com', username: 'alice' });
    const { exp } = jwt.decode<{ exp: number }>(token);

    expect(service.verifyToken(upgrade(token))).toEqual({ userId: 4, expiresAt: exp * 1000 });
    expect(rejectionOf(() => service.verifyToken(upgrade(null)))).toEqual({
      status: 401,
      code: 'UNAUTHORIZED',
    });
    expect(rejectionOf(() => service.verifyToken(upgrade('not.a.token')))).toEqual({
      status: 401,
      code: 'UNAUTHORIZED',
    });
    expect(
      rejectionOf(() => service.verifyToken(upgrade(jwt.sign({ userId: 4 }, { expiresIn: -1 })))),
    ).toEqual({ status: 401, code: 'UNAUTHORIZED' });
    // A refresh token is signed with another secret
    expect(
      rejectionOf(() =>
        service.verifyToken(upgrade(new JwtService({ secret: 'refresh' }).sign({ userId: 4 }))),
      ),
    ).toEqual({ status: 401, code: 'UNAUTHORIZED' });
    for (const claims of [{ userId: 0 }, { userId: '4' }, { email: 'a@example.com' }]) {
      expect(rejectionOf(() => service.verifyToken(upgrade(jwt.sign(claims))))).toEqual({
        status: 401,
        code: 'AUTH_INVALID_TOKEN',
      });
    }
    expect(
      rejectionOf(() =>
        service.verifyToken(
          upgrade(new JwtService({ secret: 'auth-spec-secret' }).sign({ userId: 4 })),
        ),
      ),
    ).toEqual({ status: 401, code: 'AUTH_INVALID_TOKEN' });
  });

  it('refuses the tokens issued before the sessions ended, until they could not be valid any more', () => {
    const now = Math.floor(Date.now() / 1000);
    const before = jwt.sign({ userId: 4, iat: now - 5 });
    const after = jwt.sign({ userId: 4, iat: now });

    service.noteSessionsEnded(4, now);
    service.noteSessionsEnded(4, now - 60);

    expect(rejectionOf(() => service.verifyToken(upgrade(before)))).toEqual({
      status: 401,
      code: 'UNAUTHORIZED',
    });
    expect(service.verifyToken(upgrade(after)).userId).toBe(4);
    expect(service.verifyToken(upgrade(jwt.sign({ userId: 5, iat: now - 5 }))).userId).toBe(5);

    service.forgetOldRevocations(Date.now() + REALTIME_REVOCATION_MEMORY_MS - 60_000);
    expect(rejectionOf(() => service.verifyToken(upgrade(before)))).toEqual({
      status: 401,
      code: 'UNAUTHORIZED',
    });
    service.forgetOldRevocations(Date.now() + REALTIME_REVOCATION_MEMORY_MS + 60_000);
    expect(service.verifyToken(upgrade(before)).userId).toBe(4);
  });

  it('refuses an account deleted while its token is still valid', async () => {
    dataSource.query.mockResolvedValueOnce([{ '?column?': 1 }]).mockResolvedValueOnce([]);

    await expect(service.checkAccount(4)).resolves.toBeUndefined();
    await expect(service.checkAccount(4)).rejects.toMatchObject({
      status: 403,
      code: 'AUTH_ACCOUNT_DELETED',
    });
    expect(dataSource.query).toHaveBeenCalledWith(
      'SELECT 1 FROM users WHERE id = $1 AND deleted_at IS NULL',
      [4],
    );
  });
});
