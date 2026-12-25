import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { SessionUser } from '@nodedr-restaurant/types';
import { Auth } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { MultiBranchService } from './multi-branch.service';

@ApiTags('multi-branch')
@RequireFeature('multi_branch')
@Controller('v1/outlets')
export class MultiBranchController {
  constructor(private readonly outlets: MultiBranchService) {}

  @Auth('insights.view')
  @Get('compare')
  compare(
    @CurrentUser() user: SessionUser,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.outlets.compare(user.restaurantId, user.id, from, to);
  }
}
