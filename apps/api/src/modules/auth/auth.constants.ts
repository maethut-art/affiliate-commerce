import type { Role } from '../../common/interfaces/auth-user.interface';

/** Roles a person can choose at sign-up. ADMIN is provisioned, never self-registered. */
export const SELF_REGISTER_ROLES = ['BUYER', 'SELLER'] as const satisfies readonly Role[];
export type SelfRegisterRole = (typeof SELF_REGISTER_ROLES)[number];
