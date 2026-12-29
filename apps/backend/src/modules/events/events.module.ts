import { Module } from '@nestjs/common';
import { NotificationsModule } from '../../notifications/notifications.module';
import { ShiftsModule } from '../shifts/shifts.module';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';

@Module({
  imports: [NotificationsModule, ShiftsModule],
  controllers: [EventsController],
  providers: [EventsService],
})
export class EventsModule {}
