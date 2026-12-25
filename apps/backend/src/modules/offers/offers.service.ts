import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Offer, Prisma } from '@prisma/client';
import type { OfferDto } from '@nodedr-restaurant/types';
import { round2 } from '../../common/money';
import { BranchContextService } from '../../common/services/branch-context.service';
import {
  addDays,
  dayKey,
  minutesOfDay,
  startOfDay,
  weekdayOf,
} from '../../common/time';
import { PrismaService } from '../../prisma/prisma.service';

const toMinutes = (hhmm: string) =>
  Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Why an offer cannot be used right now, or null when it can. Pure, so it is unit-tested. */
export function offerProblem(
  offer: Pick<
    Offer,
    | 'isActive'
    | 'startsAt'
    | 'endsAt'
    | 'daysOfWeek'
    | 'startTime'
    | 'endTime'
    | 'usageLimit'
    | 'usedCount'
  > & { minOrder: unknown },
  subtotal: number,
  now: Date,
  timeZone: string,
): string | null {
  if (!offer.isActive) return 'This offer is switched off';
  if (offer.startsAt && now < offer.startsAt)
    return 'This offer has not started yet';
  if (offer.endsAt && now >= offer.endsAt) return 'This offer has ended';
  if (offer.usageLimit !== null && offer.usedCount >= offer.usageLimit)
    return 'This offer has been fully used';
  if (subtotal < Number(offer.minOrder))
    return `This offer needs a bill of at least ${Number(offer.minOrder)}`;

  let day = dayKey(now, timeZone);
  if (offer.startTime && offer.endTime) {
    const t = minutesOfDay(now, timeZone);
    const start = toMinutes(offer.startTime);
    const end = toMinutes(offer.endTime);
    const overnight = end <= start;
    if (overnight ? t < start && t >= end : t < start || t >= end) {
      return `This offer runs from ${offer.startTime} to ${offer.endTime}`;
    }
    // 1am in a Friday 22:00-02:00 happy hour still counts as Friday.
    if (overnight && t < end) day = addDays(day, -1);
  }
  if (
    offer.daysOfWeek.length > 0 &&
    !offer.daysOfWeek.includes(weekdayOf(day))
  ) {
    return 'This offer is not available today';
  }
  return null;
}

export function offerDiscount(
  offer: { type: string; value: unknown; maxDiscount: unknown },
  subtotal: number,
): number {
  const raw =
    offer.type === 'PERCENT'
      ? (subtotal * Number(offer.value)) / 100
      : Number(offer.value);
  const cap = offer.maxDiscount === null ? Infinity : Number(offer.maxDiscount);
  return round2(Math.min(raw, cap, subtotal));
}

@Injectable()
export class OffersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly context: BranchContextService,
  ) {}

  async list(branchId: string) {
    const [offers, given] = await Promise.all([
      this.prisma.offer.findMany({
        where: { branchId },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.offerRedemption.groupBy({
        by: ['offerId'],
        where: { offer: { branchId } },
        _sum: { amount: true },
      }),
    ]);
    const byOffer = new Map(
      given.map((g) => [g.offerId, Number(g._sum.amount ?? 0)]),
    );
    return offers.map((o) => ({ ...o, discountGiven: byOffer.get(o.id) ?? 0 }));
  }

  private async data(branchId: string, dto: OfferDto) {
    const timeZone = await this.context.timeZone(branchId);
    return {
      ...dto,
      maxDiscount: dto.maxDiscount ?? null,
      usageLimit: dto.usageLimit ?? null,
      startTime: dto.startTime ?? null,
      endTime: dto.endTime ?? null,
      startsAt: dto.startsAt
        ? startOfDay(dto.startsAt.slice(0, 10), timeZone)
        : null,
      // The end date is inclusive for the person typing it in.
      endsAt: dto.endsAt
        ? startOfDay(addDays(dto.endsAt.slice(0, 10), 1), timeZone)
        : null,
    };
  }

  async save(branchId: string, dto: OfferDto, id?: string) {
    const clash = await this.prisma.offer.findFirst({
      where: { branchId, code: dto.code, ...(id ? { id: { not: id } } : {}) },
    });
    if (clash)
      throw new ConflictException(`The code ${dto.code} is already in use`);
    const data = await this.data(branchId, dto);
    if (!id) return this.prisma.offer.create({ data: { ...data, branchId } });
    await this.find(branchId, id);
    return this.prisma.offer.update({ where: { id }, data });
  }

  async setActive(branchId: string, id: string, isActive: boolean) {
    await this.find(branchId, id);
    return this.prisma.offer.update({ where: { id }, data: { isActive } });
  }

  async remove(branchId: string, id: string) {
    await this.find(branchId, id);
    const used = await this.prisma.offerRedemption.count({
      where: { offerId: id },
    });
    if (used > 0) {
      throw new BadRequestException(
        'This offer appears on past bills. Switch it off instead of deleting it.',
      );
    }
    await this.prisma.offer.delete({ where: { id } });
    return { ok: true };
  }

  private async find(branchId: string, id: string) {
    const offer = await this.prisma.offer.findFirst({
      where: { id, branchId },
    });
    if (!offer) throw new NotFoundException('Offer not found');
    return offer;
  }

  async resolve(branchId: string, code: string, subtotal: number) {
    const offer = await this.prisma.offer.findFirst({
      where: { branchId, code: code.trim().toUpperCase() },
    });
    if (!offer) throw new BadRequestException('No offer with that code');
    const problem = offerProblem(
      offer,
      subtotal,
      new Date(),
      await this.context.timeZone(branchId),
    );
    if (problem) throw new BadRequestException(problem);
    return {
      offerId: offer.id,
      name: offer.name,
      code: offer.code,
      amount: offerDiscount(offer, subtotal),
    };
  }

  // The usage counter is raised with a guarded update inside the checkout
  // transaction, so two tills cannot both take the last redemption.
  async redeem(
    tx: Prisma.TransactionClient,
    input: { offerId: string; orderId: string; amount: number },
  ) {
    const claimed = await tx.$executeRaw`
      UPDATE offers SET "usedCount" = "usedCount" + 1
      WHERE id = ${input.offerId} AND ("usageLimit" IS NULL OR "usedCount" < "usageLimit")`;
    if (claimed === 0)
      throw new BadRequestException('This offer has been fully used');
    await tx.offerRedemption.create({
      data: {
        offerId: input.offerId,
        orderId: input.orderId,
        amount: input.amount,
      },
    });
  }
}
