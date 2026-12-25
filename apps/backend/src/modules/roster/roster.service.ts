import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { RosterShiftDto } from '@nodedr-restaurant/types';
import { round2 } from '../../common/money';
import { BranchContextService } from '../../common/services/branch-context.service';
import {
  addDays,
  dayKey,
  dayRange,
  minutesOfDay,
  startOfDay,
  type DayRange,
} from '../../common/time';
import { PrismaService } from '../../prisma/prisma.service';
import { overlaps, shiftHours, toMinutes } from './roster-math';

const HOUR_MS = 3_600_000;
const GRACE_MINUTES = 10;

@Injectable()
export class RosterService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly context: BranchContextService,
  ) {}

  private staff(branchId: string) {
    return this.prisma.user.findMany({
      where: { isActive: true, branches: { some: { branchId } } },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        hourlyRate: true,
        role: { select: { label: true } },
      },
    });
  }

  private shifts(branchId: string, from: string, to: string) {
    return this.prisma.rosterShift.findMany({
      where: { branchId, day: { gte: from, lte: to } },
      orderBy: [{ day: 'asc' }, { startTime: 'asc' }],
    });
  }

  async week(branchId: string, from: string) {
    const to = addDays(from, 6);
    const [staff, shifts] = await Promise.all([
      this.staff(branchId),
      this.shifts(branchId, from, to),
    ]);
    const rate = new Map(staff.map((s) => [s.id, Number(s.hourlyRate ?? 0)]));
    const list = shifts.map((s) => ({ ...s, hours: shiftHours(s) }));
    return {
      from,
      to,
      staff: staff.map((s) => ({
        id: s.id,
        name: s.name,
        role: s.role.label,
        hourlyRate: s.hourlyRate === null ? null : Number(s.hourlyRate),
      })),
      shifts: list,
      plannedHours: round2(list.reduce((sum, s) => sum + s.hours, 0)),
      plannedCost: round2(
        list.reduce((sum, s) => sum + s.hours * (rate.get(s.userId) ?? 0), 0),
      ),
    };
  }

  async save(branchId: string, dto: RosterShiftDto, id?: string) {
    const [person, sameDay] = await Promise.all([
      this.prisma.user.findFirst({
        where: {
          id: dto.userId,
          isActive: true,
          branches: { some: { branchId } },
        },
        select: { name: true },
      }),
      this.prisma.rosterShift.findMany({
        where: {
          branchId,
          userId: dto.userId,
          day: dto.day,
          ...(id ? { id: { not: id } } : {}),
        },
      }),
    ]);
    if (!person) throw new NotFoundException('Staff member not found');
    const clash = sameDay.find((s) => overlaps(s, dto));
    if (clash)
      throw new BadRequestException(
        `${person.name} already works ${clash.startTime} to ${clash.endTime} that day`,
      );
    if (!id)
      return this.prisma.rosterShift.create({ data: { ...dto, branchId } });
    const { count } = await this.prisma.rosterShift.updateMany({
      where: { id, branchId },
      data: dto,
    });
    if (count === 0) throw new NotFoundException('Shift not found');
    return { ok: true };
  }

  async remove(branchId: string, id: string) {
    await this.prisma.rosterShift.deleteMany({ where: { id, branchId } });
    return { ok: true };
  }

  /** Repeats one week in another. Days that already have a clashing shift keep what they have. */
  async copyWeek(branchId: string, from: string, to: string) {
    if (from === to) throw new BadRequestException('Choose a different week');
    const [source, target] = await Promise.all([
      this.shifts(branchId, from, addDays(from, 6)),
      this.shifts(branchId, to, addDays(to, 6)),
    ]);
    const shiftDays = Math.round(
      (Date.parse(to) - Date.parse(from)) / 86_400_000,
    );
    const rows = source
      .map(({ userId, day, startTime, endTime, note }) => ({
        branchId,
        userId,
        day: addDays(day, shiftDays),
        startTime,
        endTime,
        note,
      }))
      .filter(
        (s) =>
          !target.some(
            (t) => t.userId === s.userId && t.day === s.day && overlaps(t, s),
          ),
      );
    if (rows.length > 0)
      await this.prisma.rosterShift.createMany({
        data: rows,
        skipDuplicates: true,
      });
    return { copied: rows.length };
  }

  async paySheet(branchId: string, from?: string, to?: string) {
    const timeZone = await this.context.timeZone(branchId);
    const range = dayRange(timeZone, from, to);
    const now = new Date();
    const [staff, shifts, entries] = await Promise.all([
      this.staff(branchId),
      this.shifts(branchId, range.from, range.to),
      this.prisma.attendanceEntry.findMany({
        where: {
          branchId,
          clockIn: { lt: range.end },
          OR: [{ clockOut: null }, { clockOut: { gt: range.start } }],
        },
      }),
    ]);
    const today = dayKey(now, timeZone);
    const people = staff.map((s) => {
      const mine = entries.filter((e) => e.userId === s.id);
      const planned = shifts.filter((x) => x.userId === s.id);
      const worked = round2(
        mine.reduce((sum, e) => sum + this.hoursInside(e, range, now), 0),
      );
      let late = 0;
      let missed = 0;
      for (const shift of planned) {
        // The clock-in nearest the planned start belongs to that shift.
        const start =
          startOfDay(shift.day, timeZone).getTime() +
          toMinutes(shift.startTime) * 60_000;
        if (start > now.getTime()) continue;
        const nearest = mine
          .map((e) => e.clockIn.getTime() - start)
          .sort((a, b) => Math.abs(a) - Math.abs(b))[0];
        if (nearest === undefined || Math.abs(nearest) > 4 * HOUR_MS) {
          // Someone due in today may still walk through the door.
          if (
            shift.day < today ||
            minutesOfDay(now, timeZone) > toMinutes(shift.startTime) + 240
          )
            missed++;
        } else if (nearest > GRACE_MINUTES * 60_000) late++;
      }
      const rate = s.hourlyRate === null ? null : Number(s.hourlyRate);
      return {
        id: s.id,
        name: s.name,
        role: s.role.label,
        hourlyRate: rate,
        plannedHours: round2(
          planned.reduce((sum, x) => sum + shiftHours(x), 0),
        ),
        workedHours: worked,
        daysWorked: new Set(mine.map((e) => dayKey(e.clockIn, timeZone))).size,
        late,
        missed,
        pay: rate === null ? null : round2(worked * rate),
      };
    });
    return {
      from: range.from,
      to: range.to,
      people,
      totalPay: round2(people.reduce((sum, p) => sum + (p.pay ?? 0), 0)),
    };
  }

  private hoursInside(
    entry: { clockIn: Date; clockOut: Date | null },
    range: DayRange,
    now: Date,
  ) {
    const end = Math.min(
      (entry.clockOut ?? now).getTime(),
      range.end.getTime(),
    );
    const start = Math.max(entry.clockIn.getTime(), range.start.getTime());
    return Math.max(0, end - start) / HOUR_MS;
  }
}
