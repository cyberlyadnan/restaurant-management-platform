import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { EntitlementsDto, SessionUser } from '@nodedr-restaurant/types';
import { Auth } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { EntitlementService } from '../../common/services/entitlement.service';

// Readable by every signed-in role (unlike /restaurant/billing): the web and
// mobile apps need it to decide what to show a waiter, not just an owner.
@ApiTags('entitlements')
@Controller('v1/entitlements')
export class EntitlementsController {
  constructor(private readonly entitlement: EntitlementService) {}

  @Auth()
  @Get()
  get(@CurrentUser() user: SessionUser): Promise<EntitlementsDto> {
    return this.entitlement.getEntitlements(user.restaurantId);
  }
}
