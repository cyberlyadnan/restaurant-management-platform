import { CaptainModule } from '../modules/captain/captain.module';
import { CustomersModule } from '../modules/customers/customers.module';
import { DigitalBillModule } from '../modules/digital-bill/digital-bill.module';
import { ExpensesModule } from '../modules/expenses/expenses.module';
import { GiftCardsModule } from '../modules/gift-cards/gift-cards.module';
import { InventoryModule } from '../modules/inventory/inventory.module';
import { OffersModule } from '../modules/offers/offers.module';
import { PrintingModule } from '../modules/printing/printing.module';
import { QrOrderingModule } from '../modules/qr-ordering/qr-ordering.module';
import { ReservationsModule } from '../modules/reservations/reservations.module';
import { WaitlistModule } from '../modules/waitlist/waitlist.module';
import { TaxFilingModule } from '../modules/tax-filing/tax-filing.module';

export const PROFESSIONAL_MODULES = [
  CustomersModule,
  DigitalBillModule,
  ExpensesModule,
  GiftCardsModule,
  InventoryModule,
  OffersModule,
  PrintingModule,
  QrOrderingModule,
  ReservationsModule,
  WaitlistModule,
  TaxFilingModule,
  CaptainModule,
];
