import { AttendanceModule } from '../modules/attendance/attendance.module';
import { DeliveryModule } from '../modules/delivery/delivery.module';
import { EngagementModule } from '../modules/engagement/engagement.module';
import { FeedbackModule } from '../modules/feedback/feedback.module';
import { InsightsModule } from '../modules/insights/insights.module';
import { OrderDisplayModule } from '../modules/order-display/order-display.module';
import { EventsModule } from '../modules/events/events.module';
import { FoodSafetyModule } from '../modules/food-safety/food-safety.module';
import { HouseAccountsModule } from '../modules/house-accounts/house-accounts.module';
import { KioskModule } from '../modules/kiosk/kiosk.module';
import { MembershipsModule } from '../modules/memberships/memberships.module';
import { RosterModule } from '../modules/roster/roster.module';
import { StockCountsModule } from '../modules/stock-counts/stock-counts.module';
import { StorefrontModule } from '../modules/storefront/storefront.module';

export const PREMIUM_MODULES = [
  AttendanceModule,
  DeliveryModule,
  EngagementModule,
  FeedbackModule,
  InsightsModule,
  OrderDisplayModule,
  EventsModule,
  FoodSafetyModule,
  HouseAccountsModule,
  KioskModule,
  MembershipsModule,
  RosterModule,
  StockCountsModule,
  StorefrontModule,
];
