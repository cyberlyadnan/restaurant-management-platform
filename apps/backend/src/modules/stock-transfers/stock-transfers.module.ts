import { Module } from '@nestjs/common';
import { NotificationsModule } from '../../notifications/notifications.module';
import { InventoryModule } from '../inventory/inventory.module';
import { StockTransfersController } from './stock-transfers.controller';
import { StockTransfersService } from './stock-transfers.service';

@Module({
  imports: [InventoryModule, NotificationsModule],
  controllers: [StockTransfersController],
  providers: [StockTransfersService],
})
export class StockTransfersModule {}
