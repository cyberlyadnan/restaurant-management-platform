import { Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { CaptainService } from './captain.service';

@ApiTags('captain')
@RequireFeature('captain')
@Controller('v1/captain')
export class CaptainController {
  constructor(private readonly captain: CaptainService) {}

  @BranchAuth('orders.create')
  @Get()
  floor(@Query('branchId') branchId: string) {
    return this.captain.floor(branchId);
  }

  @BranchAuth('orders.edit')
  @Post('tickets/:id/served')
  served(@Query('branchId') branchId: string, @Param('id') id: string) {
    return this.captain.served(branchId, id);
  }
}
