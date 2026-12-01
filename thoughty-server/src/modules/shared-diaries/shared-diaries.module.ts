import { Module } from '@nestjs/common';
import { DiaryInvitesController } from './diary-invites.controller';
import { DiaryInvitesService } from './diary-invites.service';
import { DiaryMembersController } from './diary-members.controller';
import { DiaryMembersService } from './diary-members.service';
import { SharedDiaryAccessService } from './shared-diary-access.service';

/** Shared diaries (ADR 0026): their members and invites, and who reaches an entry through one. */
@Module({
  controllers: [DiaryInvitesController, DiaryMembersController],
  providers: [DiaryInvitesService, DiaryMembersService, SharedDiaryAccessService],
  exports: [SharedDiaryAccessService],
})
export class SharedDiariesModule {}
