import { Module, OnModuleInit } from '@nestjs/common';
import { OrderExtensionsService } from '../../common/extensions/order-extensions.service';
import { BranchAccessService } from '../../common/services/branch-access.service';
import { GoodsReceiptsService } from './goods-receipts.service';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { PurchaseOrdersService } from './purchase-orders.service';
import { StockService } from './stock.service';
import { WasteService } from './waste.service';

@Module({
  controllers: [InventoryController],
  providers: [
    InventoryService,
    PurchaseOrdersService,
    GoodsReceiptsService,
    WasteService,
    StockService,
    BranchAccessService,
  ],
  exports: [InventoryService, StockService],
})
export class InventoryModule implements OnModuleInit {
  constructor(
    private readonly extensions: OrderExtensionsService,
    private readonly inventory: InventoryService,
  ) {}

  onModuleInit() {
    this.extensions.register({
      key: 'inventory',
      onFirstPayment: (tx, { branchId, userId, items }) =>
        this.inventory.deductForOrderItems(tx, branchId, userId, items),
    });
  }
}
