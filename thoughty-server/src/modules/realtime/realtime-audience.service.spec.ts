import { RealtimeAudienceService } from './realtime-audience.service';

describe('RealtimeAudienceService', () => {
  const dataSource = { query: jest.fn() };
  const service = new RealtimeAudienceService(dataSource as never);

  beforeEach(() => dataSource.query.mockReset());

  it("finds an author's followers among the connected writers with one query", async () => {
    dataSource.query.mockResolvedValue([{ id: '4' }, { id: 6 }]);

    await expect(service.followersOf(2, [9], [4, 5, 6])).resolves.toEqual([4, 6]);

    const [sql, parameters] = dataSource.query.mock.calls[0];
    expect(parameters).toEqual([2, [4, 5, 6], [9]]);
    expect(sql).toContain("f.status = 'approved'");
    expect(sql).toContain('f.follower_id = ANY($2::int[])');
    // Only those the feed shows one of the entries: every follower for a public one, the chosen for a selected one
    expect(sql).toContain('e.id = ANY($3::int[])');
    expect(sql).toContain('entry_readers');
    expect(sql).toContain('user_mutes');
    expect(sql).toContain('user_blocks');
  });

  it("finds an entry's writer and commenters among the connected writers with one query", async () => {
    dataSource.query.mockResolvedValue([{ id: 5 }]);

    await expect(service.entryAudience(8, [5, 7])).resolves.toEqual([5]);

    const [sql, parameters] = dataSource.query.mock.calls[0];
    expect(parameters).toEqual([8, [5, 7]]);
    expect(sql).toContain('FROM entry_comments c');
    expect(sql).toContain("e.visibility = 'public'");
    expect(sql).toContain('ea_r.reader_id = c.user_id');
    expect(sql).toContain('user_blocks');
    // The writers who commented on the AI chat shared under it, on the same rule
    expect(sql).toContain('FROM shared_ai_chat_comments sc');
    expect(sql).toContain('ea_r.reader_id = sc.user_id');
  });

  it('asks nothing for no connected writer', async () => {
    await expect(service.followersOf(2, [9], [])).resolves.toEqual([]);
    await expect(service.followersOf(2, [], [4])).resolves.toEqual([]);
    await expect(service.entryAudience(8, [])).resolves.toEqual([]);
    expect(dataSource.query).not.toHaveBeenCalled();
  });
});
