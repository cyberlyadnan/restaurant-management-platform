import { ForbiddenException, Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import {
  alertText,
  type AlertKind,
  type PermissionKey,
  type SessionUser,
  type StaffAlert,
} from '@nodedr-restaurant/types';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { PushService } from './push.service';

/** After this the screens stay quiet; the task is still in its own list. */
const RINGS_FOR = 10 * 60_000;
/** A locked phone is reminded for a shorter time, to spare its battery. */
const PUSHES_FOR = 3 * 60_000;
/** How long the table's own waiter has before everyone on the floor is rung. */
const OWN_WAITER_HAS = 45_000;

interface OpenAlert extends StaffAlert {
  branchId: string;
  waiterId: string | null;
}

const permissionFor = (
  alert: Pick<StaffAlert, 'kind' | 'table'>,
): PermissionKey => {
  if (alert.kind === 'order') return 'kds.manage';
  if (alert.kind === 'online' || !alert.table) return 'orders.create';
  return 'tables.manage';
};

/** The table's own waiter alone at first; null means everyone with the permission. */
export const onlyFor = (
  alert: Pick<OpenAlert, 'kind' | 'waiterId' | 'since'>,
  now = Date.now(),
): string | null =>
  (alert.kind === 'call' || alert.kind === 'ready') &&
  alert.waiterId &&
  now - Date.parse(alert.since) < OWN_WAITER_HAS
    ? alert.waiterId
    : null;

export const mayHear = (
  alert: Pick<OpenAlert, 'kind' | 'table' | 'waiterId' | 'since'>,
  user: Pick<SessionUser, 'id' | 'permissions'>,
  now = Date.now(),
) => {
  const only = onlyFor(alert, now);
  return only
    ? only === user.id
    : user.permissions.includes(permissionFor(alert)) ||
        ((alert.kind === 'call' || alert.kind === 'ready') &&
          alert.waiterId === user.id);
};

/**
 * What rings on staff phones: a guest calling, a new kitchen ticket, food that
 * is ready, a website order. Each rings until one person takes it.
 */
@Injectable()
export class AlertsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
    private readonly push: PushService,
  ) {}

  private async open(
    window: number,
    branchId?: string,
    only?: { kind: AlertKind; ids: string[] },
  ): Promise<OpenAlert[]> {
    const since = { gte: new Date(Date.now() - window) };
    const wants = async <T>(
      kind: AlertKind,
      find: () => Promise<T[]>,
    ): Promise<T[]> => (!only || only.kind === kind ? find() : []);
    const id = only ? { in: only.ids } : undefined;
    const tables = {
      select: { id: true, number: true, name: true, assignedWaiterId: true },
    } as const;
    const tickets = {
      id: true,
      createdAt: true,
      readyAt: true,
      items: {
        select: {
          orderItem: { select: { nameSnapshot: true, quantity: true } },
        },
      },
      order: {
        select: { id: true, branchId: true, orderNumber: true, table: tables },
      },
    } as const;
    const live = { branchId, status: { not: 'CANCELLED' as const } };

    const [calls, fresh, ready, online] = await Promise.all([
      wants('call', () =>
        this.prisma.serviceRequest.findMany({
          where: {
            id,
            branchId,
            resolvedAt: null,
            acceptedAt: null,
            createdAt: since,
          },
          select: {
            id: true,
            branchId: true,
            type: true,
            note: true,
            customerName: true,
            createdAt: true,
            table: tables,
          },
        }),
      ),
      wants('order', () =>
        this.prisma.kot.findMany({
          where: { id, status: 'NEW', createdAt: since, order: live },
          select: tickets,
        }),
      ),
      wants('ready', () =>
        this.prisma.kot.findMany({
          where: {
            id,
            status: 'READY',
            pickupAt: null,
            readyAt: since,
            order: live,
          },
          select: tickets,
        }),
      ),
      wants('online', () =>
        this.prisma.onlineOrder.findMany({
          where: { id, branchId, status: 'PENDING', createdAt: since },
          select: {
            id: true,
            branchId: true,
            contactName: true,
            createdAt: true,
          },
        }),
      ),
    ]);

    const label = (table: { number: string; name: string | null } | null) =>
      table && (table.name || table.number);
    const ticket =
      (kind: 'order' | 'ready') =>
      (k: (typeof fresh)[number]): OpenAlert => ({
        kind,
        id: k.id,
        entityId: k.order.id,
        branchId: k.order.branchId,
        waiterId: k.order.table?.assignedWaiterId ?? null,
        table: label(k.order.table),
        ask: null,
        order: String(Number(k.order.orderNumber.split('-').pop())),
        detail: k.items
          .map((i) => `${i.orderItem.quantity} ${i.orderItem.nameSnapshot}`)
          .join(', '),
        since: ((kind === 'ready' && k.readyAt) || k.createdAt).toISOString(),
      });

    return [
      ...calls.map((c) => ({
        kind: 'call' as const,
        id: c.id,
        entityId: c.table.id,
        branchId: c.branchId,
        waiterId: c.table.assignedWaiterId,
        table: label(c.table),
        ask: c.type,
        order: null,
        detail: [c.customerName, c.note].filter(Boolean).join(', ') || null,
        since: c.createdAt.toISOString(),
      })),
      ...ready.map(ticket('ready')),
      ...fresh.map(ticket('order')),
      ...online.map((o) => ({
        kind: 'online' as const,
        id: o.id,
        entityId: o.id,
        branchId: o.branchId,
        waiterId: null,
        table: null,
        ask: null,
        order: null,
        detail: o.contactName,
        since: o.createdAt.toISOString(),
      })),
    ];
  }

  async list(branchId: string, user: SessionUser): Promise<StaffAlert[]> {
    const alerts = await this.open(RINGS_FOR, branchId);
    return alerts
      .filter((alert) => mayHear(alert, user))
      .map(({ kind, id, entityId, table, ask, order, detail, since }) => ({
        kind,
        id,
        entityId,
        table,
        ask,
        order,
        detail,
        since,
      }));
  }

  /** "I'm coming." The first person wins; the others are told who it was. */
  async accept(
    branchId: string,
    user: SessionUser,
    kind: 'call' | 'ready',
    id: string,
  ) {
    if (
      !user.permissions.includes('tables.manage') &&
      !user.permissions.includes('orders.create')
    )
      throw new ForbiddenException('Your role does not serve tables');
    const now = new Date();
    const { count } =
      kind === 'call'
        ? await this.prisma.serviceRequest.updateMany({
            where: { id, branchId, acceptedAt: null, resolvedAt: null },
            data: { acceptedAt: now, acceptedByName: user.name },
          })
        : await this.prisma.kot.updateMany({
            where: { id, order: { branchId }, pickupAt: null, status: 'READY' },
            data: { pickupAt: now, pickupByName: user.name },
          });
    if (count === 0) {
      const by =
        kind === 'call'
          ? (
              await this.prisma.serviceRequest.findFirst({
                where: { id, branchId },
                select: { acceptedByName: true },
              })
            )?.acceptedByName
          : (
              await this.prisma.kot.findFirst({
                where: { id, order: { branchId } },
                select: { pickupByName: true },
              })
            )?.pickupByName;
      return { accepted: by === user.name, by: by ?? null };
    }
    this.realtime.emitToBranch(branchId, 'alert.accepted', {
      kind,
      id,
      by: user.name,
    });
    void this.tellOthers(branchId, user, kind, id);
    return { accepted: true, by: user.name };
  }

  /** Quietly takes the place of the ringing message on every other phone. */
  private async tellOthers(
    branchId: string,
    user: SessionUser,
    kind: 'call' | 'ready',
    id: string,
  ) {
    const others = (await this.staff(branchId, 'tables.manage')).filter(
      (other) => other !== user.id,
    );
    await this.push.send(others, (lang) => ({
      title: lang === 'hi' ? `${user.name} जा रहे हैं` : `${user.name} has it`,
      body: lang === 'hi' ? 'आपको कुछ नहीं करना है' : 'Nothing for you to do',
      tag: `${kind}:${id}`,
      url: '/dashboard',
    }));
  }

  private async staff(branchId: string, permission: PermissionKey) {
    const people = await this.prisma.user.findMany({
      where: {
        isActive: true,
        branches: { some: { branchId } },
        role: {
          permissions: { some: { permission: { key: permission } } },
        },
      },
      select: { id: true },
    });
    return people.map((p) => p.id);
  }

  /** Rings locked phones as soon as something happens. Screens hear it over the socket. */
  async ring(kind: AlertKind, ids: string[]) {
    if (ids.length === 0 || !(await this.push.anyDevice())) return;
    for (const alert of await this.open(PUSHES_FOR, undefined, { kind, ids }))
      await this.ringOne(alert);
  }

  private async ringOne(alert: OpenAlert) {
    const only = onlyFor(alert);
    const people = only
      ? [only]
      : await this.staff(alert.branchId, permissionFor(alert));
    const canAccept = alert.kind === 'call' || alert.kind === 'ready';
    const url =
      alert.kind === 'order'
        ? '/kds'
        : alert.kind === 'online'
          ? '/online'
          : '/tables';
    await this.push.send(people, (lang) => ({
      title: alertText(alert, lang),
      body: alert.detail ?? '',
      tag: `${alert.kind}:${alert.id}`,
      url,
      ring: true,
      accept: canAccept
        ? {
            path: `/api/v1/alerts/${alert.kind}/${alert.id}/accept?branchId=${alert.branchId}`,
            label: lang === 'hi' ? 'आ रहा हूँ' : "I'm coming",
          }
        : undefined,
    }));
  }

  /** Browsers cannot ring on and on, so a locked phone buzzes again every 15 seconds. */
  @Cron('*/15 * * * * *')
  async remind() {
    if (!(await this.push.anyDevice())) return;
    const justRung = Date.now() - 10_000;
    for (const alert of await this.open(PUSHES_FOR))
      if (Date.parse(alert.since) < justRung) await this.ringOne(alert);
  }
}
