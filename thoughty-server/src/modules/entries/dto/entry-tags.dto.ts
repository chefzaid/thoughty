// Renaming, removing and counting the tags used across a user's entries.
import { IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RenameTagDto {
  @ApiProperty({ description: 'Current tag name to rename, on your own entries only (other members’ entries in shared diaries keep theirs)' })
  @IsString()
  @MaxLength(50)
  oldTag: string;

  @ApiProperty({ description: 'New tag name that should replace the current tag' })
  @IsString()
  @MaxLength(50)
  newTag: string;
}

export class DeleteTagQueryDto {
  @ApiProperty({ description: 'Tag to remove from all of your own entries; other members’ entries in shared diaries keep it' })
  @IsString()
  @MaxLength(50)
  tag: string;
}

export class TagUsageDto {
  @ApiProperty()
  tag: string;

  @ApiProperty({ description: 'How many of your own entries use the tag: a rename or a delete changes these' })
  count: number;

  @ApiProperty({
    description:
      'How many entries of the other members of the diaries shared with you use it; a rename or a delete leaves them ' +
      'alone (they are each member’s own tags), and an entry you may not reach is never counted',
    example: 0,
  })
  sharedCount: number;

  @ApiProperty({ description: 'How many of your Life tracking log items carry the tag: a rename or a delete changes these too', example: 0 })
  lifeItemCount: number;
}

export class TagUsageListResponseDto {
  @ApiProperty({ type: [TagUsageDto] })
  tags: TagUsageDto[];
}
