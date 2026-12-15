import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { RuleViolation, UnauthenticatedError } from '../../common/exceptions/domain.exception';
import type { AuthUser, JwtPayload } from '../../common/interfaces/auth-user.interface';
import type { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { SELF_REGISTER_ROLES } from './auth.constants';
import { passwordSimilarityProblem } from './auth.rules';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import { PasswordService } from './password.service';

export interface AuthResult {
  accessToken: string;
  user: AuthUser;
}

const toAuthUser = (u: User): AuthUser => ({ id: u.id, email: u.email, name: u.name, role: u.role });

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly passwords: PasswordService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    if (!(SELF_REGISTER_ROLES as readonly string[]).includes(dto.role)) {
      throw new RuleViolation('This role cannot be self-registered', 'role_not_allowed');
    }
    const similar = passwordSimilarityProblem(dto.password, dto.email, dto.name);
    if (similar) throw new RuleViolation(similar, 'password_too_similar');
    const user = await this.users.create({ ...dto, passwordHash: await this.passwords.hash(dto.password) });
    return this.authResult(user);
  }

  async login({ email, password }: LoginDto): Promise<AuthResult> {
    const user = await this.users.findByEmail(email);
    if (!user || !(await this.passwords.verify(password, user.passwordHash))) {
      throw new UnauthenticatedError('Invalid email or password', 'invalid_credentials');
    }
    return this.authResult(user);
  }

  async me(userId: string): Promise<AuthUser> {
    return toAuthUser(await this.users.getById(userId));
  }

  private async authResult(user: User): Promise<AuthResult> {
    const authUser = toAuthUser(user);
    const payload: JwtPayload = { sub: user.id, email: user.email, name: user.name, role: user.role };
    return { accessToken: await this.jwt.signAsync(payload), user: authUser };
  }
}
