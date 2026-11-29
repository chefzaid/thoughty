import { ApiProperty } from '@nestjs/swagger';
import { StrictBoolean } from '@/common/validation';

export class MessageRequestSettingDto {
  @ApiProperty({
    description:
      "Accept message requests from writers you don't follow back: a writer you do not follow each other with, who can see you in the public feed, may send you one first message, which waits in Requests until you accept or decline it",
  })
  @StrictBoolean()
  enabled!: boolean;
}
