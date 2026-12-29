import { Module } from '@nestjs/common';
import { AuditModule } from '../../audit/audit.module';
import { BranchAccessService } from '../../common/services/branch-access.service';
import { CentralMenuController } from './central-menu.controller';
import { CentralMenuService } from './central-menu.service';

@Module({
  imports: [AuditModule],
  controllers: [CentralMenuController],
  providers: [CentralMenuService, BranchAccessService],
})
export class CentralMenuModule {}
