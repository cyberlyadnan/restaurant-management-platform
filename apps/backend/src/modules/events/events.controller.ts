import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  EVENT_STATUSES,
  eventSchema,
  moneyInSchema,
  type EventDto,
  type MoneyInDto,
  type SessionUser,
} from '@nodedr-restaurant/types';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { EventsService } from './events.service';

const body = new ZodValidationPipe(eventSchema as never);

@ApiTags('events')
@RequireFeature('events')
@Controller('v1')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @BranchAuth('events.manage')
  @Get('events')
  list(@Query('branchId') branchId: string) {
    return this.events.list(branchId);
  }

  @BranchAuth('events.manage')
  @Get('events/:id')
  get(@Query('branchId') branchId: string, @Param('id') id: string) {
    return this.events.get(branchId, id);
  }

  @BranchAuth('events.manage')
  @Post('events')
  create(@Query('branchId') branchId: string, @Body(body) dto: EventDto) {
    return this.events.save(branchId, dto);
  }

  @BranchAuth('events.manage')
  @Put('events/:id')
  update(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Body(body) dto: EventDto,
  ) {
    return this.events.save(branchId, dto, id);
  }

  @BranchAuth('events.manage')
  @Patch('events/:id/status')
  setStatus(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Body('status') status: unknown,
  ) {
    const next = EVENT_STATUSES.find((s) => s === status);
    if (!next) throw new BadRequestException('Unknown status');
    return this.events.setStatus(branchId, id, next);
  }

  @BranchAuth('events.manage')
  @Post('events/:id/payments')
  pay(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @CurrentUser() user: SessionUser,
    @Body(new ZodValidationPipe(moneyInSchema as never)) dto: MoneyInDto,
  ) {
    return this.events.pay(branchId, id, user.id, dto);
  }

  @Get('public/quotes/:token')
  quote(@Param('token') token: string) {
    return this.events.quote(token);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('public/quotes/:token/accept')
  accept(@Param('token') token: string, @Body('total') total: unknown) {
    return this.events.accept(token, Number(total));
  }
}
