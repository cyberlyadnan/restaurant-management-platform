import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { clockSchema } from '@nodedr-restaurant/types';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AttendanceService } from './attendance.service';

@ApiTags('attendance')
@RequireFeature('attendance')
@Controller('v1/attendance')
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @BranchAuth('attendance.manage')
  @Get()
  overview(
    @Query('branchId') branchId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.attendance.overview(branchId, from, to);
  }

  // A PIN is only 4-8 digits, so guesses are rationed like pin-login.
  @Throttle({ default: { limit: 12, ttl: 60_000 } })
  @BranchAuth('attendance.manage')
  @Post('clock')
  clock(
    @Query('branchId') branchId: string,
    @Body(new ZodValidationPipe(clockSchema))
    dto: { userId: string; pin: string },
  ) {
    return this.attendance.clock(branchId, dto.userId, dto.pin);
  }

  @BranchAuth('attendance.manage')
  @Patch('staff/:id/rate')
  setRate(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Body('hourlyRate') rate: unknown,
  ) {
    if (
      rate !== null &&
      (typeof rate !== 'number' || rate < 0 || rate > 1_000_000)
    ) {
      throw new BadRequestException('Enter an hourly rate, or leave it empty');
    }
    return this.attendance.setRate(branchId, id, rate);
  }
}
