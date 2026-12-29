import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

type Tx = Prisma.TransactionClient;

// How plan modules take part in the life of an order without OrdersModule
// importing them. OrdersModule ships in every edition; inventory, gift cards,
// offers and printing do not, so they register here on boot and OrdersService
// only ever talks to this registry.
export interface OrderExtension {
  key: string;
  /** Inside the first-payment transaction, exactly once per order. Throwing aborts the payment. */
  onFirstPayment?(
    tx: Tx,
    ctx: {
      branchId: string;
      userId: string;
      items: { menuItemId: string; quantity: number }[];
    },
  ): Promise<void>;
  debitGiftCard?(
    tx: Tx,
    branchId: string,
    code: string,
    maxAmount: number,
  ): Promise<{ giftCardId: string; amountApplied: number }>;
  /** Validates a code against the order and returns the discount it is worth. */
  resolveOffer?(
    branchId: string,
    code: string,
    subtotal: number,
  ): Promise<{ offerId: string; amount: number }>;
  redeemOffer?(
    tx: Tx,
    input: { offerId: string; orderId: string; amount: number },
  ): Promise<void>;
  /** What a guest's paid membership takes off this bill. */
  memberDiscount?(
    branchId: string,
    customerId: string,
    subtotal: number,
  ): Promise<number>;
  /** Puts a payment on a house account and returns the account's name for the bill. */
  chargeHouseAccount?(
    tx: Tx,
    input: {
      branchId: string;
      orderId: string;
      userId: string;
      accountId: string;
      amount: number;
    },
  ): Promise<string>;
  refundHouseAccount?(
    tx: Tx,
    input: { orderId: string; userId: string; amount: number; note?: string },
  ): Promise<void>;
  /** After commit, best effort. */
  onKotsCreated?(branchId: string, kotIds: string[]): Promise<void>;
  onOrderPaid?(branchId: string, orderId: string): Promise<void>;
}

@Injectable()
export class OrderExtensionsService {
  private readonly logger = new Logger(OrderExtensionsService.name);
  private readonly extensions: OrderExtension[] = [];

  register(extension: OrderExtension) {
    this.extensions.push(extension);
  }

  async onFirstPayment(
    ...args: Parameters<NonNullable<OrderExtension['onFirstPayment']>>
  ) {
    for (const ext of this.extensions) await ext.onFirstPayment?.(...args);
  }

  debitGiftCard(
    ...args: Parameters<NonNullable<OrderExtension['debitGiftCard']>>
  ) {
    const ext = this.extensions.find((e) => e.debitGiftCard);
    if (!ext) throw new BadRequestException('Gift cards are not available');
    return ext.debitGiftCard!(...args);
  }

  resolveOffer(
    ...args: Parameters<NonNullable<OrderExtension['resolveOffer']>>
  ) {
    const ext = this.extensions.find((e) => e.resolveOffer);
    if (!ext) throw new BadRequestException('Offers are not available');
    return ext.resolveOffer!(...args);
  }

  async redeemOffer(
    ...args: Parameters<NonNullable<OrderExtension['redeemOffer']>>
  ) {
    await this.extensions.find((e) => e.redeemOffer)?.redeemOffer!(...args);
  }

  memberDiscount(
    ...args: Parameters<NonNullable<OrderExtension['memberDiscount']>>
  ) {
    const ext = this.extensions.find((e) => e.memberDiscount);
    if (!ext) throw new BadRequestException('Memberships are not available');
    return ext.memberDiscount!(...args);
  }

  chargeHouseAccount(
    ...args: Parameters<NonNullable<OrderExtension['chargeHouseAccount']>>
  ) {
    const ext = this.extensions.find((e) => e.chargeHouseAccount);
    if (!ext) throw new BadRequestException('House accounts are not available');
    return ext.chargeHouseAccount!(...args);
  }

  refundHouseAccount(
    ...args: Parameters<NonNullable<OrderExtension['refundHouseAccount']>>
  ) {
    const ext = this.extensions.find((e) => e.refundHouseAccount);
    if (!ext) throw new BadRequestException('House accounts are not available');
    return ext.refundHouseAccount!(...args);
  }

  // The order has already committed when these run: a jammed printer must
  // never surface as a failed sale.
  kotsCreated(branchId: string, kotIds: string[]) {
    this.fireAndLog((e) => e.onKotsCreated?.(branchId, kotIds));
  }

  orderPaid(branchId: string, orderId: string) {
    this.fireAndLog((e) => e.onOrderPaid?.(branchId, orderId));
  }

  private fireAndLog(run: (e: OrderExtension) => Promise<void> | undefined) {
    for (const ext of this.extensions) {
      void Promise.resolve()
        .then(() => run(ext))
        .catch((err: unknown) =>
          this.logger.warn(
            `Order extension "${ext.key}" failed: ${err instanceof Error ? err.message : String(err)}`,
          ),
        );
    }
  }
}
