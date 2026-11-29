import type { IncomingMessage } from 'node:http';
import { PassThrough } from 'node:stream';
import {
  readOfferedToken,
  RealtimeRejection,
  requestPath,
  writeRejection,
} from './realtime-handshake';

const request = (headers: Record<string, string>, url = '/api/realtime') =>
  ({ headers, url }) as unknown as IncomingMessage;

describe('realtime handshake', () => {
  it('reads the access token offered beside the protocol', () => {
    expect(
      readOfferedToken(request({ 'sec-websocket-protocol': 'thoughty.v1, thoughty.auth.abc.def' })),
    ).toBe('abc.def');
    expect(readOfferedToken(request({ 'sec-websocket-protocol': 'thoughty.auth.abc' }))).toBeNull();
    expect(
      readOfferedToken(request({ 'sec-websocket-protocol': 'thoughty.v1, thoughty.auth.' })),
    ).toBeNull();
    expect(readOfferedToken(request({ 'sec-websocket-protocol': 'thoughty.v1' }))).toBeNull();
    expect(readOfferedToken(request({}))).toBeNull();
  });

  it('reads the path without the query string', () => {
    expect(requestPath(request({}, '/api/realtime?x=1'))).toBe('/api/realtime');
    expect(requestPath(request({}, '/api/realtime'))).toBe('/api/realtime');
    expect(requestPath({ headers: {} } as IncomingMessage)).toBe('');
  });

  it("answers a refusal with its status and the API's error body, then ends the connection", async () => {
    const socket = new PassThrough();
    let written = '';
    socket.on('data', (chunk: Buffer) => (written += chunk.toString()));

    writeRejection(socket, new RealtimeRejection(429, 'RATE_LIMITED', { 'Retry-After': '30' }));
    await new Promise((resolve) => socket.on('end', resolve));

    expect(written).toMatch(/^HTTP\/1\.1 429 Too Many Requests\r\n/);
    expect(written).toContain('Retry-After: 30\r\n');
    expect(written).toContain('Connection: close\r\n');
    expect(JSON.parse(written.split('\r\n\r\n')[1])).toEqual({
      statusCode: 429,
      message: 'Too many requests',
      error: 'Too Many Requests',
      code: 'RATE_LIMITED',
    });
  });

  it('writes nothing to a connection already gone', () => {
    const socket = new PassThrough();
    socket.destroy();
    const end = jest.spyOn(socket, 'end');

    writeRejection(socket, new RealtimeRejection(401, 'UNAUTHORIZED'));

    expect(end).not.toHaveBeenCalled();
  });
});
