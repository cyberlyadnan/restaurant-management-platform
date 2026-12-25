import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  rosterCopySchema,
  rosterShiftSchema,
  type RosterShiftDto,
} from '@nodedr-restaurant/types';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { RosterService } from './roster.service';

const shiftBody = new ZodValidationPipe(rosterShiftSchema as never);

@ApiTags('roster')
@RequireFeature('roster')
@Controller('v1/roster')
export class RosterController {
  constructor(private readonly roster: RosterService) {}

  @BranchAuth('attendance.manage')
  @Get()
  week(@Query('branchId') branchId: string, @Query('from') from: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from))
      throw new BadRequestException('Choose a week');
    return this.roster.week(branchId, from);
  }

  @BranchAuth('attendance.manage')
  @Get('pay-sheet')
  paySheet(
    @Query('branchId') branchId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.roster.paySheet(branchId, from, to);
  }

  @BranchAuth('attendance.manage')
  @Post()
  create(
    @Query('branchId') branchId: string,
    @Body(shiftBody) dto: RosterShiftDto,
  ) {
    return this.roster.save(branchId, dto);
  }

  @BranchAuth('attendance.manage')
  @Post('copy-week')
  copyWeek(
    @Query('branchId') branchId: string,
    @Body(new ZodValidationPipe(rosterCopySchema))
    dto: { from: string; to: string },
  ) {
    return this.roster.copyWeek(branchId, dto.from, dto.to);
  }

  @BranchAuth('attendance.manage')
  @Put(':id')
  update(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Body(shiftBody) dto: RosterShiftDto,
  ) {
    return this.roster.save(branchId, dto, id);
  }

  @BranchAuth('attendance.manage')
  @Delete(':id')
  remove(@Query('branchId') branchId: string, @Param('id') id: string) {
    return this.roster.remove(branchId, id);
  }
}
