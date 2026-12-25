import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { feedbackSchema, type FeedbackDto } from '@nodedr-restaurant/types';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { FeedbackService } from './feedback.service';

@ApiTags('feedback')
@RequireFeature('feedback')
@Controller('v1')
export class FeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('public/bills/:token/feedback')
  submit(
    @Param('token') token: string,
    @Body(new ZodValidationPipe(feedbackSchema)) dto: FeedbackDto,
  ) {
    return this.feedback.submit(token, dto);
  }

  @BranchAuth('feedback.view')
  @Get('feedback')
  overview(
    @Query('branchId') branchId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.feedback.overview(branchId, from, to);
  }

  @BranchAuth('feedback.view')
  @Post('feedback/:id/resolve')
  resolve(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Body('note') note: unknown,
  ) {
    return this.feedback.resolve(
      branchId,
      id,
      typeof note === 'string' && note.trim()
        ? note.trim().slice(0, 500)
        : null,
    );
  }
}
