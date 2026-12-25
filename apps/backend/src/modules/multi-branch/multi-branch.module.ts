import { Module } from '@nestjs/common';
import { ReportsModule } from '../reports/reports.module';
import { MultiBranchController } from './multi-branch.controller';
import { MultiBranchService } from './multi-branch.service';

@Module({
  imports: [ReportsModule],
  controllers: [MultiBranchController],
  providers: [MultiBranchService],
})
export class MultiBranchModule {}
