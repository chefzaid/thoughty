import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { StrictBoolean } from '@/common/validation';

/** How long an admin's note on an AI access change may be. */
export const AI_ACCESS_NOTE_MAX_LENGTH = 500;
/** How many writers with AI off the admin's list holds at once. */
export const AI_DISABLED_WRITERS_LIMIT = 100;

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** Turning AI off or back on for a writer, always with a note. */
export class SetAiAccessDto {
  @ApiProperty({ example: false, description: 'false turns AI off for the writer, true turns it back on' })
  @StrictBoolean()
  enabled!: boolean;

  @ApiProperty({
    example: 'Hundreds of rephrasings an hour from a script',
    maxLength: AI_ACCESS_NOTE_MAX_LENGTH,
    description: 'Why, for admins alone: kept in the admin log, never shown to the writer',
  })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(AI_ACCESS_NOTE_MAX_LENGTH)
  note!: string;
}

export class AiAccessChangeDto {
  @ApiProperty({ example: 7 })
  writerId!: number;

  @ApiProperty({ example: 'maya' })
  username!: string;

  @ApiProperty({ example: false })
  enabled!: boolean;

  @ApiProperty({ example: '2026-11-30T09:00:00.000Z' })
  changedAt!: string;
}

/** Finding a writer by their username or their id. */
export class AiWriterLookupQueryDto {
  @ApiProperty({ example: 'maya', description: 'A username (any case) or an account id' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  writer!: string;
}

export class AiWriterDto {
  @ApiProperty({ example: 7 })
  id!: number;

  @ApiProperty({ example: 'maya' })
  username!: string;

  @ApiProperty({ type: String, nullable: true, example: null, description: 'When AI was turned off for them; null while on' })
  aiDisabledAt!: string | null;
}

/** A writer whose AI an admin turned off, with the latest note about it. */
export class AiDisabledWriterDto extends AiWriterDto {
  @ApiProperty({ type: String, nullable: true, example: 'Hundreds of rephrasings an hour from a script' })
  note!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'owner', description: 'The admin who turned it off; null once their account is gone' })
  disabledBy!: string | null;
}

export class AiDisabledWritersResponseDto {
  @ApiProperty({ type: [AiDisabledWriterDto], description: 'The most recently turned off first, at most 100' })
  writers!: AiDisabledWriterDto[];
}
