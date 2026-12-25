import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { InsightsService } from './insights.service';

@ApiTags('insights')
@Controller('v1/insights')
export class InsightsController {
  constructor(private readonly insights: InsightsService) {}

  @RequireFeature('analytics')
  @BranchAuth('insights.view')
  @Get('overview')
  overview(
    @Query('branchId') branchId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.insights.overview(branchId, from, to);
  }

  @RequireFeature('menu_engineering')
  @BranchAuth('insights.view')
  @Get('menu')
  menu(
    @Query('branchId') branchId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.insights.menu(branchId, from, to);
  }

  @RequireFeature('forecast')
  @BranchAuth('insights.view')
  @Get('forecast')
  forecast(@Query('branchId') branchId: string) {
    return this.insights.forecast(branchId);
  }

  @RequireFeature('leak_guard')
  @BranchAuth('insights.view')
  @Get('leaks')
  leaks(
    @Query('branchId') branchId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.insights.leaks(branchId, from, to);
  }
}
