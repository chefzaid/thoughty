import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Entry, SharedAiChat, SharedAiChatComment, SharedAiChatLike } from '@/database/entities';
import { SocialModule } from '@/modules/social/social.module';
import { SharedAiChatSocialController, SharedAiChatsController } from './shared-ai-chats.controller';
import { SharedAiChatSocialService } from './shared-ai-chat-social.service';
import { SharedAiChatsService } from './shared-ai-chats.service';

/** An entry's AI chat shared under the entry: the writer's share, and readers' likes and comments on it. */
@Module({
  imports: [TypeOrmModule.forFeature([Entry, SharedAiChat, SharedAiChatLike, SharedAiChatComment]), SocialModule],
  controllers: [SharedAiChatsController, SharedAiChatSocialController],
  providers: [SharedAiChatsService, SharedAiChatSocialService],
})
export class SharedAiChatsModule {}
