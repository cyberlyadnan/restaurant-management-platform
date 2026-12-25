import { AttendanceModule } from '../modules/attendance/attendance.module';
import { DeliveryModule } from '../modules/delivery/delivery.module';
import { EngagementModule } from '../modules/engagement/engagement.module';
import { FeedbackModule } from '../modules/feedback/feedback.module';
import { InsightsModule } from '../modules/insights/insights.module';
import { OrderDisplayModule } from '../modules/order-display/order-display.module';

export const PREMIUM_MODULES = [
  AttendanceModule,
  DeliveryModule,
  EngagementModule,
  FeedbackModule,
  InsightsModule,
  OrderDisplayModule,
];
