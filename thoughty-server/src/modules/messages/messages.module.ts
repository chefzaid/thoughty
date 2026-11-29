import { Module } from '@nestjs/common';
import { ConversationsController } from './conversations.controller';
import { ConversationsService } from './conversations.service';
import { GroupConversationsController } from './group-conversations.controller';
import { GroupConversationsService } from './group-conversations.service';
import { MessageRequestsController } from './message-requests.controller';
import { MessageRequestsService } from './message-requests.service';

@Module({
  // MessageRequestsController first: its `requests` routes come before `:conversationId`
  controllers: [MessageRequestsController, ConversationsController, GroupConversationsController],
  providers: [ConversationsService, GroupConversationsService, MessageRequestsService],
})
export class MessagesModule {}
