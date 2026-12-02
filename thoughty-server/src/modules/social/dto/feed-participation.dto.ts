import { ApiProperty } from '@nestjs/swagger';
import { StrictBoolean } from '@/common/validation';

export class FeedParticipationDto {
  @ApiProperty({
    example: false,
    description:
      'Share in the public feed. Turning it off makes every public entry private and a public diary default private',
  })
  @StrictBoolean()
  enabled!: boolean;
}

export class FeedParticipationStateDto {
  @ApiProperty({ example: true, description: 'Whether the writer shares in the public feed (on for a new account)' })
  enabled!: boolean;

  @ApiProperty({ example: 0, description: 'Entries made private by turning it off (0 otherwise)' })
  madePrivate!: number;
}
