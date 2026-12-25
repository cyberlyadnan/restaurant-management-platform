import { Injectable, NotFoundException } from '@nestjs/common';
import type { TicketStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

const thread = { messages: { orderBy: { createdAt: 'asc' as const } } };

@Injectable()
export class SupportService {
  constructor(private readonly prisma: PrismaService) {}

  tickets(restaurantId?: string) {
    return this.prisma.supportTicket.findMany({
      where: restaurantId ? { restaurantId } : {},
      orderBy: { updatedAt: 'desc' },
      take: 200,
      include: { ...thread, restaurant: { select: { id: true, name: true } } },
    });
  }

  open(
    restaurantId: string,
    authorName: string,
    dto: { subject: string; priority: string; body: string },
  ) {
    return this.prisma.supportTicket.create({
      data: {
        restaurantId,
        subject: dto.subject,
        priority: dto.priority,
        messages: { create: { fromStaff: false, authorName, body: dto.body } },
      },
      include: thread,
    });
  }

  // `restaurantId` is set for a tenant's reply and scopes the lookup to them;
  // the platform team passes null and may answer any ticket.
  async reply(
    id: string,
    restaurantId: string | null,
    authorName: string,
    dto: { body: string; status?: TicketStatus },
  ) {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: { id, ...(restaurantId ? { restaurantId } : {}) },
    });
    if (!ticket) throw new NotFoundException('Ticket not found');
    const fromStaff = restaurantId === null;
    return this.prisma.supportTicket.update({
      where: { id },
      data: {
        status: dto.status ?? (fromStaff ? 'WAITING_ON_CUSTOMER' : 'OPEN'),
        messages: { create: { fromStaff, authorName, body: dto.body } },
      },
      include: thread,
    });
  }

  activeAnnouncements() {
    return this.prisma.platformAnnouncement.findMany({
      where: {
        isActive: true,
        OR: [{ endsAt: null }, { endsAt: { gt: new Date() } }],
      },
      orderBy: { createdAt: 'desc' },
      take: 3,
    });
  }
}
