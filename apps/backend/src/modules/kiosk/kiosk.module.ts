import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module';
import { PublicModule } from '../public/public.module';
import { KioskController } from './kiosk.controller';
import { KioskService } from './kiosk.service';

@Module({
  imports: [OrdersModule, PublicModule],
  controllers: [KioskController],
  providers: [KioskService],
})
export class KioskModule {}
