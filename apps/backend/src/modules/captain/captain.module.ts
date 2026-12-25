import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module';
import { CaptainController } from './captain.controller';
import { CaptainService } from './captain.service';

@Module({
  imports: [OrdersModule],
  controllers: [CaptainController],
  providers: [CaptainService],
})
export class CaptainModule {}
