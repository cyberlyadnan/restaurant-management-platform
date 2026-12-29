import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  alertKindSchema,
  pushSubscriptionSchema,
  type PushSubscriptionDto,
  type SessionUser,
} from '@nodedr-restaurant/types';
import { Auth } from '../common/decorators/auth.decorator';
import { BranchAuth } from '../common/decorators/branch-auth.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AlertsService } from './alerts.service';
import { PushService } from './push.service';

// Everyone signed in may ask; the service returns only what their role should hear.
@ApiTags('alerts')
@Controller('v1')
export class AlertsController {
  constructor(
    private readonly alerts: AlertsService,
    private readonly push: PushService,
  ) {}

  @BranchAuth()
  @Get('alerts')
  list(@CurrentUser() user: SessionUser, @Query('branchId') branchId: string) {
    return this.alerts.list(branchId, user);
  }

  @BranchAuth()
  @Post('alerts/:kind/:id/accept')
  accept(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Param('kind', new ZodValidationPipe(alertKindSchema))
    kind: 'call' | 'ready',
    @Param('id') id: string,
  ) {
    return this.alerts.accept(branchId, user, kind, id);
  }

  @Auth()
  @Get('push/key')
  key() {
    return this.push.publicKey();
  }

  @Auth()
  @Post('push/devices')
  add(
    @CurrentUser() user: SessionUser,
    @Body(new ZodValidationPipe(pushSubscriptionSchema as never))
    dto: PushSubscriptionDto,
  ) {
    return this.push.add(user.id, dto);
  }

  @Auth()
  @Delete('push/devices')
  remove(
    @CurrentUser() user: SessionUser,
    @Query('endpoint') endpoint: string,
  ) {
    return this.push.remove(user.id, endpoint ?? '');
  }
}
