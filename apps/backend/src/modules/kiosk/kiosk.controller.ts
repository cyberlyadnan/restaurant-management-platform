import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { kioskOrderSchema, type KioskOrderDto } from '@nodedr-restaurant/types';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { KioskService } from './kiosk.service';

@ApiTags('kiosk')
@RequireFeature('kiosk')
@Controller('v1')
export class KioskController {
  constructor(private readonly kiosk: KioskService) {}

  @BranchAuth('settings.manage')
  @Post('kiosk/link')
  link(@Query('branchId') branchId: string, @Body('renew') renew: unknown) {
    return this.kiosk.link(branchId, renew === true);
  }

  @Get('public/kiosk/:token')
  open(@Param('token') token: string) {
    return this.kiosk.open(token);
  }

  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @Post('public/kiosk/:token/orders')
  order(
    @Param('token') token: string,
    @Body(new ZodValidationPipe(kioskOrderSchema as never)) dto: KioskOrderDto,
  ) {
    return this.kiosk.order(token, dto);
  }
}
