import { Module } from '@nestjs/common';
import { OrderDisplayController } from './order-display.controller';
import { OrderDisplayService } from './order-display.service';

@Module({
  controllers: [OrderDisplayController],
  providers: [OrderDisplayService],
})
export class OrderDisplayModule {}
