import { Module } from '@nestjs/common';
import { NotificationsModule } from '../../notifications/notifications.module';
import { OrdersModule } from '../orders/orders.module';
import { PublicModule } from '../public/public.module';
import { QrOrderingController } from './qr-ordering.controller';
import { QrOrderingService } from './qr-ordering.service';

@Module({
  imports: [NotificationsModule, OrdersModule, PublicModule],
  controllers: [QrOrderingController],
  providers: [QrOrderingService],
})
export class QrOrderingModule {}
