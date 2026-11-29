import { describeContract, registerWriter } from './contract-suite';
import type { ApiErrorCode } from '../../src/common/errors/api-error-codes';
import type { ContractUser } from './contract-client';
import { createEntry } from './contract-fixtures';

interface GroupSummary {
  id: number;
  writer: null;
  group: {
    name: string | null;
    creatorId: number | null;
    isCreator: boolean;
    canAddMembers: boolean;
    members: { id: number; username: string }[];
  };
  lastMessage: { body: string; sender: { username: string } } | null;
  unreadCount: number;
  canWrite: boolean;
}

describeContract('group-conversations', (context) => {
  const call: typeof context.client.call = (operation, options) =>
    context.client.call(operation, options);
  let carol: ContractUser;
  let dan: ContractUser;

  /** Both writers follow each other; only writers in the feed can be followed. */
  const followEachOther = async (left: ContractUser, right: ContractUser) => {
    await call('PUT /api/follows/{userId}', { as: left, params: { userId: right.id }, status: 200 });
    await call('PUT /api/follows/{userId}', { as: right, params: { userId: left.id }, status: 200 });
  };
  const thread = async (as: ContractUser, conversationId: number) =>
    (
      await call('GET /api/conversations/{conversationId}', {
        as,
        params: { conversationId },
        status: 200,
      })
    ).body as { conversation: GroupSummary; messages: { body: string; sender: { username: string } }[] };

  beforeAll(async () => {
    const { alice, bob } = context;
    carol = await registerWriter(context.client, 'carol_groups');
    dan = await registerWriter(context.client, 'dan_groups');
    for (const writer of [alice, bob, carol, dan]) {
      await createEntry(context, writer, { text: `${writer.username} out loud`, visibility: 'public' });
    }
    await followEachOther(alice, bob);
    await followEachOther(alice, carol);
  });

  it('makes a group with the creator’s mutual followers and its first message, where every member writes', async () => {
    const { alice, bob } = context;
    const made = await call('POST /api/conversations/groups', {
      as: alice,
      json: { memberIds: [bob.id, carol.id], name: '  Walkers  ', body: 'Sunday?' },
      status: 201,
    });
    const group = made.body as GroupSummary;
    expect(group).toEqual(
      expect.objectContaining({
        writer: null,
        canWrite: true,
        lastMessage: expect.objectContaining({ body: 'Sunday?' }),
        group: expect.objectContaining({
          name: 'Walkers',
          creatorId: alice.id,
          isCreator: true,
          canAddMembers: true,
        }),
      }),
    );
    expect(group.group.members.map((member) => member.id).sort()).toEqual(
      [bob.id, carol.id].sort(),
    );

    // Bob and carol do not follow each other, and still both write in it
    await call('POST /api/conversations/{conversationId}/messages', {
      as: bob,
      params: { conversationId: group.id },
      json: { body: 'Count me in' },
      status: 201,
    });
    const forCarol = await thread(carol, group.id);
    expect(forCarol.messages.map((message) => [message.sender.username, message.body])).toEqual([
      [alice.username, 'Sunday?'],
      [bob.username, 'Count me in'],
    ]);
    expect(forCarol.conversation.group.isCreator).toBe(false);

    const bell = await call('GET /api/notifications', { as: carol, status: 200 });
    const [notification] = (
      bell.body as { notifications: { type: string; conversation: unknown }[] }
    ).notifications.filter((item) => item.type === 'message');
    expect(notification.conversation).toEqual({
      id: group.id,
      messageCount: 2,
      excerpt: 'Count me in',
      group: { name: 'Walkers', memberNames: expect.arrayContaining([alice.username, bob.username]) },
    });
  });

  it('refuses too few writers, the creator, a writer not following back and a long name', async () => {
    const { alice, bob } = context;
    const make = (json: Record<string, unknown>, status: number, code: ApiErrorCode) =>
      call('POST /api/conversations/groups', { as: alice, json, status, code });
    await make({ memberIds: [bob.id], body: 'Hi' }, 400, 'VALIDATION_FAILED');
    await make({ memberIds: [bob.id, bob.id], body: 'Hi' }, 400, 'VALIDATION_FAILED');
    await make({ memberIds: [bob.id, 'two'], body: 'Hi' }, 400, 'VALIDATION_FAILED');
    await make({ memberIds: [bob.id, carol.id], body: '  ' }, 400, 'VALIDATION_FAILED');
    await make({ memberIds: [bob.id, carol.id], body: 'Hi', name: 'x'.repeat(81) }, 400, 'VALIDATION_FAILED');
    await make({ memberIds: [bob.id, alice.id], body: 'Hi' }, 400, 'SOCIAL_CANNOT_MESSAGE_SELF');
    await make({ memberIds: [bob.id, dan.id], body: 'Hi' }, 404, 'USER_NOT_FOUND');
  });

  it('lets only the creator add members and rename the group, and any member leave it', async () => {
    const { alice, bob } = context;
    const [group] = (
      (await call('GET /api/conversations', { as: alice, status: 200 })).body as {
        conversations: GroupSummary[];
      }
    ).conversations.filter((summary) => summary.group !== null);
    const add = (as: ContractUser, userId: number, status: number, code?: ApiErrorCode) =>
      call('PUT /api/conversations/{conversationId}/members/{userId}', {
        as,
        params: { conversationId: group.id, userId },
        status,
        ...(code ? { code } : {}),
      });

    await add(bob, dan.id, 403, 'GROUP_CREATOR_ONLY');
    await add(alice, dan.id, 404, 'USER_NOT_FOUND');
    await followEachOther(alice, dan);
    const grown = (await add(alice, dan.id, 200)).body as GroupSummary;
    expect(grown.group.members.map((member) => member.id)).toContain(dan.id);
    // Dan reads only the messages sent from then on
    expect((await thread(dan, group.id)).messages).toEqual([]);

    await call('PATCH /api/conversations/{conversationId}', {
      as: bob,
      params: { conversationId: group.id },
      json: { name: 'Bob’s' },
      status: 403,
      code: 'GROUP_CREATOR_ONLY',
    });
    const renamed = await call('PATCH /api/conversations/{conversationId}', {
      as: alice,
      params: { conversationId: group.id },
      json: { name: '' },
      status: 200,
    });
    expect((renamed.body as GroupSummary).group.name).toBeNull();
    await call('PATCH /api/conversations/{conversationId}', {
      as: alice,
      params: { conversationId: group.id },
      json: {},
      status: 400,
      code: 'VALIDATION_FAILED',
    });

    const left = await call('POST /api/conversations/{conversationId}/leave', {
      as: bob,
      params: { conversationId: group.id },
      status: 200,
    });
    expect(left.body).toEqual({ unreadCount: expect.any(Number) });
    await call('GET /api/conversations/{conversationId}', {
      as: bob,
      params: { conversationId: group.id },
      status: 404,
      code: 'CONVERSATION_NOT_FOUND',
    });
    // His messages stay with the others, by his name
    expect((await thread(carol, group.id)).messages.map((message) => message.sender.username)).toContain(
      bob.username,
    );

    // A one-to-one conversation is no group
    const direct = (
      await call('PUT /api/conversations/with/{userId}', {
        as: alice,
        params: { userId: carol.id },
        status: 200,
      })
    ).body as { id: number };
    await call('POST /api/conversations/{conversationId}/leave', {
      as: alice,
      params: { conversationId: direct.id },
      status: 400,
      code: 'CONVERSATION_NOT_GROUP',
    });
  });
});
