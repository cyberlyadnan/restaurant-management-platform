import { Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { DigitalBillService } from './digital-bill.service';

@ApiTags('digital-bill')
@RequireFeature('digital_bill')
@Controller('v1')
export class DigitalBillController {
  constructor(private readonly bills: DigitalBillService) {}

  @BranchAuth('bills.print')
  @Post('orders/:id/share')
  share(@Query('branchId') branchId: string, @Param('id') id: string) {
    return this.bills.share(branchId, id);
  }

  @Get('public/bills/:token')
  bill(@Param('token') token: string) {
    return this.bills.publicBill(token);
  }
}
