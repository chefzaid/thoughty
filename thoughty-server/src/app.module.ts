import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { DatabaseModule } from './database';
import { AuthModule, JwtAuthGuard } from './modules/auth';
import { EntriesModule } from './modules/entries';
import { DiariesModule } from './modules/diaries';
import { StatsModule } from './modules/stats';
import { UserConfigModule } from './modules/config';
import { IoModule } from './modules/io';
import { BooksModule } from './modules/books';
import { AttachmentsModule } from './modules/attachments';
import { AiModule } from './modules/ai';
import { CloudSyncModule } from './modules/cloud-sync';
import { MetricsModule } from './modules/metrics';
import { FeatureRequestsModule } from './modules/feature-requests';
import { ContactModule } from './modules/contact';
import { SocialModule } from './modules/social';
import { MessagesModule } from './modules/messages';
import { RealtimeModule } from './modules/realtime';
import { MemoirModule } from './modules/memoir';
import { ReviewModule } from './modules/review';
import { RecycleBinModule } from './modules/recycle-bin';
import { SavedSearchesModule } from './modules/saved-searches';
import { LifeErasModule } from './modules/life-eras';
import { LifeModule } from './modules/life';
import { LifeCheckInReminderModule } from './modules/life-check-in-reminder';
import { WritersCalendarModule } from './modules/writers-calendar';
import { CalendarModule } from './modules/calendar';
import { PeopleModule } from './modules/people';
import { OnThisDayEmailModule } from './modules/on-this-day-email';
import { MonthlyRecapEmailModule } from './modules/monthly-recap-email';
import { WritingReminderEmailModule } from './modules/writing-reminder-email';
import { PushNotificationsModule } from './modules/push-notifications';
import { YearReviewEmailModule } from './modules/year-review-email';
import { OptInEmailModule } from './modules/opt-in-email';
import { AccountPurgeModule } from './modules/account-purge';
import { TimeCapsuleEmailModule } from './modules/time-capsules';
import { ShareLinksModule } from './modules/share-links';
import { AudiencesModule } from './modules/audiences';
import { ComposerDraftsModule } from './modules/composer-drafts';
import { ContentLockModule } from './modules/content-lock';
import { AccessTokensModule } from './modules/access-tokens';
import { ModerationModule } from './modules/moderation';
import { AdminModule } from './modules/admin';
import { AppStatusModule } from './modules/app-status';
import { SharedAiChatsModule } from './modules/shared-ai-chats';
import { SharedDiariesModule } from './modules/shared-diaries';
import { EntryDiariesModule } from './modules/entry-diaries/entry-diaries.module';
import { HealthController } from './health.controller';
import {
  AccountThrottlerGuard,
  AppSettingsModule,
  MaintenanceGuard,
  createThrottlerModuleOptions,
  ApiErrorCodeFilter,
  DatabaseInputExceptionFilter,
  FeatureFlagGuard,
  FeatureFlagsModule,
  JsonLogger,
  applyRequestLogging,
} from './common';

@Module({
  controllers: [HealthController],
  imports: [
    // Global configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
    }),

    // Rate limiting
    ThrottlerModule.forRoot(createThrottlerModuleOptions()),

    // Database
    DatabaseModule,

    // Runtime feature flags, read by the guard below and by the services that check one
    FeatureFlagsModule,

    // The app-wide settings admins change (limits, read-only maintenance, the announcement), behind one cache
    AppSettingsModule,

    // Feature modules
    AuthModule,
    EntriesModule,
    DiariesModule,
    StatsModule,
    UserConfigModule,
    IoModule,
    BooksModule,
    AttachmentsModule,
    AiModule,
    CloudSyncModule,
    MetricsModule,
    FeatureRequestsModule,
    ContactModule,
    SocialModule,
    ModerationModule,
    AdminModule,
    AppStatusModule,
    SharedAiChatsModule,
    MessagesModule,
    RealtimeModule,
    MemoirModule,
    ReviewModule,
    RecycleBinModule,
    SavedSearchesModule,
    LifeErasModule,
    LifeModule,
    LifeCheckInReminderModule,
    WritersCalendarModule,
    CalendarModule,
    PeopleModule,
    OnThisDayEmailModule,
    MonthlyRecapEmailModule,
    WritingReminderEmailModule,
    PushNotificationsModule,
    YearReviewEmailModule,
    OptInEmailModule,
    AccountPurgeModule,
    TimeCapsuleEmailModule,
    ShareLinksModule,
    AudiencesModule,
    ComposerDraftsModule,
    ContentLockModule,
    AccessTokensModule,
    SharedDiariesModule,
    EntryDiariesModule,
  ],
  providers: [
    // Global JWT Auth Guard
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    // While read-only maintenance is on, every write but the exempt ones is refused (after auth, before rate limits)
    {
      provide: APP_GUARD,
      useClass: MaintenanceGuard,
    },
    // Global rate limits: per account once the JWT guard (above) verified one, per address otherwise
    {
      provide: APP_GUARD,
      useClass: AccountThrottlerGuard,
    },
    // Refuses a `@RequireFeature` route while its feature flag is off (after auth and rate limits)
    {
      provide: APP_GUARD,
      useClass: FeatureFlagGuard,
    },
    // Client input rejected by the database (e.g. out-of-range ids) is a 400, not a 500
    {
      provide: APP_FILTER,
      useClass: DatabaseInputExceptionFilter,
    },
    // Every HTTP error carries a machine-readable `code` the web app translates
    {
      provide: APP_FILTER,
      useClass: ApiErrorCodeFilter,
    },
    {
      provide: JsonLogger,
      useValue: new JsonLogger('App'),
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    applyRequestLogging(consumer);
  }
}
