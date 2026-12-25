import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AuditModule } from '../../audit/audit.module';
import { EntitlementService } from '../../common/services/entitlement.service';
import { BillingController } from './billing.controller';
import { BillingService } from './billing.service';
import { PublicPlansController } from './public-plans.controller';
import { PublicRegisterController } from './public-register.controller';

@Module({
  imports: [
    AuditModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '7d' },
      }),
    }),
  ],
  controllers: [
    BillingController,
    PublicPlansController,
    PublicRegisterController,
  ],
  providers: [BillingService, EntitlementService],
  exports: [BillingService],
})
export class BillingModule {}
