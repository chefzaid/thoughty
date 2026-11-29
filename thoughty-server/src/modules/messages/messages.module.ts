import { Module } from '@nestjs/common';
import { ConversationsController } from './conversations.controller';
import { ConversationsService } from './conversations.service';
import { GroupConversationsController } from './group-conversations.controller';
import { GroupConversationsService } from './group-conversations.service';

@Module({
  controllers: [ConversationsController, GroupConversationsController],
  providers: [ConversationsService, GroupConversationsService],
})
export class MessagesModule {}
