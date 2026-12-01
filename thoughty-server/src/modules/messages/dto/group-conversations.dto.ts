import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { StrictInt } from '@/common/validation';
import { APP_LIMITS } from '@/common/app-settings/app-limits';
import { GROUP_NAME_MAX_LENGTH } from '@/database/entities';
import { SendMessageDto } from './conversations.dto';

/** How many other writers a new group starts with at least, so it is more than a one-to-one conversation. */
export const GROUP_MIN_OTHER_MEMBERS = 2;

/** A group's name as sent: trimmed, and an empty one is no name. */
const toGroupName = ({ value }: TransformFnParams): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
};

export class CreateGroupDto extends SendMessageDto {
  @ApiProperty({
    type: [Number],
    description: `The writers to put in the group with you, each following you and followed by you: ${GROUP_MIN_OTHER_MEMBERS} to one fewer than the \`groupMembers\` limit in effect (19 by default, ${APP_LIMITS.groupMembers.max - 1} at most)`,
    example: [2, 4],
    minItems: GROUP_MIN_OTHER_MEMBERS,
    maxItems: APP_LIMITS.groupMembers.max - 1,
  })
  @IsArray()
  @ArrayMinSize(GROUP_MIN_OTHER_MEMBERS)
  @ArrayMaxSize(APP_LIMITS.groupMembers.max - 1)
  @ArrayUnique()
  @StrictInt({ each: true })
  @Min(1, { each: true })
  memberIds!: number[];

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: GROUP_NAME_MAX_LENGTH,
    example: 'Sunday walkers',
    description: "The group's name; left out, empty or null shows its members' names instead",
  })
  @IsOptional()
  @Transform(toGroupName)
  @IsString()
  @MaxLength(GROUP_NAME_MAX_LENGTH)
  name?: string | null;
}

export class RenameGroupDto {
  @ApiProperty({
    type: String,
    nullable: true,
    maxLength: GROUP_NAME_MAX_LENGTH,
    example: 'Sunday walkers',
    description: "The group's new name; empty or null takes the name away, so its members' names show",
  })
  @Transform(toGroupName)
  @ValidateIf((_dto, value) => value !== null)
  @IsString()
  @MaxLength(GROUP_NAME_MAX_LENGTH)
  name!: string | null;
}
