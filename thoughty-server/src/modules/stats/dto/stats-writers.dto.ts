import { ApiProperty } from '@nestjs/swagger';

/** One writer of a shared diary picked in Stats, and what they wrote in it that the reader may reach (ADR 0026). */
export class StatsWriterDto {
  @ApiProperty({ type: Number, nullable: true, example: 2, description: 'Null for a member who left and whose account is gone' })
  id!: number | null;

  @ApiProperty({ type: String, nullable: true, example: 'maya' })
  username!: string | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  avatarUrl!: string | null;

  @ApiProperty({ example: false, description: 'Whether it is you' })
  you!: boolean;

  @ApiProperty({ example: false, description: 'Whether they left the diary; what they wrote there is now its owner’s' })
  formerMember!: boolean;

  @ApiProperty({ example: 12 })
  entries!: number;

  @ApiProperty({ example: 3400, description: 'Words, sealed time capsules left out' })
  words!: number;
}
