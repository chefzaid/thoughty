# ADR 0026: Shared Diaries With Co-Writers, Each Entry Keeping Its Author

- Status: Accepted
- Date: 2026-12-01

## Context

TODO.md asked for diaries shared with co-writers (a couple's or a family diary), each entry keeping its author, apart from public visibility and from the memoir's family contributions. The owner decided on 2026-12-01:

- **Who can be invited:** only the owner's mutual followers (they follow each other, approved), the rule of group conversations. The invitee must accept, and invites are rate-limited.
- **What co-writers can do:** edit everything. Every co-writer can write, edit, delete and restore any entry of the shared diary, and the entry's history shows who wrote it and who changed what.

Until now every read and write of an entry was scoped by `entries.user_id`, its writer, in about 170 places (the journal and its filters, search, stats, calendar, tags, highlights, memories, books, exports, AI, the recycle bin, attachments, time capsules, locks, reminders, the data download, account deletion and the feed). Every decision the owner left open below takes the option that shows the fewest people the least.

## Decision

### Data model

- **`diary_members`** (`DiaryMember`): one row per diary and writer, `role` `owner` or `coWriter`, `status` `invited` or `active`, `invited_by`, `created_at` (the invite) and `joined_at` (the accept). The owner's own row is added with the first invite, so "the active members of a diary" is one indexed read (`idx_diary_members_user_status`). A row goes with the diary or the account; `invited_by` is emptied with the inviter's account.
- **Entries keep `user_id` as their author.** A co-writer's entry in the owner's diary is the co-writer's in every query that does not ask for the shared diary, so every feature not adapted below shows each writer their own entries only, as before. Nothing of another member can leak through it.
- **Revisions record the editor:** `entry_revisions.edited_by` is who made the edit that replaced the version (the migration sets it to the writer for every existing revision); `user_id` stays the entry's author.
- **An entry left behind** when its co-writer leaves or is removed passes to the owner (`user_id`) and remembers its writer (`former_author_id`, emptied with that account, while `by_former_member` stays), so the diary keeps it, the owner's views show who wrote it, and the writer no longer reaches it anywhere.
- **Limits:** 20 writers a diary, the owner and the pending invites included (`SHARED_DIARY_MEMBER_LIMIT`, as a group conversation); invites at 20 an hour per account (`diaryInvite`); every other member route at the social write limit.
- **Feature flag `sharedDiaries`** (on by default, like the other flags). Off, its routes answer `503 FEATURE_DISABLED`, no diary is shared with anyone (`SharedDiaryAccessService` answers every writer's own entries only), and nothing is lost: the memberships come back with the flag.

### Access

- **One rule, in SQL, shared by every service** (`common/shared-diaries`): a writer reaches an entry when they wrote it, or when it is in a diary they are an active member of and it is neither a sealed time capsule nor locked behind its writer's PIN, and neither writer blocked the other (`entryAccessSql`, `sharedEntrySql`). `SharedDiaryAccessService` applies it with the flag (`entryScope`, `findMemberEntry`, `isSharedWith`, `canWriteIn`).
- **A non-member is answered as if the entry did not exist** (`404 ENTRY_NOT_FOUND`) on every entry route, exactly as for another writer's entry before; a removed member loses access at the next request, since nothing is cached for them (below).
- **Who decides who reads an entry stays its author:** only the author makes their entry public or shares it with selected people (`403 SHARED_DIARY_AUTHOR_ONLY` for another member, on `PATCH …/visibility` and on an edit that changes `visibility`); another member's edit keeps the entry's visibility and audience. The author also alone pins it, locks it, seals it, sets its reread reminder, makes its links, shares it in a message, uses AI on it, and deletes a version from its history; the place it was written stays the author's and is not shown to the others.
- **Tags are per writer, read per diary:** an entry's tags are the entry's, so any member may add or remove them on it; in the shared diary's view the tag filter offers the members' tags of that diary beside the writer's own. Auto-tagging runs only on the author's own saves (on their own AI and settings).
- **Diaries:** a shared diary (with a co-writer or an invite) cannot be locked or become its owner's default (`409 SHARED_DIARY_LOCKED_OUT`), and the default diary, a locked diary and the memoir's diary cannot be shared (`409 SHARED_DIARY_NOT_SHAREABLE`): new entries go to the default diary by themselves, a lock would hide every member's entries behind the owner's PIN, and the memoir is the writer's own. A co-writer's entries start private whatever the owner's diary default.

### What a shared diary contributes, feature by feature (slice 1)

| Feature | In slice 1 |
|---|---|
| Journal list (`GET /api/entries`) | The shared diary's view lists every member's entries the reader may reach, with their author (`author`, never cached: `EntryListCacheService` is bypassed for it); every other list (All diaries, another diary) holds the writer's own entries only |
| Entry by id (`?id=` permalink), edit, tasks, favorite, archive, delete, history | Any member |
| Visibility, audience, pin, lock, seal, reread reminder, share links, messages, AI, revision deletion, backlinks, reader | The author only (another member: `404` or `403 SHARED_DIARY_AUTHOR_ONLY` as above) |
| Recycle bin | Lists, restores and removes the shared diaries' deleted entries for every member; a restored entry goes back among its author's entries of the day |
| Attachments | Served to every member; adding or removing a file on another member's entry is deferred |
| Create, move to a diary | Into one's own diaries and those shared with one; only the author moves an entry |
| Search, semantic search, stats, streaks, goals, calendar, highlights, on this day, memories, books, exports, AI features, reminders, emails, people, open tasks | The writer's own entries only (unchanged); a writer's stats, streaks, reminders and AI usage count only what they wrote |
| Data download | The writer's memberships (`sharedDiaries`) and the entries they wrote; each revision's `editedBy` |
| Notifications | An invite raises a bell notification (`diaryInvite`) until accepted or declined, also listed in Manage Diaries |
| Feed | Unchanged: an entry is in the feed only as its author shared it |
| Real-time | Deferred: members see each other's new entries on their next read of the list |

### Leaving, removal, blocks, deletion

- **The owner removes a co-writer, or a co-writer leaves:** what they wrote in the diary (the recycle bin's included) stays in it as the owner's, private, without what was the writer's own about it (who it was shared with, share links, AI chats, people links, place, reread reminder, import reference), numbered after the owner's entries of each day, and saying who wrote it. Their sealed capsules, locked entries and memoir answers go to their own default diary instead, as no one else ever saw them. The web says so before they confirm, and offers to download their entries first (`GET /api/io/export?diaryId=`).
- **Blocking** removes each writer from the diaries the other owns, as a removal; two co-writers of a third writer's diary who block each other stay, and neither reaches the other's entries there (the access rule).
- **The owner deletes the diary:** each co-writer's entries go to that co-writer's default diary first; the owner's go to theirs, as before. **The owner deletes their account:** the same for every diary they share, at once. **A co-writer deletes their account:** what they wrote in others' diaries goes to their own default diary at once and is purged with the account, as their data.

## Consequences

- Every feature that reads entries by `user_id` stays correct and private without change; each one that should read a shared diary must opt in through `SharedDiaryAccessService`, which TODO.md lists as the next slices.
- A member edit is written under the author's `user_id`, so the author's list cache version moves on; the shared view is never cached, and `diary_members` and the names of former authors move the version on too (`trg_diary_members_entry_list_version`, `trg_users_entry_list_version`).
- An entry's `index` stays per author and day, so `[[date#n]]` references keep pointing at the author's own entries; two members' entries of one day may share a number in the shared view.
- Leaving hands entries over for good: the leaver keeps only what they downloaded.
