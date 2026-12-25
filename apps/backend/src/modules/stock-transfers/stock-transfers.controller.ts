import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  transferQuantitiesSchema,
  transferSchema,
  type SessionUser,
  type TransferDto,
  type TransferQuantitiesDto,
} from '@nodedr-restaurant/types';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { StockTransfersService } from './stock-transfers.service';

const quantities = new ZodValidationPipe(transferQuantitiesSchema);

@ApiTags('stock-transfers')
@RequireFeature('stock_transfer')
@Controller('v1/stock-transfers')
export class StockTransfersController {
  constructor(private readonly transfers: StockTransfersService) {}

  @BranchAuth('inventory.manage')
  @Get()
  overview(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
  ) {
    return this.transfers.overview(user.restaurantId, branchId);
  }

  @BranchAuth('inventory.manage')
  @Get('outlets/:id/stock')
  stockOf(@CurrentUser() user: SessionUser, @Param('id') id: string) {
    return this.transfers.stockOf(user.restaurantId, id);
  }

  @BranchAuth('inventory.manage')
  @Post()
  create(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Body(new ZodValidationPipe(transferSchema as never)) dto: TransferDto,
  ) {
    return this.transfers.create(user.restaurantId, branchId, user.id, dto);
  }

  @BranchAuth('inventory.manage')
  @Post(':id/send')
  send(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Body(quantities) dto: TransferQuantitiesDto,
  ) {
    return this.transfers.send(branchId, id, user.id, dto);
  }

  @BranchAuth('inventory.manage')
  @Post(':id/receive')
  receive(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Body(quantities) dto: TransferQuantitiesDto,
  ) {
    return this.transfers.receive(branchId, id, user.id, dto);
  }

  @BranchAuth('inventory.manage')
  @Post(':id/cancel')
  cancel(@Query('branchId') branchId: string, @Param('id') id: string) {
    return this.transfers.cancel(branchId, id);
  }
}
