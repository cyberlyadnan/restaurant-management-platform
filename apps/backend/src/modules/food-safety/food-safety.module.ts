import { Module } from '@nestjs/common';
import { NotificationsModule } from '../../notifications/notifications.module';
import { FoodSafetyController } from './food-safety.controller';
import { FoodSafetyService } from './food-safety.service';

@Module({
  imports: [NotificationsModule],
  controllers: [FoodSafetyController],
  providers: [FoodSafetyService],
})
export class FoodSafetyModule {}
