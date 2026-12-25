import { createHash, randomBytes } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import type { Printer } from '@prisma/client';
import type { PrinterDto } from '@nodedr-restaurant/types';
import { round2 } from '../../common/money';
import { EntitlementService } from '../../common/services/entitlement.service';
import { upiLink } from '../../common/upi';
import { PrismaService } from '../../prisma/prisma.service';
import { buildReceiptEscPos, buildTestSlip } from '../orders/escpos-receipt';
import { sendRaw } from '../orders/escpos-usb';
import { buildKotEscPos } from './kot.escpos';
import {
  directPrintingAllowed,
  isLanAddress,
  sendToNetworkPrinter,
} from './network-printer';

const MAX_ATTEMPTS = 3;
const STALE_CLAIM_MS = 60_000;
// After this long a kitchen ticket is noise: the food has been made or
// remade, so an old queue must not flood out when a printer comes back.
const EXPIRE_MS = 30 * 60_000;
const columns = (printer: Printer) => (printer.paperWidth === 58 ? 32 : 42);
const hash = (token: string) =>
  createHash('sha256').update(token).digest('hex');
const jobFields = {
  id: true,
  kind: true,
  title: true,
  status: true,
  attempts: true,
  error: true,
  createdAt: true,
  printedAt: true,
  printer: { select: { name: true } },
} as const;

@Injectable()
export class PrintingService {
  private readonly logger = new Logger(PrintingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlement: EntitlementService,
  ) {}

  async overview(branchId: string) {
    const [printers, jobs, agents] = await Promise.all([
      this.prisma.printer.findMany({
        where: { branchId },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.printJob.findMany({
        where: { branchId },
        orderBy: { createdAt: 'desc' },
        take: 25,
        select: jobFields,
      }),
      this.prisma.printAgent.findMany({
        where: { branchId },
        orderBy: { createdAt: 'asc' },
        select: { id: true, name: true, lastFour: true, lastSeenAt: true },
      }),
    ]);
    return { printers, jobs, agents, directPrinting: directPrintingAllowed() };
  }

  private async checked(branchId: string, dto: PrinterDto) {
    if (dto.connection !== 'AGENT' && !directPrintingAllowed()) {
      throw new BadRequestException(
        'This server is in the cloud and cannot reach printers in your restaurant. Choose "Print agent" instead.',
      );
    }
    if (dto.connection === 'NETWORK' && !isLanAddress(dto.host ?? '')) {
      throw new BadRequestException(
        "Enter the printer's local network IP address, for example 192.168.1.50",
      );
    }
    if (dto.stationId) {
      const station = await this.prisma.kitchenStation.findFirst({
        where: { id: dto.stationId, branchId },
      });
      if (!station) throw new BadRequestException('Kitchen station not found');
    }
    return { ...dto, host: dto.host ?? null, stationId: dto.stationId ?? null };
  }

  async save(branchId: string, dto: PrinterDto, id?: string) {
    const data = await this.checked(branchId, dto);
    if (!id) return this.prisma.printer.create({ data: { ...data, branchId } });
    await this.printer(branchId, id);
    return this.prisma.printer.update({ where: { id }, data });
  }

  async remove(branchId: string, id: string) {
    await this.printer(branchId, id);
    await this.prisma.printer.delete({ where: { id } });
    return { ok: true };
  }

  private async printer(branchId: string, id: string) {
    const printer = await this.prisma.printer.findFirst({
      where: { id, branchId },
    });
    if (!printer) throw new NotFoundException('Printer not found');
    return printer;
  }

  async test(branchId: string, id: string) {
    const printer = await this.printer(branchId, id);
    return this.enqueue(printer, 'TEST', 'Test slip', buildTestSlip());
  }

  // --- What gets printed --------------------------------------------------

  async printKots(branchId: string, kotIds: string[], automatic: boolean) {
    if (automatic && !(await this.enabled(branchId))) return [];
    const printers = await this.prisma.printer.findMany({
      where: {
        branchId,
        isActive: true,
        role: { in: ['KOT', 'BOTH'] },
        ...(automatic ? { autoPrint: true } : {}),
      },
    });
    if (printers.length === 0) return [];
    const kots = await this.prisma.kot.findMany({
      where: { id: { in: kotIds }, order: { branchId } },
      include: {
        station: true,
        items: { include: { orderItem: { include: { modifiers: true } } } },
        order: {
          include: { table: true, branch: { include: { restaurant: true } } },
        },
      },
    });
    const jobs = kots.flatMap((kot) =>
      printers
        .filter((p) => !p.stationId || p.stationId === kot.stationId)
        .map((printer) =>
          this.enqueue(
            printer,
            'KOT',
            `KOT ${kot.order.orderNumber}${kot.station ? ` · ${kot.station.name}` : ''}`,
            buildKotEscPos(
              {
                station: kot.station?.name ?? null,
                ticketNumber: kot.ticketNumber,
                orderNumber: kot.order.orderNumber,
                type: kot.order.type,
                table: kot.order.table?.number ?? null,
                createdAt: kot.createdAt.toLocaleString('en-GB', {
                  timeZone: kot.order.branch.restaurant.timezone,
                }),
                notes: kot.order.notes,
                items: kot.items.map(({ orderItem: i }) => ({
                  name: i.nameSnapshot,
                  quantity: i.quantity,
                  note: i.kitchenNote,
                  modifiers: i.modifiers.map((m) => m.nameSnapshot),
                })),
              },
              columns(printer),
            ),
          ),
        ),
    );
    return Promise.all(jobs);
  }

  async printReceipt(branchId: string, orderId: string, automatic: boolean) {
    if (automatic && !(await this.enabled(branchId))) return [];
    const printers = await this.prisma.printer.findMany({
      where: {
        branchId,
        isActive: true,
        role: { in: ['RECEIPT', 'BOTH'] },
        ...(automatic ? { autoPrint: true } : {}),
      },
    });
    if (printers.length === 0) {
      if (automatic) return [];
      throw new BadRequestException(
        'No bill printer is set up. Add one under Printers.',
      );
    }
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, branchId },
      include: {
        table: true,
        customer: true,
        items: { include: { modifiers: true } },
        payments: true,
        branch: { include: { restaurant: true } },
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    const { branch } = order;
    const due =
      order.status === 'PAID'
        ? 0
        : round2(
            Number(order.totalAmount) -
              order.payments.reduce((s, p) => s + Number(p.amount), 0),
          );
    const tookCash = order.payments.some((p) => p.method === 'CASH');

    return Promise.all(
      printers.map((printer) =>
        this.enqueue(
          printer,
          'RECEIPT',
          `Bill ${order.orderNumber}`,
          buildReceiptEscPos({
            restaurantName: branch.restaurant.name,
            currency: branch.restaurant.currency,
            branch,
            width: columns(printer),
            footer: branch.receiptFooter,
            openDrawer: automatic && printer.openDrawer && tookCash,
            upi:
              due > 0 && branch.upiVpa
                ? upiLink({
                    vpa: branch.upiVpa,
                    name: branch.restaurant.name,
                    amount: due,
                    note: `Bill ${order.orderNumber}`,
                  })
                : null,
            order: {
              orderNumber: order.orderNumber,
              type: order.type,
              createdAt: order.createdAt,
              table: order.table
                ? { label: order.table.name ?? `#${order.table.number}` }
                : null,
              customer: order.customer
                ? {
                    name: order.customer.name ?? 'Guest',
                    phone: order.customer.phone,
                  }
                : null,
              subtotal: Number(order.subtotal),
              discountAmount: Number(order.discountAmount),
              taxAmount: Number(order.taxAmount),
              tipAmount: Number(order.tipAmount),
              loyaltyPointsRedeemed: order.loyaltyPointsRedeemed,
              loyaltyDiscountAmount: Number(order.loyaltyDiscountAmount),
              totalAmount: Number(order.totalAmount),
              items: order.items.map((i) => ({
                nameSnapshot: i.nameSnapshot,
                quantity: i.quantity,
                unitPriceSnapshot: Number(i.unitPriceSnapshot),
                lineTotal: Number(i.lineTotal),
                taxRateSnapshot: Number(i.taxRateSnapshot),
                modifiers: i.modifiers.map((m) => ({
                  nameSnapshot: m.nameSnapshot,
                  priceAdjSnapshot: Number(m.priceAdjSnapshot),
                })),
              })),
              payments: order.payments.map((p) => ({
                method: p.method,
                amount: Number(p.amount),
              })),
            },
          }),
        ),
      ),
    );
  }

  private async enabled(branchId: string) {
    const branch = await this.prisma.branch.findUniqueOrThrow({
      where: { id: branchId },
      select: { restaurantId: true },
    });
    return this.entitlement.canUseFeature(branch.restaurantId, 'printing');
  }

  // --- Queue --------------------------------------------------------------

  private async enqueue(
    printer: Printer,
    kind: string,
    title: string,
    payload: Buffer,
  ) {
    const job = await this.prisma.printJob.create({
      data: {
        branchId: printer.branchId,
        printerId: printer.id,
        kind,
        title,
        payload: new Uint8Array(payload),
      },
      select: { id: true },
    });
    if (printer.connection !== 'AGENT') await this.process(job.id);
    return this.prisma.printJob.findUniqueOrThrow({
      where: { id: job.id },
      select: jobFields,
    });
  }

  async retry(branchId: string, id: string) {
    const { count } = await this.prisma.printJob.updateMany({
      where: { id, branchId, status: 'FAILED' },
      data: {
        status: 'QUEUED',
        attempts: 0,
        error: null,
        createdAt: new Date(),
      },
    });
    if (count === 0)
      throw new NotFoundException('That job is not waiting to be retried');
    await this.process(id);
    return this.prisma.printJob.findUniqueOrThrow({
      where: { id },
      select: jobFields,
    });
  }

  private async process(id: string) {
    const job = await this.prisma.printJob.findUnique({
      where: { id },
      include: { printer: true },
    });
    if (!job || job.printer.connection === 'AGENT') return;
    if (!(await this.claim(id))) return;
    try {
      const data = Buffer.from(job.payload);
      if (job.printer.connection === 'USB') await sendRaw(data);
      else
        await sendToNetworkPrinter(job.printer.host!, job.printer.port, data);
      await this.finish(id, null);
    } catch (err) {
      await this.finish(id, err instanceof Error ? err.message : String(err));
    }
  }

  // The status guard makes a claim exclusive: two workers (or two agents)
  // never print the same ticket twice.
  private async claim(id: string) {
    const { count } = await this.prisma.printJob.updateMany({
      where: { id, status: 'QUEUED' },
      data: {
        status: 'PRINTING',
        claimedAt: new Date(),
        attempts: { increment: 1 },
      },
    });
    return count === 1;
  }

  private async finish(id: string, error: string | null) {
    if (!error) {
      await this.prisma.printJob.update({
        where: { id },
        data: { status: 'DONE', printedAt: new Date(), error: null },
      });
      return;
    }
    const { attempts } = await this.prisma.printJob.findUniqueOrThrow({
      where: { id },
      select: { attempts: true },
    });
    await this.prisma.printJob.update({
      where: { id },
      data: {
        status: attempts >= MAX_ATTEMPTS ? 'FAILED' : 'QUEUED',
        error: error.slice(0, 300),
      },
    });
  }

  @Cron('*/10 * * * * *')
  async sweep() {
    try {
      const now = Date.now();
      await this.prisma.printJob.updateMany({
        where: {
          status: 'PRINTING',
          claimedAt: { lt: new Date(now - STALE_CLAIM_MS) },
        },
        data: { status: 'QUEUED' },
      });
      await this.prisma.printJob.updateMany({
        where: {
          status: 'QUEUED',
          createdAt: { lt: new Date(now - EXPIRE_MS) },
        },
        data: {
          status: 'FAILED',
          error: 'Expired: the printer was offline for 30 minutes',
        },
      });
      const waiting = await this.prisma.printJob.findMany({
        where: { status: 'QUEUED', printer: { connection: { not: 'AGENT' } } },
        orderBy: { createdAt: 'asc' },
        take: 20,
        select: { id: true },
      });
      for (const job of waiting) await this.process(job.id);
    } catch (err) {
      this.logger.warn(
        `Print queue sweep failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  // --- On-site agent --------------------------------------------------------

  async createAgent(branchId: string, name: string) {
    const token = `rpa_${randomBytes(24).toString('base64url')}`;
    const agent = await this.prisma.printAgent.create({
      data: {
        branchId,
        name,
        tokenHash: hash(token),
        lastFour: token.slice(-4),
      },
      select: { id: true, name: true, lastFour: true },
    });
    return { ...agent, token }; // shown once; only the hash is stored
  }

  async removeAgent(branchId: string, id: string) {
    await this.prisma.printAgent.deleteMany({ where: { id, branchId } });
    return { ok: true };
  }

  private async agent(authorization?: string) {
    const token = /^Bearer (rpa_\S+)$/.exec(authorization ?? '')?.[1];
    const agent = token
      ? await this.prisma.printAgent.findUnique({
          where: { tokenHash: hash(token) },
        })
      : null;
    if (!agent) throw new UnauthorizedException('Unknown print agent token');
    return agent;
  }

  async claimForAgent(authorization?: string) {
    const agent = await this.agent(authorization);
    await this.prisma.printAgent.update({
      where: { id: agent.id },
      data: { lastSeenAt: new Date() },
    });
    const waiting = await this.prisma.printJob.findMany({
      where: {
        branchId: agent.branchId,
        status: 'QUEUED',
        printer: { connection: 'AGENT' },
      },
      orderBy: { createdAt: 'asc' },
      take: 10,
      include: { printer: true },
    });
    const jobs: {
      id: string;
      title: string;
      host: string;
      port: number;
      data: string;
    }[] = [];
    for (const job of waiting) {
      if (!(await this.claim(job.id))) continue;
      jobs.push({
        id: job.id,
        title: job.title,
        host: job.printer.host!,
        port: job.printer.port,
        data: Buffer.from(job.payload).toString('base64'),
      });
    }
    return { jobs };
  }

  async reportFromAgent(
    authorization: string | undefined,
    id: string,
    error: string | null,
  ) {
    const agent = await this.agent(authorization);
    const job = await this.prisma.printJob.findFirst({
      where: { id, branchId: agent.branchId, status: 'PRINTING' },
      select: { id: true },
    });
    if (!job) throw new NotFoundException('Job not found');
    await this.finish(id, error);
    return { ok: true };
  }
}
