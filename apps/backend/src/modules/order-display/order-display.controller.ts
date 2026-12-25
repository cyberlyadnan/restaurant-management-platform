import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { OrderDisplayService } from './order-display.service';

@ApiTags('order-display')
@RequireFeature('order_display')
@Controller('v1')
export class OrderDisplayController {
  constructor(private readonly display: OrderDisplayService) {}

  @BranchAuth('settings.manage')
  @Post('order-display/link')
  link(@Query('branchId') branchId: string, @Body('renew') renew: unknown) {
    return this.display.link(branchId, renew === true);
  }

  @Get('public/display/:token')
  board(@Param('token') token: string) {
    return this.display.board(token);
  }
}
