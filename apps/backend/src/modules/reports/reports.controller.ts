import { Controller, Get, Query, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ReportsService } from './reports.service';

@ApiTags('reports')
@RequireFeature('reports')
@Controller('v1/reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @BranchAuth('reports.access')
  @Get('sales')
  sales(
    @Query('branchId') branchId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.reports.sales(branchId, from, to);
  }

  @BranchAuth('reports.access', 'data.export')
  @Get('export')
  async export(
    @Res() res: Response,
    @Query('branchId') branchId: string,
    @Query('type') type = 'orders',
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const kind = ['orders', 'items', 'tax', 'days'].includes(type)
      ? type
      : 'days';
    const { name, csv } = await this.reports.exportCsv(
      branchId,
      kind,
      from,
      to,
    );
    res
      .type('text/csv; charset=utf-8')
      .setHeader('Content-Disposition', `attachment; filename="${name}"`)
      .send(csv);
  }
}
