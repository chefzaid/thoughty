import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PushSubscription } from '@/database/entities';
import { PushDeliveryService } from './push-delivery.service';
import { PushDevicesController } from './push-devices.controller';
import { PushDevicesService } from './push-devices.service';
import { WebPushSender } from './web-push-sender';

/** Web push: the writer's devices (`/api/push-subscriptions`) and sending to them, for the writing reminder. */
@Module({
  imports: [TypeOrmModule.forFeature([PushSubscription])],
  controllers: [PushDevicesController],
  providers: [PushDevicesService, PushDeliveryService, WebPushSender],
  exports: [PushDevicesService, PushDeliveryService],
})
export class PushNotificationsModule {}
