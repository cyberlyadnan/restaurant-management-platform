import { Module } from '@nestjs/common';
import { ReportsModule } from '../reports/reports.module';
import { InsightsController } from './insights.controller';
import { InsightsService } from './insights.service';

@Module({
  imports: [ReportsModule],
  controllers: [InsightsController],
  providers: [InsightsService],
})
export class InsightsModule {}
