import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  deliverySchema,
  deliveryUpdateSchema,
  type DeliveryDto,
  type SessionUser,
} from '@nodedr-restaurant/types';
import type { DeliveryStatus } from '@prisma/client';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DeliveryService } from './delivery.service';

@ApiTags('delivery')
@RequireFeature('delivery')
@Controller('v1/deliveries')
export class DeliveryController {
  constructor(private readonly delivery: DeliveryService) {}

  @BranchAuth('delivery.manage')
  @Get()
  board(@Query('branchId') branchId: string) {
    return this.delivery.board(branchId);
  }

  @BranchAuth('delivery.manage', 'orders.create')
  @Post()
  create(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Body(new ZodValidationPipe(deliverySchema as never)) dto: DeliveryDto,
  ) {
    return this.delivery.create(branchId, user.id, dto);
  }

  @BranchAuth('delivery.manage')
  @Patch(':id')
  update(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(deliveryUpdateSchema))
    dto: { riderId?: string | null; status?: DeliveryStatus },
  ) {
    return this.delivery.update(branchId, id, dto);
  }
}
