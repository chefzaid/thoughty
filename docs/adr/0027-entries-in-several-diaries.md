# ADR 0027: An Entry in Several Diaries, With One Home

- Status: Accepted
- Date: 2026-12-01 (slice 2: 2026-12-02)

## Context

TODO.md asked for an entry that is in two or more diaries at once (a trip entry in both "Travel" and "Family"): it shows in each diary's journal, stats, books and exports without being copied, keeps one text, one history and one set of attachments, and goes to the recycle bin from all of them together. Until now an entry was in exactly one diary, `entries.diary_id`, read by about 175 statements: the journal and every view's diary filter, the PIN lock and AI mode the database copies from the diary onto each entry (`diary_locked`, `diary_ai_off`, `diary_ai_ask`, `diary_ai_local`), the shared-diary access rule of [ADR 0026](./0026-shared-diaries.md), departures, real-time triggers, the memoir, the default diary, imports and the public API.

The owner decided on 2026-12-01:

- **The home diary rules.** An entry has one **home** diary, the one it was written in. The home diary's settings apply: default visibility, AI mode, lock, default template, sharing. The other diaries only show the entry.
- **Deleting a diary.** When the writer deletes a diary that holds entries also shown in other diaries, the writer is asked whether to remove those entries from this diary only (they stay in the others) or to delete them everywhere (to the recycle bin), told how many entries each choice affects. Entries only in the deleted diary are handled as today.
- **Entries only in a deleted diary (answered 2026-12-02): "Ask each time".** The dialog also offers, for the entries only in that diary, to move them to the default diary (today's behaviour) or to send them to the recycle bin, apart from the question on the entries also in other diaries. Each question shows only when it applies, with its count, and starts on the safest choice (move, keep), so a quick confirm loses nothing.

Every decision the owner left open below takes, as ADR 0026 did, the option that shows the fewest people the least.

## Decision

### Data model: keep `entries.diary_id` as the home, add `entry_diaries`

- **`entries.diary_id` stays, and is the home diary.** Every statement that reads it today reads the home, which is exactly what the home diary rules ask: the lock and AI mode copied onto the entry, the access rule for working on another member's entry, departures, the memoir, the default diary. Replacing it with a link table would have rewritten all of them at once, and any one missed would show an entry where it must not (a lock, a shared diary) or lose it; keeping it, a statement that does not opt in keeps its old meaning, and the reads that should see the other diaries opt in through one helper.
- **`entry_diaries`** (`EntryDiary`): one row per entry and **other** diary it is shown in (`entry_id`, `diary_id`, `created_at`; primary key on both, `idx_entry_diaries_diary` on `(diary_id, entry_id)`); a row goes with the entry or the diary (foreign keys `ON DELETE CASCADE`). Never a copy: one text, history and set of files.
- **The database keeps the links consistent**, whatever path writes (migration `1792108800000-entry-diaries`):
  - a link to the entry's home is never kept: one inserted is skipped, and moving an entry drops its link to the new home as redundant;
  - an entry that changes hands (a co-writer's entry left behind passes to the owner, ADR 0026) keeps only its home;
  - a co-writer's membership that ends (they leave, are removed, are parted by a block, or their account goes) drops the links of their entries to that diary;
  - every link change moves the journal list's version on (the entry's writer's and the diary owner's), and, in a diary with an active co-writer, tells its members in real time, as an entry change does; a change to an entry tells the shared diaries it is shown in too.
- **At most 10 other diaries** an entry (`ENTRY_EXTRA_DIARY_LIMIT`).

### Who chooses, and where an entry can go

- **Only the entry's author** chooses its other diaries (`PUT /api/entries/{id}/diaries`, `POST /api/entries/bulk/diaries`, and `alsoInDiaryIds` when writing it): another member's entry answers `403 SHARED_DIARY_AUTHOR_ONLY`, any other `404 ENTRY_NOT_FOUND`. A diary must be one the author may write in (their own, or one shared with them): else `404 DIARY_NOT_FOUND`.
- **Locked diaries keep to themselves.** An entry whose home is locked is never shown in another diary, and a locked diary shows no entry of another home: adding either way answers `409 ENTRY_DIARIES_LOCKED`. A diary locked later keeps its links, which are left out of every read while it (or the entry's home) is locked and come back when the lock is lifted; showing a locked diary's entry in an unlocked diary would leak it, and showing another diary's entry in a locked diary would look protected while it is not.
- **An entry's own lock and seal stay its own:** the author's other diaries show its placeholder card as its home does, and other members never see it (the access rule).
- **The memoir's diary neither takes nor lends** (`409 ENTRY_DIARIES_MEMOIR`): its entries are the memoir's answers and its book.
- **The default diary** has no rule of its own: a new entry is still homed there when no diary is chosen, and it may show other diaries' entries.

### Where an entry shows

- **Every read narrowed to one diary** reads the entries homed there and those shown there (`entryInDiarySql`, an `EXISTS` on `entry_diaries` beside `e.diary_id = …`, which honours the lock rule above): the journal and its count, tags, calendar, its days and the year and month jump, word search, random entry, the reader, open tasks, Highlights (random entry, On this day, opened capsules, reread reminders), Stats of the diary (every stat, the streak and the personal records of that diary), its writing goal, the year in review and weekly reflection of the diary, the AI reads of a diary (meaning search, duplicates, the entries chat, the personality and tendencies readings, each still by the entry's home AI mode), its books, exports and Markdown archive, its emails (On this day, the monthly recap) and its writing reminder.
- **All diaries counts an entry once** (an `EXISTS`, never a join), and so do streaks and the stats of all diaries: an entry in Travel and Family is one entry, counted in each diary's own view.
- **A diary's writing goal counts each entry in each diary it is in**, so Travel's and Family's goals both move with the trip entry.
- **The home's settings apply wherever it shows:** its visibility, AI mode (an AI-off home stays out of AI in every diary; an AI-on entry shown in an AI-off diary stays AI-on), lock and sharing. A diary's default visibility and template apply only to entries written in it.

### Moving, deleting, the recycle bin

- **Moving an entry changes its home**; its link to the new home is dropped as redundant, and its other links stay. Only the author moves an entry (ADR 0026).
- **Deleting an entry** sends it to the recycle bin from all its diaries together (it is one row); its links stay with it, so **restoring** brings every one back. Purging it, or deleting one of its diaries meanwhile, drops those links.
- **Delete all entries of a diary** deletes the entries homed there (from every diary) and only removes the others from that diary.
- **Deleting a diary** (`GET /api/diaries/{id}/deletion` says how many of the writer's entries are only in it and how many are also elsewhere; `DELETE /api/diaries/{id}?onlyHere=move|bin&alsoElsewhere=keep|delete`):
  - entries only in it move to the default diary with **move**, as before; with **bin** they go to the recycle bin, and then move to the default diary with the diary's other entries in the bin, so a restore finds a diary;
  - with **keep** (remove from this diary only), an entry shown there from another home stays in its home, and an entry homed there with other diaries gets as its new home the first of those that is the writer's own (in their order), or, if those are only shared diaries, the default diary, still shown in them, so their members still only read it;
  - with **delete** (everywhere), those entries go to the recycle bin, homed in the default diary first so a restore finds a diary, as the bin's other entries of the diary do;
  - each answer is required while the writer has entries of its kind there: without it, `409 DIARY_DELETE_CHOICE_REQUIRED`, so no client deletes or moves them silently; an answer that does not apply is ignored. Co-writers' entries go to their own default diaries as before (ADR 0026), and their links to the diary go with it.
  - The web asks one question per kind of entry there is, each with its count, and starts on **move** and **keep**, so pressing **Delete** at once keeps every entry; it sends both answers, the safe ones when the count could not be read.

### Shared diaries

- **Adding an entry to a shared diary is its author's choice and shows it to the diary's members**; the web says so ("Everyone in Family will see this entry. Only you can change it.") before the choice is saved. A locked or sealed entry, or one whose home is locked, cannot be added (`409 ENTRY_DIARIES_LOCKED`).
- **Members read it there, and only read it:** it is in the shared diary's journal, All diaries, search, the calendar, permalinks, Highlights and the other reading views, the diary's stats and the owner's whole-diary books and exports, with its writer's name, through the read scope (`sharedListScopeSql` now holds the other members' entries shown in a diary shared with the reader). Working on it (editing, deleting, archiving, its favourite star, its tasks, its history, its files) follows its home's sharing, so for an entry homed in the author's private diary it stays the author's: the work scope (`entryAccessSql`) is unchanged and answers it as missing. Its home diary and its other diaries are the author's own and are never sent to another member: the entry is answered as being in the shared diary the member reads it through (`linked: true`), and the web shows it read-only, saying who shows it there.
- **Leaving a shared diary drops the leaver's entries' links to it**; their entries stay in their homes. An entry homed in a shared diary can be shown in its author's private diaries, by its author; the other members never see that.
- **The memoir and the default diary still cannot be shared** (ADR 0026), and a shared diary still cannot be locked, so the lock rule above never meets a shared diary.

### Import and export

- **Exports list every diary of an entry:** its home as before (`diary`) and its other diaries (`alsoIn` in JSON, an `also_in` column in CSV, `**Also in:**` in Markdown, `--{alsoIn:…}` in the text format, `also_in` in the Markdown archive's front matter), for the writer's own entries; another member's entry in the owner's whole-diary export names no other diary.
- **Imports turn them back into links** (slice 2) for every format Thoughty exports as data: JSON, Markdown (`**Also in:**`, names split on `, ` as written), the text format, and, since the owner's answer of 2026-12-02 ("Both"), the CSV file (its `also_in` column, names split on `;`) and the Markdown archive (its `also_in` front matter list), which now import too ([Features](../features.md), **Thoughty's own exports, imported back**). The archive's entries go through the same `IoService.importEntries` as a file's, so their links follow exactly these rules before their files are attached. Each name is the importer's diary of that name (ignoring case and surrounding spaces), their own first, then one shared with them as an active member, and a private diary is created for a name none matches, as app imports create diaries for their journals (`findOrCreateDiaries`); the missing names are created before the entries' homes are matched, so a home of the same name goes there too, only for entries not skipped as duplicates and for no more than the first 10 names of an entry, so a file cannot make diaries no entry goes to. `EntryDiariesService.linkImported` then applies this ADR's rules link by link, leaving out and counting each one refused: to the entry's own home (an export of one diary names the entry's home among its other diaries), a locked diary or from a locked home, the memoir's diary or from it, a diary the importer may not write in (one shared with them while sharing is off), and past the 10 other diaries; an imported entry is never locked or sealed. The answer says `alsoInLinkedCount`, `alsoInSkippedCount` and `createdDiaries`, which the web adds to its import message. Links to a shared diary come back as the writer had them: the file is their own record of their choice.

### Every read path

| Read path | How it treats an entry's other diaries |
|---|---|
| Journal list, its count and tags, word search, calendar and its days, year and month jump, random entry, reader, open tasks, Highlights, comfort reads | Narrowed to a diary: homed or shown there (`entryInDiarySql`). All diaries: each entry once. |
| Stats, streak, personal records, writing goals, year in review, weekly reflection | Per diary: homed or shown there; goals count it in each of its diaries; all diaries once. |
| Books, exports, Markdown archive, cloud sync, emails, writing reminders, the public API's list | Per diary: homed or shown there; exports name the other diaries. |
| AI reads of a diary (meaning search, duplicates, entries chat, readings) | Per diary: homed or shown there; each entry by its home's AI mode. |
| Shared diaries' read scope (`SharedDiaryAccessService.readScope`, `wholeDiaryScope`, `statsScope`) | Holds another member's entry shown in a diary shared with the reader, under the same guards (not sealed, not locked, no block), answered as in that diary and read-only. |
| Work scope (`entryAccessSql`, `findMemberEntry`): edit, delete, archive, favourite, tasks, history, files, AI on an entry | Unchanged: the home's sharing decides. |
| Lock and AI mode copies, departures, recycle bin listing, memoir, default diary, an entry's `diary_id` in every answer | Unchanged: the home (another member's entry read through a link is answered as in the shared diary, above). The data download lists the links (`entryDiaries`). |

## Consequences

- Every statement that does not opt in keeps reading the home, so the PIN lock, AI modes and ADR 0026's access rule hold for every entry without change; a read that should show other diaries opts in through `entryInDiarySql` or the read scope, and a PostgreSQL spec checks the lock, shared-diary and co-writer cases cannot leak.
- One more table and four triggers on writes to `entries`, `entry_diaries` and `diary_members`; a diary-narrowed read adds an indexed `EXISTS`.
- The web shows "Also in" on the writer's own entries, an **Also in…** picker in the composer, the entry's **More actions** and the bulk actions, and asks the deletion question in **Manage Diaries**.
- A re-imported Thoughty export (JSON, Markdown, text, CSV or the Markdown archive) shows its entries in their other diaries again, which may create diaries; the import summary counts what was linked and left out.
