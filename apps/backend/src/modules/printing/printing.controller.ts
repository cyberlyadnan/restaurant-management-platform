import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { printerSchema, type PrinterDto } from '@nodedr-restaurant/types';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PrintingService } from './printing.service';

const body = () => Body(new ZodValidationPipe(printerSchema as never));

@ApiTags('printing')
@RequireFeature('printing')
@Controller('v1/printing')
export class PrintingController {
  constructor(private readonly printing: PrintingService) {}

  @BranchAuth('printers.manage')
  @Get()
  overview(@Query('branchId') branchId: string) {
    return this.printing.overview(branchId);
  }

  @BranchAuth('printers.manage')
  @Post('printers')
  create(@Query('branchId') branchId: string, @body() dto: PrinterDto) {
    return this.printing.save(branchId, dto);
  }

  @BranchAuth('printers.manage')
  @Put('printers/:id')
  update(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @body() dto: PrinterDto,
  ) {
    return this.printing.save(branchId, dto, id);
  }

  @BranchAuth('printers.manage')
  @Delete('printers/:id')
  remove(@Query('branchId') branchId: string, @Param('id') id: string) {
    return this.printing.remove(branchId, id);
  }

  @BranchAuth('printers.manage')
  @Post('printers/:id/test')
  test(@Query('branchId') branchId: string, @Param('id') id: string) {
    return this.printing.test(branchId, id);
  }

  @BranchAuth('printers.manage')
  @Post('jobs/:id/retry')
  retry(@Query('branchId') branchId: string, @Param('id') id: string) {
    return this.printing.retry(branchId, id);
  }

  @BranchAuth('bills.print')
  @Post('orders/:id/receipt')
  receipt(@Query('branchId') branchId: string, @Param('id') id: string) {
    return this.printing.printReceipt(branchId, id, false);
  }

  @BranchAuth('printers.manage')
  @Post('agents')
  createAgent(
    @Query('branchId') branchId: string,
    @Body('name') name: unknown,
  ) {
    const label = typeof name === 'string' ? name.trim().slice(0, 60) : '';
    return this.printing.createAgent(branchId, label || 'Counter PC');
  }

  @BranchAuth('printers.manage')
  @Delete('agents/:id')
  removeAgent(@Query('branchId') branchId: string, @Param('id') id: string) {
    return this.printing.removeAgent(branchId, id);
  }
}

// Called by apps/print-agent every couple of seconds with its own token.
@ApiTags('print-agent')
@SkipThrottle()
@Controller('v1/print-agent')
export class PrintAgentController {
  constructor(private readonly printing: PrintingService) {}

  @Post('claim')
  claim(@Headers('authorization') authorization?: string) {
    return this.printing.claimForAgent(authorization);
  }

  @Post('jobs/:id/result')
  result(
    @Headers('authorization') authorization: string | undefined,
    @Param('id') id: string,
    @Body('error') error: unknown,
  ) {
    return this.printing.reportFromAgent(
      authorization,
      id,
      typeof error === 'string' && error ? error : null,
    );
  }
}
