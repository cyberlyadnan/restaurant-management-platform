import { SetMetadata } from '@nestjs/common';
import type { PlatformRole } from '@nodedr-restaurant/types';

export const PLATFORM_ROLES_KEY = 'platformRoles';

// Every platform role may read. Writes need SUPER_ADMIN or PLATFORM_ADMIN
// unless the route widens that here (PlatformAuthGuard enforces it).
export const AlsoAllow = (...roles: PlatformRole[]) =>
  SetMetadata(PLATFORM_ROLES_KEY, roles);
