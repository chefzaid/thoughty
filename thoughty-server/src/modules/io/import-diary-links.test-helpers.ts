import type { DataSource } from 'typeorm';
import { Diary, Entry } from '@/database/entities';
import { DiariesService } from '@/modules/diaries/diaries.service';
import { DiaryEntryTransferService } from '@/modules/diaries/diary-entry-transfer.service';
import { EntryDiariesService } from '@/modules/entry-diaries/entry-diaries.service';
import type { SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';
import { sharedDiaryAccessOn } from '@/modules/shared-diaries/shared-diaries.test-helpers';
import { ImportDiaryLinksService } from './import-diary-links.service';

/** The real `ImportDiaryLinksService` on a test database, for an `IoService` built by hand. */
export function importDiaryLinksOn(dataSource: DataSource, shared: SharedDiaryAccessService = sharedDiaryAccessOn(dataSource)): ImportDiaryLinksService {
  const diaries = dataSource.getRepository(Diary);
  return new ImportDiaryLinksService(
    diaries,
    new DiariesService(diaries, new DiaryEntryTransferService(dataSource.getRepository(Entry))),
    new EntryDiariesService(dataSource, shared),
  );
}
