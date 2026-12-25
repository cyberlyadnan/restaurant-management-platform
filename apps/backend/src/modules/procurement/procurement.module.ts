import { Module } from '@nestjs/common';
import { ProcurementController } from './procurement.controller';
import { PurchaseRequestsService } from './purchase-requests.service';
import { SupplierInvoicesService } from './supplier-invoices.service';
import { SupplierQuotationsService } from './supplier-quotations.service';

@Module({
  controllers: [ProcurementController],
  providers: [
    PurchaseRequestsService,
    SupplierInvoicesService,
    SupplierQuotationsService,
  ],
})
export class ProcurementModule {}
