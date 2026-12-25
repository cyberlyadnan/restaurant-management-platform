import { Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { EngagementService } from './engagement.service';

@ApiTags('engagement')
@RequireFeature('engagement')
@Controller('v1/engagement')
export class EngagementController {
  constructor(private readonly engagement: EngagementService) {}

  @BranchAuth('customers.manage')
  @Get()
  overview(@Query('branchId') branchId: string) {
    return this.engagement.overview(branchId);
  }

  @BranchAuth('customers.manage')
  @Post('guests/:id/contacted')
  contacted(@Query('branchId') branchId: string, @Param('id') id: string) {
    return this.engagement.markContacted(branchId, id);
  }
}
