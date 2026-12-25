import { SetMetadata } from '@nestjs/common';

export const ALLOW_INACTIVE_KEY = 'allowInactiveSubscription';

// For the few writes a restaurant must still reach after its plan lapses:
// renewing it, and asking for help.
export const AllowInactiveSubscription = () =>
  SetMetadata(ALLOW_INACTIVE_KEY, true);
