import { Module } from '@nestjs/common';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { PushService } from './push.service';

// RealtimeGateway is provided by the @Global() RealtimeModule (see
// realtime.module.ts) and PrismaService by the @Global() PrismaModule, so
// neither needs an explicit import here — same pattern TablesModule/
// OrdersModule already rely on.
@Module({
  controllers: [NotificationsController, AlertsController],
  providers: [NotificationsService, AlertsService, PushService],
  exports: [NotificationsService, AlertsService],
})
export class NotificationsModule {}
