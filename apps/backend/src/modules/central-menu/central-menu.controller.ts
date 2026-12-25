import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  publishMenuSchema,
  type PublishMenuDto,
  type SessionUser,
} from '@nodedr-restaurant/types';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CentralMenuService } from './central-menu.service';

@ApiTags('central-menu')
@RequireFeature('central_menu')
@Controller('v1/central-menu')
export class CentralMenuController {
  constructor(private readonly menu: CentralMenuService) {}

  @BranchAuth('menu.manage')
  @Get()
  compare(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
  ) {
    return this.menu.compare(user.restaurantId, user.id, branchId);
  }

  @BranchAuth('menu.manage')
  @Post('publish')
  publish(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Body(new ZodValidationPipe(publishMenuSchema)) dto: PublishMenuDto,
  ) {
    return this.menu.publish(user.restaurantId, user.id, branchId, dto);
  }
}
