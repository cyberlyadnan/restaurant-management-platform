import { Module, OnModuleInit } from '@nestjs/common';
import { OrderExtensionsService } from '../../common/extensions/order-extensions.service';
import { ShiftsModule } from '../shifts/shifts.module';
import { HouseAccountsController } from './house-accounts.controller';
import { HouseAccountsService } from './house-accounts.service';

@Module({
  imports: [ShiftsModule],
  controllers: [HouseAccountsController],
  providers: [HouseAccountsService],
})
export class HouseAccountsModule implements OnModuleInit {
  constructor(
    private readonly extensions: OrderExtensionsService,
    private readonly accounts: HouseAccountsService,
  ) {}

  onModuleInit() {
    this.extensions.register({
      key: 'house-accounts',
      chargeHouseAccount: (...args) => this.accounts.charge(...args),
      refundHouseAccount: (...args) => this.accounts.refund(...args),
    });
  }
}
