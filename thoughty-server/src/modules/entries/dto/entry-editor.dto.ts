import { ApiProperty } from '@nestjs/swagger';

/** A writer who edited an entry, as the feed shows writers. */
export class EntryEditorDto {
  @ApiProperty({ example: 2 })
  id: number;

  @ApiProperty({ example: 'maya' })
  username: string;

  @ApiProperty({ type: String, nullable: true, example: null })
  avatarUrl: string | null;
}
