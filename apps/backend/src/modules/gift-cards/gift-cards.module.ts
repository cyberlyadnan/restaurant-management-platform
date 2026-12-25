import { Module, OnModuleInit } from '@nestjs/common';
import { OrderExtensionsService } from '../../common/extensions/order-extensions.service';
import { BranchAccessService } from '../../common/services/branch-access.service';
import { GiftCardsController } from './gift-cards.controller';
import { GiftCardsService } from './gift-cards.service';

@Module({
  controllers: [GiftCardsController],
  providers: [GiftCardsService, BranchAccessService],
  exports: [GiftCardsService],
})
export class GiftCardsModule implements OnModuleInit {
  constructor(
    private readonly extensions: OrderExtensionsService,
    private readonly giftCards: GiftCardsService,
  ) {}

  onModuleInit() {
    this.extensions.register({
      key: 'gift-cards',
      debitGiftCard: (...args) => this.giftCards.debit(...args),
    });
  }
}
