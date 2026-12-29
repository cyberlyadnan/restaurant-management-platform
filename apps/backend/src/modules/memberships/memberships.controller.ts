import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  membershipPlanSchema,
  membershipSaleSchema,
  type MembershipPlanDto,
  type MembershipSaleDto,
  type SessionUser,
} from '@nodedr-restaurant/types';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { MembershipsService } from './memberships.service';

const planBody = new ZodValidationPipe(membershipPlanSchema as never);

@ApiTags('memberships')
@RequireFeature('memberships')
@Controller('v1/memberships')
export class MembershipsController {
  constructor(private readonly memberships: MembershipsService) {}

  @BranchAuth('customers.manage')
  @Get()
  overview(@Query('branchId') branchId: string) {
    return this.memberships.overview(branchId);
  }

  @BranchAuth('offers.manage')
  @Post('plans')
  createPlan(
    @Query('branchId') branchId: string,
    @Body(planBody) dto: MembershipPlanDto,
  ) {
    return this.memberships.savePlan(branchId, dto);
  }

  @BranchAuth('offers.manage')
  @Put('plans/:id')
  updatePlan(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Body(planBody) dto: MembershipPlanDto,
  ) {
    return this.memberships.savePlan(branchId, dto, id);
  }

  @BranchAuth('customers.manage')
  @Post()
  sell(
    @Query('branchId') branchId: string,
    @CurrentUser() user: SessionUser,
    @Body(new ZodValidationPipe(membershipSaleSchema))
    dto: MembershipSaleDto,
  ) {
    return this.memberships.sell(branchId, user.id, dto);
  }

  @BranchAuth('bills.print')
  @Get('customers/:customerId')
  forCustomer(
    @Query('branchId') branchId: string,
    @Param('customerId') customerId: string,
    @Query('subtotal') subtotal?: string,
  ) {
    return this.memberships.forCustomer(
      branchId,
      customerId,
      Math.max(0, Number(subtotal) || 0),
    );
  }
}
