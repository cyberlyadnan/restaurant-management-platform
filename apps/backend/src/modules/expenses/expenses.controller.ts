import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  expenseSchema,
  type ExpenseDto,
  type SessionUser,
} from '@nodedr-restaurant/types';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ExpensesService } from './expenses.service';

@ApiTags('expenses')
@RequireFeature('expenses')
@Controller('v1/expenses')
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @BranchAuth('expenses.manage')
  @Get()
  overview(
    @Query('branchId') branchId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.expenses.overview(branchId, from, to);
  }

  @BranchAuth('expenses.manage')
  @Post()
  create(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Body(new ZodValidationPipe(expenseSchema as never)) dto: ExpenseDto,
  ) {
    return this.expenses.create(branchId, user.id, dto);
  }

  @BranchAuth('expenses.manage')
  @Delete(':id')
  remove(
    @CurrentUser() user: SessionUser,
    @Query('branchId') branchId: string,
    @Param('id') id: string,
  ) {
    return this.expenses.remove(branchId, user.id, id);
  }
}
