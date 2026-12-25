import { applyDecorators, UseGuards } from '@nestjs/common';
import type { PermissionKey } from '@nodedr-restaurant/types';
import { BranchGuard } from '../guards/branch.guard';
import { Auth } from './auth.decorator';

// @Auth() plus proof that the caller may use the branch in `?branchId=`.
// Guards run in the order they are added, and BranchGuard needs the req.user
// that Auth sets — so Auth must stay first.
export const BranchAuth = (...permissions: PermissionKey[]) =>
  applyDecorators(Auth(...permissions), UseGuards(BranchGuard));
