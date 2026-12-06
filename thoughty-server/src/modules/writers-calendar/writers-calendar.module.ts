import { Module } from '@nestjs/common';
import { WritersCalendarController } from './writers-calendar.controller';
import { WritersCalendarService } from './writers-calendar.service';

@Module({
  controllers: [WritersCalendarController],
  providers: [WritersCalendarService],
  exports: [WritersCalendarService],
})
export class WritersCalendarModule {}
