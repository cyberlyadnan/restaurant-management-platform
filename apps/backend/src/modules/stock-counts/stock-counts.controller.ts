import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  stockCountLinesSchema,
  type SessionUser,
  type StockCountLinesDto,
} from '@nodedr-restaurant/types';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { StockCountsService } from './stock-counts.service';

@ApiTags('stock-counts')
@RequireFeature('stock_count')
@Controller('v1/stock-counts')
export class StockCountsController {
  constructor(private readonly counts: StockCountsService) {}

  @BranchAuth('inventory.manage')
  @Get()
  list(@Query('branchId') branchId: string) {
    return this.counts.list(branchId);
  }

  @BranchAuth('inventory.manage')
  @Post()
  start(@Query('branchId') branchId: string, @CurrentUser() user: SessionUser) {
    return this.counts.start(branchId, user.id);
  }

  @BranchAuth('inventory.manage')
  @Get(':id')
  get(@Query('branchId') branchId: string, @Param('id') id: string) {
    return this.counts.get(branchId, id);
  }

  @BranchAuth('inventory.manage')
  @Patch(':id')
  saveLines(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(stockCountLinesSchema))
    dto: StockCountLinesDto,
  ) {
    return this.counts.saveLines(branchId, id, dto);
  }

  @BranchAuth('inventory.manage')
  @Post(':id/finish')
  finish(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @CurrentUser() user: SessionUser,
  ) {
    return this.counts.finish(branchId, id, user.id);
  }

  @BranchAuth('inventory.manage')
  @Delete(':id')
  discard(@Query('branchId') branchId: string, @Param('id') id: string) {
    return this.counts.discard(branchId, id);
  }
}
