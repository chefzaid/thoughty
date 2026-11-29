import { parseAdminCommand, setAdmin } from './admin-role';

describe('admin role from the command line', () => {
  it('reads an address to grant, or to take back with --revoke', () => {
    expect(parseAdminCommand(['owner@example.com'])).toEqual({ email: 'owner@example.com', grant: true });
    expect(parseAdminCommand(['--revoke', ' owner@example.com '])).toEqual({ email: 'owner@example.com', grant: false });
    expect(parseAdminCommand(['owner@example.com', '--revoke'])).toEqual({ email: 'owner@example.com', grant: false });
  });

  it('refuses anything but one address', () => {
    expect(parseAdminCommand([])).toBeNull();
    expect(parseAdminCommand(['--revoke'])).toBeNull();
    expect(parseAdminCommand(['owner'])).toBeNull();
    expect(parseAdminCommand(['a@example.com', 'b@example.com'])).toBeNull();
  });

  it('sets the flag on the live account with that address, whatever its case', async () => {
    const runner = { query: jest.fn().mockResolvedValue([{ id: '3', username: 'owner' }]) };

    await expect(setAdmin(runner, { email: 'Owner@Example.com', grant: true })).resolves.toEqual({ id: 3, username: 'owner' });
    const [sql, parameters] = runner.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('UPDATE users SET is_admin = $2');
    expect(sql).toContain('lower(email) = lower($1) AND deleted_at IS NULL');
    expect(parameters).toEqual(['Owner@Example.com', true]);
  });

  it('answers null when no live account has the address', async () => {
    const runner = { query: jest.fn().mockResolvedValue([]) };

    await expect(setAdmin(runner, { email: 'nobody@example.com', grant: false })).resolves.toBeNull();
  });
});
