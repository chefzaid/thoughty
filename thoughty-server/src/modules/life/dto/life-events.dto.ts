import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsOptional, Min, ValidateIf } from 'class-validator';
import { StrictInt } from '@/common/validation';
import type { LifeEventImpact } from '@/database/entities';

/** How many entries one writer can mark as life events. */
export const LIFE_EVENT_LIMIT = 2000;
/** How a life event weighed: -2 (very hard), -1 (hard), 0 (neither), 1 (good), 2 (very good). */
export const LIFE_EVENT_IMPACTS: readonly LifeEventImpact[] = [-2, -1, 0, 1, 2];
/** The most photos an event carries in the list: its entry's first images. */
export const LIFE_EVENT_PHOTOS = 3;

const isSet = (_dto: unknown, value: unknown) => value !== null && value !== undefined;

/** Marks one of the writer's entries as a life event, or changes its mark. */
export class SetLifeEventDto {
  @ApiProperty({ enum: LIFE_EVENT_IMPACTS, example: 2, description: 'How it weighed: -2 very hard, -1 hard, 0 neither, 1 good, 2 very good' })
  @StrictInt()
  @IsIn(LIFE_EVENT_IMPACTS)
  impact!: LifeEventImpact;

  @ApiProperty({ type: Number, nullable: true, required: false, example: 4, description: 'One of the writer’s areas; null or left out for none' })
  @IsOptional()
  @ValidateIf(isSet)
  @StrictInt()
  @Min(1)
  areaId?: number | null;
}

/** One of the entry's images, shown with the event. */
export class LifeEventPhotoDto {
  @ApiProperty({ example: 88 })
  id!: number;

  @ApiProperty({ example: '1733480000000-photo.webp', description: 'Read at /api/attachments/file/{storedFilename}' })
  storedFilename!: string;

  @ApiProperty({ example: 'Lisbon.webp' })
  originalFilename!: string;
}

/** An entry marked as a life event, with what the timeline shows of it: the entry's day, title, opening words and first photos. */
export class LifeEventResponseDto {
  @ApiProperty({ example: 6 })
  id!: number;

  @ApiProperty({ example: 120 })
  entryId!: number;

  @ApiProperty({ example: '2024-06-14', description: 'The entry’s day, the day of the event' })
  date!: string;

  @ApiProperty({ type: String, nullable: true, example: 'Moved to Lisbon' })
  title!: string | null;

  @ApiProperty({ example: 'The boxes are in, the light is…', description: 'The entry’s first words, as plain text' })
  excerpt!: string;

  @ApiProperty({ type: Number, nullable: true, example: 4, description: 'The area the event belongs to; null for none' })
  areaId!: number | null;

  @ApiProperty({ enum: LIFE_EVENT_IMPACTS, example: 2 })
  impact!: LifeEventImpact;

  @ApiProperty({ type: [LifeEventPhotoDto], description: `The entry’s first images, ${LIFE_EVENT_PHOTOS} at most` })
  photos!: LifeEventPhotoDto[];
}

export class LifeEventListResponseDto {
  @ApiProperty({
    type: [LifeEventResponseDto],
    description: 'By day, the earliest first; entries in the recycle bin, sealed time capsules and, unless the request is unlocked, locked entries left out',
  })
  events!: LifeEventResponseDto[];

  @ApiProperty({ example: LIFE_EVENT_LIMIT, description: 'How many entries a writer can mark as life events' })
  limit!: number;
}
