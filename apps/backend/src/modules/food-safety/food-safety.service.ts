import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  CHECKLIST_STARTERS,
  checklistAnswerOk,
  type ChecklistDto,
  type ChecklistItem,
  type ChecklistRunDto,
} from '@nodedr-restaurant/types';
import { BranchContextService } from '../../common/services/branch-context.service';
import { dayKey, dayRange } from '../../common/time';
import { NotificationsService } from '../../notifications/notifications.service';
import { PrismaService } from '../../prisma/prisma.service';

const json = (value: unknown) => value as Prisma.InputJsonValue;

@Injectable()
export class FoodSafetyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly context: BranchContextService,
    private readonly notifications: NotificationsService,
  ) {}

  async today(branchId: string) {
    const timeZone = await this.context.timeZone(branchId);
    const day = dayKey(new Date(), timeZone);
    const lists = await this.prisma.checklist.findMany({
      where: { branchId, isActive: true },
      orderBy: [{ dueTime: 'asc' }, { createdAt: 'asc' }],
      include: {
        runs: {
          where: { day },
          include: { completedBy: { select: { name: true } } },
        },
      },
    });
    return {
      day,
      checklists: lists.map(({ runs, ...list }) => ({
        ...list,
        run: runs[0] ?? null,
      })),
    };
  }

  async save(branchId: string, dto: ChecklistDto, id?: string) {
    const data = { ...dto, items: json(dto.items) };
    if (new Set(dto.items.map((i) => i.id)).size !== dto.items.length)
      throw new BadRequestException('Every point needs its own id');
    if (!id)
      return this.prisma.checklist.create({ data: { ...data, branchId } });
    const { count } = await this.prisma.checklist.updateMany({
      where: { id, branchId },
      data,
    });
    if (count === 0) throw new NotFoundException('Checklist not found');
    return { ok: true };
  }

  /** Three ready-made lists, so nobody starts from an empty page. */
  async addStarters(branchId: string) {
    if ((await this.prisma.checklist.count({ where: { branchId } })) > 0)
      throw new BadRequestException('You already have checklists');
    await this.prisma.checklist.createMany({
      data: CHECKLIST_STARTERS.map((c) => ({
        branchId,
        name: c.name,
        dueTime: c.dueTime,
        items: json(c.items),
      })),
    });
    return { ok: true };
  }

  // A log an inspector can trust is written once: there is no edit.
  async complete(
    branchId: string,
    id: string,
    userId: string,
    dto: ChecklistRunDto,
  ) {
    const list = await this.prisma.checklist.findFirst({
      where: { id, branchId, isActive: true },
    });
    if (!list) throw new NotFoundException('Checklist not found');
    const given = new Map(dto.answers.map((a) => [a.id, a]));
    const answers = (list.items as unknown as ChecklistItem[]).map((item) => {
      const answer: ChecklistRunDto['answers'][number] = given.get(item.id) ?? {
        id: item.id,
      };
      const ok = checklistAnswerOk(item, answer);
      const { note } = answer;
      const value = answer.value ?? null;
      if (item.kind === 'TEMPERATURE' && value === null)
        throw new BadRequestException(`Enter a reading for ${item.label}`);
      if (!ok && !note)
        throw new BadRequestException(`Say what you did about "${item.label}"`);
      return { label: item.label, ok, value, note: note ?? null };
    });
    const failed = answers.filter((a) => !a.ok);
    const day = dayKey(new Date(), await this.context.timeZone(branchId));
    try {
      await this.prisma.checklistRun.create({
        data: {
          branchId,
          checklistId: id,
          day,
          answers: json(answers),
          issues: failed.length,
          completedById: userId,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      )
        throw new ConflictException('This list is already done for today');
      throw error;
    }
    if (failed.length > 0)
      await this.notifications.notifyByPermission(branchId, 'settings.manage', {
        type: 'food-safety.issue',
        title: `${list.name}: ${failed.length} ${failed.length === 1 ? 'problem' : 'problems'}`,
        body: failed
          .map((f) => `${f.label}${f.value === null ? '' : `: ${f.value}`}`)
          .join(', ')
          .slice(0, 300),
        entity: 'Checklist',
        entityId: id,
      });
    return { issues: failed.length };
  }

  async log(branchId: string, from?: string, to?: string) {
    const range = dayRange(await this.context.timeZone(branchId), from, to, 7);
    const [runs, lists, branch] = await Promise.all([
      this.prisma.checklistRun.findMany({
        where: { branchId, day: { gte: range.from, lte: range.to } },
        orderBy: { completedAt: 'desc' },
        include: {
          checklist: { select: { name: true } },
          completedBy: { select: { name: true } },
        },
      }),
      this.prisma.checklist.count({ where: { branchId, isActive: true } }),
      this.prisma.branch.findUniqueOrThrow({
        where: { id: branchId },
        select: { name: true, restaurant: { select: { name: true } } },
      }),
    ]);
    return {
      from: range.from,
      to: range.to,
      days: range.days,
      activeLists: lists,
      outlet: `${branch.restaurant.name}, ${branch.name}`,
      runs: runs.map((r) => ({
        id: r.id,
        name: r.checklist.name,
        day: r.day,
        answers: r.answers,
        issues: r.issues,
        completedBy: r.completedBy.name,
        completedAt: r.completedAt,
      })),
    };
  }
}
