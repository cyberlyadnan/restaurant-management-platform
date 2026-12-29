import { Controller, Get, Query, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { TaxFilingService } from './tax-filing.service';

@ApiTags('tax-filing')
@RequireFeature('tax_filing')
@Controller('v1/tax-filing')
export class TaxFilingController {
  constructor(private readonly tax: TaxFilingService) {}

  @BranchAuth('reports.access')
  @Get()
  async month(
    @Query('branchId') branchId: string,
    @Query('month') month: string,
  ) {
    const [report, tally] = await Promise.all([
      this.tax.month(branchId, month),
      this.tax.tally(branchId, month),
    ]);
    return {
      ...report,
      tally: { ledgers: tally.ledgers, vouchers: tally.vouchers },
    };
  }

  @BranchAuth('reports.access', 'data.export')
  @Get('gst.csv')
  async csv(
    @Res() res: Response,
    @Query('branchId') branchId: string,
    @Query('month') month: string,
  ) {
    const csv = await this.tax.csv(branchId, month);
    res
      .type('text/csv; charset=utf-8')
      .setHeader(
        'Content-Disposition',
        `attachment; filename="gst-${month}.csv"`,
      )
      .send(csv);
  }

  @BranchAuth('reports.access', 'data.export')
  @Get('tally.xml')
  async tally(
    @Res() res: Response,
    @Query('branchId') branchId: string,
    @Query('month') month: string,
  ) {
    const { xml } = await this.tax.tally(branchId, month);
    res
      .type('application/xml; charset=utf-8')
      .setHeader(
        'Content-Disposition',
        `attachment; filename="tally-${month}.xml"`,
      )
      .send(xml);
  }
}
