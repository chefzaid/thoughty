import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Setting } from '@/database/entities';
import { AppStatusController } from './app-status.controller';
import { AppStatusService } from './app-status.service';

@Module({
  imports: [TypeOrmModule.forFeature([Setting])],
  controllers: [AppStatusController],
  providers: [AppStatusService],
})
export class AppStatusModule {}
