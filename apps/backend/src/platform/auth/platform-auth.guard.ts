import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type {
  PlatformRole,
  PlatformSessionUser,
} from '@nodedr-restaurant/types';
import { PLATFORM_ROLES_KEY } from './platform-roles.decorator';

const ADMINS: PlatformRole[] = ['SUPER_ADMIN', 'PLATFORM_ADMIN'];

@Injectable()
export class PlatformAuthGuard extends AuthGuard('platform-jwt') {
  handleRequest<TUser = any>(
    err: any,
    user: any,
    _info: any,
    context: ExecutionContext,
  ): TUser {
    if (err || !user) {
      throw err || new UnauthorizedException('Platform authorization required');
    }
    const req = context.switchToHttp().getRequest();
    if (req.method !== 'GET') {
      const extra =
        (Reflect.getMetadata(PLATFORM_ROLES_KEY, context.getHandler()) as
          PlatformRole[] | undefined) ?? [];
      if (![...ADMINS, ...extra].includes((user as PlatformSessionUser).role)) {
        throw new ForbiddenException(
          'Your platform role cannot make this change',
        );
      }
    }
    req.platformUser = user;
    return user;
  }
}
