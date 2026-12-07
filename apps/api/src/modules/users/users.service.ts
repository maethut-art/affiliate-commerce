import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ConflictError, NotFoundError } from '../../common/exceptions/domain.exception';
import type { Role } from '../../common/interfaces/auth-user.interface';
import type { User } from './entities/user.entity';
import { UsersRepository } from './users.repository';

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

@Injectable()
export class UsersService {
  constructor(private readonly users: UsersRepository) {}

  findByEmail(email: string): Promise<User | null> {
    return this.users.findByEmail(normalizeEmail(email));
  }

  async getById(id: string): Promise<User> {
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundError('User not found');
    return user;
  }

  async create(input: { email: string; name: string; role: Role; passwordHash: string }): Promise<User> {
    const email = normalizeEmail(input.email);
    if (await this.users.findByEmail(email)) throw new ConflictError('Email is already registered', 'email_taken');
    const user: User = { id: randomUUID(), email, name: input.name.trim(), role: input.role, passwordHash: input.passwordHash, createdAt: new Date() };
    await this.users.create(user);
    return user;
  }
}
