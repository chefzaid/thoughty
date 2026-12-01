import { PERSON_DATES_JSON_SQL, toPersonDate, type PersonDateColumns } from './person-dates';

/** Anything that runs a query: a data source, a repository or a query runner. */
interface DownloadQueryRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

type PersonDownloadRow = { dates: PersonDateColumns[]; id: number; name: string; handles: string[]; entryIds: number[]; createdAt: Date; updatedAt: Date }
  & { reachOutDays: number | string | null; lastContactOn: string | null; notes: string | null; groups: string[] };

/**
 * The people the writer mentions, for their data download: their handles, their birthday and anniversaries, their
 * reach-out reminder and last contact, the writer's notes on them, their groups, and the entries (recycle bin
 * included) that mention them. The ID is what a saved search's `personId` filter refers to.
 */
export async function collectPeopleForDownload(runner: DownloadQueryRunner, userId: number) {
  const rows = (await runner.query(
    `SELECT p.id, p.name, p.created_at AS "createdAt", p.updated_at AS "updatedAt",
            ${PERSON_DATES_JSON_SQL} AS dates,
            p.reach_out_days AS "reachOutDays", to_char(p.last_contact_on, 'YYYY-MM-DD') AS "lastContactOn", p.notes, p.groups,
            COALESCE((SELECT array_agg(h.handle ORDER BY h.created_at, h.handle) FROM person_handles h WHERE h.person_id = p.id), '{}') AS handles,
            COALESCE((SELECT array_agg(ep.entry_id ORDER BY ep.entry_id) FROM entry_people ep WHERE ep.person_id = p.id), '{}') AS "entryIds"
       FROM people p
      WHERE p.user_id = $1
      ORDER BY p.id`,
    [userId],
  )) as PersonDownloadRow[];
  return rows.map((person) => ({
    id: person.id,
    name: person.name,
    handles: person.handles,
    dates: person.dates.map(toPersonDate),
    reachOutDays: person.reachOutDays === null ? null : Number(person.reachOutDays),
    lastContactOn: person.lastContactOn,
    notes: person.notes,
    groups: person.groups,
    entryIds: person.entryIds.map(Number),
    createdAt: person.createdAt,
    updatedAt: person.updatedAt,
  }));
}
