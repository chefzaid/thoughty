import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager } from 'typeorm';
import { apiError } from '@/common/errors';
import { READER_LIST_NAME_UNIQUE_INDEX } from '@/database/entities';
import { assertApprovedFollowers, distinctIds } from './audience-checks';
import { READER_LISTS_SQL, REPLACE_LIST_MEMBERS_SQL } from './audiences.sql';
import { MAX_READER_LISTS, type AudienceWriterDto, type ReaderListDto, type ReaderListsResponseDto, type SaveReaderListDto } from './dto';

interface ReaderListRow {
  id: number;
  name: string;
  created_at: Date;
  members: AudienceWriterDto[];
  entry_count: number;
}

const toReaderList = (row: ReaderListRow): ReaderListDto => ({
  id: Number(row.id),
  name: row.name,
  members: row.members.map((member) => ({ ...member, id: Number(member.id) })),
  entryCount: Number(row.entry_count),
  createdAt: new Date(row.created_at).toISOString(),
});

/** Runs `save`, answering `409 READER_LIST_NAME_TAKEN` when the writer has another list of that name. */
async function withUniqueName<T>(save: () => Promise<T>): Promise<T> {
  try {
    return await save();
  } catch (error: unknown) {
    const { code, constraint } = error as { code?: string; constraint?: string };
    if (code === '23505' && constraint === READER_LIST_NAME_UNIQUE_INDEX) {
      throw apiError(ConflictException, 'READER_LIST_NAME_TAKEN');
    }
    throw error;
  }
}

/**
 * A writer's lists of approved followers ("Family"), to share an entry with them all at once. Entries keep a list
 * by reference: changing its members changes who reads them, and deleting it takes those readers away from them.
 */
@Injectable()
export class ReaderListsService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async list(userId: number): Promise<ReaderListsResponseDto> {
    const rows = (await this.dataSource.query(READER_LISTS_SQL, [userId, null])) as ReaderListRow[];
    return { lists: rows.map(toReaderList) };
  }

  /** A new list, up to {@link MAX_READER_LISTS} (`409 READER_LIST_LIMIT_REACHED`). */
  async create(userId: number, dto: SaveReaderListDto): Promise<ReaderListDto> {
    const memberIds = distinctIds(dto.memberIds);
    await assertApprovedFollowers(this.dataSource, userId, memberIds);
    const listId = await withUniqueName(() =>
      this.dataSource.transaction(async (manager) => {
        // The writer's row is locked, so two lists made at once cannot both pass the limit
        await manager.query('SELECT 1 FROM users WHERE id = $1 FOR UPDATE', [userId]);
        const [{ count }] = (await manager.query('SELECT COUNT(*)::int AS count FROM reader_lists WHERE user_id = $1', [
          userId,
        ])) as { count: number }[];
        if (Number(count) >= MAX_READER_LISTS) {
          throw apiError(ConflictException, 'READER_LIST_LIMIT_REACHED');
        }
        const [list] = (await manager.query('INSERT INTO reader_lists (user_id, name) VALUES ($1, $2) RETURNING id', [
          userId,
          dto.name,
        ])) as { id: number }[];
        await manager.query(REPLACE_LIST_MEMBERS_SQL, [list.id, memberIds]);
        return Number(list.id);
      }),
    );
    return this.findOne(userId, listId);
  }

  /** Renames the list and sets its members; the entries using it follow at once. */
  async update(userId: number, listId: number, dto: SaveReaderListDto): Promise<ReaderListDto> {
    const memberIds = distinctIds(dto.memberIds);
    await assertApprovedFollowers(this.dataSource, userId, memberIds);
    await withUniqueName(() =>
      this.dataSource.transaction(async (manager) => {
        await this.lockOwn(manager, userId, listId);
        await manager.query('UPDATE reader_lists SET name = $2, updated_at = now() WHERE id = $1', [listId, dto.name]);
        await manager.query(REPLACE_LIST_MEMBERS_SQL, [listId, memberIds]);
      }),
    );
    return this.findOne(userId, listId);
  }

  /** Deletes the list: the entries shared with it lose the readers it gave them (an entry left with none is read by no one). */
  async remove(userId: number, listId: number): Promise<{ success: boolean }> {
    // TypeORM answers a DELETE on PostgreSQL with `[rows, affected]`
    const [, affected] = (await this.dataSource.query('DELETE FROM reader_lists WHERE id = $1 AND user_id = $2', [
      listId,
      userId,
    ])) as [unknown[], number];
    if (!affected) {
      throw apiError(NotFoundException, 'READER_LIST_NOT_FOUND');
    }
    return { success: true };
  }

  private async findOne(userId: number, listId: number): Promise<ReaderListDto> {
    const [row] = (await this.dataSource.query(READER_LISTS_SQL, [userId, listId])) as ReaderListRow[];
    return toReaderList(row);
  }

  /** Locks the writer's list for the update; anyone else's, or a missing one, answers `404 READER_LIST_NOT_FOUND`. */
  private async lockOwn(manager: EntityManager, userId: number, listId: number): Promise<void> {
    const rows = (await manager.query('SELECT id FROM reader_lists WHERE id = $1 AND user_id = $2 FOR UPDATE', [
      listId,
      userId,
    ])) as unknown[];
    if (rows.length === 0) {
      throw apiError(NotFoundException, 'READER_LIST_NOT_FOUND');
    }
  }
}
