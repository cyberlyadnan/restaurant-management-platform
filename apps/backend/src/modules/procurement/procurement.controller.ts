import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UsePipes,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  purchaseRequestSchema,
  supplierInvoiceSchema,
  supplierPaymentSchema,
  supplierQuotationSchema,
  type PurchaseRequestStatus,
  type QuotationStatus,
  type SessionUser,
} from '@nodedr-restaurant/types';
import { Auth } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { BranchAccessService } from '../../common/services/branch-access.service';
import { PurchaseRequestsService } from './purchase-requests.service';
import { SupplierInvoicesService } from './supplier-invoices.service';
import { SupplierQuotationsService } from './supplier-quotations.service';

// Same URLs as before the split out of InventoryController, so existing
// clients keep working.
@ApiTags('procurement')
@RequireFeature('procurement')
@Controller('v1/inventory')
export class ProcurementController {
  constructor(
    private readonly purchaseRequestsService: PurchaseRequestsService,
    private readonly supplierQuotationsService: SupplierQuotationsService,
    private readonly supplierInvoicesService: SupplierInvoicesService,
    private readonly branchAccess: BranchAccessService,
  ) {}

  // --- Purchase requests ----------------------------------------------------------

  @Auth('inventory.manage')
  @Get('purchase-requests')
  async listPurchaseRequests(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Query('status') status?: PurchaseRequestStatus,
  ) {
    await this.branchAccess.assertAccess(user.restaurantId, branchId);
    return this.purchaseRequestsService.listPurchaseRequests(branchId, status);
  }

  @Auth('inventory.manage')
  @Get('purchase-requests/:id')
  async getPurchaseRequest(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Param('id') id: string,
  ) {
    await this.branchAccess.assertAccess(user.restaurantId, branchId);
    return this.purchaseRequestsService.getPurchaseRequest(branchId, id);
  }

  @Auth('inventory.manage')
  @Post('purchase-requests')
  @UsePipes(new ZodValidationPipe(purchaseRequestSchema))
  async createPurchaseRequest(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Body() body: unknown,
  ) {
    await this.branchAccess.assertAccess(user.restaurantId, branchId);
    return this.purchaseRequestsService.createPurchaseRequest(
      branchId,
      user.id,
      body as never,
    );
  }

  @Auth('inventory.manage')
  @Patch('purchase-requests/:id/status')
  async updatePurchaseRequestStatus(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Body() body: { status: PurchaseRequestStatus },
  ) {
    await this.branchAccess.assertAccess(user.restaurantId, branchId);
    return this.purchaseRequestsService.updateStatus(
      branchId,
      id,
      user.id,
      body.status,
    );
  }

  // --- Supplier quotations ---------------------------------------------------------

  @Auth('inventory.manage')
  @Get('quotations')
  async listQuotations(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Query('ingredientId') ingredientId?: string,
  ) {
    await this.branchAccess.assertAccess(user.restaurantId, branchId);
    return this.supplierQuotationsService.listQuotations(
      branchId,
      ingredientId,
    );
  }

  @Auth('inventory.manage')
  @Get('quotations/compare')
  async compareQuotations(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Query('ingredientId') ingredientId: string,
  ) {
    await this.branchAccess.assertAccess(user.restaurantId, branchId);
    return this.supplierQuotationsService.compareForIngredient(
      branchId,
      ingredientId,
    );
  }

  @Auth('inventory.manage')
  @Get('quotations/:id')
  async getQuotation(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Param('id') id: string,
  ) {
    await this.branchAccess.assertAccess(user.restaurantId, branchId);
    return this.supplierQuotationsService.getQuotation(branchId, id);
  }

  @Auth('inventory.manage')
  @Post('quotations')
  @UsePipes(new ZodValidationPipe(supplierQuotationSchema))
  async createQuotation(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Body() body: unknown,
  ) {
    await this.branchAccess.assertAccess(user.restaurantId, branchId);
    return this.supplierQuotationsService.createQuotation(
      branchId,
      user.id,
      body as never,
    );
  }

  @Auth('inventory.manage')
  @Patch('quotations/:id/status')
  async updateQuotationStatus(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Body() body: { status: QuotationStatus },
  ) {
    await this.branchAccess.assertAccess(user.restaurantId, branchId);
    return this.supplierQuotationsService.updateStatus(
      branchId,
      id,
      body.status,
    );
  }

  // --- Supplier invoices & payments -------------------------------------------------

  @Auth('inventory.manage')
  @Get('supplier-invoices')
  async listSupplierInvoices(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Query('supplierId') supplierId?: string,
  ) {
    await this.branchAccess.assertAccess(user.restaurantId, branchId);
    return this.supplierInvoicesService.listInvoices(branchId, supplierId);
  }

  @Auth('inventory.manage')
  @Get('supplier-invoices/:id')
  async getSupplierInvoice(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Param('id') id: string,
  ) {
    await this.branchAccess.assertAccess(user.restaurantId, branchId);
    return this.supplierInvoicesService.getInvoice(branchId, id);
  }

  @Auth('inventory.manage')
  @Post('supplier-invoices')
  @UsePipes(new ZodValidationPipe(supplierInvoiceSchema))
  async createSupplierInvoice(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Body() body: unknown,
  ) {
    await this.branchAccess.assertAccess(user.restaurantId, branchId);
    return this.supplierInvoicesService.createInvoice(
      branchId,
      user.id,
      body as never,
    );
  }

  @Auth('inventory.manage')
  @Post('supplier-invoices/:id/payments')
  @UsePipes(new ZodValidationPipe(supplierPaymentSchema))
  async recordSupplierPayment(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    await this.branchAccess.assertAccess(user.restaurantId, branchId);
    return this.supplierInvoicesService.recordPayment(
      branchId,
      id,
      user.id,
      body as never,
    );
  }

  @Auth('inventory.manage')
  @Patch('supplier-invoices/:id/cancel')
  async cancelSupplierInvoice(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Param('id') id: string,
  ) {
    await this.branchAccess.assertAccess(user.restaurantId, branchId);
    return this.supplierInvoicesService.cancelInvoice(branchId, id);
  }

  @Auth('inventory.manage')
  @Get('suppliers/:id/performance')
  async getSupplierPerformance(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Param('id') id: string,
  ) {
    await this.branchAccess.assertAccess(user.restaurantId, branchId);
    return this.supplierInvoicesService.getSupplierPerformance(branchId, id);
  }
}
