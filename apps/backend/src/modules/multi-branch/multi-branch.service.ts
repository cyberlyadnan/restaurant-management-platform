import { Injectable } from '@nestjs/common';
import { dayRange, previousRange } from '../../common/time';
import { PrismaService } from '../../prisma/prisma.service';
import { ReportsService } from '../reports/reports.service';

@Injectable()
export class MultiBranchService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reports: ReportsService,
  ) {}

  async compare(
    restaurantId: string,
    userId: string,
    from?: string,
    to?: string,
  ) {
    const [restaurant, user] = await Promise.all([
      this.prisma.restaurant.findUniqueOrThrow({
        where: { id: restaurantId },
        select: { timezone: true },
      }),
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { role: { select: { name: true } } },
      }),
    ]);
    const range = dayRange(restaurant.timezone, from, to);
    const before = previousRange(range, restaurant.timezone);
    // Same rule as BranchAccessService: owners see every outlet, everyone
    // else only the ones they are assigned to.
    const branches = await this.prisma.branch.findMany({
      where: {
        restaurantId,
        isActive: true,
        ...(user.role.name === 'OWNER' ? {} : { users: { some: { userId } } }),
      },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, address: true },
    });
    const outlets = await Promise.all(
      branches.map(async (branch) => {
        const [current, previous, top, feedback] = await Promise.all([
          this.reports.totals([branch.id], range),
          this.reports.totals([branch.id], before),
          this.reports.items(branch.id, range, 1),
          this.prisma.feedback.aggregate({
            where: {
              branchId: branch.id,
              createdAt: { gte: range.start, lt: range.end },
            },
            _avg: { rating: true },
            _count: true,
          }),
        ]);
        return {
          ...branch,
          ...current,
          previousSales: previous.netSales,
          topItem: top[0]?.name ?? null,
          rating: feedback._avg.rating,
          ratings: feedback._count,
        };
      }),
    );
    const ids = branches.map((b) => b.id);
    const [total, previousTotal] = await Promise.all([
      this.reports.totals(ids, range),
      this.reports.totals(ids, before),
    ]);
    return {
      from: range.from,
      to: range.to,
      outlets,
      total,
      previousSales: previousTotal.netSales,
    };
  }
}
