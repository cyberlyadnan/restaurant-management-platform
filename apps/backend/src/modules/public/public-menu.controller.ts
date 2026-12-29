import { Body, Controller, Get, Param, Post, UsePipes } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { guestCheckInSchema, type GuestCheckInDto } from '@nodedr-restaurant/types';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PublicMenuService } from './public-menu.service';

// Deliberately unauthenticated — this is the customer-facing table-QR
// menu (ordering from it lives in modules/qr-ordering). No @Auth() here on purpose: a guest scanning a table's
// QR code has no account. Only reachable by the opaque per-table qrToken,
// never by a guessable id — see TablesService.rotateQrToken.
@ApiTags('public')
@Controller('v1/public')
export class PublicMenuController {
  constructor(private readonly publicMenuService: PublicMenuService) {}

  @Get('theme')
  getPlatformTheme() {
    return this.publicMenuService.getPlatformTheme();
  }

  @Get('menu/:qrToken')
  getMenu(@Param('qrToken') qrToken: string) {
    return this.publicMenuService.getMenuByQrToken(qrToken);
  }

  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @Post('menu/:qrToken/check-in')
  @UsePipes(new ZodValidationPipe(guestCheckInSchema))
  checkIn(@Param('qrToken') qrToken: string, @Body() dto: GuestCheckInDto) {
    return this.publicMenuService.checkInGuest(qrToken, dto);
  }
}
