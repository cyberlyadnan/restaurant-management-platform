import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { round2 } from '../../common/money';
import { PrismaService } from '../../prisma/prisma.service';
import { ReportsService } from '../reports/reports.service';

const HOUR_MS = 3_600_000;

@Injectable()
export class AttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reports: ReportsService,
  ) {}

  private staff(branchId: string) {
    return this.prisma.user.findMany({
      where: { isActive: true, branches: { some: { branchId } } },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        pinHash: true,
        hourlyRate: true,
        role: { select: { label: true } },
        attendanceEntries: {
          where: { branchId, clockOut: null },
          select: { id: true, clockIn: true },
          take: 1,
        },
      },
    });
  }

  async overview(branchId: string, from?: string, to?: string) {
    const { range } = await this.reports.range(branchId, from, to, 7);
    const now = new Date();
    const [staff, entries, totals] = await Promise.all([
      this.staff(branchId),
      this.prisma.attendanceEntry.findMany({
        where: {
          branchId,
          clockIn: { lt: range.end },
          OR: [{ clockOut: null }, { clockOut: { gt: range.start } }],
        },
        orderBy: { clockIn: 'desc' },
        include: { user: { select: { name: true, hourlyRate: true } } },
      }),
      this.reports.totals([branchId], range),
    ]);

    // Only the part of a shift inside the period counts towards it.
    const hoursOf = (e: { clockIn: Date; clockOut: Date | null }) =>
      Math.max(
        0,
        Math.min((e.clockOut ?? now).getTime(), range.end.getTime()) -
          Math.max(e.clockIn.getTime(), range.start.getTime()),
      ) / HOUR_MS;

    const hours = new Map<string, number>();
    for (const e of entries)
      hours.set(e.userId, (hours.get(e.userId) ?? 0) + hoursOf(e));

    const people = staff.map((s) => {
      const worked = round2(hours.get(s.id) ?? 0);
      const rate = s.hourlyRate === null ? null : Number(s.hourlyRate);
      return {
        id: s.id,
        name: s.name,
        role: s.role.label,
        hasPin: Boolean(s.pinHash),
        hourlyRate: rate,
        clockedInAt: s.attendanceEntries[0]?.clockIn ?? null,
        hours: worked,
        cost: rate === null ? null : round2(worked * rate),
      };
    });
    const labourCost = round2(people.reduce((s, p) => s + (p.cost ?? 0), 0));
    return {
      from: range.from,
      to: range.to,
      people,
      entries: entries.slice(0, 100).map((e) => ({
        id: e.id,
        name: e.user.name,
        clockIn: e.clockIn,
        clockOut: e.clockOut,
        hours: round2(hoursOf(e)),
      })),
      labourCost,
      withoutRate: people.filter((p) => p.hours > 0 && p.hourlyRate === null)
        .length,
      sales: totals.netSales,
      labourPercent:
        totals.netSales > 0
          ? round2((labourCost / totals.netSales) * 100)
          : null,
    };
  }

  // One screen on the wall serves everyone, so identity comes from the PIN and
  // not from whoever happens to be signed in on that device.
  async clock(branchId: string, userId: string, pin: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, isActive: true, branches: { some: { branchId } } },
      select: { id: true, name: true, pinHash: true },
    });
    if (!user) throw new NotFoundException('Staff member not found');
    if (!user.pinHash)
      throw new BadRequestException(
        `${user.name} has no PIN yet. Set one under Staff.`,
      );
    if (!(await bcrypt.compare(pin, user.pinHash)))
      throw new UnauthorizedException('Wrong PIN');

    const open = await this.prisma.attendanceEntry.findFirst({
      where: { userId, clockOut: null },
    });
    if (open) {
      if (open.branchId !== branchId)
        throw new BadRequestException(
          `${user.name} is still clocked in at another outlet`,
        );
      await this.prisma.attendanceEntry.update({
        where: { id: open.id },
        data: { clockOut: new Date() },
      });
      return { name: user.name, clockedIn: false };
    }
    await this.prisma.attendanceEntry.create({ data: { branchId, userId } });
    return { name: user.name, clockedIn: true };
  }

  async setRate(branchId: string, userId: string, hourlyRate: number | null) {
    const { count } = await this.prisma.user.updateMany({
      where: { id: userId, branches: { some: { branchId } } },
      data: { hourlyRate },
    });
    if (count === 0) throw new NotFoundException('Staff member not found');
    return { ok: true };
  }
}
