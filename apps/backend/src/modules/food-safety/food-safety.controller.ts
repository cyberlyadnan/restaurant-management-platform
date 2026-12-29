import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  checklistRunSchema,
  checklistSchema,
  type ChecklistDto,
  type ChecklistRunDto,
  type SessionUser,
} from '@nodedr-restaurant/types';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { FoodSafetyService } from './food-safety.service';

const listBody = new ZodValidationPipe(checklistSchema as never);

@ApiTags('food-safety')
@RequireFeature('food_safety')
@Controller('v1/food-safety')
export class FoodSafetyController {
  constructor(private readonly safety: FoodSafetyService) {}

  @BranchAuth('checklists.fill')
  @Get()
  today(@Query('branchId') branchId: string) {
    return this.safety.today(branchId);
  }

  @BranchAuth('checklists.fill')
  @Get('log')
  log(
    @Query('branchId') branchId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.safety.log(branchId, from, to);
  }

  @BranchAuth('checklists.fill')
  @Post(':id/runs')
  complete(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @CurrentUser() user: SessionUser,
    @Body(new ZodValidationPipe(checklistRunSchema)) dto: ChecklistRunDto,
  ) {
    return this.safety.complete(branchId, id, user.id, dto);
  }

  // Changing what gets checked is the manager's call, not the cook's.
  @BranchAuth('checklists.fill', 'attendance.manage')
  @Post('starters')
  addStarters(@Query('branchId') branchId: string) {
    return this.safety.addStarters(branchId);
  }

  @BranchAuth('checklists.fill', 'attendance.manage')
  @Post()
  create(
    @Query('branchId') branchId: string,
    @Body(listBody) dto: ChecklistDto,
  ) {
    return this.safety.save(branchId, dto);
  }

  @BranchAuth('checklists.fill', 'attendance.manage')
  @Put(':id')
  update(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Body(listBody) dto: ChecklistDto,
  ) {
    return this.safety.save(branchId, dto, id);
  }
}
