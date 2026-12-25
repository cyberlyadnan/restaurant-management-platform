import { Module, OnModuleInit } from '@nestjs/common';
import { OrderExtensionsService } from '../../common/extensions/order-extensions.service';
import { OffersController } from './offers.controller';
import { OffersService } from './offers.service';

@Module({ controllers: [OffersController], providers: [OffersService] })
export class OffersModule implements OnModuleInit {
  constructor(
    private readonly extensions: OrderExtensionsService,
    private readonly offers: OffersService,
  ) {}

  onModuleInit() {
    this.extensions.register({
      key: 'offers',
      resolveOffer: (...args) => this.offers.resolve(...args),
      redeemOffer: (...args) => this.offers.redeem(...args),
    });
  }
}
