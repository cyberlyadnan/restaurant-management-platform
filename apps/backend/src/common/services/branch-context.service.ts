import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class BranchContextService {
  constructor(private readonly prisma: PrismaService) {}

  async timeZone(branchId: string): Promise<string> {
    const branch = await this.prisma.branch.findUnique({
      where: { id: branchId },
      select: { restaurant: { select: { timezone: true } } },
    });
    if (!branch) throw new NotFoundException('Branch not found');
    return branch.restaurant.timezone || 'Asia/Kolkata';
  }
}
