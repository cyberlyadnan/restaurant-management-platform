import { Injectable, Logger } from '@nestjs/common';
import type { AlertLang, PushSubscriptionDto } from '@nodedr-restaurant/types';
import webpush, { WebPushError } from 'web-push';
import { PrismaService } from '../prisma/prisma.service';

export interface PushMessage {
  title: string;
  body: string;
  /** A later message with the same tag takes this one's place. */
  tag: string;
  url: string;
  /** Buzz like a call and stay on the screen. */
  ring?: boolean;
  /** Lets the person accept from the lock screen. */
  accept?: { path: string; label: string };
}

/**
 * Web Push: reaches a phone that is locked or has the app closed. The keys
 * belong to this installation, so no outside account is needed.
 */
@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);
  private keys?: Promise<{ publicKey: string; privateKey: string }>;

  constructor(private readonly prisma: PrismaService) {}

  private vapid() {
    this.keys ??= this.loadKeys().catch((err: unknown) => {
      this.keys = undefined;
      throw err;
    });
    return this.keys;
  }

  private async loadKeys() {
    const saved = await this.prisma.pushKey.findUnique({
      where: { id: 'default' },
    });
    if (saved) return saved;
    // Two servers starting together must end up with the same pair.
    await this.prisma.pushKey.createMany({
      data: [{ id: 'default', ...webpush.generateVAPIDKeys() }],
      skipDuplicates: true,
    });
    return this.prisma.pushKey.findUniqueOrThrow({ where: { id: 'default' } });
  }

  async publicKey() {
    return { publicKey: (await this.vapid()).publicKey };
  }

  async add(userId: string, dto: PushSubscriptionDto) {
    const device = {
      userId,
      p256dh: dto.keys.p256dh,
      auth: dto.keys.auth,
      lang: dto.lang,
    };
    await this.prisma.pushDevice.upsert({
      where: { endpoint: dto.endpoint },
      create: { endpoint: dto.endpoint, ...device },
      update: device,
    });
    return { ok: true };
  }

  async remove(userId: string, endpoint: string) {
    await this.prisma.pushDevice.deleteMany({ where: { userId, endpoint } });
    return { ok: true };
  }

  async anyDevice() {
    return (
      (await this.prisma.pushDevice.findFirst({ select: { id: true } })) !==
      null
    );
  }

  /** Never throws: a push that fails must not undo the order or call behind it. */
  async send(userIds: string[], write: (lang: AlertLang) => PushMessage) {
    try {
      if (userIds.length === 0) return;
      const devices = await this.prisma.pushDevice.findMany({
        where: { userId: { in: userIds }, user: { isActive: true } },
      });
      if (devices.length === 0) return;
      const keys = await this.vapid();
      await Promise.all(
        devices.map(async (device) => {
          const message = write(device.lang === 'hi' ? 'hi' : 'en');
          try {
            await webpush.sendNotification(
              {
                endpoint: device.endpoint,
                keys: { p256dh: device.p256dh, auth: device.auth },
              },
              JSON.stringify(message),
              {
                vapidDetails: {
                  subject:
                    process.env.PUSH_CONTACT ?? 'mailto:admin@example.com',
                  publicKey: keys.publicKey,
                  privateKey: keys.privateKey,
                },
                // A call that reaches the phone a minute late only confuses.
                TTL: message.ring ? 60 : 3600,
                urgency: 'high',
                timeout: 10_000,
              },
            );
          } catch (err) {
            const gone =
              err instanceof WebPushError &&
              [404, 410].includes(err.statusCode);
            if (gone)
              await this.prisma.pushDevice.deleteMany({
                where: { id: device.id },
              });
            else this.logger.warn(`Push failed: ${String(err)}`);
          }
        }),
      );
    } catch (err) {
      this.logger.warn(`Push failed: ${String(err)}`);
    }
  }
}
