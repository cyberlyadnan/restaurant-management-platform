import { Module } from '@nestjs/common';
import { TaxFilingController } from './tax-filing.controller';
import { TaxFilingService } from './tax-filing.service';

@Module({ controllers: [TaxFilingController], providers: [TaxFilingService] })
export class TaxFilingModule {}
