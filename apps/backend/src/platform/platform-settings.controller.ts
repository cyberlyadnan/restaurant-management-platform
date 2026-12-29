import { Body, Controller, Get, Patch, UseGuards, UsePipes } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  updateThemeSettingsSchema,
  type PlatformSessionUser,
  type UpdateThemeSettingsDto,
} from '@nodedr-restaurant/types';
import { toUiTheme } from '../common/theme';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentPlatformUser } from './auth/current-platform-user.decorator';
import { PlatformAuthGuard } from './auth/platform-auth.guard';

@ApiTags('platform-settings')
@UseGuards(PlatformAuthGuard)
@Controller('v1/platform/theme')
export class PlatformSettingsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getTheme() {
    const row = await this.prisma.platformSetting.findUnique({
      where: { id: 'default' },
    });
    return { theme: toUiTheme(row) };
  }

  @Patch()
  @UsePipes(new ZodValidationPipe(updateThemeSettingsSchema))
  async updateTheme(
    @Body() dto: UpdateThemeSettingsDto,
    @CurrentPlatformUser() platformUser: PlatformSessionUser,
  ) {
    const row = await this.prisma.platformSetting.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        themeMode: dto.themeMode ?? 'light',
        themeColor: dto.themeColor ?? 'evergreen',
        themeCustomColor: dto.themeCustomColor ?? null,
        themeSidebarStyle: dto.themeSidebarStyle ?? 'deep',
      },
      update: {
        ...(dto.themeMode !== undefined ? { themeMode: dto.themeMode } : {}),
        ...(dto.themeColor !== undefined ? { themeColor: dto.themeColor } : {}),
        ...(dto.themeCustomColor !== undefined
          ? { themeCustomColor: dto.themeCustomColor }
          : {}),
        ...(dto.themeSidebarStyle !== undefined
          ? { themeSidebarStyle: dto.themeSidebarStyle }
          : {}),
      },
    });

    await this.prisma.platformAuditLog.create({
      data: {
        platformUserId: platformUser.id,
        action: 'PLATFORM_THEME_UPDATED',
        targetType: 'PLATFORM_SETTING',
        targetId: 'default',
        metadata: {
          themeMode: row.themeMode,
          themeColor: row.themeColor,
          themeCustomColor: row.themeCustomColor,
          themeSidebarStyle: row.themeSidebarStyle,
        },
      },
    });

    return { theme: toUiTheme(row) };
  }
}
