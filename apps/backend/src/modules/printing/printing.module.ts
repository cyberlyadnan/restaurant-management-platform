import { Module, OnModuleInit } from '@nestjs/common';
import { OrderExtensionsService } from '../../common/extensions/order-extensions.service';
import {
  PrintAgentController,
  PrintingController,
} from './printing.controller';
import { PrintingService } from './printing.service';

@Module({
  controllers: [PrintingController, PrintAgentController],
  providers: [PrintingService],
})
export class PrintingModule implements OnModuleInit {
  constructor(
    private readonly extensions: OrderExtensionsService,
    private readonly printing: PrintingService,
  ) {}

  onModuleInit() {
    this.extensions.register({
      key: 'printing',
      onKotsCreated: async (branchId, kotIds) => {
        await this.printing.printKots(branchId, kotIds, true);
      },
      onOrderPaid: async (branchId, orderId) => {
        await this.printing.printReceipt(branchId, orderId, true);
      },
    });
  }
}
