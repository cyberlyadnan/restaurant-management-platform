import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { SessionUser } from '@nodedr-restaurant/types';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { DashboardService } from './dashboard.service';

@ApiTags('dashboard')
@Controller('v1/dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  // Everyone lands here after signing in, so there is no permission on the
  // route; the money figures are blank for staff without sales access.
  @BranchAuth()
  @Get('overview')
  getOverview(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
  ) {
    return this.dashboard.getOverview(
      branchId,
      user.permissions.includes('sales.view'),
    );
  }

  @BranchAuth('sales.view')
  @Get('summary')
  getSummary(@Query('branchId') branchId: string) {
    return this.dashboard.getSummary(branchId);
  }

  @BranchAuth('sales.view')
  @Get('trends')
  getTrends(@Query('branchId') branchId: string) {
    return this.dashboard.getTrends(branchId);
  }
}
