import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { HouseAccountEntryType, Prisma } from '@prisma/client';
import type { HouseAccountDto, MoneyInDto } from '@nodedr-restaurant/types';
import { round2 } from '../../common/money';
import { BranchContextService } from '../../common/services/branch-context.service';
import { dayRange } from '../../common/time';
import { PrismaService } from '../../prisma/prisma.service';
import { ShiftsService } from '../shifts/shifts.service';
import { ageing } from './ageing';

type Tx = Prisma.TransactionClient;

const signed = (type: HouseAccountEntryType, amount: unknown) =>
  type === 'CHARGE' ? Number(amount) : -Number(amount);

@Injectable()
export class HouseAccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly context: BranchContextService,
    private readonly shifts: ShiftsService,
  ) {}

  private async balances(tx: Tx, accountIds: string[], before?: Date) {
    const rows = await tx.houseAccountEntry.groupBy({
      by: ['accountId', 'type'],
      where: {
        accountId: { in: accountIds },
        ...(before ? { createdAt: { lt: before } } : {}),
      },
      _sum: { amount: true },
    });
    const totals = new Map<string, number>();
    for (const r of rows)
      totals.set(
        r.accountId,
        round2((totals.get(r.accountId) ?? 0) + signed(r.type, r._sum.amount)),
      );
    return totals;
  }

  async list(branchId: string) {
    const accounts = await this.prisma.houseAccount.findMany({
      where: { branchId },
      orderBy: { name: 'asc' },
    });
    const ids = accounts.map((a) => a.id);
    const balances = await this.balances(this.prisma, ids);
    const owing = ids.filter((id) => (balances.get(id) ?? 0) > 0);
    const [charges, lastPaid] = await Promise.all([
      this.prisma.houseAccountEntry.findMany({
        where: { accountId: { in: owing }, type: 'CHARGE' },
        select: { accountId: true, amount: true, createdAt: true },
      }),
      this.prisma.houseAccountEntry.groupBy({
        by: ['accountId'],
        where: { accountId: { in: ids }, type: 'PAYMENT' },
        _max: { createdAt: true },
      }),
    ]);
    const paidAt = new Map(
      lastPaid.map((p) => [p.accountId, p._max.createdAt]),
    );
    const now = new Date();
    return accounts.map((a) => {
      const balance = balances.get(a.id) ?? 0;
      return {
        ...a,
        creditLimit: a.creditLimit === null ? null : Number(a.creditLimit),
        balance,
        ageing: ageing(
          balance,
          charges
            .filter((c) => c.accountId === a.id)
            .map((c) => ({ ...c, amount: Number(c.amount) })),
          now,
        ),
        lastPaidAt: paidAt.get(a.id) ?? null,
      };
    });
  }

  /** The short list the till shows. */
  async choices(branchId: string) {
    const accounts = await this.prisma.houseAccount.findMany({
      where: { branchId, isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, creditLimit: true },
    });
    const balances = await this.balances(
      this.prisma,
      accounts.map((a) => a.id),
    );
    return accounts.map((a) => {
      const balance = balances.get(a.id) ?? 0;
      return {
        id: a.id,
        name: a.name,
        balance,
        available:
          a.creditLimit === null
            ? null
            : round2(Math.max(0, Number(a.creditLimit) - balance)),
      };
    });
  }

  async save(branchId: string, dto: HouseAccountDto, id?: string) {
    const clash = await this.prisma.houseAccount.findFirst({
      where: { branchId, name: dto.name, ...(id ? { id: { not: id } } : {}) },
    });
    if (clash)
      throw new ConflictException(`There is already an account "${dto.name}"`);
    if (!id)
      return this.prisma.houseAccount.create({ data: { ...dto, branchId } });
    await this.find(branchId, id);
    return this.prisma.houseAccount.update({ where: { id }, data: dto });
  }

  private async find(branchId: string, id: string) {
    const account = await this.prisma.houseAccount.findFirst({
      where: { id, branchId },
    });
    if (!account) throw new NotFoundException('Account not found');
    return account;
  }

  async statement(branchId: string, id: string, from?: string, to?: string) {
    const account = await this.find(branchId, id);
    const [timeZone, branch] = await Promise.all([
      this.context.timeZone(branchId),
      this.prisma.branch.findUniqueOrThrow({
        where: { id: branchId },
        select: {
          name: true,
          address: true,
          phone: true,
          gstNumber: true,
          upiVpa: true,
          restaurant: { select: { name: true, legalName: true } },
        },
      }),
    ]);
    const range = dayRange(timeZone, from, to);
    const [before, entries] = await Promise.all([
      this.balances(this.prisma, [id], range.start),
      this.prisma.houseAccountEntry.findMany({
        where: {
          accountId: id,
          createdAt: { gte: range.start, lt: range.end },
        },
        orderBy: { createdAt: 'asc' },
        include: { order: { select: { id: true, orderNumber: true } } },
      }),
    ]);
    const opening = before.get(id) ?? 0;
    let running = opening;
    return {
      account: {
        ...account,
        creditLimit:
          account.creditLimit === null ? null : Number(account.creditLimit),
      },
      outlet: branch,
      from: range.from,
      to: range.to,
      opening,
      entries: entries.map((e) => {
        running = round2(running + signed(e.type, e.amount));
        return {
          id: e.id,
          type: e.type,
          amount: Number(e.amount),
          method: e.method,
          note: e.note,
          order: e.order,
          createdAt: e.createdAt,
          balance: running,
        };
      }),
      closing: running,
    };
  }

  async pay(branchId: string, id: string, userId: string, dto: MoneyInDto) {
    const account = await this.find(branchId, id);
    await this.prisma.$transaction(async (tx) => {
      await tx.houseAccountEntry.create({
        data: {
          accountId: id,
          type: 'PAYMENT',
          amount: round2(dto.amount),
          method: dto.method,
          note: dto.note,
          createdById: userId,
        },
      });
      if (dto.method === 'CASH')
        await this.shifts.recordOtherCash(
          tx,
          branchId,
          userId,
          round2(dto.amount),
          `House account: ${account.name}`,
        );
    });
    return { ok: true };
  }

  // ---- called by checkout, inside its transaction ----

  async charge(
    tx: Tx,
    input: {
      branchId: string;
      orderId: string;
      userId: string;
      accountId: string;
      amount: number;
    },
  ): Promise<string> {
    // Two tills charging the same company at once must not both fit under the limit.
    await tx.$queryRaw`SELECT id FROM house_accounts WHERE id = ${input.accountId} FOR UPDATE`;
    const account = await tx.houseAccount.findFirst({
      where: { id: input.accountId, branchId: input.branchId },
    });
    if (!account) throw new BadRequestException('Account not found');
    if (!account.isActive)
      throw new BadRequestException(`${account.name} is closed for new bills`);
    if (account.creditLimit !== null) {
      const balance =
        (await this.balances(tx, [account.id])).get(account.id) ?? 0;
      const available = round2(Number(account.creditLimit) - balance);
      if (input.amount > available)
        throw new BadRequestException(
          `${account.name} can take ₹${Math.max(0, available)} more before it reaches its limit`,
        );
    }
    await tx.houseAccountEntry.create({
      data: {
        accountId: account.id,
        type: 'CHARGE',
        amount: round2(input.amount),
        orderId: input.orderId,
        createdById: input.userId,
      },
    });
    return account.name;
  }

  async refund(
    tx: Tx,
    input: { orderId: string; userId: string; amount: number; note?: string },
  ) {
    const entries = await tx.houseAccountEntry.findMany({
      where: { orderId: input.orderId },
    });
    const accountId = entries.find((e) => e.type === 'CHARGE')?.accountId;
    const left = round2(
      entries
        .filter((e) => e.accountId === accountId)
        .reduce((sum, e) => sum + signed(e.type, e.amount), 0),
    );
    if (!accountId || input.amount > left)
      throw new BadRequestException(
        `Only ₹${Math.max(0, left)} of this bill is on a house account`,
      );
    await tx.houseAccountEntry.create({
      data: {
        accountId,
        type: 'REFUND',
        amount: round2(input.amount),
        orderId: input.orderId,
        note: input.note,
        createdById: input.userId,
      },
    });
  }
}
