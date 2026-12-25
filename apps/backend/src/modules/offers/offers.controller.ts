import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { offerSchema, type OfferDto } from '@nodedr-restaurant/types';
import { BranchAuth } from '../../common/decorators/branch-auth.decorator';
import { RequireFeature } from '../../common/decorators/require-feature.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { OffersService } from './offers.service';

const body = () => Body(new ZodValidationPipe(offerSchema as never));

@ApiTags('offers')
@RequireFeature('offers')
@Controller('v1/offers')
export class OffersController {
  constructor(private readonly offers: OffersService) {}

  @BranchAuth('offers.manage')
  @Get()
  list(@Query('branchId') branchId: string) {
    return this.offers.list(branchId);
  }

  // Any till user may check a code: the manager already approved the offer.
  @BranchAuth('bills.print')
  @Get('check')
  check(
    @Query('branchId') branchId: string,
    @Query('code') code = '',
    @Query('subtotal') subtotal = '0',
  ) {
    return this.offers.resolve(branchId, code, Number(subtotal) || 0);
  }

  @BranchAuth('offers.manage')
  @Post()
  create(@Query('branchId') branchId: string, @body() dto: OfferDto) {
    return this.offers.save(branchId, dto);
  }

  @BranchAuth('offers.manage')
  @Put(':id')
  update(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @body() dto: OfferDto,
  ) {
    return this.offers.save(branchId, dto, id);
  }

  @BranchAuth('offers.manage')
  @Patch(':id/active')
  setActive(
    @Query('branchId') branchId: string,
    @Param('id') id: string,
    @Body('isActive') isActive: unknown,
  ) {
    return this.offers.setActive(branchId, id, isActive === true);
  }

  @BranchAuth('offers.manage')
  @Delete(':id')
  remove(@Query('branchId') branchId: string, @Param('id') id: string) {
    return this.offers.remove(branchId, id);
  }
}
