// The multi-tenant business around the product: platform console, tenant
// subscriptions, self-serve sign-up and support. Never shipped to a client who
// hosts their own copy.
import { BillingModule } from '../modules/billing/billing.module';
import { SupportModule } from '../modules/support/support.module';
import { PlatformModule } from '../platform/platform.module';

export const SAAS_MODULES = [BillingModule, PlatformModule, SupportModule];
