import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  houseAccountSchema,
  moneyInSchema,
  type HouseAccountDto,
  type MoneyInDto,
  type SessionUser,
} from '@nodedr-restaurant/types';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { HouseAccountsService } from './house-accounts.service';

const body = new ZodValidationPipe(houseAccountSchema as never);

@ApiTags('house-accounts')
@RequireFeature('house_accounts')
@Controller('v1/house-accounts')
export class HouseAccountsController {
  constructor(private readonly accounts: HouseAccountsService) {}

  @BranchAuth('accounts.manage')
  @Get()
  list(@Query('branchId') branchId: string) {
    return this.accounts.list(branchId);
  }

  @BranchAuth('bills.print')
  @Get('choices')
  choices(@Query('branchId') branchId: string) {
    return this.accounts.choices(branchId);
  }

  @BranchAuth('accounts.manage')
  @Post()
  create(
    @Query('branchId') branchId: string,
    @Body(body) dto: HouseAccountDto,
  ) {
    return this.accounts.save(branchId, dto);
  }

  @BranchAuth('accounts.manage')
  @Put(':id')
  update(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Body(body) dto: HouseAccountDto,
  ) {
    return this.accounts.save(branchId, dto, id);
  }

  @BranchAuth('accounts.manage')
  @Get(':id/statement')
  statement(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.accounts.statement(branchId, id, from, to);
  }

  @BranchAuth('accounts.manage')
  @Post(':id/payments')
  pay(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @CurrentUser() user: SessionUser,
    @Body(new ZodValidationPipe(moneyInSchema as never)) dto: MoneyInDto,
  ) {
    return this.accounts.pay(branchId, id, user.id, dto);
  }
}
