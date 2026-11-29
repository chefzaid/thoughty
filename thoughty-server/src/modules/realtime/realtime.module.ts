import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RealtimeAudienceService } from './realtime-audience.service';
import { RealtimeAuthService } from './realtime-auth.service';
import { RealtimeNotifyBridge } from './realtime-notify-bridge';
import { RealtimeGateway } from './realtime.gateway';

/** The real-time socket for signed-in writers' browsers; events are sent with `common/realtime`. */
@Module({
  imports: [AuthModule],
  providers: [RealtimeAudienceService, RealtimeAuthService, RealtimeNotifyBridge, RealtimeGateway],
})
export class RealtimeModule {}
