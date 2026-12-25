import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  ticketReplySchema,
  ticketSchema,
  type SessionUser,
} from '@nodedr-restaurant/types';
import { AllowInactiveSubscription } from '../../common/decorators/allow-inactive.decorator';
import { Auth } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { SupportService } from './support.service';

@ApiTags('support')
@AllowInactiveSubscription()
@Controller('v1/support')
export class SupportController {
  constructor(private readonly support: SupportService) {}

  @Auth()
  @Get('announcements')
  announcements() {
    return this.support.activeAnnouncements();
  }

  @Auth('settings.manage')
  @Get('tickets')
  tickets(@CurrentUser() user: SessionUser) {
    return this.support.tickets(user.restaurantId);
  }

  @Auth('settings.manage')
  @Post('tickets')
  open(
    @CurrentUser() user: SessionUser,
    @Body(new ZodValidationPipe(ticketSchema as never))
    dto: { subject: string; priority: string; body: string },
  ) {
    return this.support.open(user.restaurantId, user.name, dto);
  }

  // Only the platform team sets a status; a tenant's reply always reopens.
  @Auth('settings.manage')
  @Post('tickets/:id/replies')
  reply(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(ticketReplySchema.pick({ body: true })))
    dto: { body: string },
  ) {
    return this.support.reply(id, user.restaurantId, user.name, dto);
  }
}
