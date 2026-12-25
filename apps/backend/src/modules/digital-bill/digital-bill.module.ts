import { Module } from '@nestjs/common';
import { DigitalBillController } from './digital-bill.controller';
import { DigitalBillService } from './digital-bill.service';

@Module({
  controllers: [DigitalBillController],
  providers: [DigitalBillService],
})
export class DigitalBillModule {}
