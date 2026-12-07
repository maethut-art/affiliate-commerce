import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import type { Role } from '../interfaces/auth-user.interface';

export const ROLES_KEY = 'roles';

/** Restricts a route or controller to the given roles (checked by RolesGuard). */
export const Roles = (...roles: Role[]) => applyDecorators(SetMetadata(ROLES_KEY, roles), ApiBearerAuth());
