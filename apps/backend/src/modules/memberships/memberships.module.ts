import { Module, OnModuleInit } from '@nestjs/common';
import { OrderExtensionsService } from '../../common/extensions/order-extensions.service';
import { ShiftsModule } from '../shifts/shifts.module';
import { MembershipsController } from './memberships.controller';
import { MembershipsService } from './memberships.service';

@Module({
  imports: [ShiftsModule],
  controllers: [MembershipsController],
  providers: [MembershipsService],
})
export class MembershipsModule implements OnModuleInit {
  constructor(
    private readonly extensions: OrderExtensionsService,
    private readonly memberships: MembershipsService,
  ) {}

  onModuleInit() {
    this.extensions.register({
      key: 'memberships',
      memberDiscount: (...args) => this.memberships.discount(...args),
    });
  }
}
