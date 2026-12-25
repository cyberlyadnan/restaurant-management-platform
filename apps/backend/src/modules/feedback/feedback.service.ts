import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { FeedbackDto } from '@nodedr-restaurant/types';
import { round2 } from '../../common/money';
import { EntitlementService } from '../../common/services/entitlement.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { PrismaService } from '../../prisma/prisma.service';
import { ReportsService } from '../reports/reports.service';

@Injectable()
export class FeedbackService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlement: EntitlementService,
    private readonly notifications: NotificationsService,
    private readonly reports: ReportsService,
  ) {}

  async submit(billToken: string, dto: FeedbackDto) {
    const order = await this.prisma.order.findUnique({
      where: { publicToken: billToken },
      select: {
        id: true,
        branchId: true,
        orderNumber: true,
        branch: { select: { restaurantId: true, googleReviewUrl: true } },
        feedback: { select: { id: true } },
      },
    });
    if (!order) throw new NotFoundException('This bill link is not valid');
    await this.entitlement.assertFeature(order.branch.restaurantId, 'feedback');
    if (order.feedback)
      throw new ConflictException(
        'Feedback for this bill was already received. Thank you!',
      );

    const feedback = await this.prisma.feedback.create({
      data: { ...dto, branchId: order.branchId, orderId: order.id },
    });
    if (dto.rating <= 2) {
      await this.notifications.notifyByPermission(
        order.branchId,
        'feedback.view',
        {
          type: 'feedback.low',
          title: `${dto.rating}-star feedback`,
          body: `Bill ${order.orderNumber}${dto.comment ? `: ${dto.comment.slice(0, 100)}` : ''}`,
          entity: 'Feedback',
          entityId: feedback.id,
        },
      );
    }
    // Every guest gets the same public review link whatever they rated:
    // showing it only to happy guests breaks Google's review policy.
    return { ok: true, googleReviewUrl: order.branch.googleReviewUrl };
  }

  async overview(branchId: string, from?: string, to?: string) {
    const { range } = await this.reports.range(branchId, from, to);
    const list = await this.prisma.feedback.findMany({
      where: { branchId, createdAt: { gte: range.start, lt: range.end } },
      orderBy: { createdAt: 'desc' },
      include: { order: { select: { orderNumber: true, totalAmount: true } } },
    });
    const average = (values: (number | null)[]) => {
      const given = values.filter((v): v is number => v !== null);
      return given.length
        ? round2(given.reduce((a, b) => a + b, 0) / given.length)
        : null;
    };
    return {
      from: range.from,
      to: range.to,
      count: list.length,
      average: average(list.map((f) => f.rating)),
      food: average(list.map((f) => f.food)),
      service: average(list.map((f) => f.service)),
      ambience: average(list.map((f) => f.ambience)),
      needsReply: list.filter((f) => f.rating <= 2 && !f.resolvedAt).length,
      distribution: [5, 4, 3, 2, 1].map((stars) => ({
        stars,
        count: list.filter((f) => f.rating === stars).length,
      })),
      list: list.slice(0, 200),
    };
  }

  async resolve(branchId: string, id: string, note: string | null) {
    const { count } = await this.prisma.feedback.updateMany({
      where: { id, branchId },
      data: { resolvedAt: new Date(), resolvedNote: note },
    });
    if (count === 0) throw new NotFoundException('Feedback not found');
    return { ok: true };
  }
}
