import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  announcementSchema,
  FEATURE_CATALOG,
  featureOverrideSchema,
  ticketReplySchema,
  type PlatformSessionUser,
} from '@nodedr-restaurant/types';
import type { TicketStatus } from '@prisma/client';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { SupportService } from '../modules/support/support.service';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentPlatformUser } from './auth/current-platform-user.decorator';
import { PlatformAuthGuard } from './auth/platform-auth.guard';
import { AlsoAllow } from './auth/platform-roles.decorator';

interface Announcement {
  title: string;
  body: string;
  level: string;
  isActive: boolean;
  endsAt?: string | null;
}
const FEATURE_KEYS = new Set<string>(FEATURE_CATALOG.map((f) => f.key));
const announcementData = (dto: Announcement) => ({
  ...dto,
  endsAt: dto.endsAt ? new Date(dto.endsAt) : null,
});

@ApiTags('platform-support')
@UseGuards(PlatformAuthGuard)
@Controller('v1/platform')
export class PlatformSupportController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly support: SupportService,
  ) {}

  private log(
    user: PlatformSessionUser,
    action: string,
    targetType: string,
    targetId: string,
    metadata: object,
  ) {
    return this.prisma.platformAuditLog.create({
      data: { platformUserId: user.id, action, targetType, targetId, metadata },
    });
  }

  @Get('tickets')
  tickets() {
    return this.support.tickets();
  }

  @AlsoAllow('PLATFORM_SUPPORT')
  @Post('tickets/:id/replies')
  reply(
    @CurrentPlatformUser() user: PlatformSessionUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(ticketReplySchema))
    dto: { body: string; status?: TicketStatus },
  ) {
    return this.support.reply(id, null, user.name, dto);
  }

  @Get('announcements')
  announcements() {
    return this.prisma.platformAnnouncement.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('announcements')
  async announce(
    @CurrentPlatformUser() user: PlatformSessionUser,
    @Body(new ZodValidationPipe(announcementSchema as never)) dto: Announcement,
  ) {
    const created = await this.prisma.platformAnnouncement.create({
      data: announcementData(dto),
    });
    await this.log(user, 'ANNOUNCEMENT_PUBLISHED', 'ANNOUNCEMENT', created.id, {
      title: created.title,
    });
    return created;
  }

  @Put('announcements/:id')
  updateAnnouncement(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(announcementSchema as never)) dto: Announcement,
  ) {
    return this.prisma.platformAnnouncement.update({
      where: { id },
      data: announcementData(dto),
    });
  }

  @Delete('announcements/:id')
  async removeAnnouncement(
    @CurrentPlatformUser() user: PlatformSessionUser,
    @Param('id') id: string,
  ) {
    const removed = await this.prisma.platformAnnouncement.delete({
      where: { id },
    });
    await this.log(user, 'ANNOUNCEMENT_DELETED', 'ANNOUNCEMENT', id, {
      title: removed.title,
    });
    return { ok: true };
  }

  @Get('audit-logs')
  auditLogs(@Query('take') take?: string) {
    return this.prisma.platformAuditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.min(Number(take) || 100, 300),
      include: { platformUser: { select: { name: true, email: true } } },
    });
  }

  @Put('restaurants/:id/features')
  async setFeatures(
    @CurrentPlatformUser() user: PlatformSessionUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(featureOverrideSchema))
    dto: { featureGrants: string[]; featureBlocks: string[] },
  ) {
    const unknown = [...dto.featureGrants, ...dto.featureBlocks].filter(
      (key) => !FEATURE_KEYS.has(key),
    );
    if (unknown.length > 0)
      throw new BadRequestException(`Unknown feature: ${unknown.join(', ')}`);
    if (dto.featureGrants.some((key) => dto.featureBlocks.includes(key))) {
      throw new BadRequestException(
        'A feature cannot be both granted and blocked',
      );
    }
    const updated = await this.prisma.restaurant.update({
      where: { id },
      data: dto,
      select: { id: true, featureGrants: true, featureBlocks: true },
    });
    await this.log(user, 'FEATURES_OVERRIDDEN', 'RESTAURANT', id, dto);
    return updated;
  }
}
