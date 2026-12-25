import { Module } from '@nestjs/common';
import { AuditModule } from '../../audit/audit.module';
import { ReportsModule } from '../reports/reports.module';
import { ExpensesController } from './expenses.controller';
import { ExpensesService } from './expenses.service';

@Module({
  imports: [AuditModule, ReportsModule],
  controllers: [ExpensesController],
  providers: [ExpensesService],
})
export class ExpensesModule {}
