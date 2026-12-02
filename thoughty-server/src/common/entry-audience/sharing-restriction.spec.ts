import { assertInPublicFeed, assertMayShare, isOutOfPublicFeed, isSharingRestricted } from './sharing-restriction';

describe('sharing restriction', () => {
  const runner = (rows: unknown[]) => ({ query: jest.fn().mockResolvedValue(rows) });

  it('reads whether moderation keeps the writer from sharing', async () => {
    const restricted = runner([{}]);
    await expect(isSharingRestricted(restricted, 7)).resolves.toBe(true);
    expect(restricted.query).toHaveBeenCalledWith(expect.stringContaining('sharing_banned_at IS NOT NULL'), [7]);
    await expect(assertMayShare(runner([]), 7)).resolves.toBeUndefined();
    await expect(assertMayShare(runner([{}]), 7)).rejects.toMatchObject({ response: { code: 'SHARING_RESTRICTED' } });
  });

  it('reads whether the writer turned Share in the public feed off, and refuses public entries then', async () => {
    const out = runner([{}]);
    await expect(isOutOfPublicFeed(out, 3)).resolves.toBe(true);
    expect(out.query).toHaveBeenCalledWith('SELECT 1 FROM users u WHERE u.id = $1 AND u.public_feed = false', [3]);
    await expect(isOutOfPublicFeed(runner([]), 3)).resolves.toBe(false);
    await expect(assertInPublicFeed(runner([]), 3)).resolves.toBeUndefined();
    await expect(assertInPublicFeed(runner([{}]), 3)).rejects.toMatchObject({
      status: 403,
      response: { code: 'PUBLIC_FEED_OFF' },
    });
  });
});
